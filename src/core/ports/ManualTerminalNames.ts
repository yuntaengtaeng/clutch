/** 사용자가 직접 이름을 지은 터미널 목록, 자동 규칙 적용 제외 대상 */
export interface ManualTerminalNames {
  has: (terminalId: string) => boolean;
  add: (terminalId: string) => Promise<void>;
  /** 열려 있는 터미널의 기록만 남기기 */
  retain: (liveIds: readonly string[]) => Promise<void>;
}
