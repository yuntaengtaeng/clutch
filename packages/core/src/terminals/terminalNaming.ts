import { NO_FOLDER_NAME } from '../deck/fillTemplate';
import type { ManualTerminalNames } from '../ports/ManualTerminalNames';
import type { SettingsStore } from '../ports/SettingsStore';
import type { Subscription, TerminalGateway } from '../ports/TerminalGateway';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';
import { autoNameFor, parseNameRules } from './nameRules';

export interface TerminalNamingDeps {
  terminals: Pick<
    TerminalGateway,
    'list' | 'onCommandStart' | 'onListChange' | 'rename'
  >;
  settings: SettingsStore;
  manual: ManualTerminalNames;
  workspace: Pick<WorkspaceGateway, 'currentFolder'>;
}

export const startTerminalNaming = (deps: TerminalNamingDeps): Subscription => {
  const naming = deps.terminals.onCommandStart((terminal, commandLine) => {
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
  // 터미널 ID는 프로세스 번호라 닫힌 터미널의 기록이 남으면 같은 번호의 새 터미널이 수동 이름으로 분류
  const retainLive = async () => {
    const live = await deps.terminals.list();
    await deps.manual.retain(live.map((terminal) => terminal.id));
  };
  const cleanup = deps.terminals.onListChange(() => void retainLive());
  return {
    dispose: () => {
      naming.dispose();
      cleanup.dispose();
    },
  };
};

export const renameManually = async (
  deps: Pick<TerminalNamingDeps, 'terminals' | 'manual'>,
  terminalId: string,
  name: string,
): Promise<void> => {
  await deps.manual.add(terminalId);
  deps.terminals.rename(terminalId, name, { reveal: true });
};
