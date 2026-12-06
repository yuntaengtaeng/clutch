import type { FromSetup, FromWebview } from '../panel/messages';

interface WebviewState {
  category: string;
}

interface VsCodeApi<Message> {
  postMessage: (message: Message) => void;
  getState: () => WebviewState | undefined;
  setState: (state: WebviewState) => void;
}

declare const acquireVsCodeApi: () => VsCodeApi<FromWebview | FromSetup>;

/** acquireVsCodeApi는 한 번만 호출 가능해 모든 모듈이 이 값을 공유 */
const api = acquireVsCodeApi();

/** 사이드바 패널 웹뷰, 패널 메시지만 전송 가능 */
export const vscode: VsCodeApi<FromWebview> = api;

/** 덱 세팅하기 탭 웹뷰, 세팅 메시지만 전송 가능 */
export const setupVscode: Pick<VsCodeApi<FromSetup>, 'postMessage'> = api;
