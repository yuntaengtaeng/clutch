import type { ServerCard } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

import { ellipsis } from '../../shared/ui/styles';

/** 포트와 이름, 자세히를 한 줄에, 오른쪽 끝 버튼 */
export const ServerRow = ({
  server,
  actions,
}: {
  server: ServerCard;
  actions: ReactNode;
}) => (
  <div
    // server-row는 smoke 선택자
    className={css({
      display: 'flex',
      alignItems: 'center',
      gap: '2',
      h: '8',
      pl: '3',
      pr: '1',
      borderBottom: 'base',
    })}
  >
    <span
      className={css({
        flex: 'none',
        minW: 'port',
        fontFamily: 'mono',
        fontWeight: 'semibold',
        color: 'accent',
      })}
    >
      {server.port}
    </span>
    <span className={css(ellipsis, { flex: '1', minW: '0' })}>
      <span className={css({ fontWeight: 'semibold' })}>{server.title}</span>
      <span className={css({ color: 'fg.muted' })}> · {server.detail}</span>
    </span>
    {actions}
  </div>
);
