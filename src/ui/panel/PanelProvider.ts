import * as vscode from 'vscode';

import type { FromWebview } from './messages';
import type {
  MessageHandlers,
  PanelSection,
  PostMessage,
  SectionMessage,
  UnhandledMessages,
} from './panelSection';

export const PANEL_VIEW_ID = 'clutch.panel';

const createNonce = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

/** panel.css를 쓰고 dist/webview의 script를 실행하는 웹뷰 HTML */
export const renderWebviewHtml = (
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  script: string,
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
  <script nonce="${nonce}" src="${asset(script).toString()}"></script>
</body>
</html>`;
};

/** 웹뷰를 만들고 메시지와 생명주기를 등록된 섹션에 나눠 주는 일만 담당 */
export const createPanelProvider = (extensionUri: vscode.Uri) => {
  let view: vscode.WebviewView | undefined;
  let sections: PanelSection[] = [];
  let handlers: Partial<MessageHandlers> = {};

  const post: PostMessage = async (message) => {
    await view?.webview.postMessage(message);
  };

  /** 처리하는 섹션이 없는 메시지 종류가 남으면 unhandled 속성이 없다는 컴파일 오류 */
  const register = <Sections extends PanelSection[]>(
    added: Sections &
      (UnhandledMessages<Sections> extends never
        ? unknown
        : { unhandled: UnhandledMessages<Sections> }),
  ): void => {
    sections = added;
    handlers = Object.assign({}, ...added.map((section) => section.handlers));
  };

  const handleMessage = async (message: FromWebview): Promise<void> => {
    if (message.type === 'ready') {
      await Promise.all(
        sections.map(async (section) => {
          await section.onReady?.();
        }),
      );
      return;
    }
    const handler = handlers[message.type] as
      ((message: SectionMessage) => Promise<void> | void) | undefined;
    await handler?.(message);
  };

  const provider: vscode.WebviewViewProvider = {
    resolveWebviewView: (webviewView) => {
      view = webviewView;
      webviewView.webview.options = {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.joinPath(extensionUri, 'dist', 'webview'),
        ],
      };
      webviewView.webview.html = renderWebviewHtml(
        webviewView.webview,
        extensionUri,
        'panel.js',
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
        for (const section of sections) {
          section.onVisibilityChange?.(webviewView.visible);
        }
      });
      webviewView.onDidDispose(() => {
        for (const section of sections) section.dispose?.();
        view = undefined;
      });
    },
  };

  return { provider, post, register };
};
