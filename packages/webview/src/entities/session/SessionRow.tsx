import type { SessionCard, SessionMenuContext } from '@clutch/protocol';
import { css } from 'styled-system/css';

import { StatusPill } from '../../shared/ui/StatusPill';
import { ellipsis, rowBox } from '../../shared/ui/styles';

const STATUS_LABELS: Record<SessionCard['status'], string> = {
  waiting: '입력 대기',
  working: '작업 중',
  done: '완료',
};

const TONES = {
  waiting: 'alert',
  working: 'active',
  done: 'plain',
} as const satisfies Record<SessionCard['status'], string>;

export const SessionRow = ({
  session,
  onShow,
}: {
  session: SessionCard;
  onShow: () => void;
}) => {
  const menu: SessionMenuContext = {
    webviewSection: 'session',
    terminalId: session.terminalId,
    title: session.title,
    preventDefaultContextMenuItems: true,
  };
  return (
    <button
      className={css(rowBox, { _hover: { bg: 'surface.hover' } })}
      data-vscode-context={JSON.stringify(menu)}
      onClick={onShow}
    >
      {/* 상태 글자 수와 관계없이 제목 시작 위치 정렬 */}
      <StatusPill
        tone={TONES[session.status]}
        className={css({ minW: 'status', textAlign: 'center' })}
      >
        {STATUS_LABELS[session.status]}
      </StatusPill>
      <span
        className={css({
          display: 'flex',
          flexDirection: 'column',
          minW: '0',
        })}
      >
        <span className={css(ellipsis, { fontWeight: 'semibold' })}>
          {session.title}
        </span>
        <span className={css({ color: 'fg.muted' })}>{session.folder}</span>
      </span>
    </button>
  );
};
