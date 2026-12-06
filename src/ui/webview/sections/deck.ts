import type {
  DeckCard,
  DeckMenuContext,
  DeckSetupGroup,
  PanelState,
} from '../../panel/messages';
import { el, headerSection, section } from '../dom';
import { vscode } from '../vscodeApi';

/** disabled 속성은 우클릭 메뉴까지 막아서 aria-disabled로 비활성 표시 */
const deckFace = (button: {
  label: string;
  hint?: string;
  icon?: string;
}): HTMLButtonElement =>
  el(
    'button',
    'deck-button',
    el(
      'span',
      button.icon === undefined
        ? 'deck-icon'
        : `deck-icon codicon codicon-${button.icon}`,
    ),
    el('span', 'deck-label', button.label),
    el('span', 'deck-hint', button.hint ?? ''),
  );

const renderDeckButton = (button: DeckCard): HTMLElement => {
  const node = deckFace(button);
  const disabled = button.disabledReason !== undefined;
  if (disabled) node.setAttribute('aria-disabled', 'true');
  node.title = button.disabledReason ?? button.tooltip ?? '';
  const menu: DeckMenuContext = {
    webviewSection: 'deck',
    source: button.source,
    index: button.index,
    preventDefaultContextMenuItems: true,
  };
  node.dataset.vscodeContext = JSON.stringify(menu);
  node.addEventListener('click', () => {
    if (disabled) return;
    vscode.postMessage({
      type: 'runDeck',
      source: button.source,
      index: button.index,
    });
  });
  return node;
};

const EMPTY_GUIDE = '덱이 비어 있음. 오른쪽 위 + 버튼으로 추가';

/** 다시 그려도 사용자가 바꾼 선택 유지, 세팅을 끝내면 초기화 */
const setupChoices = new Map<string, boolean>();

const renderDeckSetup = (groups: DeckSetupGroup[]): HTMLElement => {
  const items = groups.flatMap((group) => group.items);
  const isSelected = (item: DeckSetupGroup['items'][number]): boolean =>
    setupChoices.get(item.key) ?? item.selected;
  const finish = el('button', 'primary-action');
  const updateFinish = (): void => {
    finish.textContent = `개인 덱 만들기 (${items.filter(isSelected).length}개)`;
  };
  updateFinish();
  finish.addEventListener('click', () => {
    const keys = items.filter(isSelected).map((item) => item.key);
    setupChoices.clear();
    vscode.postMessage({ type: 'finishDeckSetup', keys });
  });
  const skip = el('button', 'row-action', '건너뛰기');
  skip.addEventListener('click', () => {
    setupChoices.clear();
    vscode.postMessage({ type: 'skipDeckSetup' });
  });
  return section(
    '덱 세팅하기',
    el(
      'p',
      'empty',
      '쓰는 환경에 맞는 버튼을 골라 개인 덱을 만들어요. 나중에 + 버튼으로 더하거나 우클릭으로 뺄 수 있어요.',
    ),
    ...groups.map((group) =>
      el(
        'div',
        'setup-group',
        el('h3', 'setup-group-title', group.title),
        el(
          'div',
          'deck',
          ...group.items.map((item) => {
            const node = deckFace(item);
            node.setAttribute('aria-pressed', String(isSelected(item)));
            node.addEventListener('click', () => {
              setupChoices.set(item.key, !isSelected(item));
              node.setAttribute('aria-pressed', String(isSelected(item)));
              updateFinish();
            });
            return node;
          }),
        ),
      ),
    ),
    el('div', 'setup-actions', finish, skip),
  );
};

/** 개인 덱 아래에 구분선과 함께 열린 프로젝트의 덱 */
export const renderDeck = (state: PanelState): HTMLElement => {
  if (state.deckSetup !== undefined) return renderDeckSetup(state.deckSetup);
  const personal = state.deck.filter((card) => card.source === 'personal');
  const project = state.deck.filter((card) => card.source === 'project');
  return headerSection(
    '덱',
    {
      icon: 'add',
      label: '덱에 버튼 추가',
      onClick: () => vscode.postMessage({ type: 'addDeckButton' }),
    },
    ...(state.deck.length === 0 ? [el('p', 'empty', EMPTY_GUIDE)] : []),
    ...(personal.length === 0
      ? []
      : [el('div', 'deck', ...personal.map(renderDeckButton))]),
    ...(project.length === 0
      ? []
      : [
          el('div', 'deck-divider', `${state.folderName ?? ''} 프로젝트`),
          el('div', 'deck', ...project.map(renderDeckButton)),
        ]),
  );
};
