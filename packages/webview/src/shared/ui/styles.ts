import { css } from 'styled-system/css';

/** 테두리 있는 한 줄 (세션, MCP, 환경 목록) */
export const rowBox = css.raw({
  display: 'flex',
  alignItems: 'center',
  gap: '2',
  py: '2',
  px: '3',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  textAlign: 'left',
});

/** 넘치는 글자의 말줄임 표시 */
export const ellipsis = css.raw({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const list = css({
  display: 'flex',
  flexDirection: 'column',
  gap: '1',
});

export const emptyText = css({ m: '0', color: 'fg.muted' });
