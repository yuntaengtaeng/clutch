import { css } from 'styled-system/css';

const track = css({
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  w: '8',
  h: '5',
  p: '0',
  border: 'base',
  borderRadius: 'full',
  bg: 'surface.hover',
  cursor: 'pointer',
  '&[aria-checked=true]': { borderColor: 'accent', bg: 'accent' },
  '& > span': {
    ml: '1',
    w: '3',
    h: '3',
    borderRadius: 'full',
    bg: 'fg.muted',
  },
  '&[aria-checked=true] > span': {
    bg: 'accent.fg',
    transform: 'translateX(12px)',
  },
});

/** 켜고 끄는 스위치, label은 화면 낭독용 이름 */
export const Toggle = ({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) => (
  <button
    role="switch"
    aria-checked={checked}
    aria-label={label}
    className={track}
    onClick={() => onChange(!checked)}
  >
    <span />
  </button>
);
