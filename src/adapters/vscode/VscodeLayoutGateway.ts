import * as vscode from 'vscode';

import type { LayoutGateway } from '../../core/ports/LayoutGateway';

const run = async (commands: readonly string[]): Promise<void> => {
  for (const command of commands) {
    await vscode.commands.executeCommand(command);
  }
};

export const createVscodeLayoutGateway = (
  clutchViewContainerId: string,
): LayoutGateway => ({
  showGitLayout: () =>
    run([
      'workbench.view.scm',
      'workbench.action.closeAuxiliaryBar',
      'workbench.action.closePanel',
      'git.viewChanges',
    ]),
  showCodingLayout: () =>
    run([
      'workbench.view.explorer',
      'workbench.action.focusPanel',
      `workbench.view.extension.${clutchViewContainerId}`,
      'workbench.action.focusActiveEditorGroup',
    ]),
});
