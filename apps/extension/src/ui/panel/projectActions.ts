import * as vscode from 'vscode';

import {
  addProject,
  hasPath,
  parseCategories,
  parseProjects,
  removeProject,
  updateProject,
  type Project,
} from '@clutch/core/projects/project';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type { ProjectStore } from '@clutch/core/ports/ProjectStore';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { WorkspaceGateway } from '@clutch/core/ports/WorkspaceGateway';

export interface ProjectActionDeps {
  store: ProjectStore;
  settings: SettingsStore;
  files: FileReader;
  workspace: WorkspaceGateway;
  onChange: () => void;
}

const folderNameOf = (uri: vscode.Uri): string =>
  uri.path.split('/').filter(Boolean).pop() ?? uri.fsPath;

const pickFolder = async (title: string): Promise<vscode.Uri | undefined> => {
  const picked = await vscode.window.showOpenDialog({
    canSelectFolders: true,
    canSelectFiles: false,
    canSelectMany: false,
    title,
  });
  return picked?.[0];
};

const pickCategory = async (
  deps: ProjectActionDeps,
  current?: string,
): Promise<string | undefined> => {
  const categories = parseCategories(deps.settings.read('categories'));
  if (categories.length === 0) {
    return vscode.window.showInputBox({ prompt: '카테고리', value: current });
  }
  return vscode.window.showQuickPick(categories, {
    placeHolder: current ? `카테고리 (현재: ${current})` : '카테고리',
  });
};

export const createProjectActions = (deps: ProjectActionDeps) => {
  const load = (): Project[] => parseProjects(deps.store.load());

  const save = async (projects: Project[]): Promise<void> => {
    await deps.store.save(projects);
    deps.onChange();
  };

  const find = (id: string): Project | undefined =>
    load().find((project) => project.id === id);

  const add = async (): Promise<void> => {
    const folder = await pickFolder('등록할 프로젝트 폴더');
    if (folder === undefined) return;
    if (hasPath(load(), folder.fsPath)) {
      void vscode.window.showInformationMessage(
        `이미 등록된 폴더: ${folder.fsPath}`,
      );
      return;
    }
    const name = await vscode.window.showInputBox({
      prompt: '프로젝트 이름',
      value: folderNameOf(folder),
    });
    if (!name) return;
    const category = await pickCategory(deps);
    if (category === undefined) return;
    await save(
      addProject(load(), {
        id: crypto.randomUUID(),
        name,
        path: folder.fsPath,
        category,
      }),
    );
  };

  const rename = async (id: string): Promise<void> => {
    const project = find(id);
    if (project === undefined) return;
    const name = await vscode.window.showInputBox({
      prompt: '프로젝트 이름',
      value: project.name,
    });
    if (!name) return;
    await save(updateProject(load(), id, { name }));
  };

  const changeCategory = async (id: string): Promise<void> => {
    const project = find(id);
    if (project === undefined) return;
    const category = await pickCategory(deps, project.category);
    if (category === undefined) return;
    await save(updateProject(load(), id, { category }));
  };

  const relink = async (id: string): Promise<void> => {
    const project = find(id);
    if (project === undefined) return;
    const folder = await pickFolder(`${project.name}의 새 폴더`);
    if (folder === undefined) return;
    await save(updateProject(load(), id, { path: folder.fsPath }));
  };

  const remove = async (id: string): Promise<void> => {
    await save(removeProject(load(), id));
  };

  const open = async (id: string, newWindow: boolean): Promise<void> => {
    const project = find(id);
    if (project === undefined) return;
    if (!(await deps.files.exists(project.path))) {
      const RELINK = '다시 연결';
      const answer = await vscode.window.showWarningMessage(
        `폴더를 찾을 수 없음: ${project.path}`,
        RELINK,
      );
      if (answer === RELINK) await relink(id);
      return;
    }
    await deps.workspace.openFolder(project.path, { newWindow });
  };

  return { load, add, rename, changeCategory, relink, remove, open };
};

export type ProjectActions = ReturnType<typeof createProjectActions>;
