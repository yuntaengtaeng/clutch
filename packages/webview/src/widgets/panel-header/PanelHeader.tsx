import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

import { Logo } from '../../shared/ui/Logo';

/** 패널 맨 위 로고와 지금 프로젝트(없으면 이름), action은 오른쪽 끝 */
export const PanelHeader = ({
  project,
  action,
}: {
  project?: ReactNode;
  action?: ReactNode;
}) => (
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
    <span className={css({ flex: '1', minW: '0', fontSize: 'sm' })}>
      {project ?? <span className={css({ fontSize: 'md' })}>Clutch</span>}
    </span>
    {action}
  </header>
);
