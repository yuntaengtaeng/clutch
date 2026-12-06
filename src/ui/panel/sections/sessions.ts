import type { SessionView } from '../../../core/sessions/session';
import type { PanelSection, PostMessage } from '../panelSection';

export interface SessionsSectionDeps {
  post: PostMessage;
  current: () => SessionView[];
  showTerminal: (terminalId: string) => void;
  showNextWaiting: () => void;
  hooksInstalled: () => Promise<boolean>;
  installHooks: () => Thenable<unknown>;
}

/** Claude 세션 목록과 hooks 설치 안내 */
export const createSessionsSection = (deps: SessionsSectionDeps) => {
  const postSessions = async (sessions: SessionView[]): Promise<void> => {
    await deps.post({
      type: 'sessions',
      hooksInstalled: await deps.hooksInstalled(),
      sessions: sessions.map(({ terminalId, status, title, folder }) => ({
        terminalId,
        status,
        title,
        folder,
      })),
    });
  };

  const section = {
    handlers: {
      showTerminal: ({ terminalId }) => deps.showTerminal(terminalId),
      nextWaitingSession: () => deps.showNextWaiting(),
      installHooks: async () => {
        await deps.installHooks();
      },
    },
    onReady: () => postSessions(deps.current()),
  } satisfies PanelSection;

  return { ...section, postSessions };
};
