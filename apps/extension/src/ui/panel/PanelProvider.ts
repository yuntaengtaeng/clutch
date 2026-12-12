import { readFileSync } from 'node:fs';

import * as vscode from 'vscode';

import type { FromWebview } from '@clutch/protocol';
import type {
  MessageHandlers,
  PanelSection,
  PostMessage,
  SectionMessage,
  UnhandledMessages,
} from './panelSection';
import { webviewHtml } from '@clutch/webview/html';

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
  const dir = vscode.Uri.joinPath(extensionUri, 'dist', 'webview');
  // 빌드 파일 이름에 내용 해시, 다시 빌드할 수 있어 열 때마다 조회
  const manifest = JSON.parse(
    readFileSync(vscode.Uri.joinPath(dir, 'manifest.json').fsPath, 'utf8'),
  ) as Record<string, string>;
  const asset = (name: string): vscode.Uri =>
    webview.asWebviewUri(vscode.Uri.joinPath(dir, manifest[name] ?? name));
  return webviewHtml({
    cspSource: webview.cspSource,
    nonce: createNonce(),
    cssHref: asset('panel.css').toString(),
    scriptSrc: asset(script).toString(),
  });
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
