import type { GearRecordKind } from '@clutch/core/gear/records';
import type { GearCard } from '@clutch/protocol';
import { type FormEvent, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { iconButton, Section } from '../../shared/ui/Section';
import {
  ellipsis,
  emptyText,
  list,
  rowBox,
  toggleChip,
} from '../../shared/ui/styles';

type Tab = GearRecordKind | 'memory';

const TABS: { tab: Tab; label: string }[] = [
  { tab: 'notice', label: '알림' },
  { tab: 'task', label: '일' },
  { tab: 'knowledge', label: '지식' },
  { tab: 'memory', label: '기억' },
];

const face = css({
  flex: 'none',
  fontFamily: 'mono',
  color: 'accent',
});

const input = css({
  flex: '1',
  minW: '0',
  py: '1',
  px: '2',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  color: 'fg',
});

/** 한 줄 입력과 보내기, 보낸 뒤 입력 칸 초기화 */
const LineInput = ({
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
    <form className={css({ display: 'flex', gap: '1' })} onSubmit={submit}>
      <input
        className={input}
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className={cx('codicon codicon-send', iconButton)}
        aria-label="보내기"
        disabled={disabled}
      />
    </form>
  );
};

const Records = ({ gear, kind }: { gear: GearCard; kind: GearRecordKind }) => {
  const items = gear.records.filter((record) => record.kind === kind);
  if (items.length === 0) return <p className={emptyText}>아직 없음</p>;
  return (
    <div className={list}>
      {items.map((record) => (
        <details
          key={record.id}
          className={cx(
            'gear-record',
            record.state === 'closed' && css({ opacity: 'disabled' }),
          )}
        >
          <summary className={css(rowBox, { cursor: 'pointer' })}>
            <span className={css(ellipsis, { flex: '1' })}>{record.title}</span>
            {(record.kind === 'task' || record.sessionId !== undefined) && (
              <button
                className={cx(
                  `codicon codicon-${record.kind === 'task' ? 'terminal' : 'go-to-file'}`,
                  iconButton,
                )}
                aria-label={
                  record.kind === 'task' ? '터미널 열기' : '시프트 열기'
                }
                title={record.kind === 'task' ? '터미널 열기' : '시프트 열기'}
                onClick={() =>
                  vscode.postMessage({ type: 'gearOpenRecord', id: record.id })
                }
              />
            )}
            {record.state === 'open' && (
              <button
                className={cx('codicon codicon-check', iconButton)}
                aria-label="지난 것으로"
                title="지난 것으로"
                onClick={() =>
                  vscode.postMessage({ type: 'gearCloseRecord', id: record.id })
                }
              />
            )}
          </summary>
          {record.detail !== undefined && (
            <p
              className={css({
                m: '0',
                py: '2',
                px: '3',
                whiteSpace: 'pre-wrap',
                color: 'fg.muted',
              })}
            >
              {record.detail}
            </p>
          )}
        </details>
      ))}
    </div>
  );
};

const Memory = ({ gear }: { gear: GearCard }) => (
  <div className={list}>
    {gear.memory.map((line, index) => (
      <div key={`${index}:${line}`} className={css(rowBox)}>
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
    <LineInput
      placeholder="기억할 것 (예: 커밋은 한국어로)"
      onSubmit={(text) => vscode.postMessage({ type: 'gearAddMemory', text })}
    />
  </div>
);

const Chat = ({ gear }: { gear: GearCard }) => (
  <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
    {gear.chat.map((entry) => (
      <p
        key={`${entry.at}:${entry.role}`}
        className={cx(
          'gear-chat',
          css({
            m: '0',
            whiteSpace: 'pre-wrap',
            color: entry.role === 'user' ? 'fg.muted' : 'fg',
          }),
        )}
      >
        {entry.role === 'gear' && <span className={face}>{gear.face} </span>}
        {entry.text}
      </p>
    ))}
    <LineInput
      placeholder="기어에게 말하기"
      disabled={gear.busy}
      onSubmit={(text) => vscode.postMessage({ type: 'gearSend', text })}
    />
  </div>
);

/** 기어 한 줄, 누르면 알림, 일, 지식, 기억 시트와 대화 */
export const GearSection = ({ gear }: { gear: GearCard }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('notice');
  if (!gear.enabled) return null;
  return (
    <Section title="기어">
      <button
        className={cx(
          'gear-row',
          css(rowBox, { w: 'full', _hover: { bg: 'surface.hover' } }),
        )}
        aria-expanded={open}
        title={gear.moodLabel}
        onClick={() => setOpen(!open)}
      >
        <span className={face}>{gear.face}</span>
        <span className={css(ellipsis, { flex: '1' })}>{gear.line}</span>
        {gear.openCount > 0 && (
          <span className={css({ color: 'accent', fontWeight: 'semibold' })}>
            {gear.openCount}
          </span>
        )}
      </button>
      {open && (
        <div
          className={cx(
            'gear-sheet',
            css({
              display: 'flex',
              flexDirection: 'column',
              gap: '2',
              mt: '2',
            }),
          )}
        >
          <div className={css({ display: 'flex', gap: '1' })}>
            {TABS.map((item) => (
              <button
                key={item.tab}
                className={toggleChip}
                aria-pressed={tab === item.tab}
                onClick={() => setTab(item.tab)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {tab === 'memory' ? (
            <Memory gear={gear} />
          ) : (
            <Records gear={gear} kind={tab} />
          )}
          {tab === 'task' && (
            <LineInput
              placeholder="맡길 일 (새 worktree 세션)"
              disabled={gear.busy}
              onSubmit={(text) =>
                vscode.postMessage({ type: 'gearDispatch', text })
              }
            />
          )}
          <Chat gear={gear} />
          <span className={css({ color: 'fg.muted' })}>
            오늘 {gear.usageToday}
          </span>
        </div>
      )}
    </Section>
  );
};
