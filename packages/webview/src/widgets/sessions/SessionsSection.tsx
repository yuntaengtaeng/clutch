import type {
  OtherSessionCard,
  SessionCard as Session,
  SessionMenuContext,
} from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { placeText, SessionCard } from '../../entities/session/SessionCard';
import { vscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { iconButton, Section } from '../../shared/ui/Section';
import { emptyText, list } from '../../shared/ui/styles';
import { OtherProjects } from './OtherProjects';

const menuOf = (session: Session): string => {
  const menu: SessionMenuContext = {
    webviewSection: 'session',
    terminalId: session.terminalId,
    title: session.title,
    preventDefaultContextMenuItems: true,
  };
  return JSON.stringify(menu);
};

/** hooks가 없으면 설치 안내, hooks가 있고 세션이 없으면 빈 화면 */
export const SessionsSection = ({
  sessions,
  others,
  hooksInstalled,
}: {
  sessions: Session[];
  others: OtherSessionCard[];
  hooksInstalled: boolean;
}) => {
  if (!hooksInstalled)
    return (
      <Section title="세션">
        <p className={emptyText}>
          claude 세션의 작업 중, 입력 대기 상태를 보려면 Claude hooks 설치가
          필요함 (~/.claude/settings.json에 Clutch 항목 추가, 기존 hooks 유지)
        </p>
        <ActionButton
          label="hooks 설치"
          onClick={() => vscode.postMessage({ type: 'installHooks' })}
        />
      </Section>
    );
  if (sessions.length === 0 && others.length === 0) return null;
  return (
    <Section title="세션">
      {sessions.length > 0 && (
        <div className={cx(list, css({ mb: '2' }))}>
          {sessions.map((session) => (
            <SessionCard
              key={session.terminalId}
              status={session.status}
              reason={session.reason}
              title={session.title}
              detail={placeText(session.project, session.branch)}
              menu={menuOf(session)}
              aside={
                session.hasShift && (
                  <button
                    className={cx('shift-dot', iconButton, css({ mr: '2' }))}
                    title="시프트 열기"
                    onClick={() =>
                      vscode.postMessage({
                        type: 'openShift',
                        sessionId: session.sessionId,
                      })
                    }
                  >
                    <span
                      className={css({
                        display: 'block',
                        w: '2',
                        h: '2',
                        borderRadius: 'full',
                        bg: 'accent',
                      })}
                    />
                  </button>
                )
              }
              onClick={() =>
                vscode.postMessage({
                  type: 'showTerminal',
                  terminalId: session.terminalId,
                })
              }
            />
          ))}
        </div>
      )}
      {others.length > 0 && <OtherProjects others={others} />}
    </Section>
  );
};
