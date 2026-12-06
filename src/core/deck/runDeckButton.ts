import { chooseDeviceRun, type DeviceDeps } from '../devices/runDevice';
import type { AppLauncher } from '../ports/AppLauncher';
import type { FileReader } from '../ports/FileReader';
import type { TerminalGateway } from '../ports/TerminalGateway';
import type { TerminalShell } from '../ports/TerminalShell';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';
import type { DeckButton } from './deckButton';
import { fillTemplate, NO_FOLDER_NAME } from './fillTemplate';
import {
  packageManager,
  parsePackageScripts,
  scriptRunCommand,
} from './packageScripts';

export interface DeckDeps {
  workspace: WorkspaceGateway;
  terminals: Pick<TerminalGateway, 'open'>;
  shell: TerminalShell;
  apps: AppLauncher;
  devices: DeviceDeps;
}

export type DeckAvailability =
  { enabled: true } | { enabled: false; reason: string };

/** 스크립트 버튼을 쓸 수 있는지 판단할 열린 폴더 정보 */
export interface DeckContext {
  /** 열린 폴더 package.json의 scripts, 폴더가 없으면 undefined */
  scripts: Record<string, string> | undefined;
  /** lockfile로 고른 패키지 매니저, 폴더가 없으면 npm */
  manager: string;
  trusted: boolean;
}

const MAC_ONLY = 'macOS에서만 가능';
const NO_FOLDER_GUIDE = '먼저 프로젝트 폴더를 열기';
const UNTRUSTED = '신뢰하지 않은 작업 영역에서는 스크립트를 실행하지 않음';

/** 스크립트 버튼을 고르거나 실행할 수 없는 이유 */
export type ScriptBlock = 'noFolder' | 'untrusted';

export const scriptBlock = (context: DeckContext): ScriptBlock | undefined => {
  if (context.scripts === undefined) return 'noFolder';
  if (!context.trusted) return 'untrusted';
  return undefined;
};

const SCRIPT_BLOCK_REASON: Record<ScriptBlock, string> = {
  noFolder: NO_FOLDER_GUIDE,
  untrusted: UNTRUSTED,
};

export const loadDeckContext = async (deps: {
  workspace: Pick<WorkspaceGateway, 'currentFolder' | 'isTrusted'>;
  files: Pick<FileReader, 'readText' | 'exists'>;
}): Promise<DeckContext> => {
  const folder = deps.workspace.currentFolder();
  const trusted = deps.workspace.isTrusted();
  if (folder === undefined)
    return { scripts: undefined, manager: 'npm', trusted };
  const [packageJson, manager] = await Promise.all([
    deps.files.readText(`${folder.path}/package.json`),
    packageManager(folder.path, deps.files),
  ]);
  return { scripts: parsePackageScripts(packageJson), manager, trusted };
};

export const deckAvailability = (
  button: DeckButton,
  devices: Pick<DeviceDeps, 'catalogs'>,
  context: DeckContext,
): DeckAvailability => {
  if (
    button.type === 'device' &&
    devices.catalogs[button.platform] === undefined
  ) {
    return { enabled: false, reason: MAC_ONLY };
  }
  if (button.type === 'script') {
    const block = scriptBlock(context);
    if (block !== undefined) {
      return { enabled: false, reason: SCRIPT_BLOCK_REASON[block] };
    }
    if (context.scripts?.[button.script] === undefined) {
      return {
        enabled: false,
        reason: `이 프로젝트 package.json에 ${button.script} 스크립트 없음`,
      };
    }
  }
  return { enabled: true };
};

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
    case 'script': {
      if (folder === undefined) throw new Error(NO_FOLDER_GUIDE);
      const context = await loadDeckContext({
        workspace: deps.workspace,
        files: deps.devices.files,
      });
      const availability = deckAvailability(button, deps.devices, context);
      if (!availability.enabled) throw new Error(availability.reason);
      return openTerminal(deps, {
        name: button.script,
        cwd: folder.path,
        run: scriptRunCommand(context.manager, button.script),
      });
    }
    case 'device': {
      if (folder === undefined) throw new Error(NO_FOLDER_GUIDE);
      const run = await chooseDeviceRun(button.platform, folder, deps.devices);
      if (run === undefined) return;
      await run.boot();
      return openTerminal(deps, {
        name: `${button.platform} · ${run.device}`,
        cwd: folder.path,
        run: run.command,
      });
    }
  }
};
