import type { SessionCard } from '@clutch/protocol';

import { SessionRow } from '../../entities/session/SessionRow';
import { vscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Section } from '../../shared/ui/Section';
import { emptyText, list } from '../../shared/ui/styles';

/** hooks가 없으면 설치 안내, hooks가 있고 세션이 없으면 빈 화면 */
export const SessionsSection = ({
  sessions,
  hooksInstalled,
}: {
  sessions: SessionCard[];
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
  if (sessions.length === 0) return null;
  return (
    <Section title="세션">
      <div className={list}>
        {sessions.map((session) => (
          <SessionRow
            key={session.terminalId}
            session={session}
            onShow={() =>
              vscode.postMessage({
                type: 'showTerminal',
                terminalId: session.terminalId,
              })
            }
          />
        ))}
      </div>
    </Section>
  );
};
