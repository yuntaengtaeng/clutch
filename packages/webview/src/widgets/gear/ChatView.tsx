import type { ChatEventTarget } from '@clutch/core/gear/chatEvents';
import {
  locationLabel,
  locationName,
  proposalState,
  type ProposalState,
} from '@clutch/core/gear/chatReply';
import type { GearMood } from '@clutch/core/gear/mood';
import { isOpenNotice, type GearRecord } from '@clutch/core/gear/records';
import type { ChatEntry } from '@clutch/core/ports/GearStore';
import type { GearCard } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';
import { GearFace } from './GearFace';
import {
  actionBox,
  button,
  muted,
  primaryButton,
  RecordBody,
} from './RecordsView';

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

const MyBubble = ({ entry }: { entry: ChatEntry }) => (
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
    {entry.text}
    {entry.location !== undefined && (
      <span
        className={cx(
          'gear-attached',
          css({
            display: 'flex',
            alignItems: 'center',
            gap: '1',
            mt: '1',
            fontSize: 'sm',
            opacity: 'dim',
          }),
        )}
        title={locationLabel(entry.location)}
      >
        <span className="codicon codicon-attach" />
        {locationName(entry.location)}
      </span>
    )}
  </div>
);

type RecordView = Extract<ChatEventTarget, { kind: 'view' }>['view'];

const EVENT_ICONS: Record<RecordView | 'reverse' | 'shift', string> = {
  reverse: 'git-commit',
  shift: 'checklist',
  task: 'git-branch',
  knowledge: 'book',
  notice: 'bell',
};

/** 대화 사이 가운데 활동 줄, 누르면 그 자리로 */
const EventLine = ({
  entry,
  onOpenView,
}: {
  entry: ChatEntry & Required<Pick<ChatEntry, 'event'>>;
  onOpenView: (view: RecordView) => void;
}) => {
  const { target } = entry.event;
  const kind = target.kind === 'view' ? target.view : target.kind;
  const open = () => {
    if (target.kind === 'view') onOpenView(target.view);
    else if (target.kind === 'shift')
      vscode.postMessage({ type: 'openShift', sessionId: target.sessionId });
    else
      vscode.postMessage({
        type: 'openReverse',
        uri: target.uri,
        line: target.line,
        ...(target.symbol !== undefined && { symbol: target.symbol }),
      });
  };
  return (
    <button
      className={cx(
        'gear-event',
        css({
          alignSelf: 'center',
          display: 'flex',
          alignItems: 'center',
          gap: '1',
          maxW: 'full',
          py: '0',
          px: '2',
          borderWidth: 'none',
          borderRadius: 'full',
          bg: 'transparent',
          color: 'fg.muted',
          fontSize: 'sm',
          cursor: 'pointer',
          _hover: { color: 'fg', bg: 'surface.hover' },
        }),
      )}
      data-kind={kind}
      title={entry.text}
      onClick={open}
    >
      <span className={`codicon codicon-${EVENT_ICONS[kind]}`} />
      <span className={css(ellipsis)}>{entry.text}</span>
    </button>
  );
};

const PROPOSAL_TEXT = {
  knowledge: {
    ask: '지식에 기록할까요?',
    accept: '기록',
    saved: '✓ 지식에 남겼어요',
  },
  memory: { ask: '기억해 둘까요?', accept: '기억', saved: '✓ 기억해 둘게요' },
};

/** 기어가 기록이나 기억을 제안한 답, 알림 카드와 같은 버튼 상자 */
const ProposalCard = ({
  entry,
  state,
}: {
  entry: ChatEntry & Required<Pick<ChatEntry, 'proposal'>>;
  state: ProposalState;
}) => {
  const { proposal, location } = entry;
  const text = PROPOSAL_TEXT[proposal.kind];
  return (
    <div className="gear-proposal" data-state={state}>
      {entry.text}
      <strong
        className={css({ display: 'block', mt: '2', fontWeight: 'semibold' })}
      >
        {text.ask}
      </strong>
      {proposal.kind === 'knowledge' && location !== undefined && (
        <p
          className={cx(
            muted,
            css({ display: 'flex', alignItems: 'center', gap: '1', mt: '1' }),
          )}
        >
          <span className="codicon codicon-attach" />
          {locationLabel(location)}
        </p>
      )}
      <div
        className={css({
          mt: '2',
          p: '2',
          border: 'base',
          borderRadius: 'md',
          bg: 'sheet',
        })}
      >
        <strong className={css({ display: 'block', fontWeight: 'semibold' })}>
          {proposal.title}
        </strong>
        {proposal.text}
      </div>
      {state === 'pending' ? (
        <div className={actionBox}>
          <button
            className={primaryButton}
            onClick={() =>
              vscode.postMessage({ type: 'gearAcceptProposal', at: entry.at })
            }
          >
            {text.accept}
          </button>
          <button
            className={button}
            onClick={() =>
              vscode.postMessage({ type: 'gearDeclineProposal', at: entry.at })
            }
          >
            아니요
          </button>
        </div>
      ) : (
        <p className={cx(muted, css({ mt: '2' }))}>
          {state === 'saved' ? text.saved : '기록하지 않았어요'}
        </p>
      )}
    </div>
  );
};

/** 열린 알림과 대화, 활동 줄을 시간 순으로 */
export const ChatView = ({
  gear,
  onOpenView,
}: {
  gear: GearCard;
  /** 활동 줄이 가리키는 기록 화면 */
  onOpenView: (view: RecordView) => void;
}) => {
  const notices = gear.records.filter(isOpenNotice);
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
        ) : item.entry.event !== undefined ? (
          <EventLine
            key={`${item.at}:event`}
            entry={{ ...item.entry, event: item.entry.event }}
            onOpenView={onOpenView}
          />
        ) : item.entry.role === 'user' ? (
          <MyBubble key={`${item.at}:user`} entry={item.entry} />
        ) : item.entry.proposal !== undefined ? (
          <GearBubble
            key={`${item.at}:gear`}
            mood={gear.mood}
            className="gear-chat"
          >
            <ProposalCard
              entry={{ ...item.entry, proposal: item.entry.proposal }}
              state={proposalState(gear.chat, item.at)}
            />
          </GearBubble>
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
