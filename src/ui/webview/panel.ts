import { ALL_CATEGORY, filterByCategory } from '../../core/projects/project';
import type {
  DeckCard,
  FromWebview,
  PanelState,
  ProjectCard,
  ProjectMenuContext,
  ToWebview,
} from '../panel/messages';

interface WebviewState {
  category: string;
}

declare const acquireVsCodeApi: () => {
  postMessage: (message: FromWebview) => void;
  getState: () => WebviewState | undefined;
  setState: (state: WebviewState) => void;
};

const vscode = acquireVsCodeApi();
const root = document.getElementById('root');
let panelState: PanelState | undefined;
let category = vscode.getState()?.category ?? ALL_CATEGORY;

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
};

const section = (title: string, ...children: Node[]): HTMLElement =>
  el('section', 'section', el('h2', 'section-title', title), ...children);

const renderChips = (categories: string[]): HTMLElement =>
  el(
    'div',
    'chips',
    ...[...categories, ALL_CATEGORY].map((name) => {
      const chip = el(
        'button',
        name === category ? 'chip selected' : 'chip',
        name,
      );
      chip.addEventListener('click', () => {
        category = name;
        vscode.setState({ category });
        render();
      });
      return chip;
    }),
  );

const renderProjectCard = (project: ProjectCard): HTMLElement => {
  const classes = [
    'card',
    project.isOpen && 'open',
    project.missing && 'missing',
  ];
  const card = el(
    'button',
    classes.filter(Boolean).join(' '),
    el('span', 'card-name', project.name),
    el('span', 'card-sub', project.missing ? '폴더 없음' : project.category),
  );
  card.title = '클릭: 현재 창, Ctrl/Cmd+클릭 또는 가운데 클릭: 새 창';
  const menu: ProjectMenuContext = {
    webviewSection: 'project',
    projectId: project.id,
    projectMissing: project.missing,
    preventDefaultContextMenuItems: true,
  };
  card.dataset.vscodeContext = JSON.stringify(menu);
  card.addEventListener('click', (event) => {
    vscode.postMessage({
      type: 'openProject',
      id: project.id,
      newWindow: event.ctrlKey || event.metaKey,
    });
  });
  card.addEventListener('auxclick', (event) => {
    if (event.button !== 1) return;
    vscode.postMessage({
      type: 'openProject',
      id: project.id,
      newWindow: true,
    });
  });
  return card;
};

const renderProjects = (state: PanelState): HTMLElement => {
  const visible = filterByCategory(state.projects, category);
  const add = el('button', 'card add', '+ 프로젝트 추가');
  add.addEventListener('click', () =>
    vscode.postMessage({ type: 'addProject' }),
  );
  return section(
    '프로젝트',
    renderChips(state.categories),
    el('div', 'cards', ...visible.map(renderProjectCard), add),
  );
};

const renderDeckButton = (button: DeckCard): HTMLElement => {
  const node = el(
    'button',
    'deck-button',
    el('span', 'deck-icon', button.icon ?? ''),
    el('span', 'deck-label', button.label),
    el('span', 'deck-hint', button.hint ?? ''),
  );
  if (button.disabledReason !== undefined) {
    node.disabled = true;
    node.title = button.disabledReason;
  }
  node.addEventListener('click', () =>
    vscode.postMessage({ type: 'runDeck', index: button.index }),
  );
  return node;
};

const renderDeck = (state: PanelState): HTMLElement =>
  section('덱', el('div', 'deck', ...state.deck.map(renderDeckButton)));

const render = (): void => {
  if (root === null || panelState === undefined) return;
  const known = [...panelState.categories, ALL_CATEGORY];
  if (!known.includes(category)) category = ALL_CATEGORY;
  root.replaceChildren(renderProjects(panelState), renderDeck(panelState));
};

window.addEventListener('message', (event: MessageEvent<ToWebview>) => {
  switch (event.data.type) {
    case 'state':
      panelState = event.data.state;
      render();
      return;
  }
});

vscode.postMessage({ type: 'ready' });
