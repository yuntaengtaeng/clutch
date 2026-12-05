import * as vscode from 'vscode';

import type { TerminalNamingDeps } from '../core/terminals/terminalNaming';
import { renameManually } from '../core/terminals/terminalNaming';

export const renameTerminalByPrompt = async (
  deps: Pick<TerminalNamingDeps, 'terminals' | 'manual'>,
): Promise<void> => {
  const terminals = await deps.terminals.list();
  const picked = await vscode.window.showQuickPick(
    terminals.map((terminal) => ({ label: terminal.name, id: terminal.id })),
    { placeHolder: '이름을 바꿀 터미널' },
  );
  if (picked === undefined) return;
  const name = await vscode.window.showInputBox({
    prompt: '터미널 이름 (자동 규칙이 덮어쓰지 않음)',
    value: picked.label,
  });
  if (!name) return;
  await renameManually(deps, picked.id, name);
};
