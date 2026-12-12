import * as vscode from 'vscode';

import type { GearRecord } from '@clutch/core/gear/records';
import type { TerminalShell } from '@clutch/core/ports/TerminalShell';

/** 맡긴 일마다 claude -w 터미널 하나, 추천 첫 입력은 기어 일 목록에서 사용자가 복사 */
export const createTaskTerminals = (deps: { shell: TerminalShell }) => {
  const terminals = new Map<string, vscode.Terminal>();

  const open = async (record: GearRecord): Promise<void> => {
    const existing = terminals.get(record.id);
    if (existing !== undefined && existing.exitStatus === undefined) {
      existing.show();
      return;
    }
    const shell = await deps.shell.resolve();
    if (shell.kind === 'blocked') {
      void vscode.window.showErrorMessage(shell.guide);
      return;
    }
    const name = record.terminalName ?? 'task';
    const terminal = vscode.window.createTerminal({
      name: `claude ${name}`,
      cwd: vscode.workspace.workspaceFolders?.[0]?.uri,
      shellPath: shell.kind === 'custom' ? shell.shellPath : undefined,
    });
    terminals.set(record.id, terminal);
    terminal.show();
    terminal.sendText(`claude -w ${name}`, true);
  };

  const closed = vscode.window.onDidCloseTerminal((terminal) => {
    for (const [id, item] of terminals) {
      if (item === terminal) terminals.delete(id);
    }
  });

  return { open, dispose: () => closed.dispose() };
};
