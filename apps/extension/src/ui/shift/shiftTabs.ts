import path from 'node:path';

import * as vscode from 'vscode';

import { splitStat } from '@clutch/core/git/diffStat';
import { locateGit } from '@clutch/core/git/gitLocation';
import { splitPatch } from '@clutch/core/git/patch';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type { GitDiffSource } from '@clutch/core/ports/GitDiffSource';
import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import { planTitle } from '@clutch/core/shift/planVersions';
import type {
  FromShift,
  ShiftState,
  ShiftTabKey,
  ToShift,
} from '@clutch/protocol';
import { createWebviewTab } from '../panel/PanelProvider';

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
  /** 관련 결정과 이 판 검토 */
  compare: (sessionId: string, version: number) => Promise<void>;
}

/** 세션마다 에디터 탭 하나, 저절로 열지 않고 세션 카드의 점이나 명령으로만 열기 */
export const createShiftTabs = (deps: ShiftTabsDeps) => {
  const tabs = new Map<string, vscode.WebviewPanel>();
  /** 탭마다 마지막으로 읽은 세션 폴더, 파일 열기와 변경 탭 기준 */
  const folders = new Map<string, string>();
  /** 새로 연 탭이 준비되면 고를 탭 */
  const pendingTabs = new Map<string, ShiftTabKey>();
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
      case 'shiftReady': {
        await post(sessionId, panel);
        const tab = pendingTabs.get(sessionId);
        if (tab === undefined) return;
        pendingTabs.delete(sessionId);
        return showTab(panel, tab);
      }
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

  const showTab = async (
    panel: vscode.WebviewPanel,
    tab: ShiftTabKey,
  ): Promise<void> => {
    const message: ToShift = { type: 'shiftShowTab', tab };
    await panel.webview.postMessage(message);
  };

  /** tab이 없으면 웹뷰가 가장 높은 단을 처음 탭으로 */
  const open = (sessionId: string, tab?: ShiftTabKey): void => {
    const existing = tabs.get(sessionId);
    if (existing !== undefined) {
      existing.reveal();
      if (tab !== undefined) void showTab(existing, tab);
      return;
    }
    if (tab !== undefined) pendingTabs.set(sessionId, tab);
    const panel: vscode.WebviewPanel = createWebviewTab(
      deps.extensionUri,
      { viewType: 'clutch.shift', title: '시프트', script: 'shift.js' },
      (message: FromShift) => handle(sessionId, panel, message),
    );
    panel.iconPath = vscode.Uri.joinPath(
      deps.extensionUri,
      'media',
      'clutch.svg',
    );
    panel.onDidDispose(() => {
      tabs.delete(sessionId);
      folders.delete(sessionId);
      pendingTabs.delete(sessionId);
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
