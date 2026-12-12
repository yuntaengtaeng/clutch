import type * as vscode from 'vscode';

import type { ProjectStore } from '@clutch/core/ports/ProjectStore';

const PROJECTS_KEY = 'clutch.projects';

/** setKeysForSync에 등록하지 않은 globalState 키는 동기화 대상 밖 */
export const createVscodeProjectStore = (
  state: vscode.Memento,
): ProjectStore => ({
  load: () => state.get(PROJECTS_KEY),
  save: async (projects) => {
    await state.update(PROJECTS_KEY, projects);
  },
});
