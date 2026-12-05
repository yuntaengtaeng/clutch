import * as vscode from 'vscode';

import type { ChoicePrompt } from '../../core/ports/ChoicePrompt';

export const createVscodeChoicePrompt = (): ChoicePrompt => ({
  pick: async (choices, placeholder) =>
    (await vscode.window.showQuickPick(choices, { placeHolder: placeholder }))
      ?.value,
  withProgress: (title, task) =>
    Promise.resolve(
      vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title },
        task,
      ),
    ),
});
