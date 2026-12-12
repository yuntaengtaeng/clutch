import type * as vscode from 'vscode';

import type { ManualTerminalNames } from '@clutch/core/ports/ManualTerminalNames';

const KEY = 'clutch.manualTerminalIds';

/** 터미널은 창(작업 영역)별이라 workspaceState에 저장 */
export const createVscodeManualTerminalNames = (
  state: vscode.Memento,
): ManualTerminalNames => {
  const read = (): string[] => state.get<string[]>(KEY) ?? [];
  return {
    has: (terminalId) => read().includes(terminalId),
    add: async (terminalId) => {
      if (read().includes(terminalId)) return;
      await state.update(KEY, [...read(), terminalId]);
    },
    retain: async (liveIds) => {
      const ids = read();
      const kept = ids.filter((id) => liveIds.includes(id));
      if (kept.length !== ids.length) await state.update(KEY, kept);
    },
  };
};
