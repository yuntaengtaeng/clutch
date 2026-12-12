import type { GearMood } from '@clutch/core/gear/mood';
import type { GearRecord, GearRecordKind } from '@clutch/core/gear/records';
import type { GearCard } from '@clutch/protocol';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { iconButton, Section } from '../../shared/ui/Section';
import { ellipsis } from '../../shared/ui/styles';
import { GEAR_FACES } from './faces';

type View = 'chat' | GearRecordKind | 'memory';

/** 머리의 기록 버튼을 눌러야 보이는 목록 */
const RECORD_VIEWS: { view: View; label: string }[] = [
  { view: 'notice', label: '알림' },
  { view: 'task', label: '일' },
  { view: 'knowledge', label: '지식' },
  { view: 'memory', label: '기억' },
];

const faceStyle = css({
  flex: 'none',
  overflow: 'visible',
  '& .eyes': { transformOrigin: '40px 40px', animation: 'blink' },
  '&[data-busy=true] .ant': {
    transformOrigin: '40px 18px',
    animation: 'wiggle',
  },
});

/** 기분에 맞는 기어 얼굴, 일하는 중이면 더듬이 흔들기 */
const GearFace = ({
  mood,
  size,
  busy = false,
}: {
  mood: GearMood;
  size: number;
  busy?: boolean;
}) => (
  <svg
    className={faceStyle}
    data-busy={busy}
    width={size}
    height={size}
    viewBox="-4 -4 88 88"
    fill="none"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: GEAR_FACES[mood] }}
  />
);

const countPill = css({
  flex: 'none',
  px: '2',
  borderRadius: 'full',
  bg: 'accent',
  color: 'accent.fg',
  fontWeight: 'semibold',
});

const button = css({
  py: '1',
  px: '3',
  border: 'base',
  borderRadius: 'md',
  bg: 'transparent',
  color: 'fg',
  textAlign: 'center',
  _hover: { borderColor: 'accent', color: 'accent' },
});

const primaryButton = css({
  py: '1',
  px: '3',
  border: 'base',
  borderColor: 'accent',
  borderRadius: 'md',
  bg: 'accent',
  color: 'accent.fg',
  fontWeight: 'semibold',
  textAlign: 'center',
  _hover: { opacity: 'dim' },
});

const muted = css({ m: '0', color: 'fg.muted', whiteSpace: 'pre-wrap' });

/** 둥근 입력 막대와 라임 보내기 버튼, 보낸 뒤 입력 칸 초기화 */
const PillInput = ({
  placeholder,
  disabled = false,
  onSubmit,
}: {
  placeholder: string;
  disabled?: boolean;
  onSubmit: (text: string) => void;
}) => {
  const [text, setText] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === '' || disabled) return;
    onSubmit(text.trim());
    setText('');
  };
  return (
    <form
      className={css({
        display: 'flex',
        alignItems: 'center',
        gap: '2',
        py: '1',
        pr: '1',
        pl: '3',
        border: 'base',
        borderRadius: 'full',
        bg: 'surface',
        _focusWithin: { borderColor: 'accent' },
      })}
      onSubmit={submit}
    >
      <input
        className={css({
          flex: '1',
          minW: '0',
          p: '0',
          borderWidth: 'none',
          bg: 'transparent',
          color: 'fg',
          _focus: { outlineStyle: 'none' },
        })}
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className={cx(
          'codicon codicon-arrow-up',
          css({
            flex: 'none',
            display: 'grid',
            placeItems: 'center',
            w: '6',
            h: '6',
            p: '0',
            borderWidth: 'none',
            borderRadius: 'full',
            bg: 'accent',
            color: 'accent.fg',
            _disabled: { opacity: 'disabled', cursor: 'not-allowed' },
          }),
        )}
        aria-label="보내기"
        disabled={disabled}
      />
    </form>
  );
};

/** 기어가 왼쪽에서 하는 말풍선 */
const GearBubble = ({
  mood,
  className,
  children,
}: {
  mood: GearMood;
  className?: string;
  children: ReactNode;
}) => (
  <div
    className={cx(
      className,
      css({ display: 'flex', alignItems: 'flex-start', gap: '2' }),
    )}
  >
    <GearFace mood={mood} size={32} />
    <div
      className={css({
        minW: '0',
        py: '2',
        px: '3',
        borderRadius: 'lg',
        borderTopLeftRadius: 'sm',
        bg: 'surface.hover',
        whiteSpace: 'pre-wrap',
      })}
    >
      {children}
    </div>
  </div>
);

const MyBubble = ({ text }: { text: string }) => (
  <div
    className={cx(
      'gear-chat',
      css({
        alignSelf: 'flex-end',
        maxW: 'full',
        py: '2',
        px: '3',
        borderRadius: 'lg',
        borderTopRightRadius: 'sm',
        bg: 'accent',
        color: 'accent.fg',
        whiteSpace: 'pre-wrap',
      }),
    )}
  >
    {text}
  </div>
);

const openLabel = (record: GearRecord): string | undefined => {
  if (record.kind === 'task') return '터미널 열기';
  if (record.sessionId === undefined) return undefined;
  return record.topic === 'conflict' ? '계획에서 보기' : '시프트 열기';
};

/** 여는 버튼과 지난 것으로 버튼 */
const RecordActions = ({ record }: { record: GearRecord }) => {
  const open = openLabel(record);
  if (open === undefined && record.state === 'closed') return null;
  return (
    <div
      className={css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
        mt: '2',
        p: '2',
        border: 'base',
        borderRadius: 'md',
        bg: 'sheet',
      })}
    >
      {open !== undefined && (
        <button
          className={primaryButton}
          onClick={() =>
            vscode.postMessage({ type: 'gearOpenRecord', id: record.id })
          }
        >
          {open}
        </button>
      )}
      {record.state === 'open' && (
        <button
          className={button}
          onClick={() =>
            vscode.postMessage({ type: 'gearCloseRecord', id: record.id })
          }
        >
          지난 것으로
        </button>
      )}
    </div>
  );
};

const RecordBody = ({ record }: { record: GearRecord }) => (
  <>
    <strong className={css({ fontWeight: 'semibold' })}>{record.title}</strong>
    {record.detail !== undefined && (
      <p className={cx(muted, css({ mt: '1' }))}>{record.detail}</p>
    )}
    <RecordActions record={record} />
  </>
);

/** 열린 알림과 대화를 시간 순으로 */
const ChatView = ({ gear }: { gear: GearCard }) => {
  const notices = gear.records.filter(
    (record) => record.kind === 'notice' && record.state === 'open',
  );
  const items: ({ at: number } & (
    { record: GearRecord } | { entry: GearCard['chat'][number] }
  ))[] = [
    ...notices.map((record) => ({ at: record.at, record })),
    ...gear.chat.map((entry) => ({ at: entry.at, entry })),
  ].sort((a, b) => a.at - b.at);
  return (
    <>
      {items.length === 0 && !gear.busy && (
        <p className={cx(muted, css({ m: 'auto', textAlign: 'center' }))}>
          지난 작업, 결정, 맡길 일을 물어보세요
        </p>
      )}
      {items.map((item) =>
        'record' in item ? (
          <GearBubble
            key={item.record.id}
            mood={gear.mood}
            className="gear-record"
          >
            <RecordBody record={item.record} />
          </GearBubble>
        ) : item.entry.role === 'user' ? (
          <MyBubble key={`${item.at}:user`} text={item.entry.text} />
        ) : (
          <GearBubble
            key={`${item.at}:gear`}
            mood={gear.mood}
            className="gear-chat"
          >
            {item.entry.text}
          </GearBubble>
        ),
      )}
      {gear.busy && (
        <GearBubble mood={gear.mood}>
          <span className={css({ animation: 'pulse' })}>…</span>
        </GearBubble>
      )}
    </>
  );
};

const cardStyle = css({
  p: '3',
  border: 'base',
  borderRadius: 'lg',
  bg: 'surface',
  '&[data-state=closed]': { opacity: 'disabled' },
});

const RecordsView = ({
  gear,
  kind,
}: {
  gear: GearCard;
  kind: GearRecordKind;
}) => {
  const items = gear.records.filter((record) => record.kind === kind);
  if (items.length === 0) return <p className={muted}>아직 없어요</p>;
  return (
    <>
      {items.map((record) => (
        <div
          key={record.id}
          className={cx('gear-record', cardStyle)}
          data-state={record.state}
        >
          <RecordBody record={record} />
        </div>
      ))}
    </>
  );
};

const MemoryView = ({ gear }: { gear: GearCard }) =>
  gear.memory.length === 0 ? (
    <p className={muted}>기억해 둔 것이 없어요</p>
  ) : (
    <>
      {gear.memory.map((line, index) => (
        <div
          key={`${index}:${line}`}
          className={cx(
            cardStyle,
            css({ display: 'flex', alignItems: 'center', gap: '2', py: '2' }),
          )}
        >
          <span className={css({ flex: '1' })}>{line}</span>
          <button
            className={cx('codicon codicon-close', iconButton)}
            aria-label="잊기"
            title="잊기"
            onClick={() =>
              vscode.postMessage({ type: 'gearRemoveMemory', index })
            }
          />
        </div>
      ))}
    </>
  );

const BottomInput = ({ gear, view }: { gear: GearCard; view: View }) => {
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
  return (
    <PillInput
      placeholder="기어에게 말하기"
      disabled={gear.busy}
      onSubmit={(text) => vscode.postMessage({ type: 'gearSend', text })}
    />
  );
};

/** 패널 위로 올라오는 기어 시트, 바깥이나 Esc로 닫기 */
const GearSheet = ({
  gear,
  onClose,
}: {
  gear: GearCard;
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
          <span className={cx(muted, css({ ml: 'auto' }))}>
            오늘 {gear.usageToday}
          </span>
          <button
            className={cx(
              'codicon codicon-history',
              iconButton,
              css({ position: 'relative' }),
            )}
            aria-label="기록"
            title="알림, 일, 지식, 기억"
            aria-pressed={view !== 'chat'}
            onClick={() => setView(view === 'chat' ? 'notice' : 'chat')}
          >
            {gear.openCount > 0 && (
              <span
                className={cx(
                  countPill,
                  css({
                    position: 'absolute',
                    top: '0',
                    right: '0',
                    display: 'grid',
                    placeItems: 'center',
                    minW: '4',
                    h: '4',
                    px: '1',
                    boxSizing: 'border-box',
                    fontFamily: 'vscode',
                    fontSize: 'sm',
                    lineHeight: '1',
                    transform: 'translate(40%, -40%)',
                  }),
                )}
              >
                {gear.openCount}
              </span>
            )}
          </button>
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
          {view === 'chat' && <ChatView gear={gear} />}
          {view === 'memory' && <MemoryView gear={gear} />}
          {view !== 'chat' && view !== 'memory' && (
            <RecordsView gear={gear} kind={view} />
          )}
        </div>
        <BottomInput gear={gear} view={view} />
      </div>
    </>
  );
};

/** 기어 한 줄, 누르면 시트 */
export const GearSection = ({ gear }: { gear: GearCard }) => {
  const [open, setOpen] = useState(false);
  if (!gear.enabled) return null;
  const alert = gear.openCount > 0;
  return (
    <Section title="기어">
      <button
        className={cx(
          'gear-row',
          css({
            display: 'flex',
            alignItems: 'center',
            gap: '2',
            w: 'full',
            py: '1',
            px: '2',
            border: 'base',
            borderRadius: 'lg',
            bg: 'surface',
            color: 'fg.muted',
            textAlign: 'left',
            cursor: 'pointer',
            _hover: { bg: 'surface.hover' },
            '&[data-alert=true]': { borderColor: 'accent.line', color: 'fg' },
          }),
        )}
        data-alert={alert}
        aria-expanded={open}
        title={gear.moodLabel}
        onClick={() => setOpen(true)}
      >
        <GearFace mood={gear.mood} size={32} busy={gear.busy} />
        <span className={css(ellipsis, { flex: '1' })}>{gear.line}</span>
        {alert && <span className={countPill}>{gear.openCount}</span>}
      </button>
      {open && <GearSheet gear={gear} onClose={() => setOpen(false)} />}
    </Section>
  );
};
