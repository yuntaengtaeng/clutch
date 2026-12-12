import type { SetupCard, SetupState, ToSetup } from '@clutch/protocol';
import { type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { DeckFace, deckGrid } from '../../entities/deck/DeckFace';
import { setupVscode, useHostMessages } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { emptyText } from '../../shared/ui/styles';

const sendReady = () => setupVscode.postMessage({ type: 'setupReady' });

/** 고른 개수, 다시 연 경우에는 지금 덱과 비교해 바뀐 개수 */
const summaryText = (
  personal: SetupCard[],
  scripts: SetupCard[],
  firstRun: boolean,
  isSelected: (card: SetupCard) => boolean,
): string => {
  const count = (cards: SetupCard[]) => cards.filter(isSelected).length;
  const parts = [`개인 ${count(personal)}`, `프로젝트 ${count(scripts)}`];
  if (firstRun) return parts.join(' · ');
  const all = [...personal, ...scripts];
  const added = all.filter((card) => isSelected(card) && !card.inDeck).length;
  const removed = all.filter((card) => !isSelected(card) && card.inDeck).length;
  if (added > 0) parts.push(`${added}개 추가`);
  if (removed > 0) parts.push(`${removed}개 빠짐`);
  return parts.join(' · ');
};

const Area = ({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children?: ReactNode;
}) => (
  <section className={css({ mt: '6' })}>
    <h2 className={css({ m: '0', mb: '1', fontSize: 'md' })}>{title}</h2>
    <p className={emptyText}>{note}</p>
    {children}
  </section>
);

/** 덱 세팅하기 에디터 탭 */
export const SetupPage = () => {
  const [state, setState] = useState<SetupState>();
  // 사이드바에서 덱이 바뀌어 다시 그려도 사용자가 바꾼 선택 유지
  const [choices, setChoices] = useState<ReadonlyMap<string, boolean>>(
    new Map(),
  );
  useHostMessages<ToSetup>((message) => setState(message.state), sendReady);
  if (state === undefined) return null;

  const isSelected = (card: SetupCard) =>
    choices.get(card.key) ?? card.selected;
  const personal = state.personal.flatMap((group) => group.items);
  const scripts = 'scripts' in state.project ? state.project.scripts : [];

  const toggleGrid = (cards: SetupCard[]) => (
    <div className={deckGrid}>
      {cards.map((card) => (
        <DeckFace
          key={card.key}
          label={card.label}
          hint={card.hint}
          icon={card.icon}
          aria-pressed={isSelected(card)}
          onClick={() =>
            setChoices(new Map(choices).set(card.key, !isSelected(card)))
          }
        />
      ))}
    </div>
  );

  const keys = (cards: SetupCard[]) =>
    cards.filter(isSelected).map((card) => card.key);

  return (
    <div className={css({ maxW: 'page', mx: 'auto', pt: '6', px: '4' })}>
      <header>
        <h1 className={css({ m: '0', mb: '1', fontSize: 'lg' })}>
          덱 세팅하기
        </h1>
        <p className={emptyText}>
          누르면 바로 실행되는 버튼을 골라요. 나중에 사이드바 덱의 + 버튼이나
          우클릭으로 언제든 바꿀 수 있어요.
        </p>
      </header>
      <Area
        title="모든 프로젝트 · 개인 덱"
        note="설정 동기화로 다른 기기에도 따라와요"
      >
        {state.personal.map((group) => (
          <div key={group.title} className={css({ mt: '3' })}>
            <h3
              className={css({
                m: '0',
                mb: '2',
                fontSize: 'sm',
                fontWeight: 'semibold',
                color: 'fg.muted',
              })}
            >
              {group.title}
            </h3>
            {toggleGrid(group.items)}
          </div>
        ))}
      </Area>
      {'scripts' in state.project ? (
        <Area
          title={`${state.project.folderName}에서만 · 프로젝트 덱`}
          note="이 폴더에만 저장돼요. 설명은 실제 실행되는 명령이에요"
        >
          <div className={css({ mt: '3' })}>
            {toggleGrid(state.project.scripts)}
          </div>
        </Area>
      ) : (
        <Area
          title="이 프로젝트에서만 · 프로젝트 덱"
          note={state.project.notice}
        />
      )}
      <footer
        className={css({
          position: 'sticky',
          bottom: '0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '3',
          mt: '6',
          pt: '3',
          pb: '4',
          borderTop: 'base',
          bg: 'bg',
        })}
      >
        <div
          className={css({
            display: 'flex',
            flexDirection: 'column',
            gap: '1',
          })}
        >
          {/* setup-summary는 smoke 선택자 */}
          <span
            className={cx('setup-summary', css({ fontWeight: 'semibold' }))}
          >
            {summaryText(personal, scripts, state.firstRun, isSelected)}
          </span>
          {state.firstRun && (
            <span className={emptyText}>건너뛰면 지금 덱 그대로 시작해요</span>
          )}
        </div>
        <div className={css({ display: 'flex', gap: '2' })}>
          <button
            // primary-action은 smoke 선택자
            className={cx(
              'primary-action',
              css({
                py: '2',
                px: '4',
                borderWidth: 'none',
                borderRadius: 'full',
                bg: 'accent',
                color: 'accent.fg',
                fontWeight: 'semibold',
              }),
            )}
            onClick={() =>
              setupVscode.postMessage({
                type: 'saveDeck',
                personal: keys(personal),
                project: keys(scripts),
              })
            }
          >
            덱 저장
          </button>
          <ActionButton
            label={state.firstRun ? '건너뛰기' : '닫기'}
            onClick={() => setupVscode.postMessage({ type: 'closeSetup' })}
          />
        </div>
      </footer>
    </div>
  );
};
