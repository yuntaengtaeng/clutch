import * as vscode from 'vscode';

import type { DeckStores, ProjectDeck } from '../../core/deck/deckStores';
import {
  applyDeckSetup,
  personalOffered,
  personalSetupGroups,
  projectOffered,
  projectSetupItems,
  type SetupItem,
} from '../../core/deck/deckSetup';
import {
  scriptBlock,
  type DeckContext,
  type ScriptBlock,
} from '../../core/deck/runDeckButton';
import type { SettingsStore } from '../../core/ports/SettingsStore';
import type { FromSetup, SetupCard, SetupState, ToSetup } from './messages';
import { renderWebviewHtml } from './PanelProvider';

export interface DeckSetupPageDeps {
  extensionUri: vscode.Uri;
  stores: DeckStores;
  loadContext: () => Promise<DeckContext>;
  settings: Pick<SettingsStore, 'isUserSet'>;
  /** 처음 설치 시 자동 표시 여부 기록 */
  state: vscode.Memento;
  showPanel: () => Thenable<unknown>;
}

const DONE_KEY = 'clutch.deckSetupDone';

const BLOCK_NOTICE: Record<ScriptBlock, string> = {
  noFolder: '폴더를 열면 이 프로젝트에서만 쓸 스크립트 버튼을 고를 수 있어요.',
  untrusted: '작업 영역을 신뢰하면 스크립트 버튼을 고를 수 있어요.',
};
const NO_SCRIPTS =
  '이 폴더에는 package.json 스크립트가 없어요. 덱의 + 버튼에서 직접 입력할 수 있어요.';

type ProjectTarget =
  | { project: ProjectDeck; scripts: Record<string, string> }
  | { notice: string };

const toCard = ({
  key,
  button,
  inDeck,
  selected,
  detail,
}: SetupItem): SetupCard => ({
  key,
  label: button.label,
  hint: detail ?? button.hint,
  icon: button.icon,
  inDeck,
  selected,
});

/** 에디터 탭에 여는 덱 세팅하기, 개인 덱과 열린 프로젝트의 덱을 한 번에 구성 */
export const createDeckSetupPage = (deps: DeckSetupPageDeps) => {
  let panel: vscode.WebviewPanel | undefined;
  let firstRun = false;
  /** 마지막으로 화면에 보여 준 프로젝트 영역, 저장도 같은 목록 기준 */
  let shownTarget: ProjectTarget = { notice: BLOCK_NOTICE.noFolder };

  const loadTarget = async (): Promise<ProjectTarget> => {
    const project = deps.stores.project();
    if (project === undefined) return { notice: BLOCK_NOTICE.noFolder };
    const context = await deps.loadContext();
    const block = scriptBlock(context);
    if (block !== undefined) return { notice: BLOCK_NOTICE[block] };
    const scripts = context.scripts ?? {};
    if (Object.keys(scripts).length === 0) return { notice: NO_SCRIPTS };
    return { project, scripts };
  };

  const buildState = async (): Promise<SetupState> => {
    shownTarget = await loadTarget();
    return {
      firstRun,
      personal: personalSetupGroups(deps.stores.personal.load()).map(
        (group) => ({ title: group.title, items: group.items.map(toCard) }),
      ),
      project:
        'scripts' in shownTarget
          ? {
              folderName: shownTarget.project.name,
              scripts: projectSetupItems(
                shownTarget.project.store.load(),
                shownTarget.scripts,
              ).map(toCard),
            }
          : { notice: shownTarget.notice },
    };
  };

  const refresh = async (): Promise<void> => {
    if (panel === undefined) return;
    const message: ToSetup = { type: 'setupState', state: await buildState() };
    await panel.webview.postMessage(message);
  };

  /** 탭을 닫고 사이드바 Clutch 패널로 이동 */
  const closeToPanel = async (): Promise<void> => {
    panel?.dispose();
    await deps.showPanel();
  };

  const save = async (personal: string[], project: string[]) => {
    // 개인 덱 저장이 부르는 refresh가 shownTarget을 바꾸기 전의 값
    const target = shownTarget;
    const { personal: personalStore } = deps.stores;
    await personalStore.save(
      applyDeckSetup(personalStore.load(), personalOffered(), personal),
    );
    if ('scripts' in target) {
      const { store } = target.project;
      await store.save(
        applyDeckSetup(store.load(), projectOffered(target.scripts), project),
      );
    }
    await closeToPanel();
  };

  const handle = async (message: FromSetup): Promise<void> => {
    switch (message.type) {
      case 'setupReady':
        return refresh();
      case 'saveDeck':
        return save(message.personal, message.project);
      case 'closeSetup':
        return closeToPanel();
      default: {
        const unhandled: never = message;
        return unhandled;
      }
    }
  };

  /** 이미 열려 있으면 그 탭을 앞으로, 처음 설치 표시는 닫을 때까지 유지 */
  const open = (options: { firstRun: boolean }): void => {
    firstRun ||= options.firstRun;
    if (panel !== undefined) {
      panel.reveal();
      void refresh();
      return;
    }
    panel = vscode.window.createWebviewPanel(
      'clutch.deckSetup',
      'Clutch: 덱 세팅하기',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.joinPath(deps.extensionUri, 'dist', 'webview'),
        ],
      },
    );
    panel.webview.html = renderWebviewHtml(
      panel.webview,
      deps.extensionUri,
      'setup.js',
    );
    panel.webview.onDidReceiveMessage(async (message: FromSetup) => {
      try {
        await handle(message);
      } catch (error) {
        void vscode.window.showErrorMessage(
          error instanceof Error ? error.message : String(error),
        );
      }
    });
    panel.onDidDispose(() => {
      panel = undefined;
      // 어떤 방법으로 닫아도 처음 설치 시 자동 표시는 한 번만
      if (firstRun) void markDone();
      firstRun = false;
    });
  };

  const markDone = () => deps.state.update(DONE_KEY, true);

  /** 처음 설치 시 한 번, 설정 동기화로 이미 덱을 고른 기기는 제외 */
  const openIfFirstRun = (): void => {
    if (deps.state.get(DONE_KEY, false)) return;
    if (deps.settings.isUserSet('deck')) void markDone();
    else open({ firstRun: true });
  };

  return { open, openIfFirstRun, refresh };
};
