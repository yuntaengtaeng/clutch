import { css } from 'styled-system/css';

import { list } from './styles';

const row = css({
  h: '4',
  py: '2',
  px: '3',
  borderRadius: 'md',
  bg: 'surface',
  animation: 'pulse',
});

/** 수 초 걸리는 목록을 읽는 동안 자리 표시 */
export const Skeleton = ({ rows }: { rows: number }) => (
  <div className={list}>
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className={row} />
    ))}
  </div>
);
