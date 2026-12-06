import { homedir } from 'node:os';

import * as vscode from 'vscode';

import { createNodeFileReader } from './adapters/node/NodeFileReader';
import { createNodeSessionSource } from './adapters/node/NodeSessionSource';
import { createVscodeChoicePrompt } from './adapters/vscode/VscodeChoicePrompt';
import { createVscodeLayoutGateway } from './adapters/vscode/VscodeLayoutGateway';
import { createVscodeManualTerminalNames } from './adapters/vscode/VscodeManualTerminalNames';
import { createVscodeProjectStore } from './adapters/vscode/VscodeProjectStore';
import {
  createVscodeSettingsStore,
  SETTINGS_SECTION,
} from './adapters/vscode/VscodeSettingsStore';
import { createVscodeTerminalGateway } from './adapters/vscode/VscodeTerminalGateway';
import { createVscodeWorkspaceGateway } from './adapters/vscode/VscodeWorkspaceGateway';
import { selectOsAdapters } from './composition/selectOsAdapters';
import { createGitMode } from './core/git/gitMode';
import { HOOK_SCRIPT_NAME } from './core/sessions/hookConfig';
import { startTerminalNaming } from './core/terminals/terminalNaming';
import type {
  ProjectMenuContext,
  SessionMenuContext,
} from './ui/panel/messages';
import { createPanelProvider, PANEL_VIEW_ID } from './ui/panel/PanelProvider';
import { createProjectActions } from './ui/panel/projectActions';
import {
  hooksInstalled,
  installClaudeHooks,
  syncHookScript,
} from './ui/sessions/installClaudeHooks';
import { createSessionMonitor } from './ui/sessions/sessionMonitor';
import { COMMANDS } from './ui/commands';
import { createStatusSummary } from './ui/statusSummary';
import {
  closeSessionTerminal,
  renameTerminalByPrompt,
} from './ui/terminalActions';

const VIEW_CONTAINER_ID = 'clutch';

export const activate = (context: vscode.ExtensionContext): void => {
  const os = selectOsAdapters();
  const settings = createVscodeSettingsStore();
  const files = createNodeFileReader();
  const workspace = createVscodeWorkspaceGateway();
  const terminals = createVscodeTerminalGateway();
  const manualTerminalNames = createVscodeManualTerminalNames(
    context.globalState,
  );

  const claudeSettings = vscode.Uri.file(`${homedir()}/.claude/settings.json`);
  const hookDeps = {
    claudeSettings,
    bundledHook: vscode.Uri.joinPath(
      context.extensionUri,
      'dist',
      HOOK_SCRIPT_NAME,
    ),
    storage: context.globalStorageUri,
    sessionStateDir: vscode.Uri.joinPath(context.globalStorageUri, 'sessions'),
  };
  const sessionSource = createNodeSessionSource(
    hookDeps.sessionStateDir.fsPath,
  );
  const summary = createStatusSummary(
    `workbench.view.extension.${VIEW_CONTAINER_ID}`,
  );
  const sessions = createSessionMonitor({
    source: sessionSource,
    terminals,
    onUpdate: (views) => {
      summary.update({ sessions: views.length });
      void panel.postSessions(views);
    },
  });

  const projects = createProjectActions({
    store: createVscodeProjectStore(context.globalState),
    settings,
    files,
    workspace,
    onChange: () => void panel.refresh(),
  });
  const panel = createPanelProvider({
    extensionUri: context.extensionUri,
    settings,
    files,
    projects,
    deck: {
      workspace,
      terminals,
      apps: os.apps,
      shell: os.shell,
      devices: {
        catalogs: os.devices,
        prompt: createVscodeChoicePrompt(),
        files,
        settings,
      },
    },
    servers: { scanner: os.scanner, processes: os.processes },
    mcp: { files, home: homedir(), cli: os.mcpStatus },
    env: { inventories: os.packages, files, home: homedir() },
    onCounts: summary.update,
    sessions: {
      current: sessions.current,
      showTerminal: terminals.show,
      showNextWaiting: sessions.showNextWaiting,
      hooksInstalled: () => hooksInstalled(claudeSettings),
      installHooks: () =>
        vscode.commands.executeCommand(COMMANDS.installClaudeHooks),
    },
  });

  const gitMode = createGitMode(createVscodeLayoutGateway(VIEW_CONTAINER_ID));

  const projectCommand =
    (action: (id: string) => Promise<void>) => (menu: ProjectMenuContext) =>
      action(menu.projectId);

  context.subscriptions.push(
    summary,
    terminals,
    startTerminalNaming({
      terminals,
      settings,
      manual: manualTerminalNames,
      workspace,
    }),
    sessions,
    vscode.commands.registerCommand(
      COMMANDS.nextWaitingSession,
      sessions.showNextWaiting,
    ),
    vscode.commands.registerCommand(COMMANDS.installClaudeHooks, async () => {
      const result = await installClaudeHooks(hookDeps);
      if (result === 'applied' || result === 'unchanged') {
        await panel.postSessions(sessions.current());
      }
    }),
    vscode.commands.registerCommand(
      COMMANDS.sessionClose,
      (menu: SessionMenuContext) =>
        closeSessionTerminal(terminals, menu.terminalId, menu.title),
    ),
    vscode.commands.registerCommand(COMMANDS.toggleGitMode, gitMode.toggle),
    vscode.commands.registerCommand(COMMANDS.renameTerminal, () =>
      renameTerminalByPrompt({ terminals, manual: manualTerminalNames }),
    ),
    vscode.window.registerWebviewViewProvider(PANEL_VIEW_ID, panel.provider),
    vscode.commands.registerCommand(COMMANDS.addProject, projects.add),
    vscode.commands.registerCommand(
      COMMANDS.projectRename,
      projectCommand(projects.rename),
    ),
    vscode.commands.registerCommand(
      COMMANDS.projectChangeCategory,
      projectCommand(projects.changeCategory),
    ),
    vscode.commands.registerCommand(
      COMMANDS.projectRelink,
      projectCommand(projects.relink),
    ),
    vscode.commands.registerCommand(
      COMMANDS.projectRemove,
      projectCommand(projects.remove),
    ),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(SETTINGS_SECTION)) void panel.refresh();
    }),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused) void panel.refresh();
    }),
  );

  // 익스텐션을 업데이트하면 설치된 hook도 새 스크립트로 실행되도록 사본 교체
  void (async () => {
    if (await hooksInstalled(claudeSettings)) await syncHookScript(hookDeps);
  })();
  void (async () => {
    await sessionSource.pruneStale();
    await sessions.refresh();
  })();
  void vscode.commands.executeCommand(
    `workbench.view.extension.${VIEW_CONTAINER_ID}`,
  );
};
