import * as vscode from 'vscode';

import { parseDeck, type DeckButton } from '../../core/deck/deckButton';
import {
  deckAvailability,
  runDeckButton,
  type DeckDeps,
} from '../../core/deck/runDeckButton';
import { loadEnvironment, type EnvDeps } from '../../core/env/environment';
import {
  loadMcpRows,
  type McpDeps,
  type McpSource,
} from '../../core/mcp/mcpList';
import type { McpStatus } from '../../core/ports/McpStatusSource';
import { parseCategories } from '../../core/projects/project';
import {
  loadServerRows,
  parseIgnoredPorts,
  type ServerListDeps,
} from '../../core/servers/serverList';
import type { FileReader } from '../../core/ports/FileReader';
import type { SessionView } from '../../core/sessions/session';
import type { SettingsStore } from '../../core/ports/SettingsStore';
import type {
  EnvGroupCard,
  McpCard,
  FromWebview,
  PanelState,
  ServerCard,
  ToWebview,
} from './messages';
import type { ProjectActions } from './projectActions';

export const PANEL_VIEW_ID = 'clutch.panel';

export interface PanelDeps {
  extensionUri: vscode.Uri;
  settings: SettingsStore;
  files: FileReader;
  projects: ProjectActions;
  deck: DeckDeps;
  servers: ServerListDeps;
  mcp: McpDeps;
  env: EnvDeps;
  onCounts: (counts: { servers?: number; mcp?: number }) => void;
  sessions: {
    current: () => SessionView[];
    showTerminal: (terminalId: string) => void;
    showNextWaiting: () => void;
    hooksInstalled: () => Promise<boolean>;
    installHooks: () => Thenable<unknown>;
  };
}

const SERVER_POLL_MS = 5_000;

const MCP_SOURCE_LABELS: Record<McpSource, string> = {
  user: '유저',
  local: '로컬',
  project: '프로젝트',
  connector: '커넥터',
  plugin: '플러그인',
};

const MCP_STATUS_LABELS: Record<McpStatus, string> = {
  connected: '연결됨',
  needsAuth: '인증 필요',
  failed: '연결 실패',
};

const createNonce = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

const renderHtml = (
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
): string => {
  // 버전이 같으면 주소도 같아 웹뷰가 이전 빌드의 CSS를 재사용, 로드마다 다른 쿼리로 새로 읽기
  const asset = (name: string): vscode.Uri =>
    webview
      .asWebviewUri(vscode.Uri.joinPath(extensionUri, 'dist', 'webview', name))
      .with({ query: `v=${Date.now()}` });
  const nonce = createNonce();
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; font-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${asset('panel.css').toString()}">
</head>
<body data-vscode-context='{"preventDefaultContextMenuItems": true}'>
  <div id="root"></div>
  <script nonce="${nonce}" src="${asset('panel.js').toString()}"></script>
</body>
</html>`;
};

export const createPanelProvider = (deps: PanelDeps) => {
  let view: vscode.WebviewView | undefined;

  const readDeck = (): DeckButton[] => parseDeck(deps.settings.read('deck'));

  const buildState = async (): Promise<PanelState> => {
    const projects = deps.projects.load();
    const [missing, mcp] = await Promise.all([
      Promise.all(
        projects.map(
          async (project) => !(await deps.files.exists(project.path)),
        ),
      ),
      loadMcpRows(deps.mcp, deps.deck.workspace.currentFolder()?.path),
    ]);
    deps.onCounts({ mcp: mcp.length });
    return {
      categories: parseCategories(deps.settings.read('categories')),
      projects: projects.map((project, index) => ({
        id: project.id,
        name: project.name,
        category: project.category,
        isOpen: deps.deck.workspace.isOpen(project.path),
        missing: missing[index] ?? false,
      })),
      deck: readDeck().map((button, index) => {
        const availability = deckAvailability(button, deps.deck.devices);
        return {
          index,
          label: button.label,
          hint: button.hint,
          icon: button.icon,
          disabledReason: availability.enabled
            ? undefined
            : availability.reason,
        };
      }),
    };
  };

  const refresh = async (): Promise<void> => {
    if (view === undefined) return;
    await view.webview.postMessage({
      type: 'state',
      state: await buildState(),
    } satisfies ToWebview);
  };

  const post = async (message: ToWebview): Promise<void> => {
    await view?.webview.postMessage(message);
  };

  const postSessions = async (sessions: SessionView[]): Promise<void> => {
    await post({
      type: 'sessions',
      hooksInstalled: await deps.sessions.hooksInstalled(),
      sessions: sessions.map(({ terminalId, status, title, folder }) => ({
        terminalId,
        status,
        title,
        folder,
      })),
    });
  };

  const refreshServers = async (): Promise<void> => {
    try {
      const rows = await loadServerRows(
        deps.servers,
        deps.projects.load(),
        parseIgnoredPorts(deps.settings.read('ports.ignore')),
      );
      const servers = rows.map((row): ServerCard => ({
        port: row.port,
        pid: row.pid,
        title: row.projectName ?? row.processName,
        detail: `${row.processName} · PID ${row.pid}`,
      }));
      deps.onCounts({ servers: servers.length });
      await post({ type: 'servers', servers, failed: false });
    } catch {
      await post({ type: 'servers', servers: [], failed: true });
    }
  };

  let pollTimer: ReturnType<typeof setInterval> | undefined;
  const stopPolling = (): void => {
    clearInterval(pollTimer);
    pollTimer = undefined;
  };
  const startPolling = (): void => {
    stopPolling();
    void refreshServers();
    pollTimer = setInterval(() => void refreshServers(), SERVER_POLL_MS);
  };

  const killServer = async (server: ServerCard): Promise<void> => {
    const KILL = '종료';
    const answer = await vscode.window.showWarningMessage(
      `${server.title} (포트 ${server.port}, PID ${server.pid}) 프로세스를 종료할까요?`,
      { modal: true },
      KILL,
    );
    if (answer !== KILL) return;
    await deps.servers.processes.kill(server.pid);
    await refreshServers();
  };

  // 설치 도구 목록은 몇 초 걸려 창마다 한 번 읽고 새로고침 버튼으로만 다시 읽기
  let mcp: Promise<McpCard[]> | undefined;
  const loadMcpCards = async (): Promise<McpCard[]> => {
    const rows = await loadMcpRows(
      deps.mcp,
      deps.deck.workspace.currentFolder()?.path,
    );
    deps.onCounts({ mcp: rows.length });
    return rows.map(({ name, source, file, status }) => ({
      name,
      sourceLabel: source && MCP_SOURCE_LABELS[source],
      status,
      statusLabel: status && MCP_STATUS_LABELS[status],
      file,
    }));
  };
  // claude mcp list가 서버마다 접속해 보느라 수 초 걸려 환경 목록과 같은 방식으로 캐시
  const postMcp = async (reload: boolean): Promise<void> => {
    if (reload || mcp === undefined) {
      mcp = loadMcpCards();
      await post({ type: 'mcp', servers: undefined });
    }
    await post({ type: 'mcp', servers: await mcp });
  };

  let environment: Promise<EnvGroupCard[]> | undefined;
  const postEnvironment = async (reload: boolean): Promise<void> => {
    if (reload || environment === undefined) {
      environment = loadEnvironment(deps.env);
      await post({ type: 'environment', groups: undefined });
    }
    await post({ type: 'environment', groups: await environment });
  };

  const runDeck = async (index: number): Promise<void> => {
    const button = readDeck()[index];
    if (button === undefined) return;
    await runDeckButton(button, deps.deck);
  };

  const handleMessage = async (message: FromWebview): Promise<void> => {
    switch (message.type) {
      case 'ready':
        startPolling();
        await postSessions(deps.sessions.current());
        await refresh();
        await Promise.all([postMcp(false), postEnvironment(false)]);
        return;
      case 'addProject':
        return deps.projects.add();
      case 'openProject':
        return deps.projects.open(message.id, message.newWindow);
      case 'runDeck':
        return runDeck(message.index);
      case 'openServer':
        return deps.deck.workspace.openExternal(
          `http://localhost:${message.port}`,
        );
      case 'killServer':
        return killServer(message.server);
      case 'showTerminal':
        return deps.sessions.showTerminal(message.terminalId);
      case 'nextWaitingSession':
        return deps.sessions.showNextWaiting();
      case 'installHooks':
        await deps.sessions.installHooks();
        return;
      case 'openFile':
        return deps.deck.workspace.openFile(message.path);
      case 'refreshEnvironment':
        return postEnvironment(true);
      case 'refreshMcp':
        return postMcp(true);
    }
  };

  const provider: vscode.WebviewViewProvider = {
    resolveWebviewView: (webviewView) => {
      view = webviewView;
      webviewView.webview.options = {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.joinPath(deps.extensionUri, 'dist', 'webview'),
        ],
      };
      webviewView.webview.html = renderHtml(
        webviewView.webview,
        deps.extensionUri,
      );
      webviewView.webview.onDidReceiveMessage(async (message: FromWebview) => {
        try {
          await handleMessage(message);
        } catch (error) {
          void vscode.window.showErrorMessage(
            error instanceof Error ? error.message : String(error),
          );
        }
      });
      webviewView.onDidChangeVisibility(() => {
        if (!webviewView.visible) {
          stopPolling();
          return;
        }
        startPolling();
        void refresh();
      });
      webviewView.onDidDispose(() => {
        stopPolling();
        view = undefined;
      });
    },
  };

  return { provider, refresh, postSessions };
};
