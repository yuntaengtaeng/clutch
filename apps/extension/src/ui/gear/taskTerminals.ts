import * as vscode from 'vscode';

import type { GearRecord } from '@clutch/core/gear/records';

/** claude가 입력줄을 띄울 때까지 기다리는 시간, 먼저 친 글자는 입력줄로 전달 */
const FILL_DELAY_MS = 3000;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** 맡긴 일마다 claude -w 터미널 하나, 추천 첫 입력은 입력줄에 채우기만 (Enter는 사용자) */
export const createTaskTerminals = () => {
  const terminals = new Map<string, vscode.Terminal>();

  const open = async (record: GearRecord): Promise<void> => {
    const existing = terminals.get(record.id);
    if (existing !== undefined && existing.exitStatus === undefined) {
      existing.show();
      return;
    }
    const name = record.terminalName ?? 'task';
    const terminal = vscode.window.createTerminal({
      name: `claude ${name}`,
      cwd: vscode.workspace.workspaceFolders?.[0]?.uri,
    });
    terminals.set(record.id, terminal);
    terminal.show();
    terminal.sendText(`claude -w ${name}`, true);
    if (record.detail === undefined) return;
    await sleep(FILL_DELAY_MS);
    terminal.sendText(record.detail.replace(/\s*\n\s*/g, ' '), false);
  };

  const closed = vscode.window.onDidCloseTerminal((terminal) => {
    for (const [id, item] of terminals) {
      if (item === terminal) terminals.delete(id);
    }
  });

  return { open, dispose: () => closed.dispose() };
};
