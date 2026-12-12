import type { DeckCard, DeckMenuContext, PanelState } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { DeckFace, deckGrid } from '../../entities/deck/DeckFace';
import { vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { emptyText } from '../../shared/ui/styles';

const EMPTY_GUIDE = '덱이 비어 있음. 오른쪽 위 + 버튼으로 추가';

/** disabled 속성은 우클릭 메뉴까지 막아서 aria-disabled로 비활성 표시 */
const DeckButton = ({ button }: { button: DeckCard }) => {
  const disabled = button.disabledReason !== undefined;
  const menu: DeckMenuContext = {
    webviewSection: 'deck',
    source: button.source,
    index: button.index,
    preventDefaultContextMenuItems: true,
  };
  return (
    <DeckFace
      label={button.label}
      hint={button.hint}
      icon={button.icon}
      aria-disabled={disabled ? 'true' : undefined}
      title={button.disabledReason ?? button.tooltip ?? ''}
      data-vscode-context={JSON.stringify(menu)}
      onClick={() => {
        if (disabled) return;
        vscode.postMessage({
          type: 'runDeck',
          source: button.source,
          index: button.index,
        });
      }}
    />
  );
};

const divider = css({
  display: 'flex',
  alignItems: 'center',
  gap: '2',
  mt: '3',
  mb: '2',
  color: 'fg.muted',
  _after: {
    content: '""',
    flex: '1',
    borderTop: 'base',
  },
});

/** 개인 덱 아래에 구분선과 함께 열린 프로젝트의 덱 */
export const DeckSection = ({ state }: { state: PanelState }) => {
  const personal = state.deck.filter((card) => card.source === 'personal');
  const project = state.deck.filter((card) => card.source === 'project');
  return (
    <Section
      title="덱"
      action={{
        icon: 'add',
        label: '덱에 버튼 추가',
        onClick: () => vscode.postMessage({ type: 'addDeckButton' }),
      }}
    >
      {state.deck.length === 0 && <p className={emptyText}>{EMPTY_GUIDE}</p>}
      {personal.length > 0 && (
        <div className={deckGrid}>
          {personal.map((button) => (
            <DeckButton key={button.index} button={button} />
          ))}
        </div>
      )}
      {project.length > 0 && (
        <>
          {/* deck-divider는 smoke 선택자 */}
          <div className={cx('deck-divider', divider)}>
            {state.folderName ?? ''} 프로젝트
          </div>
          <div className={deckGrid}>
            {project.map((button) => (
              <DeckButton key={button.index} button={button} />
            ))}
          </div>
        </>
      )}
    </Section>
  );
};
