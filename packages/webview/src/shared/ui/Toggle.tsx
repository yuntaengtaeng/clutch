import { cva } from 'styled-system/css';

const pill = cva({
  base: {
    flex: 'none',
    py: '0',
    px: '2',
    border: 'base',
    borderRadius: 'full',
    bg: 'transparent',
    color: 'fg.muted',
  },
  variants: {
    on: {
      true: {
        borderColor: 'accent',
        bg: 'accent',
        color: 'accent.fg',
        fontWeight: 'semibold',
      },
    },
  },
});

/** 켬, 끔 알약, label은 화면 낭독용 이름 */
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
    className={pill({ on: checked })}
    onClick={() => onChange(!checked)}
  >
    {checked ? '켬' : '끔'}
  </button>
);
