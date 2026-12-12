import * as vscode from 'vscode';

import type { SettingsStore } from '@clutch/core/ports/SettingsStore';

export const SETTINGS_SECTION = 'clutch';

export const createVscodeSettingsStore = (): SettingsStore => ({
  read: (key) => vscode.workspace.getConfiguration(SETTINGS_SECTION).get(key),
  write: async (key, value) => {
    await vscode.workspace
      .getConfiguration(SETTINGS_SECTION)
      .update(key, value, vscode.ConfigurationTarget.Global);
  },
  isUserSet: (key) =>
    vscode.workspace.getConfiguration(SETTINGS_SECTION).inspect(key)
      ?.globalValue !== undefined,
});
