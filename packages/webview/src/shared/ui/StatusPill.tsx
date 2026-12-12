import type { ReactNode } from 'react';
import { cva, cx } from 'styled-system/css';

const pill = cva({
  base: {
    flex: 'none',
    px: '2',
    border: 'base',
    borderRadius: 'full',
    color: 'fg.muted',
  },
  variants: {
    tone: {
      plain: {},
      active: { borderColor: 'accent', color: 'accent' },
      alert: {
        borderColor: 'accent',
        bg: 'accent',
        color: 'accent.fg',
        fontWeight: 'semibold',
      },
    },
  },
});

/** 상태 표시 알약, alert는 사람이 볼 일이 있는 상태 */
export const StatusPill = ({
  tone,
  className,
  children,
}: {
  tone: 'plain' | 'active' | 'alert';
  className?: string;
  children: ReactNode;
}) => <span className={cx(pill({ tone }), className)}>{children}</span>;
