import { css } from 'styled-system/css';

const style = css({
  py: '1',
  px: '2',
  border: 'base',
  borderRadius: 'md',
  bg: 'transparent',
  _hover: { borderColor: 'accent', color: 'accent' },
});

export const ActionButton = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => (
  <button className={style} onClick={onClick}>
    {label}
  </button>
);
