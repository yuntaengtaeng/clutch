import { readFileSync } from 'node:fs';

import * as vscode from 'vscode';

import { messageOf } from '@clutch/core/messageOf';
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

/** 받은 메시지 처리, 실패하면 오류 알림 */
export const receiveMessages = <Message>(
  webview: vscode.Webview,
  handle: (message: Message) => Promise<void>,
): vscode.Disposable =>
  webview.onDidReceiveMessage(async (message: Message) => {
    try {
      await handle(message);
    } catch (error) {
      void vscode.window.showErrorMessage(messageOf(error));
    }
  });

/** dist/webview의 script를 그리는 에디터 탭 */
export const createWebviewTab = <Message>(
  extensionUri: vscode.Uri,
  tab: { viewType: string; title: string; script: string },
  handle: (message: Message) => Promise<void>,
): vscode.WebviewPanel => {
  const panel = vscode.window.createWebviewPanel(
    tab.viewType,
    tab.title,
    vscode.ViewColumn.Active,
    {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(extensionUri, 'dist', 'webview'),
      ],
    },
  );
  panel.webview.html = renderWebviewHtml(
    panel.webview,
    extensionUri,
    tab.script,
  );
  receiveMessages(panel.webview, handle);
  return panel;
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
      receiveMessages(webviewView.webview, handleMessage);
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

  /** 웹뷰가 살아 있어 바로 메시지를 받을 수 있는지, 숨기면 웹뷰를 버리고 다시 보일 때 새로 만듦 */
  const visible = (): boolean => view?.visible ?? false;

  return { provider, post, register, visible };
};
