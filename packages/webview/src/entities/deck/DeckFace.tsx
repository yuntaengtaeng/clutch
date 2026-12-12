import type { ButtonHTMLAttributes, Ref } from 'react';
import { css, cx } from 'styled-system/css';

import { ellipsis } from '../../shared/ui/styles';

export const deckGrid = css({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(token(sizes.deckMin), 1fr))',
  gap: '2',
});

const face = css({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '1',
  minW: '0',
  p: '2',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  textAlign: 'left',
  "&:hover:not([aria-disabled='true'])": { bg: 'surface.hover' },
  "&[aria-disabled='true']": { cursor: 'not-allowed', opacity: 'disabled' },
  "&[aria-pressed='true']": { borderColor: 'accent' },
  "&[aria-pressed='false'] [data-part='icon']": { color: 'fg.muted' },
});

const text = css.raw(ellipsis, { maxW: 'full' });

/** 덱 버튼 모양, 사이드바 덱과 덱 세팅하기가 공유 */
export const DeckFace = ({
  label,
  hint,
  icon,
  className,
  ...button
}: {
  label: string;
  hint?: string;
  icon?: string;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>) => (
  // deck-button은 smoke 선택자
  <button className={cx('deck-button', face, className)} {...button}>
    <span
      data-part="icon"
      className={cx(
        icon !== undefined && `codicon codicon-${icon}`,
        css({ fontSize: 'md', color: 'accent' }),
      )}
    />
    <span className={css(text, { fontWeight: 'semibold' })}>{label}</span>
    <span className={css(text, { color: 'fg.muted' })}>{hint ?? ''}</span>
  </button>
);
