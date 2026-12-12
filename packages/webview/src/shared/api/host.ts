import type { FromSetup, FromShift, FromWebview } from '@clutch/protocol';
import { useEffect, useEffectEvent } from 'react';

interface WebviewState {
  category?: string;
  /** 사용자가 펼치거나 접은 그룹, 키는 FoldGroup의 foldKey */
  folds?: Record<string, boolean>;
}

interface VsCodeApi<Message> {
  postMessage: (message: Message) => void;
  getState: () => WebviewState | undefined;
  setState: (state: WebviewState) => void;
}

declare const acquireVsCodeApi: () => VsCodeApi<
  FromWebview | FromSetup | FromShift
>;

/** acquireVsCodeApi는 한 번만 호출 가능해 모든 모듈이 이 값을 공유 */
const api = acquireVsCodeApi();

/** 웹뷰 상태 일부만 교체, 패널을 숨기거나 VS Code를 다시 시작해도 유지 */
export const updateState = (patch: WebviewState): void =>
  api.setState({ ...api.getState(), ...patch });

/** 사이드바 패널 웹뷰, 패널 메시지만 전송 가능 */
export const vscode: VsCodeApi<FromWebview> = api;

/** 덱 세팅하기 탭 웹뷰, 세팅 메시지만 전송 가능 */
export const setupVscode: Pick<VsCodeApi<FromSetup>, 'postMessage'> = api;

/** 시프트 탭 웹뷰, 시프트 메시지만 전송 가능 */
export const shiftVscode: Pick<VsCodeApi<FromShift>, 'postMessage'> = api;

/** 패널에서 파일을 에디터로 열기 */
export const openFile = (path: string): void =>
  vscode.postMessage({ type: 'openFile', path });

/** 확장 메시지 구독, 구독을 시작하면 준비 신호 한 번 전송 */
export const useHostMessages = <Message>(
  onMessage: (message: Message) => void,
  sendReady: () => void,
): void => {
  const handle = useEffectEvent(onMessage);
  useEffect(() => {
    const listener = (event: MessageEvent<Message>) => handle(event.data);
    window.addEventListener('message', listener);
    sendReady();
    return () => window.removeEventListener('message', listener);
  }, [sendReady]);
};
