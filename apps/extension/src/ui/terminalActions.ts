import * as vscode from 'vscode';

import type { TerminalGateway } from '@clutch/core/ports/TerminalGateway';
import type { TerminalNamingDeps } from '@clutch/core/terminals/terminalNaming';
import { renameManually } from '@clutch/core/terminals/terminalNaming';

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

export const closeSessionTerminal = async (
  terminals: Pick<TerminalGateway, 'close'>,
  terminalId: string,
  title: string,
): Promise<void> => {
  const CLOSE = '종료';
  const answer = await vscode.window.showWarningMessage(
    `${title} 세션의 터미널을 닫을까요? 진행 중인 claude 작업도 함께 종료됩니다.`,
    { modal: true },
    CLOSE,
  );
  if (answer === CLOSE) terminals.close(terminalId);
};
