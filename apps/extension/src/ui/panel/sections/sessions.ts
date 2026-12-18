import type { ShiftTabKey } from '@clutch/protocol';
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
  openShift: (sessionId: string, tab?: ShiftTabKey) => void;
  /** 그 폴더가 열린 창으로 이동, 없으면 새 창 */
  openFolder: (path: string) => Thenable<unknown>;
  /** ~/.claude/settings.json 조회 */
  hooksInstalled: () => Promise<boolean>;
  installHooks: () => Thenable<unknown>;
}

/** Claude 세션 목록과 hooks 설치 안내 */
export const createSessionsSection = (deps: SessionsSectionDeps) => {
  /** 보낼 때마다 읽지 않고 시작과 훅 설치, Claude 연결 변경 뒤에만 다시 조회 */
  let hooksInstalled = deps.hooksInstalled();

  const postSessions = async (): Promise<void> => {
    const sessions = deps.current();
    const others = deps.others();
    await deps.post({
      type: 'sessions',
      hooksInstalled: await hooksInstalled,
      sessions: sessions.map(
        ({
          sessionId,
          terminalId,
          status,
          reason,
          title,
          project,
          branch,
          needsAnswer,
          hasShift,
        }) => ({
          sessionId,
          terminalId,
          status,
          reason,
          title,
          project,
          branch,
          needsAnswer,
          hasShift,
        }),
      ),
      others: others.map(
        ({ sessionId, status, reason, project, branch, root }) => ({
          sessionId,
          status,
          reason,
          project,
          branch,
          root,
        }),
      ),
    });
  };

  const section = {
    handlers: {
      showTerminal: ({ terminalId }) => deps.showTerminal(terminalId),
      openSessionFolder: async ({ root }) => {
        await deps.openFolder(root);
      },
      nextWaitingSession: () => deps.showNextWaiting(),
      openShift: ({ sessionId, tab }) => deps.openShift(sessionId, tab),
      installHooks: async () => {
        await deps.installHooks();
      },
    },
    onReady: postSessions,
  } satisfies PanelSection;

  /** 훅 설치 상태를 다시 읽고 전송 */
  const hooksChanged = async (): Promise<void> => {
    hooksInstalled = deps.hooksInstalled();
    await postSessions();
  };

  return { ...section, postSessions, hooksChanged };
};
