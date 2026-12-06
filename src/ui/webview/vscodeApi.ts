import type { FromSetup, FromWebview } from '../panel/messages';

interface WebviewState {
  category: string;
}

declare const acquireVsCodeApi: () => {
  postMessage: (message: FromWebview | FromSetup) => void;
  getState: () => WebviewState | undefined;
  setState: (state: WebviewState) => void;
};

/** acquireVsCodeApi는 한 번만 호출 가능해 모든 모듈이 이 값을 공유 */
export const vscode = acquireVsCodeApi();
