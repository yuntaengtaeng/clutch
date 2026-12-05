import type { AppLauncher } from '../ports/AppLauncher';
import type { TerminalGateway } from '../ports/TerminalGateway';
import type { TerminalShell } from '../ports/TerminalShell';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';
import type { DeckButton } from './deckButton';
import { fillTemplate } from './fillTemplate';

export interface DeckDeps {
  workspace: WorkspaceGateway;
  terminals: Pick<TerminalGateway, 'open'>;
  shell: TerminalShell;
  apps: AppLauncher;
}

export type DeckAvailability =
  { enabled: true } | { enabled: false; reason: string };

const NO_FOLDER_NAME = '폴더 없음';
const DEVICE_NOT_SUPPORTED = '기기 선택 실행은 아직 지원하지 않음';

export const deckAvailability = (button: DeckButton): DeckAvailability =>
  button.type === 'device'
    ? { enabled: false, reason: DEVICE_NOT_SUPPORTED }
    : { enabled: true };

export const runDeckButton = async (
  button: DeckButton,
  deps: DeckDeps,
): Promise<void> => {
  const folder = deps.workspace.currentFolder();
  switch (button.type) {
    case 'terminal': {
      const shell = await deps.shell.resolve();
      if (shell.kind === 'blocked') throw new Error(shell.guide);
      deps.terminals.open({
        name:
          button.terminalName === undefined
            ? undefined
            : fillTemplate(button.terminalName, {
                folder: folder?.name ?? NO_FOLDER_NAME,
              }),
        cwd: folder?.path,
        run: button.run,
        shellPath: shell.kind === 'custom' ? shell.shellPath : undefined,
      });
      return;
    }
    case 'command':
      await deps.workspace.executeCommand(button.command, button.args);
      return;
    case 'openFile':
      await deps.workspace.openFile(button.path);
      return;
    case 'openApp':
      await deps.apps.openApp(button.app);
      return;
    case 'device':
      throw new Error(DEVICE_NOT_SUPPORTED);
  }
};
