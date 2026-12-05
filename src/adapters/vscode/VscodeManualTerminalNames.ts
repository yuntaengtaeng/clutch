import type * as vscode from 'vscode';

import type { ManualTerminalNames } from '../../core/ports/ManualTerminalNames';

const KEY = 'clutch.manualTerminalIds';
/** 닫힌 터미널의 ID는 지우지 않아서 최근 것만 유지 */
const MAX_IDS = 50;

export const createVscodeManualTerminalNames = (
  state: vscode.Memento,
): ManualTerminalNames => {
  const read = (): string[] => state.get<string[]>(KEY) ?? [];
  return {
    has: (terminalId) => read().includes(terminalId),
    add: async (terminalId) => {
      const ids = [...read().filter((id) => id !== terminalId), terminalId];
      await state.update(KEY, ids.slice(-MAX_IDS));
    },
  };
};
