import { reasonLabel, type SessionState } from '@clutch/core/sessions/session';
import type { SessionCard as Session } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css, cva, cx } from 'styled-system/css';

import { ellipsis } from '../../shared/ui/styles';

const STATUS_LABELS: Record<Session['status'], string> = {
  waiting: '입력 대기',
  working: '작업 중',
  done: '쉼',
};

/** 이유를 알면 이유(질문, 승인 필요, 오류로 중단), 모르면 상태 */
export const stateLabel = (state: SessionState): string =>
  reasonLabel(state) ?? STATUS_LABELS[state.status];

/** 라임은 입력 대기, 옅은 라임은 작업 중, 회색은 쉬는 세션, 다른 프로젝트 줄의 상태 표시 */
export const statusColor = cva({
  variants: {
    status: {
      waiting: { bg: 'accent' },
      working: { bg: 'accent.dim' },
      done: { bg: 'fg.muted' },
    },
  },
});

/** 왼쪽 블록 바탕, 아이콘, 상태 글자 색 */
const block = cva({
  base: {
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    w: '12',
    fontSize: 'md',
  },
  variants: {
    status: {
      waiting: { bg: 'accent', color: 'accent.fg' },
      working: {
        bg: 'accent.soft',
        color: 'accent',
        borderRightWidth: 'thin',
        borderRightStyle: 'solid',
        borderRightColor: 'accent.line',
      },
      done: { bg: 'surface.hover', color: 'fg.muted' },
    },
  },
});

const STATUS_ICONS: Record<Session['status'], string> = {
  waiting: 'comment',
  working: 'loading',
  done: 'check',
};

const statusText = cva({
  base: { fontWeight: 'semibold' },
  variants: {
    status: {
      waiting: { color: 'accent' },
      working: { color: 'accent' },
      done: { color: 'fg.muted' },
    },
    // 오류로 멈춘 세션은 쉼이어도 볼 일이 있어 라임 글자
    failed: { true: { color: 'accent' } },
  },
});

/** 왼쪽 색 블록이 상태, 오른쪽은 이름과 보조 줄, aside는 카드 오른쪽 끝의 별도 버튼 자리 */
export const SessionCard = ({
  status,
  reason,
  title,
  detail,
  menu,
  aside,
  onClick,
}: {
  status: Session['status'];
  reason?: Session['reason'];
  title: string;
  detail?: ReactNode;
  /** data-vscode-context, 우클릭 메뉴 */
  menu?: string;
  aside?: ReactNode;
  onClick: () => void;
}) => (
  <div
    // session-card는 smoke 선택자
    className={cx(
      'session-card',
      css({
        display: 'flex',
        alignItems: 'center',
        border: 'base',
        borderRadius: 'md',
        bg: 'surface',
        overflow: 'hidden',
        _hover: { bg: 'surface.hover' },
        '&[data-status=waiting]': { borderColor: 'accent.line' },
      }),
    )}
    data-status={status}
    data-reason={reason}
    data-vscode-context={menu}
  >
    <button
      className={css({
        display: 'flex',
        alignItems: 'stretch',
        alignSelf: 'stretch',
        flex: '1',
        minW: '0',
        p: '0',
        borderWidth: 'none',
        bg: 'transparent',
        textAlign: 'left',
      })}
      title={stateLabel({ status, reason })}
      onClick={onClick}
    >
      <span aria-hidden="true" className={block({ status })}>
        <span
          className={cx(
            `codicon codicon-${reason === 'failed' ? 'error' : STATUS_ICONS[status]}`,
            status === 'working' && css({ animation: 'spin' }),
          )}
        />
      </span>
      <span
        className={css({
          display: 'flex',
          flexDirection: 'column',
          minW: '0',
          justifyContent: 'center',
          minH: '12',
          py: '2',
          px: '3',
        })}
      >
        <span className={css(ellipsis, { fontWeight: 'semibold' })}>
          {title}
        </span>
        <span className={css(ellipsis, { color: 'fg.muted' })}>
          <span className={statusText({ status, failed: reason === 'failed' })}>
            {stateLabel({ status, reason })}
          </span>
          {detail !== undefined && <> · {detail}</>}
        </span>
      </span>
    </button>
    {aside}
  </div>
);

/** "프로젝트 (브랜치)" */
export const placeText = (project: string, branch?: string): string =>
  branch === undefined ? project : `${project} (${branch})`;
