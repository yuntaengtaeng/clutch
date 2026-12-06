import * as vscode from 'vscode';

import type { DeckStores, ProjectDeck } from '../../core/deck/deckStores';
import {
  applyDeckSetup,
  personalSetupGroups,
  projectSetupItems,
  type SetupItem,
} from '../../core/deck/deckSetup';
import type { DeckContext } from '../../core/deck/runDeckButton';
import type { FromSetup, SetupCard, SetupState, ToSetup } from './messages';
import { renderWebviewHtml } from './PanelProvider';

export interface DeckSetupPageDeps {
  extensionUri: vscode.Uri;
  stores: DeckStores;
  loadContext: () => Promise<DeckContext>;
  markDone: () => Promise<void>;
  /** 저장 후 사이드바 덱 갱신 */
  onSaved: () => Promise<void>;
  showPanel: () => Thenable<unknown>;
}

const NO_FOLDER =
  '폴더를 열면 이 프로젝트에서만 쓸 스크립트 버튼을 고를 수 있어요.';
const UNTRUSTED = '작업 영역을 신뢰하면 스크립트 버튼을 고를 수 있어요.';
const NO_SCRIPTS =
  '이 폴더에는 package.json 스크립트가 없어요. 덱의 + 버튼에서 직접 입력할 수 있어요.';

const toCard = ({ key, button, selected, detail }: SetupItem): SetupCard => ({
  key,
  label: button.label,
  hint: detail ?? button.hint,
  icon: button.icon,
  selected,
});

/** 에디터 탭에 여는 덱 세팅하기, 개인 덱과 열린 프로젝트의 덱을 한 번에 구성 */
export const createDeckSetupPage = (deps: DeckSetupPageDeps) => {
  let panel: vscode.WebviewPanel | undefined;
  let firstRun = false;

  /** 스크립트를 고를 수 있으면 그 목록 */
  const projectScripts = async (): Promise<
    | { notice: string }
    | { project: ProjectDeck; scripts: Record<string, string> }
  > => {
    const project = deps.stores.project();
    const context = await deps.loadContext();
    if (project === undefined) return { notice: NO_FOLDER };
    if (!context.trusted) return { notice: UNTRUSTED };
    const scripts = context.scripts ?? {};
    if (Object.keys(scripts).length === 0) return { notice: NO_SCRIPTS };
    return { project, scripts };
  };

  const buildState = async (): Promise<SetupState> => {
    const target = await projectScripts();
    return {
      firstRun,
      personal: personalSetupGroups(deps.stores.personal.load()).map(
        (group) => ({ title: group.title, items: group.items.map(toCard) }),
      ),
      project:
        'notice' in target
          ? { notice: target.notice }
          : {
              folderName: target.project.name,
              scripts: projectSetupItems(
                target.project.store.load(),
                target.scripts,
              ).map(toCard),
            },
    };
  };

  const refresh = async (): Promise<void> => {
    if (panel === undefined) return;
    const message: ToSetup = { type: 'setupState', state: await buildState() };
    await panel.webview.postMessage(message);
  };

  const close = async (): Promise<void> => {
    await deps.markDone();
    panel?.dispose();
    await deps.showPanel();
  };

  const save = async (personal: string[], project: string[]) => {
    const offered = personalSetupGroups([]).flatMap((group) =>
      group.items.map((item) => item.button),
    );
    const { personal: personalStore } = deps.stores;
    await personalStore.save(
      applyDeckSetup(personalStore.load(), offered, personal),
    );
    const target = await projectScripts();
    if (!('notice' in target)) {
      const { store } = target.project;
      await store.save(
        applyDeckSetup(
          store.load(),
          projectSetupItems([], target.scripts).map((item) => item.button),
          project,
        ),
      );
    }
    await deps.onSaved();
    await close();
  };

  const handle = async (message: FromSetup): Promise<void> => {
    switch (message.type) {
      case 'setupReady':
        return refresh();
      case 'saveDeck':
        return save(message.personal, message.project);
      case 'skipSetup':
        return close();
      default: {
        const unhandled: never = message;
        return unhandled;
      }
    }
  };

  const open = (isFirstRun: boolean): void => {
    firstRun = isFirstRun;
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
    });
  };

  return { open, refresh };
};
