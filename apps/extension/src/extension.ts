import { homedir } from 'node:os';
import path from 'node:path';

import * as vscode from 'vscode';

import { isProcessAlive } from './adapters/node/isProcessAlive';
import { runCommand } from './adapters/node/runCommand';
import { createNodeFileReader } from './adapters/node/NodeFileReader';
import { createNodeSessionSource } from './adapters/node/NodeSessionSource';
import { createNodeShiftSource } from './adapters/node/NodeShiftSource';
import { createGitDiff } from './adapters/node/gitDiff';
import { shiftRootOf } from './adapters/node/shiftFiles';
import {
  createDecisionFile,
  decisionFileOf,
  reverseDirOf,
} from './adapters/node/decisionFile';
import { createReverseCacheFile } from './adapters/node/reverseCacheFile';
import { createReverseGit } from './adapters/node/reverseGit';
import { createGearFiles } from './adapters/node/gearFiles';
import { createGearRunner } from './adapters/node/gearRunner';
import { createVscodeChoicePrompt } from './adapters/vscode/VscodeChoicePrompt';
import { createVscodeLayoutGateway } from './adapters/vscode/VscodeLayoutGateway';
import { createVscodeManualTerminalNames } from './adapters/vscode/VscodeManualTerminalNames';
import { createVscodeProjectDeckStore } from './adapters/vscode/VscodeProjectDeckStore';
import { createVscodeProjectStore } from './adapters/vscode/VscodeProjectStore';
import {
  createVscodeSettingsStore,
  SETTINGS_SECTION,
} from './adapters/vscode/VscodeSettingsStore';
import { createVscodeTerminalGateway } from './adapters/vscode/VscodeTerminalGateway';
import { createVscodeWorkspaceGateway } from './adapters/vscode/VscodeWorkspaceGateway';
import { selectOsAdapters } from './composition/selectOsAdapters';
import { createDeckStores } from '@clutch/core/deck/deckStores';
import { loadDeckContext } from '@clutch/core/deck/runDeckButton';
import { createGitMode } from '@clutch/core/git/gitMode';
import { MCP_SCRIPT_NAME } from '@clutch/core/claude/claudeLink';
import { isPullRequest } from '@clutch/core/reverse/lineHistory';
import { isRegistered } from '@clutch/core/projects/project';
import { HOOK_SCRIPT_NAME } from '@clutch/core/sessions/hookConfig';
import { startTerminalNaming } from '@clutch/core/terminals/terminalNaming';
import type {
  DeckMenuContext,
  ProjectMenuContext,
  SessionMenuContext,
} from '@clutch/protocol';
import { createClaudeLink } from './ui/claude/claudeLink';
import { createDeckSetupPage } from './ui/panel/deckSetupPage';
import { createPanelProvider } from './ui/panel/PanelProvider';
import { createProjectActions } from './ui/panel/projectActions';
import { createClaudeLinkSection } from './ui/panel/sections/claudeLink';
import { createGearSection } from './ui/panel/sections/gear';
import { createEnvironmentSection } from './ui/panel/sections/environment';
import { createMcpSection } from './ui/panel/sections/mcp';
import { createOpenFileSection } from './ui/panel/sections/openFile';
import { createProjectsDeckSection } from './ui/panel/sections/projectsDeck';
import { createServersSection } from './ui/panel/sections/servers';
import { createSessionsSection } from './ui/panel/sections/sessions';
import {
  createSettingsSection,
  readPanelSettings,
} from './ui/panel/sections/settings';
import {
  hooksInstalled,
  installClaudeHooks,
  syncHookScript,
} from './ui/sessions/installClaudeHooks';
import { createSessionMonitor } from './ui/sessions/sessionMonitor';
import { createShiftTabs } from './ui/shift/shiftTabs';
import { createReverse } from './ui/reverse/reverse';
import { createGear } from './ui/gear/gear';
import { locationAt, resolveWorkspaceFile } from './ui/gear/editorLocation';
import { createTaskTerminals } from './ui/gear/taskTerminals';
import { COMMANDS } from './ui/commands';
import { createStatusSummary } from './ui/statusSummary';
import { PANEL_VIEW_ID, SHOW_CLUTCH_PANEL } from './ui/viewIds';
import {
  closeSessionTerminal,
  renameTerminalByPrompt,
} from './ui/terminalActions';

const DECK_SETUP_DONE_KEY = 'clutch.deckSetupDone';

export const activate = (context: vscode.ExtensionContext): void => {
  const os = selectOsAdapters();
  const settings = createVscodeSettingsStore();
  const files = createNodeFileReader();
  const workspace = createVscodeWorkspaceGateway();
  const terminals = createVscodeTerminalGateway();
  const manualTerminalNames = createVscodeManualTerminalNames(
    context.workspaceState,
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
  const claudeLink = createClaudeLink({
    ...hookDeps,
    claudeJson: vscode.Uri.file(`${homedir()}/.claude.json`),
    bundledMcp: vscode.Uri.joinPath(
      context.extensionUri,
      'dist',
      MCP_SCRIPT_NAME,
    ),
    runClaude: (args) => {
      const [file, ...prefix] = os.claude;
      return runCommand(file, [...prefix, ...args], { timeoutMs: 30_000 });
    },
  });
  const sessionSource = createNodeSessionSource(
    hookDeps.sessionStateDir.fsPath,
  );
  const shiftSource = createNodeShiftSource(
    shiftRootOf(hookDeps.sessionStateDir.fsPath),
  );
  const summary = createStatusSummary(SHOW_CLUTCH_PANEL);
  const sessions = createSessionMonitor({
    source: sessionSource,
    terminals,
    files,
    isAlive: isProcessAlive,
    claudeDepth: os.claudeDepth,
    notifyWaiting: () => readPanelSettings(settings).notifyWaiting,
    hasShift: shiftSource.has,
    onUpdate: (views) => {
      summary.update({ sessions: views.length });
      void sessionsSection.postSessions();
    },
  });

  const decisions = createDecisionFile(
    decisionFileOf(hookDeps.sessionStateDir.fsPath),
  );
  const reverseDir = reverseDirOf(hookDeps.sessionStateDir.fsPath);
  const gearDir = vscode.Uri.joinPath(context.globalStorageUri, 'gear').fsPath;
  const gear = createGear({
    store: createGearFiles(gearDir),
    runner: createGearRunner(os.claude, gearDir, os.processes.kill),
    settings,
    decisions,
    reverseSummaries: createReverseCacheFile(
      path.join(reverseDir, 'summaries.json'),
      (value): value is string => typeof value === 'string',
    ),
    shift: shiftSource,
    files,
    sessions: sessions.current,
    // 커넥터까지 담긴 CLI 목록만 사용, 설정 파일만으로는 커넥터가 차단에서 빠지기 때문
    mcpServers: async () =>
      (await os.mcpStatus.list(undefined).catch(() => undefined))?.map(
        (server) => server.name,
      ),
    resolveFile: resolveWorkspaceFile,
    onChange: () => void gearSection.postGear(),
    onDecisionsChange: () => reverse.refreshLenses(),
  });
  const taskTerminals = createTaskTerminals({ shell: os.shell });

  const shiftTabs = createShiftTabs({
    extensionUri: context.extensionUri,
    source: shiftSource,
    git: createGitDiff(),
    files,
    linked: sessions.current,
    showTerminal: sessions.show,
    gearEnabled: gear.enabled,
    compare: gear.compare,
  });

  const reverse = createReverse({
    source: createReverseGit(
      createReverseCacheFile(path.join(reverseDir, 'prs.json'), isPullRequest),
    ),
    decisions,
    files,
    settings,
    summarize: gear.summarizeReverse,
    knownDecisions: gear.decisions,
    gearEnabled: gear.enabled,
    onDecisionsChange: () => void gear.loadDecisions(),
    onAsked: gear.noteReverse,
  });

  const projects = createProjectActions({
    store: createVscodeProjectStore(context.globalState),
    settings,
    files,
    workspace,
    onChange: () => {
      void projectsDeck.refresh();
      void sessionsSection.postSessions();
    },
  });
  const panel = createPanelProvider(context.extensionUri);
  const deck = {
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
  };
  const loadContext = () => loadDeckContext({ workspace, files });
  const refreshDecks = () => {
    void projectsDeck.refresh();
    void setupPage.refresh();
  };
  const projectDecks = createVscodeProjectDeckStore(context.globalState);
  const stores = createDeckStores({ settings, projectDecks, workspace });
  const projectsDeck = createProjectsDeckSection({
    post: panel.post,
    settings,
    files,
    projects,
    deck,
    loadContext,
    stores,
    gitModeActive: () => gitMode.isActive(),
  });
  const setupPage = createDeckSetupPage({
    extensionUri: context.extensionUri,
    stores,
    loadContext,
    settings,
    firstRunDone: {
      read: () => context.globalState.get(DECK_SETUP_DONE_KEY, false),
      mark: () => context.globalState.update(DECK_SETUP_DONE_KEY, true),
    },
    showPanel: () => vscode.commands.executeCommand(SHOW_CLUTCH_PANEL),
  });
  const sessionsSection = createSessionsSection({
    post: panel.post,
    current: sessions.current,
    others: () =>
      sessions
        .others()
        .filter((session) => isRegistered(projects.load(), session.root)),
    showTerminal: sessions.show,
    openFolder: (path) =>
      vscode.commands.executeCommand(
        'vscode.openFolder',
        vscode.Uri.file(path),
        { forceNewWindow: true },
      ),
    showNextWaiting: sessions.showNextWaiting,
    openShift: shiftTabs.open,
    hooksInstalled: () => hooksInstalled(claudeSettings),
    installHooks: () =>
      vscode.commands.executeCommand(COMMANDS.installClaudeHooks),
  });
  const claudeLinkSection = createClaudeLinkSection({
    post: panel.post,
    link: claudeLink,
    onChange: () => sessionsSection.hooksChanged(),
  });
  const gearSection = createGearSection({
    post: panel.post,
    gear,
    openShift: shiftTabs.open,
    openTask: taskTerminals.open,
    openReverse: (uri, line, symbol) =>
      vscode.commands.executeCommand(COMMANDS.reverseAsk, uri, line, symbol),
    showPanel: () => vscode.commands.executeCommand(SHOW_CLUTCH_PANEL),
    panelVisible: panel.visible,
  });
  const settingsSection = createSettingsSection({
    post: panel.post,
    settings,
  });
  panel.register([
    projectsDeck,
    settingsSection,
    claudeLinkSection,
    gearSection,
    sessionsSection,
    createServersSection({
      post: panel.post,
      settings,
      servers: { scanner: os.scanner, processes: os.processes },
      projects: projects.load,
      workspace,
      onCount: (servers) => summary.update({ servers }),
    }),
    createMcpSection({
      post: panel.post,
      mcp: { files, home: homedir(), cli: os.mcpStatus },
      workspace,
      onCount: (mcp) => summary.update({ mcp }),
    }),
    createEnvironmentSection({
      post: panel.post,
      env: { inventories: os.packages, files, home: homedir() },
    }),
    createOpenFileSection(workspace),
  ]);

  const gitMode = createGitMode(
    createVscodeLayoutGateway(SHOW_CLUTCH_PANEL),
    () => void projectsDeck.refresh(),
  );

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
    shiftTabs,
    gear,
    taskTerminals,
    ...reverse.disposables,
    shiftSource.onChange(() => {
      void sessions.refresh();
      shiftTabs.refreshAll();
      void gear.checkPlans();
      void gear.loadDecisions();
    }),
    vscode.commands.registerCommand(COMMANDS.shiftOpen, (sessionId?: string) =>
      sessionId === undefined
        ? shiftTabs.pickAndOpen()
        : shiftTabs.open(sessionId),
    ),
    vscode.commands.registerCommand(
      COMMANDS.nextWaitingSession,
      sessions.showNextWaiting,
    ),
    vscode.commands.registerCommand(COMMANDS.installClaudeHooks, async () => {
      await installClaudeHooks(hookDeps);
      await sessionsSection.hooksChanged();
      await claudeLinkSection.postLink();
    }),
    vscode.commands.registerCommand(
      COMMANDS.sessionClose,
      (menu: SessionMenuContext) =>
        closeSessionTerminal(terminals, menu.terminalId, menu.title),
    ),
    vscode.commands.registerCommand(COMMANDS.toggleGitMode, gitMode.toggle),
    // hover와 리버스 기록 없음의 링크, 문서 주소와 줄(0부터)
    vscode.commands.registerCommand(
      COMMANDS.gearRecordAt,
      async (target: string, line: number, symbol?: string) => {
        if (!gear.enabled()) return;
        const document = await vscode.workspace.openTextDocument(
          vscode.Uri.parse(target),
        );
        gear.pinLocation(
          locationAt(document, new vscode.Position(line, 0), symbol),
        );
        await gearSection.openChat();
      },
    ),
    vscode.commands.registerCommand(
      COMMANDS.deckRemove,
      (menu: DeckMenuContext) => projectsDeck.removeButton(menu),
    ),
    vscode.commands.registerCommand(COMMANDS.deckSetup, () =>
      setupPage.open({ firstRun: false }),
    ),
    vscode.workspace.onDidGrantWorkspaceTrust(
      () => void projectsDeck.refresh(),
    ),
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
    // 사이드바와 세팅 탭이 서로의 덱 변경을 반영
    projectDecks.onDidChange(refreshDecks),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (!event.affectsConfiguration(SETTINGS_SECTION)) return;
      refreshDecks();
      reverse.refreshLenses();
      void settingsSection.postSettings();
      void gearSection.postGear();
      shiftTabs.refreshAll();
    }),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused) void projectsDeck.refresh();
    }),
  );

  // 익스텐션을 업데이트하면 설치된 hook도 새 스크립트로 실행되도록 사본 교체
  void (async () => {
    if (await hooksInstalled(claudeSettings)) await syncHookScript(hookDeps);
  })();
  void claudeLink.syncIfRegistered();
  setupPage.openIfFirstRun();
  void sessionSource.pruneStale();
  void sessions.refresh();
  void gear.load();
  void gear.checkPlans();
  void vscode.commands.executeCommand(SHOW_CLUTCH_PANEL);
};
