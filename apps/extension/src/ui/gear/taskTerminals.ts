import * as vscode from 'vscode';

import type { GearRecord } from '@clutch/core/gear/records';
import type { TerminalShell } from '@clutch/core/ports/TerminalShell';

/** 훅이 그 터미널의 claude 세션을 알려 줄 때까지 기다리는 최대 시간 */
const SESSION_WAIT_MS = 30_000;
const POLL_MS = 500;
/** 세션 시작 뒤 입력줄이 뜨기까지 여유 */
const SETTLE_MS = 1000;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export interface TaskTerminalDeps {
  shell: TerminalShell;
  /** 이 창에서 claude 세션이 연결된 터미널 id (셸 PID) */
  sessionTerminalIds: () => string[];
}

/**
 * 맡긴 일마다 claude -w 터미널 하나, 추천 첫 입력은 입력줄에 채우기만 (Enter는 사용자)
 * 세션이 뜬 것을 확인한 뒤에만 채우고, 뜨지 않으면 셸 대신 클립보드로 전달
 */
export const createTaskTerminals = (deps: TaskTerminalDeps) => {
  const terminals = new Map<string, vscode.Terminal>();

  const waitForSession = async (terminalId: string): Promise<boolean> => {
    for (let waited = 0; waited < SESSION_WAIT_MS; waited += POLL_MS) {
      if (deps.sessionTerminalIds().includes(terminalId)) return true;
      await sleep(POLL_MS);
    }
    return false;
  };

  const fill = async (terminal: vscode.Terminal, prompt: string) => {
    const pid = await terminal.processId;
    const line = prompt.replace(/\s*\n\s*/g, ' ');
    if (pid !== undefined && (await waitForSession(String(pid)))) {
      await sleep(SETTLE_MS);
      terminal.sendText(line, false);
      return;
    }
    await vscode.env.clipboard.writeText(line);
    void vscode.window.showInformationMessage(
      'claude 세션이 뜬 것을 확인하지 못해 추천 첫 입력을 클립보드에 복사했어요. 입력줄에 붙여 넣어 주세요',
    );
  };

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
    if (record.detail !== undefined) await fill(terminal, record.detail);
  };

  const closed = vscode.window.onDidCloseTerminal((terminal) => {
    for (const [id, item] of terminals) {
      if (item === terminal) terminals.delete(id);
    }
  });

  return { open, dispose: () => closed.dispose() };
};
