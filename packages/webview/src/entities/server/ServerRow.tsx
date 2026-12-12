import type { ServerCard } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

import { ellipsis } from '../../shared/ui/styles';

export const ServerRow = ({
  server,
  actions,
}: {
  server: ServerCard;
  actions: ReactNode;
}) => (
  <div
    className={css({
      display: 'flex',
      alignItems: 'center',
      gap: '2',
      py: '2',
      px: '3',
      border: 'base',
      borderRadius: 'md',
      bg: 'surface',
    })}
  >
    <span
      className={css({
        minW: 'port',
        fontWeight: 'semibold',
        color: 'accent',
      })}
    >
      {server.port}
    </span>
    <span
      className={css({
        display: 'flex',
        flex: '1',
        flexDirection: 'column',
        minW: '0',
      })}
    >
      <span className={css(ellipsis, { fontWeight: 'semibold' })}>
        {server.title}
      </span>
      <span className={css(ellipsis, { color: 'fg.muted' })}>
        {server.detail}
      </span>
    </span>
    {actions}
  </div>
);
