import type { SetupCard, SetupState, ToSetup } from '../panel/messages';
import { el } from './dom';
import { deckFace } from './sections/deck';
import { vscode } from './vscodeApi';

/** 사이드바에서 덱이 바뀌어 다시 그려도 사용자가 바꾼 선택 유지 */
const choices = new Map<string, boolean>();
const isSelected = (card: SetupCard): boolean =>
  choices.get(card.key) ?? card.selected;

const root = document.getElementById('root');
document.body.classList.add('setup-page');

const toggleGrid = (cards: SetupCard[], onChange: () => void): HTMLElement =>
  el(
    'div',
    'deck',
    ...cards.map((card) => {
      const node = deckFace(card);
      node.setAttribute('aria-pressed', String(isSelected(card)));
      node.addEventListener('click', () => {
        choices.set(card.key, !isSelected(card));
        node.setAttribute('aria-pressed', String(isSelected(card)));
        onChange();
      });
      return node;
    }),
  );

const area = (title: string, note: string, ...children: Node[]) =>
  el(
    'section',
    'setup-area',
    el('h2', 'setup-area-title', title),
    el('p', 'empty', note),
    ...children,
  );

const render = (state: SetupState): void => {
  const personal = state.personal.flatMap((group) => group.items);
  const scripts = 'scripts' in state.project ? state.project.scripts : [];
  const all = [...personal, ...scripts];

  const summary = el('span', 'setup-summary');
  const updateSummary = (): void => {
    const count = (cards: SetupCard[]) => cards.filter(isSelected).length;
    const added = all.filter((card) => isSelected(card) && !card.selected);
    const removed = all.filter((card) => !isSelected(card) && card.selected);
    const changes = state.firstRun
      ? []
      : [
          ...(added.length > 0 ? [`${added.length}개 추가`] : []),
          ...(removed.length > 0 ? [`${removed.length}개 빠짐`] : []),
        ];
    summary.textContent = [
      `개인 ${count(personal)}`,
      `프로젝트 ${count(scripts)}`,
      ...changes,
    ].join(' · ');
  };
  updateSummary();

  const save = el('button', 'primary-action', '덱 저장');
  save.addEventListener('click', () => {
    const keys = (cards: SetupCard[]) =>
      cards.filter(isSelected).map((card) => card.key);
    choices.clear();
    vscode.postMessage({
      type: 'saveDeck',
      personal: keys(personal),
      project: keys(scripts),
    });
  });
  const skip = el('button', 'row-action', state.firstRun ? '건너뛰기' : '닫기');
  skip.addEventListener('click', () => {
    choices.clear();
    vscode.postMessage({ type: 'skipSetup' });
  });

  root?.replaceChildren(
    el(
      'header',
      'setup-header',
      el('h1', 'setup-title', '덱 세팅하기'),
      el(
        'p',
        'empty',
        '누르면 바로 실행되는 버튼을 골라요. 나중에 사이드바 덱의 + 버튼이나 우클릭으로 언제든 바꿀 수 있어요.',
      ),
    ),
    area(
      '모든 프로젝트 · 개인 덱',
      '설정 동기화로 다른 기기에도 따라와요',
      ...state.personal.map((group) =>
        el(
          'div',
          'setup-group',
          el('h3', 'setup-group-title', group.title),
          toggleGrid(group.items, updateSummary),
        ),
      ),
    ),
    'scripts' in state.project
      ? area(
          `${state.project.folderName}에서만 · 프로젝트 덱`,
          '이 폴더에만 저장돼요. 설명은 실제 실행되는 명령이에요',
          toggleGrid(state.project.scripts, updateSummary),
        )
      : area('이 프로젝트에서만 · 프로젝트 덱', state.project.notice),
    el(
      'footer',
      'setup-footer',
      el(
        'div',
        'setup-footer-info',
        summary,
        ...(state.firstRun
          ? [el('span', 'empty', '건너뛰면 지금 덱 그대로 시작해요')]
          : []),
      ),
      el('div', 'setup-actions', save, skip),
    ),
  );
};

window.addEventListener('message', (event: MessageEvent<ToSetup>) => {
  render(event.data.state);
});

vscode.postMessage({ type: 'setupReady' });
