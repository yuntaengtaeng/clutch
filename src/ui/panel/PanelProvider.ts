import * as vscode from 'vscode';

import { parseDeck, type DeckButton } from '../../core/deck/deckButton';
import {
  deckAvailability,
  runDeckButton,
  type DeckDeps,
} from '../../core/deck/runDeckButton';
import { parseCategories } from '../../core/projects/project';
import type { FileReader } from '../../core/ports/FileReader';
import type { SettingsStore } from '../../core/ports/SettingsStore';
import type { FromWebview, PanelState, ToWebview } from './messages';
import type { ProjectActions } from './projectActions';

export const PANEL_VIEW_ID = 'clutch.panel';

export interface PanelDeps {
  extensionUri: vscode.Uri;
  settings: SettingsStore;
  files: FileReader;
  projects: ProjectActions;
  deck: DeckDeps;
}

const createNonce = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

const renderHtml = (
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
): string => {
  // 버전이 같으면 주소도 같아 웹뷰가 이전 빌드의 CSS를 재사용, 로드마다 다른 쿼리로 새로 읽기
  const asset = (name: string): vscode.Uri =>
    webview
      .asWebviewUri(vscode.Uri.joinPath(extensionUri, 'dist', 'webview', name))
      .with({ query: `v=${Date.now()}` });
  const nonce = createNonce();
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; font-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${asset('panel.css').toString()}">
</head>
<body data-vscode-context='{"preventDefaultContextMenuItems": true}'>
  <div id="root"></div>
  <script nonce="${nonce}" src="${asset('panel.js').toString()}"></script>
</body>
</html>`;
};

export const createPanelProvider = (deps: PanelDeps) => {
  let view: vscode.WebviewView | undefined;

  const readDeck = (): DeckButton[] => parseDeck(deps.settings.read('deck'));

  const buildState = async (): Promise<PanelState> => {
    const projects = deps.projects.load();
    const missing = await Promise.all(
      projects.map(async (project) => !(await deps.files.exists(project.path))),
    );
    return {
      categories: parseCategories(deps.settings.read('categories')),
      projects: projects.map((project, index) => ({
        id: project.id,
        name: project.name,
        category: project.category,
        isOpen: deps.deck.workspace.isOpen(project.path),
        missing: missing[index] ?? false,
      })),
      deck: readDeck().map((button, index) => {
        const availability = deckAvailability(button);
        return {
          index,
          label: button.label,
          hint: button.hint,
          icon: button.icon,
          disabledReason: availability.enabled
            ? undefined
            : availability.reason,
        };
      }),
    };
  };

  const refresh = async (): Promise<void> => {
    if (view === undefined) return;
    const message: ToWebview = { type: 'state', state: await buildState() };
    await view.webview.postMessage(message);
  };

  const runDeck = async (index: number): Promise<void> => {
    const button = readDeck()[index];
    if (button === undefined) return;
    await runDeckButton(button, deps.deck);
  };

  const handleMessage = async (message: FromWebview): Promise<void> => {
    switch (message.type) {
      case 'ready':
        return refresh();
      case 'addProject':
        return deps.projects.add();
      case 'openProject':
        return deps.projects.open(message.id, message.newWindow);
      case 'runDeck':
        return runDeck(message.index);
    }
  };

  const provider: vscode.WebviewViewProvider = {
    resolveWebviewView: (webviewView) => {
      view = webviewView;
      webviewView.webview.options = {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.joinPath(deps.extensionUri, 'dist', 'webview'),
        ],
      };
      webviewView.webview.html = renderHtml(
        webviewView.webview,
        deps.extensionUri,
      );
      webviewView.webview.onDidReceiveMessage(async (message: FromWebview) => {
        try {
          await handleMessage(message);
        } catch (error) {
          void vscode.window.showErrorMessage(
            error instanceof Error ? error.message : String(error),
          );
        }
      });
      webviewView.onDidChangeVisibility(() => {
        if (webviewView.visible) void refresh();
      });
      webviewView.onDidDispose(() => {
        view = undefined;
      });
    },
  };

  return { provider, refresh };
};
