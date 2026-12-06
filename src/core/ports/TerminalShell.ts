export type ShellChoice =
  | { kind: 'default' }
  | { kind: 'custom'; shellPath: string }
  | { kind: 'blocked'; guide: string };

/** 덱 터미널을 띄울 셸 선택 */
export interface TerminalShell {
  resolve: () => Promise<ShellChoice>;
}
