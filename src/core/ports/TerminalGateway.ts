export interface TerminalGateway {
  open: (options: {
    /** 없으면 셸과 실행 중인 프로그램이 정하는 제목 사용 (claude는 세션 제목) */
    name: string | undefined;
    cwd: string | undefined;
    run: string;
    shellPath?: string;
  }) => void;
}
