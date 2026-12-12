import * as vscode from 'vscode';

import { normalizePath } from '@clutch/core/paths';
import type { ProjectDeckStore } from '@clutch/core/ports/ProjectDeckStore';

const KEY = 'clutch.projectDecks';

/** 폴더 경로별 버튼 목록, 동기화하지 않는 globalState */
export const createVscodeProjectDeckStore = (
  state: vscode.Memento,
): ProjectDeckStore => {
  const changed = new vscode.EventEmitter<void>();
  const all = (): Record<string, unknown> => state.get(KEY) ?? {};
  return {
    load: (folderPath) => all()[normalizePath(folderPath)],
    save: async (folderPath, buttons) => {
      await state.update(KEY, {
        ...all(),
        [normalizePath(folderPath)]: buttons,
      });
      changed.fire();
    },
    onDidChange: (listener) => changed.event(listener),
  };
};
