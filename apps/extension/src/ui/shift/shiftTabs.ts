import path from 'node:path';

import * as vscode from 'vscode';

import { splitStat } from '@clutch/core/git/diffStat';
import { locateGit } from '@clutch/core/git/gitLocation';
import { splitPatch } from '@clutch/core/git/patch';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type { GitDiffSource } from '@clutch/core/ports/GitDiffSource';
import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import { planTitle } from '@clutch/core/shift/planVersions';
import type { FromShift, ShiftState, ToShift } from '@clutch/protocol';
import { renderWebviewHtml } from '../panel/PanelProvider';

/** 이 창 터미널에 연결된 세션 */
export interface LinkedSession {
  sessionId: string;
  terminalId: string;
  title: string;
  hasShift: boolean;
}

export interface ShiftTabsDeps {
  extensionUri: vscode.Uri;
  source: ShiftSource;
  git: GitDiffSource;
  files: Pick<FileReader, 'readText'>;
  linked: () => LinkedSession[];
  showTerminal: (terminalId: string) => void;
  gearEnabled: () => boolean;
  /** 관련 결정과 이 판 견주기 */
  compare: (sessionId: string, version: number) => Promise<void>;
}

/** 세션마다 에디터 탭 하나, 저절로 열지 않고 세션 카드의 점이나 명령으로만 열기 */
export const createShiftTabs = (deps: ShiftTabsDeps) => {
  const tabs = new Map<string, vscode.WebviewPanel>();
  /** 탭마다 마지막으로 읽은 세션 폴더, 파일 열기와 변경 탭 기준 */
  const folders = new Map<string, string>();
  const linkedOf = (sessionId: string): LinkedSession | undefined =>
    deps.linked().find((session) => session.sessionId === sessionId);

  const buildState = async (sessionId: string): Promise<ShiftState> => {
    const { cwd, ...snapshot } = await deps.source.load(sessionId);
    if (cwd !== undefined) folders.set(sessionId, cwd);
    const linked = linkedOf(sessionId);
    const latest = snapshot.plans.at(-1);
    const [place, stat] =
      cwd === undefined
        ? []
        : await Promise.all([
            locateGit(cwd, deps.files),
            deps.git.numstat(cwd),
          ]);
    return {
      ...snapshot,
      title:
        (latest && planTitle(latest)) ??
        snapshot.reviews.at(-1)?.title ??
        snapshot.report?.title ??
        linked?.title ??
        '시프트',
      project: place?.project,
      branch: place?.branch,
      canFocus: linked !== undefined,
      gearEnabled: deps.gearEnabled(),
      progress: stat && splitStat(stat),
    };
  };

  const post = async (
    sessionId: string,
    panel: vscode.WebviewPanel,
  ): Promise<void> => {
    const state = await buildState(sessionId);
    panel.title = `시프트: ${state.title}`;
    const message: ToShift = { type: 'shiftState', state };
    await panel.webview.postMessage(message);
  };

  const openFile = async (
    cwd: string | undefined,
    file: string,
    line: number | undefined,
  ): Promise<void> => {
    const target =
      path.isAbsolute(file) || cwd === undefined ? file : path.join(cwd, file);
    // 팀 리포트(handoff HTML)는 브라우저에서
    if (/\.html?$/i.test(target)) {
      await vscode.env.openExternal(vscode.Uri.file(target));
      return;
    }
    const position = new vscode.Position(Math.max((line ?? 1) - 1, 0), 0);
    await vscode.window.showTextDocument(vscode.Uri.file(target), {
      viewColumn: vscode.ViewColumn.Beside,
      selection: new vscode.Range(position, position),
    });
  };

  const handle = async (
    sessionId: string,
    panel: vscode.WebviewPanel,
    message: FromShift,
  ): Promise<void> => {
    switch (message.type) {
      case 'shiftReady':
        return post(sessionId, panel);
      case 'focusSession': {
        const linked = linkedOf(sessionId);
        if (linked !== undefined) deps.showTerminal(linked.terminalId);
        return;
      }
      case 'loadChanges': {
        const cwd = folders.get(sessionId);
        const result =
          cwd === undefined ? undefined : await deps.git.patch(cwd);
        const reply: ToShift = {
          type: 'shiftChanges',
          changes: result && {
            files: splitPatch(result.patch),
            untracked: result.untracked,
          },
        };
        await panel.webview.postMessage(reply);
        return;
      }
      case 'openFile':
        return openFile(folders.get(sessionId), message.path, message.line);
      case 'compareDecisions':
        return deps.compare(sessionId, message.version);
      default: {
        const unhandled: never = message;
        return unhandled;
      }
    }
  };

  const open = (sessionId: string): void => {
    const existing = tabs.get(sessionId);
    if (existing !== undefined) {
      existing.reveal();
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      'clutch.shift',
      '시프트',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.joinPath(deps.extensionUri, 'dist', 'webview'),
        ],
      },
    );
    panel.iconPath = vscode.Uri.joinPath(
      deps.extensionUri,
      'media',
      'clutch.svg',
    );
    panel.webview.html = renderWebviewHtml(
      panel.webview,
      deps.extensionUri,
      'shift.js',
    );
    panel.webview.onDidReceiveMessage(async (message: FromShift) => {
      try {
        await handle(sessionId, panel, message);
      } catch (error) {
        void vscode.window.showErrorMessage(
          error instanceof Error ? error.message : String(error),
        );
      }
    });
    panel.onDidDispose(() => {
      tabs.delete(sessionId);
      folders.delete(sessionId);
    });
    tabs.set(sessionId, panel);
  };

  /** 인자 없이 부른 명령, 시프트가 올라온 세션 중에서 고르기 */
  const pickAndOpen = async (): Promise<void> => {
    const items = deps
      .linked()
      .filter((session) => session.hasShift)
      .map((session) => ({
        label: session.title,
        sessionId: session.sessionId,
      }));
    if (items.length === 0) {
      void vscode.window.showInformationMessage(
        '이 창 세션에 올라온 시프트 없음',
      );
      return;
    }
    const picked =
      items.length === 1 ? items[0] : await vscode.window.showQuickPick(items);
    if (picked !== undefined) open(picked.sessionId);
  };

  return {
    open,
    pickAndOpen,
    refreshAll: (): void => {
      for (const [sessionId, panel] of tabs) void post(sessionId, panel);
    },
    dispose: (): void => {
      for (const panel of tabs.values()) panel.dispose();
    },
  };
};
