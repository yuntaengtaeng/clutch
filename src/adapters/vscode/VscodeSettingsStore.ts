import * as vscode from 'vscode';

import type { SettingsStore } from '../../core/ports/SettingsStore';

export const SETTINGS_SECTION = 'clutch';

export const createVscodeSettingsStore = (): SettingsStore => ({
  read: (key) => vscode.workspace.getConfiguration(SETTINGS_SECTION).get(key),
});
