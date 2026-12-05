export type ShellChoice =
  | { kind: 'default' }
  | { kind: 'custom'; shellPath: string }
  | { kind: 'blocked'; guide: string };

/** 덱 터미널을 띄울 셸 선택, 판단 기준은 OS별 어댑터 담당 */
export interface TerminalShell {
  resolve: () => Promise<ShellChoice>;
}
