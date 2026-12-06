import type { DeckCard, PanelState } from '../../panel/messages';
import { el, section } from '../dom';
import { vscode } from '../vscodeApi';

const renderDeckButton = (button: DeckCard): HTMLElement => {
  const node = el(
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
  if (button.disabledReason !== undefined) {
    node.disabled = true;
    node.title = button.disabledReason;
  }
  node.addEventListener('click', () =>
    vscode.postMessage({ type: 'runDeck', index: button.index }),
  );
  return node;
};

export const renderDeck = (state: PanelState): HTMLElement =>
  section('덱', el('div', 'deck', ...state.deck.map(renderDeckButton)));
