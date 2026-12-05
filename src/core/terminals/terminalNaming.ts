import type { ManualTerminalNames } from '../ports/ManualTerminalNames';
import type { SettingsStore } from '../ports/SettingsStore';
import type { Subscription, TerminalGateway } from '../ports/TerminalGateway';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';
import { NO_FOLDER_NAME } from '../deck/runDeckButton';
import { autoNameFor, parseNameRules } from './nameRules';

export interface TerminalNamingDeps {
  terminals: Pick<TerminalGateway, 'list' | 'onCommandStart' | 'rename'>;
  settings: SettingsStore;
  manual: ManualTerminalNames;
  workspace: Pick<WorkspaceGateway, 'currentFolder'>;
}

export const startTerminalNaming = (deps: TerminalNamingDeps): Subscription =>
  deps.terminals.onCommandStart((terminal, commandLine) => {
    if (terminal.namedByCreator || deps.manual.has(terminal.id)) return;
    const name = autoNameFor(
      commandLine,
      parseNameRules(deps.settings.read('terminalNames')),
      { folder: deps.workspace.currentFolder()?.name ?? NO_FOLDER_NAME },
    );
    if (name !== undefined && name !== terminal.name) {
      deps.terminals.rename(terminal.id, name);
    }
  });

export const renameManually = async (
  deps: Pick<TerminalNamingDeps, 'terminals' | 'manual'>,
  terminalId: string,
  name: string,
): Promise<void> => {
  await deps.manual.add(terminalId);
  deps.terminals.rename(terminalId, name, { reveal: true });
};
