import * as vscode from 'vscode';

import type { SessionSource } from '@clutch/core/ports/SessionSource';
import type {
  Subscription,
  TerminalGateway,
} from '@clutch/core/ports/TerminalGateway';
import {
  linkSessions,
  updateSeen,
  type SessionView,
} from '@clutch/core/sessions/session';
import { COMMANDS } from '../commands';

export interface MonitoredSession extends SessionView {
  /** 입력 대기 중 사용자가 그 터미널을 아직 안 본 상태 여부 */
  needsAnswer: boolean;
}

export interface SessionMonitorDeps {
  source: SessionSource;
  terminals: TerminalGateway;
  onUpdate: (sessions: MonitoredSession[]) => void;
}

const MOVE = '이동';

/** 세션 목록 갱신, 입력 대기로 바뀐 세션 알림, 상태바의 답변 필요 표시 */
export const createSessionMonitor = (deps: SessionMonitorDeps) => {
  let sessions: SessionView[] = [];
  let seen = new Set<string>();
  let nextWaitingIndex = 0;
  const statusBar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
  );
  statusBar.command = COMMANDS.nextWaitingSession;
  statusBar.backgroundColor = new vscode.ThemeColor(
    'statusBarItem.warningBackground',
  );

  /** 창이 포커스된 상태의 활성 터미널, 다른 앱을 보는 중이면 undefined */
  const viewedTerminal = (): string | undefined =>
    vscode.window.state.focused ? deps.terminals.activeId() : undefined;

  const current = (): MonitoredSession[] =>
    sessions.map((session) => ({
      ...session,
      needsAnswer: session.status === 'waiting' && !seen.has(session.sessionId),
    }));

  const publish = (): void => {
    const count = current().filter((session) => session.needsAnswer).length;
    statusBar.text = `$(bell) Claude 답변 필요 ${count}`;
    if (count > 0) statusBar.show();
    else statusBar.hide();
    deps.onUpdate(current());
  };

  /** 그 터미널을 보여 주고 답변 필요 표시에서 제외 */
  const show = (terminalId: string): void => {
    deps.terminals.show(terminalId);
    seen = updateSeen(seen, sessions, terminalId);
    publish();
  };

  const notify = async (session: SessionView): Promise<void> => {
    const answer = await vscode.window.showInformationMessage(
      `${session.title}: 답변 필요`,
      MOVE,
    );
    if (answer === MOVE) show(session.terminalId);
  };

  const refresh = async (): Promise<void> => {
    const [records, terminals] = await Promise.all([
      deps.source.list(),
      deps.terminals.list(),
    ]);
    const previous = new Map(sessions.map((item) => [item.sessionId, item]));
    sessions = linkSessions(records, terminals);
    seen = updateSeen(seen, sessions, viewedTerminal());
    for (const session of sessions) {
      const becameWaiting =
        session.status === 'waiting' &&
        previous.get(session.sessionId)?.status !== 'waiting';
      if (becameWaiting && !seen.has(session.sessionId)) void notify(session);
    }
    publish();
  };

  const showNextWaiting = (): void => {
    const list = sessions.filter((session) => session.status === 'waiting');
    if (list.length === 0) return;
    const session = list[nextWaitingIndex % list.length]!;
    nextWaitingIndex += 1;
    show(session.terminalId);
  };

  const onViewChange = (): void => {
    const before = seen.size;
    seen = updateSeen(seen, sessions, viewedTerminal());
    if (seen.size !== before) publish();
  };

  const subscriptions: Subscription[] = [
    deps.source.onChange(() => void refresh()),
    deps.terminals.onListChange(() => void refresh()),
    deps.terminals.onActiveChange(onViewChange),
    vscode.window.onDidChangeWindowState(onViewChange),
  ];

  return {
    refresh,
    show,
    showNextWaiting,
    current,
    dispose: (): void => {
      statusBar.dispose();
      for (const subscription of subscriptions) subscription.dispose();
    },
  };
};

export type SessionMonitor = ReturnType<typeof createSessionMonitor>;
