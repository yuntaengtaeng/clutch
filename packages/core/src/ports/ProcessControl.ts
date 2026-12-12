export interface ProcessControl {
  kill: (pid: number) => Promise<void>;
  /** 실행 폴더를 알 수 없는 OS는 undefined */
  cwdOf: (pid: number) => Promise<string | undefined>;
}
