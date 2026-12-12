import * as vscode from 'vscode';

import type { Choice, ChoicePrompt } from '@clutch/core/ports/ChoicePrompt';

type Item<T> = vscode.QuickPickItem & { value?: T };

const withSeparators = <T>(choices: readonly Choice<T>[]): Item<T>[] => {
  const items: Item<T>[] = [];
  let group: string | undefined;
  for (const choice of choices) {
    if (choice.group !== undefined && choice.group !== group) {
      items.push({
        label: choice.group,
        kind: vscode.QuickPickItemKind.Separator,
      });
      group = choice.group;
    }
    items.push(choice);
  }
  return items;
};

export const createVscodeChoicePrompt = (): ChoicePrompt => ({
  pick: async (choices, placeholder) =>
    (
      await vscode.window.showQuickPick(withSeparators(choices), {
        placeHolder: placeholder,
      })
    )?.value,
  input: async (prompt, placeholder) => {
    const value = await vscode.window.showInputBox({
      prompt,
      placeHolder: placeholder,
      ignoreFocusOut: true,
    });
    return value?.trim() || undefined;
  },
  withProgress: (title, task) =>
    Promise.resolve(
      vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title },
        task,
      ),
    ),
});
