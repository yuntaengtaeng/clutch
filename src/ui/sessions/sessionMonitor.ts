import * as vscode from 'vscode';

import type { SessionSource } from '../../core/ports/SessionSource';
import type {
  Subscription,
  TerminalGateway,
} from '../../core/ports/TerminalGateway';
import { linkSessions, type SessionView } from '../../core/sessions/session';
import { COMMANDS } from '../commands';

export interface SessionMonitorDeps {
  source: SessionSource;
  terminals: TerminalGateway;
  onUpdate: (sessions: SessionView[]) => void;
}

const MOVE = '이동';

/** 세션 목록 갱신, 입력 대기로 바뀐 세션 알림, 상태바의 답변 필요 표시 */
export const createSessionMonitor = (deps: SessionMonitorDeps) => {
  let sessions: SessionView[] = [];
  let nextWaitingIndex = 0;
  const statusBar = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
  );
  statusBar.command = COMMANDS.nextWaitingSession;
  statusBar.backgroundColor = new vscode.ThemeColor(
    'statusBarItem.warningBackground',
  );

  const waiting = (): SessionView[] =>
    sessions.filter((session) => session.status === 'waiting');

  const notify = async (session: SessionView): Promise<void> => {
    const answer = await vscode.window.showInformationMessage(
      `${session.title}: 답변 필요`,
      MOVE,
    );
    if (answer === MOVE) deps.terminals.show(session.terminalId);
  };

  const refresh = async (): Promise<void> => {
    const [records, terminals] = await Promise.all([
      deps.source.list(),
      deps.terminals.list(),
    ]);
    const previous = new Map(sessions.map((item) => [item.sessionId, item]));
    sessions = linkSessions(records, terminals);
    const waitingNow = waiting();
    for (const session of waitingNow) {
      if (previous.get(session.sessionId)?.status !== 'waiting') {
        void notify(session);
      }
    }
    const count = waitingNow.length;
    statusBar.text = `$(bell) Claude 답변 필요 ${count}`;
    if (count > 0) statusBar.show();
    else statusBar.hide();
    deps.onUpdate(sessions);
  };

  const showNextWaiting = (): void => {
    const list = waiting();
    if (list.length === 0) return;
    const session = list[nextWaitingIndex % list.length]!;
    nextWaitingIndex += 1;
    deps.terminals.show(session.terminalId);
  };

  const subscriptions: Subscription[] = [
    deps.source.onChange(() => void refresh()),
    deps.terminals.onListChange(() => void refresh()),
  ];

  return {
    refresh,
    showNextWaiting,
    current: (): SessionView[] => sessions,
    dispose: (): void => {
      statusBar.dispose();
      for (const subscription of subscriptions) subscription.dispose();
    },
  };
};

export type SessionMonitor = ReturnType<typeof createSessionMonitor>;
