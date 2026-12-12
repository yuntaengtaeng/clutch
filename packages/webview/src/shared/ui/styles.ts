import { css } from 'styled-system/css';

/** 테두리 있는 한 줄 (MCP, 환경 목록) */
export const rowBox = css.raw({
  boxSizing: 'border-box',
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

/** 눌린 상태(aria-pressed)를 라임 테두리로 보이는 작은 알약 버튼 */
export const toggleChip = css({
  py: '0',
  px: '2',
  border: 'base',
  borderRadius: 'full',
  bg: 'transparent',
  color: 'fg.muted',
  _hover: { color: 'accent' },
  '&[aria-pressed=true]': { borderColor: 'accent', color: 'accent' },
});

/** 줄 번호와 코드 줄 상자 (리뷰 코드 조각, 변경 diff) */
export const codeBox = css({
  m: '0',
  py: '2',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  fontFamily: 'mono',
  overflowX: 'auto',
  whiteSpace: 'pre',
});

export const codeLine = css({
  display: 'flex',
  px: '3',
  '&[data-highlight=true]': { bg: 'surface.hover' },
});

export const lineNumber = css({
  flex: 'none',
  w: 'port',
  pr: '3',
  color: 'fg.muted',
  textAlign: 'right',
  userSelect: 'none',
});
