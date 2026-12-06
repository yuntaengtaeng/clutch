import { ALL_CATEGORY, filterByCategory } from '../../../core/projects/project';
import type {
  PanelState,
  ProjectCard,
  ProjectMenuContext,
} from '../../panel/messages';
import { el, headerSection } from '../dom';

const EMPTY_GUIDE = '프로젝트 없음. 오른쪽 위 + 버튼으로 폴더를 골라 추가';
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
    el(
      'span',
      'card-sub',
      project.missing ? '폴더를 찾을 수 없음' : project.category,
    ),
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
  return headerSection(
    '프로젝트',
    {
      icon: 'add',
      label: '프로젝트 추가',
      onClick: () => vscode.postMessage({ type: 'addProject' }),
    },
    renderChips(state.categories, selected, onSelect),
    visible.length === 0
      ? el('p', 'empty', EMPTY_GUIDE)
      : el('div', 'cards', ...visible.map(renderProjectCard)),
  );
};
