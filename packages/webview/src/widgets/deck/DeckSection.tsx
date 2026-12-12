import type {
  DeckCard,
  DeckMenuContext,
  DeckSource,
  PanelState,
} from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { DeckFace, deckGrid } from '../../entities/deck/DeckFace';
import { vscode } from '../../shared/api/host';
import { useSortable } from '../../shared/lib/useSortable';
import { Section } from '../../shared/ui/Section';
import { emptyText } from '../../shared/ui/styles';

const EMPTY_GUIDE = '덱이 비어 있음. 오른쪽 위 + 버튼으로 추가';

const dragState = css({
  touchAction: 'none',
  '&[data-dragging=true]': { opacity: 'dim' },
  '&[data-drop=true]': { borderColor: 'accent' },
});

/** disabled 속성은 우클릭 메뉴까지 막아서 aria-disabled로 비활성 표시, 끌면 순서 바꾸기 */
const DeckButton = ({
  button,
  sort,
}: {
  button: DeckCard;
  sort: ReturnType<typeof useSortable>;
}) => {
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
      title={button.disabledReason ?? button.tooltip ?? '끌어서 순서 바꾸기'}
      data-vscode-context={JSON.stringify(menu)}
      ref={sort.itemRef(button.index)}
      className={dragState}
      data-dragging={sort.drag?.from === button.index}
      data-drop={
        sort.drag !== undefined &&
        sort.drag.over === button.index &&
        sort.drag.from !== button.index
      }
      onPointerDown={sort.handleProps(button.index).onPointerDown}
      onClick={() => {
        if (sort.consumeDrag() || disabled) return;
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

const useDeckSort = (source: DeckSource, count: number) =>
  useSortable(count, (from, to) =>
    vscode.postMessage({ type: 'moveDeckButton', source, from, to }),
  );

/** 개인 덱 아래에 구분선과 함께 열린 프로젝트의 덱 */
export const DeckSection = ({ state }: { state: PanelState }) => {
  const personal = state.deck.filter((card) => card.source === 'personal');
  const project = state.deck.filter((card) => card.source === 'project');
  const personalSort = useDeckSort('personal', personal.length);
  const projectSort = useDeckSort('project', project.length);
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
            <DeckButton
              key={button.index}
              button={button}
              sort={personalSort}
            />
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
              <DeckButton
                key={button.index}
                button={button}
                sort={projectSort}
              />
            ))}
          </div>
        </>
      )}
    </Section>
  );
};
