export interface TerminalRef {
  id: string;
  name: string;
  /** 만든 쪽이 이름을 정한 터미널 */
  namedByCreator: boolean;
}

export interface Subscription {
  dispose: () => void;
}

export interface TerminalGateway {
  open: (options: {
    /** 없으면 셸과 실행 중인 프로그램이 정하는 제목 사용 (claude는 세션 제목) */
    name: string | undefined;
    cwd: string | undefined;
    run: string;
    shellPath?: string;
  }) => void;
  list: () => Promise<TerminalRef[]>;
  onCommandStart: (
    listener: (terminal: TerminalRef, commandLine: string) => void,
  ) => Subscription;
  show: (id: string) => void;
  /** 터미널을 닫아 그 안에서 실행 중인 프로그램도 종료 */
  close: (id: string) => void;
  /** 활성 터미널, 목록에 아직 없는 터미널이면 undefined */
  activeId: () => string | undefined;
  onActiveChange: (listener: () => void) => Subscription;
  /** 터미널이 열리거나 닫힐 때 */
  onListChange: (listener: () => void) => Subscription;
  /** reveal이 없으면 그 터미널이 활성 상태가 될 때 적용 */
  rename: (id: string, name: string, options?: { reveal: boolean }) => void;
}
