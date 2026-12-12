import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

import { Logo } from '../../shared/ui/Logo';

/** 패널 맨 위 로고와 이름, action은 오른쪽 끝 */
export const PanelHeader = ({ action }: { action?: ReactNode }) => (
  <header
    className={css({
      display: 'flex',
      alignItems: 'center',
      gap: '2',
      pt: '3',
      fontSize: 'md',
      fontWeight: 'semibold',
    })}
  >
    <Logo />
    <span className={css({ flex: '1' })}>Clutch</span>
    {action}
  </header>
);
