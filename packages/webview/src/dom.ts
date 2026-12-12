import { updateState, vscode } from './vscodeApi';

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

/** 제목 오른쪽에 아이콘 버튼이 있는 섹션 */
export const headerSection = (
  title: string,
  action: { icon: string; label: string; onClick: () => void },
  ...children: Node[]
): HTMLElement => {
  const button = el('button', `icon-button codicon codicon-${action.icon}`);
  button.title = action.label;
  button.addEventListener('click', action.onClick);
  return el(
    'section',
    'section',
    el('div', 'section-header', el('h2', 'section-title', title), button),
    ...children,
  );
};

export const refreshableSection = (
  title: string,
  onRefresh: () => void,
  ...children: Node[]
): HTMLElement =>
  headerSection(
    title,
    { icon: 'refresh', label: '새로고침', onClick: onRefresh },
    ...children,
  );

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

/** 사용자가 펼치거나 접은 그룹, 웹뷰를 다시 열어도 그 상태 유지 */
const foldChoices = new Map(Object.entries(vscode.getState()?.folds ?? {}));

/** 제목만 보이는 그룹, 사용자가 고른 적이 없으면 defaultOpen */
export const foldGroup = (
  key: string,
  summary: string,
  rows: HTMLElement[],
  defaultOpen = false,
): HTMLElement => {
  const group = el(
    'details',
    'env-group',
    el('summary', 'env-summary', summary),
    el('div', 'list', ...rows),
  );
  const initial = foldChoices.get(key) ?? defaultOpen;
  group.open = initial;
  group.addEventListener('toggle', () => {
    // 처음 값을 넣을 때도 toggle이 와서 고른 적 없는 기본값은 기록 제외
    if (!foldChoices.has(key) && group.open === initial) return;
    foldChoices.set(key, group.open);
    updateState({ folds: Object.fromEntries(foldChoices) });
  });
  return group;
};
