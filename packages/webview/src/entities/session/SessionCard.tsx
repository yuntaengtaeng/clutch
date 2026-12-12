import type { SessionCard as Session } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css, cva, cx } from 'styled-system/css';

import { ellipsis } from '../../shared/ui/styles';

export const STATUS_LABELS: Record<Session['status'], string> = {
  waiting: '입력 대기',
  working: '작업 중',
  done: '쉼',
};

/** 라임은 입력 대기, 옅은 라임은 작업 중, 회색은 쉬는 세션 */
export const statusColor = cva({
  variants: {
    status: {
      waiting: { bg: 'accent' },
      working: { bg: 'accent.dim' },
      done: { bg: 'fg.muted' },
    },
  },
});

/** 왼쪽 색 블록이 상태, 오른쪽은 이름과 보조 줄, aside는 카드 오른쪽 끝의 별도 버튼 자리 */
export const SessionCard = ({
  status,
  title,
  detail,
  menu,
  aside,
  onClick,
}: {
  status: Session['status'];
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
      }),
    )}
    data-status={status}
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
      title={STATUS_LABELS[status]}
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={cx(css({ w: '1', flex: 'none' }), statusColor({ status }))}
      />
      <span
        className={css({
          display: 'flex',
          flexDirection: 'column',
          minW: '0',
          py: '2',
          px: '3',
        })}
      >
        <span className={css(ellipsis, { fontWeight: 'semibold' })}>
          {title}
        </span>
        {detail !== undefined && (
          <span className={css(ellipsis, { color: 'fg.muted' })}>{detail}</span>
        )}
      </span>
    </button>
    {aside}
  </div>
);

/** "프로젝트 (브랜치)" */
export const placeText = (project: string, branch?: string): string =>
  branch === undefined ? project : `${project} (${branch})`;
