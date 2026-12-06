import type {
  DeckCard,
  DeckMenuContext,
  PanelState,
} from '../../panel/messages';
import { el, headerSection } from '../dom';
import { vscode } from '../vscodeApi';

export const deckFace = (button: {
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

/** disabled 속성은 우클릭 메뉴까지 막아서 aria-disabled로 비활성 표시 */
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

/** 개인 덱 아래에 구분선과 함께 열린 프로젝트의 덱 */
export const renderDeck = (state: PanelState): HTMLElement => {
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
