import type {
  MonitoredSession,
  OtherSession,
} from '../../sessions/sessionMonitor';
import type { PanelSection, PostMessage } from '../panelSection';

export interface SessionsSectionDeps {
  post: PostMessage;
  current: () => MonitoredSession[];
  others: () => OtherSession[];
  showTerminal: (terminalId: string) => void;
  showNextWaiting: () => void;
  /** 그 폴더가 열린 창으로 이동, 없으면 새 창 */
  openFolder: (path: string) => Thenable<unknown>;
  hooksInstalled: () => Promise<boolean>;
  installHooks: () => Thenable<unknown>;
}

/** Claude 세션 목록과 hooks 설치 안내 */
export const createSessionsSection = (deps: SessionsSectionDeps) => {
  const postSessions = async (
    sessions: MonitoredSession[],
    others: OtherSession[],
  ): Promise<void> => {
    await deps.post({
      type: 'sessions',
      hooksInstalled: await deps.hooksInstalled(),
      sessions: sessions.map(
        ({ terminalId, status, title, project, branch, needsAnswer }) => ({
          terminalId,
          status,
          title,
          project,
          branch,
          needsAnswer,
        }),
      ),
      others: others.map(({ sessionId, status, project, branch, root }) => ({
        sessionId,
        status,
        project,
        branch,
        root,
      })),
    });
  };

  const section = {
    handlers: {
      showTerminal: ({ terminalId }) => deps.showTerminal(terminalId),
      openSessionFolder: async ({ root }) => {
        await deps.openFolder(root);
      },
      nextWaitingSession: () => deps.showNextWaiting(),
      installHooks: async () => {
        await deps.installHooks();
      },
    },
    onReady: () => postSessions(deps.current(), deps.others()),
  } satisfies PanelSection;

  return { ...section, postSessions };
};
