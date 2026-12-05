import type * as vscode from 'vscode';

import type { ProjectStore } from '../../core/ports/ProjectStore';

const PROJECTS_KEY = 'clutch.projects';

/** globalState는 setKeysForSync에 등록하지 않으면 동기화되지 않음 */
export const createVscodeProjectStore = (
  state: vscode.Memento,
): ProjectStore => ({
  load: () => state.get(PROJECTS_KEY),
  save: async (projects) => {
    await state.update(PROJECTS_KEY, projects);
  },
});
