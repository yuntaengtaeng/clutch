import { locationLabel, type GearLocation } from '@clutch/core/gear/chatReply';
import type { GearRecordKind } from '@clutch/core/gear/records';
import type { GearCard } from '@clutch/protocol';
import { useEffect, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { iconButton } from '../../shared/ui/Section';
import { ellipsis } from '../../shared/ui/styles';
import { ChatView } from './ChatView';
import { GearFace } from './GearFace';
import { PillInput } from './PillInput';
import { DecisionsView, MemoryView, muted, RecordsView } from './RecordsView';

type View = 'chat' | GearRecordKind | 'knowledge' | 'memory';

/** 머리의 기록 버튼을 눌러야 보이는 목록 */
const RECORD_VIEWS: { view: View; label: string }[] = [
  { view: 'notice', label: '알림' },
  { view: 'task', label: '일' },
  { view: 'knowledge', label: '지식' },
  { view: 'memory', label: '기억' },
];

export const countPill = css({
  flex: 'none',
  px: '2',
  borderRadius: 'full',
  bg: 'accent',
  color: 'accent.fg',
  fontWeight: 'semibold',
});

/** 입력창 위 첨부 칩, 누르면 보낼지 말지 */
const AttachChip = ({
  location,
  on,
  onToggle,
}: {
  location: GearLocation;
  on: boolean;
  onToggle: () => void;
}) => (
  <button
    className={cx(
      'gear-attach',
      css({
        alignSelf: 'flex-start',
        display: 'flex',
        alignItems: 'center',
        gap: '1',
        maxW: 'full',
        py: '0',
        px: '2',
        border: 'base',
        borderRadius: 'full',
        bg: 'surface',
        color: 'fg',
        cursor: 'pointer',
        _hover: { borderColor: 'accent' },
        '&[aria-pressed=false]': { opacity: 'dim' },
      }),
    )}
    aria-pressed={on}
    title="보내면 기어가 이 위치를 함께 봐요"
    onClick={onToggle}
  >
    <span className="codicon codicon-attach" />
    <span
      className={css(ellipsis, {
        '[aria-pressed=false] &': { textDecoration: 'line-through' },
      })}
    >
      {locationLabel(location)}
    </span>
    {!on && <span className={css({ flex: 'none' })}>안 보냄</span>}
  </button>
);

/** 기어에게 말하기, 첨부 칩이 켜져 있으면 위치도 함께 */
const ChatInput = ({
  gear,
  autoFocus,
}: {
  gear: GearCard;
  autoFocus: boolean;
}) => {
  const [attach, setAttach] = useState(true);
  const { location } = gear;
  return (
    <div
      className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}
    >
      {location !== undefined && (
        <AttachChip
          location={location}
          on={attach}
          onToggle={() => setAttach(!attach)}
        />
      )}
      <PillInput
        placeholder="기어에게 말하기"
        disabled={gear.busy}
        autoFocus={autoFocus}
        onSubmit={(text) =>
          vscode.postMessage({
            type: 'gearSend',
            text,
            ...(attach && location !== undefined && { location }),
          })
        }
      />
    </div>
  );
};

const BottomInput = ({
  gear,
  view,
  focusInput,
}: {
  gear: GearCard;
  view: View;
  focusInput: boolean;
}) => {
  if (view === 'task')
    return (
      <PillInput
        placeholder="맡길 일 (새 worktree 세션)"
        disabled={gear.busy}
        onSubmit={(text) => vscode.postMessage({ type: 'gearDispatch', text })}
      />
    );
  if (view === 'memory')
    return (
      <PillInput
        placeholder="기억할 것 (예: 커밋은 한국어로)"
        onSubmit={(text) => vscode.postMessage({ type: 'gearAddMemory', text })}
      />
    );
  return <ChatInput gear={gear} autoFocus={focusInput} />;
};

/** 패널 위로 올라오는 기어 시트, 바깥이나 Esc로 닫기 */
export const GearSheet = ({
  gear,
  focusInput = false,
  onClose,
}: {
  gear: GearCard;
  /** 대화 입력창에 바로 포커스 */
  focusInput?: boolean;
  onClose: () => void;
}) => {
  const [view, setView] = useState<View>('chat');
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div
        className={css({
          position: 'fixed',
          inset: '0',
          zIndex: 'sheet',
          bg: 'scrim',
        })}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-label="기어"
        className={cx(
          'gear-sheet',
          css({
            position: 'fixed',
            top: '16',
            right: '0',
            bottom: '0',
            left: '0',
            zIndex: 'sheet',
            display: 'flex',
            flexDirection: 'column',
            gap: '3',
            pt: '2',
            px: '3',
            pb: '3',
            borderTopWidth: 'thin',
            borderTopStyle: 'solid',
            borderTopColor: 'border',
            borderTopRadius: 'xl',
            bg: 'sheet',
            boxShadow: 'sheet',
            animation: 'sheetIn',
          }),
        )}
      >
        <button
          className={css({
            alignSelf: 'center',
            w: '8',
            h: '1',
            p: '0',
            borderWidth: 'none',
            borderRadius: 'full',
            bg: 'border',
            cursor: 'pointer',
          })}
          aria-label="닫기"
          onClick={onClose}
        />
        <div
          className={css({ display: 'flex', alignItems: 'center', gap: '2' })}
        >
          <GearFace mood={gear.mood} size={24} busy={gear.busy} />
          <strong className={css({ fontWeight: 'semibold' })}>기어</strong>
          {gear.openCount > 0 && (
            <span className={countPill} title="열린 알림">
              알림 {gear.openCount}
            </span>
          )}
          <span className={cx(muted, css({ ml: 'auto' }))}>
            오늘 {gear.usageToday}
          </span>
          <button
            className={cx('codicon codicon-history', iconButton)}
            aria-label="기록"
            title="알림, 일, 지식, 기억"
            aria-pressed={view !== 'chat'}
            onClick={() => setView(view === 'chat' ? 'notice' : 'chat')}
          />
          <button
            className={cx('codicon codicon-chevron-down', iconButton)}
            aria-label="닫기"
            title="닫기"
            onClick={onClose}
          />
        </div>
        {view !== 'chat' && (
          <div
            className={css({ display: 'flex', alignItems: 'center', gap: '1' })}
          >
            <button
              className={cx('codicon codicon-arrow-left', iconButton)}
              aria-label="대화로"
              title="대화로"
              onClick={() => setView('chat')}
            />
            <div
              role="tablist"
              className={css({ display: 'flex', flexWrap: 'wrap', gap: '1' })}
            >
              {RECORD_VIEWS.map((item) => (
                <button
                  key={item.view}
                  role="tab"
                  aria-selected={view === item.view}
                  className={css({
                    py: '0',
                    px: '3',
                    border: 'base',
                    borderRadius: 'full',
                    bg: 'transparent',
                    color: 'fg.muted',
                    whiteSpace: 'nowrap',
                    _hover: { color: 'fg' },
                    '&[aria-selected=true]': {
                      borderColor: 'accent',
                      bg: 'accent',
                      color: 'accent.fg',
                      fontWeight: 'semibold',
                    },
                  })}
                  onClick={() => setView(item.view)}
                >
                  {item.label}
                  {item.view === 'notice' &&
                    gear.openCount > 0 &&
                    ` ${gear.openCount}`}
                </button>
              ))}
            </div>
          </div>
        )}
        {view === 'chat' ? (
          <ChatView gear={gear} onOpenView={setView} />
        ) : (
          <div
            className={css({
              flex: '1',
              minH: '0',
              display: 'flex',
              flexDirection: 'column',
              gap: '3',
              overflowY: 'auto',
            })}
          >
            {view === 'memory' && <MemoryView gear={gear} />}
            {view === 'knowledge' && <DecisionsView gear={gear} />}
            {(view === 'notice' || view === 'task') && (
              <RecordsView gear={gear} kind={view} />
            )}
          </div>
        )}
        <BottomInput gear={gear} view={view} focusInput={focusInput} />
      </div>
    </>
  );
};
