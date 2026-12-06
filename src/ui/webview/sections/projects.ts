import { ALL_CATEGORY, filterByCategory } from '../../../core/projects/project';
import type {
  PanelState,
  ProjectCard,
  ProjectMenuContext,
} from '../../panel/messages';
import { el, section } from '../dom';
import { vscode } from '../vscodeApi';

const renderChips = (
  categories: string[],
  selected: string,
  onSelect: (category: string) => void,
): HTMLElement =>
  el(
    'div',
    'chips',
    ...[...categories, ALL_CATEGORY].map((name) => {
      const chip = el(
        'button',
        name === selected ? 'chip selected' : 'chip',
        name,
      );
      chip.addEventListener('click', () => onSelect(name));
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
  card.title = '클릭: 열린 창으로 이동, 없으면 새 창. Ctrl/Cmd+클릭: 현재 창';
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
      newWindow: !(event.ctrlKey || event.metaKey),
    });
  });
  return card;
};

export const renderProjects = (
  state: PanelState,
  selected: string,
  onSelect: (category: string) => void,
): HTMLElement => {
  const visible = filterByCategory(state.projects, selected);
  const add = el('button', 'card add', '+ 프로젝트 추가');
  add.addEventListener('click', () =>
    vscode.postMessage({ type: 'addProject' }),
  );
  return section(
    '프로젝트',
    renderChips(state.categories, selected, onSelect),
    el('div', 'cards', ...visible.map(renderProjectCard), add),
  );
};
