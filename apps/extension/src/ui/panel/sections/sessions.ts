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
  openShift: (sessionId: string) => void;
  /** 그 폴더가 열린 창으로 이동, 없으면 새 창 */
  openFolder: (path: string) => Thenable<unknown>;
  hooksInstalled: () => Promise<boolean>;
  installHooks: () => Thenable<unknown>;
}

/** Claude 세션 목록과 hooks 설치 안내 */
export const createSessionsSection = (deps: SessionsSectionDeps) => {
  const postSessions = async (): Promise<void> => {
    const sessions = deps.current();
    const others = deps.others();
    await deps.post({
      type: 'sessions',
      hooksInstalled: await deps.hooksInstalled(),
      sessions: sessions.map(
        ({
          sessionId,
          terminalId,
          status,
          title,
          project,
          branch,
          needsAnswer,
          hasShift,
        }) => ({
          sessionId,
          terminalId,
          status,
          title,
          project,
          branch,
          needsAnswer,
          hasShift,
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
      openShift: ({ sessionId }) => deps.openShift(sessionId),
      installHooks: async () => {
        await deps.installHooks();
      },
    },
    onReady: postSessions,
  } satisfies PanelSection;

  return { ...section, postSessions };
};
