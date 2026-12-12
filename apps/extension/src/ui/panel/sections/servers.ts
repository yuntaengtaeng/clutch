import * as vscode from 'vscode';

import type { WorkspaceGateway } from '@clutch/core/ports/WorkspaceGateway';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { Project } from '@clutch/core/projects/project';
import {
  loadServerRows,
  parseIgnoredPorts,
  type ServerListDeps,
} from '@clutch/core/servers/serverList';
import type { ServerCard } from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';

export interface ServersSectionDeps {
  post: PostMessage;
  settings: SettingsStore;
  servers: ServerListDeps;
  projects: () => Project[];
  workspace: Pick<WorkspaceGateway, 'openExternal'>;
  onCount: (count: number) => void;
}

const SERVER_POLL_MS = 5_000;

/** 로컬 서버 목록, 패널이 보이는 동안만 주기적으로 다시 읽기 */
export const createServersSection = (deps: ServersSectionDeps) => {
  const refresh = async (): Promise<void> => {
    try {
      const rows = await loadServerRows(
        deps.servers,
        deps.projects(),
        parseIgnoredPorts(deps.settings.read('ports.ignore')),
      );
      const servers = rows.map((row): ServerCard => ({
        port: row.port,
        pid: row.pid,
        title: row.projectName ?? row.processName,
        detail: `${row.processName} · PID ${row.pid}`,
      }));
      deps.onCount(servers.length);
      await deps.post({ type: 'servers', servers, failed: false });
    } catch {
      await deps.post({ type: 'servers', servers: [], failed: true });
    }
  };

  let pollTimer: ReturnType<typeof setInterval> | undefined;
  const stopPolling = (): void => {
    clearInterval(pollTimer);
    pollTimer = undefined;
  };
  const startPolling = (): void => {
    stopPolling();
    void refresh();
    pollTimer = setInterval(() => void refresh(), SERVER_POLL_MS);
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
    await refresh();
  };

  return {
    handlers: {
      openServer: ({ port }) =>
        deps.workspace.openExternal(`http://localhost:${port}`),
      killServer: ({ server }) => killServer(server),
    },
    onReady: async () => startPolling(),
    onVisibilityChange: (visible) => (visible ? startPolling() : stopPolling()),
    dispose: stopPolling,
  } satisfies PanelSection;
};
