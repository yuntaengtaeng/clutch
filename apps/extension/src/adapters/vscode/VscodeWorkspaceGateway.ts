import * as vscode from 'vscode';

import type { WorkspaceGateway } from '@clutch/core/ports/WorkspaceGateway';

const firstFolder = (): vscode.WorkspaceFolder | undefined =>
  vscode.workspace.workspaceFolders?.[0];

const resolveUri = (path: string): vscode.Uri => {
  const isAbsolute = /^([a-zA-Z]:)?[\\/]/.test(path);
  if (isAbsolute) return vscode.Uri.file(path);
  const folder = firstFolder();
  if (folder === undefined) {
    throw new Error(`열린 폴더가 없어 상대 경로를 열 수 없음: ${path}`);
  }
  return vscode.Uri.joinPath(folder.uri, path);
};

export const createVscodeWorkspaceGateway = (): WorkspaceGateway => ({
  currentFolder: () => {
    const folder = firstFolder();
    return folder && { name: folder.name, path: folder.uri.fsPath };
  },
  isOpen: (path) => {
    const target = vscode.Uri.file(path).fsPath;
    return (vscode.workspace.workspaceFolders ?? []).some(
      (folder) => folder.uri.fsPath === target,
    );
  },
  isTrusted: () => vscode.workspace.isTrusted,
  // 그 폴더가 이미 열린 창이 있으면 forceNewWindow여도 VS Code가 그 창으로 포커스 이동
  openFolder: async (path, { newWindow }) => {
    await vscode.commands.executeCommand(
      'vscode.openFolder',
      vscode.Uri.file(path),
      {
        forceNewWindow: newWindow,
      },
    );
  },
  openFile: async (path) => {
    await vscode.window.showTextDocument(resolveUri(path));
  },
  executeCommand: async (command, args) => {
    await vscode.commands.executeCommand(command, ...args);
  },
  openExternal: async (url) => {
    await vscode.env.openExternal(vscode.Uri.parse(url));
  },
});
