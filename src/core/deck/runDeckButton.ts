import {
  bootDevice,
  chooseDeviceRun,
  type DeviceDeps,
} from '../devices/runDevice';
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
  devices: DeviceDeps;
}

export type DeckAvailability =
  { enabled: true } | { enabled: false; reason: string };

const NO_FOLDER_NAME = '폴더 없음';
const MAC_ONLY = 'macOS에서만 가능';

export const deckAvailability = (
  button: DeckButton,
  devices: Pick<DeviceDeps, 'catalogs'>,
): DeckAvailability =>
  button.type === 'device' && devices.catalogs[button.platform] === undefined
    ? { enabled: false, reason: MAC_ONLY }
    : { enabled: true };

const openTerminal = async (
  deps: DeckDeps,
  options: { name: string | undefined; cwd: string | undefined; run: string },
): Promise<void> => {
  const shell = await deps.shell.resolve();
  if (shell.kind === 'blocked') throw new Error(shell.guide);
  deps.terminals.open({
    ...options,
    shellPath: shell.kind === 'custom' ? shell.shellPath : undefined,
  });
};

export const runDeckButton = async (
  button: DeckButton,
  deps: DeckDeps,
): Promise<void> => {
  const folder = deps.workspace.currentFolder();
  switch (button.type) {
    case 'terminal':
      return openTerminal(deps, {
        name:
          button.terminalName === undefined
            ? undefined
            : fillTemplate(button.terminalName, {
                folder: folder?.name ?? NO_FOLDER_NAME,
              }),
        cwd: folder?.path,
        run: button.run,
      });
    case 'command':
      await deps.workspace.executeCommand(button.command, button.args);
      return;
    case 'openFile':
      await deps.workspace.openFile(button.path);
      return;
    case 'openApp':
      await deps.apps.openApp(button.app);
      return;
    case 'device': {
      if (folder === undefined) throw new Error('먼저 프로젝트 폴더를 열기');
      const run = await chooseDeviceRun(button.platform, folder, deps.devices);
      if (run === undefined) return;
      await bootDevice(button.platform, run.device, deps.devices);
      return openTerminal(deps, {
        name: `${button.platform} · ${run.device}`,
        cwd: folder.path,
        run: run.command,
      });
    }
  }
};
