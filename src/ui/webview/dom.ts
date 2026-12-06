import { vscode } from './vscodeApi';

export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
};

/** 수 초 걸리는 목록을 읽는 동안 자리 표시 */
export const skeleton = (rows: number): HTMLElement =>
  el(
    'div',
    'list',
    ...Array.from({ length: rows }, () => el('div', 'skeleton-row')),
  );

export const section = (title: string, ...children: Node[]): HTMLElement =>
  el('section', 'section', el('h2', 'section-title', title), ...children);

/** 제목 오른쪽에 새로고침 아이콘이 있는 섹션 */
export const refreshableSection = (
  title: string,
  onRefresh: () => void,
  ...children: Node[]
): HTMLElement => {
  const refresh = el('button', 'icon-button codicon codicon-refresh');
  refresh.title = '새로고침';
  refresh.addEventListener('click', onRefresh);
  return el(
    'section',
    'section',
    el('div', 'section-header', el('h2', 'section-title', title), refresh),
    ...children,
  );
};

export const actionButton = (
  label: string,
  onClick: () => void,
): HTMLElement => {
  const button = el('button', 'row-action', label);
  button.addEventListener('click', onClick);
  return button;
};

/** 파일이 있으면 누르면 여는 행, 없으면 표시만 */
export const fileRow = (
  file: string | undefined,
  ...children: (Node | string)[]
): HTMLElement => {
  if (file === undefined) return el('div', 'list-row', ...children);
  const row = el('button', 'list-row', ...children);
  row.title = file;
  row.addEventListener('click', () =>
    vscode.postMessage({ type: 'openFile', path: file }),
  );
  return row;
};

/** 제목만 보이는 접힌 그룹 */
export const foldGroup = (summary: string, rows: HTMLElement[]): HTMLElement =>
  el(
    'details',
    'env-group',
    el('summary', 'env-summary', summary),
    el('div', 'list', ...rows),
  );
