import type { ChatEventTarget } from '@clutch/core/gear/chatEvents';
import {
  locationLabel,
  locationName,
  proposalState,
  type ProposalState,
} from '@clutch/core/gear/chatReply';
import {
  chatDayLabel,
  chatTimeLabel,
  isSameDay,
} from '@clutch/core/gear/chatTime';
import { isOpenNotice } from '@clutch/core/gear/records';
import type { ChatEntry } from '@clutch/core/ports/GearStore';
import type { GearCard } from '@clutch/protocol';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';
import { GearFace } from './GearFace';
import {
  actionRow,
  button,
  muted,
  primaryButton,
  RecordBody,
} from './RecordsView';

/** 새 항목에 맞춰 자동으로 내리는 바닥과의 거리(px) */
const NEAR_BOTTOM = 48;

const bubble = css({
  minW: '0',
  maxW: 'bubble',
  py: '2',
  px: '3',
  borderRadius: 'lg',
  whiteSpace: 'pre-wrap',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});

/** 기어 말풍선, 묶음 안쪽 모서리는 덜 둥글게 */
const gearBubble = css({
  bg: 'surface.hover',
  borderTopLeftRadius: 'sm',
  '&[data-last=false]': { borderBottomLeftRadius: 'sm' },
});

const myBubble = css({
  bg: 'accent',
  color: 'accent.fg',
  borderTopRightRadius: 'sm',
  '&[data-last=false]': { borderBottomRightRadius: 'sm' },
});

const ChatTime = ({ at }: { at: number }) => (
  <span
    className={cx(
      'gear-time',
      css({ flex: 'none', color: 'fg.muted', fontSize: 'sm' }),
    )}
  >
    {chatTimeLabel(at)}
  </span>
);

/** 묶음 첫 말에만 얼굴, 이어지는 말은 얼굴 자리만큼 들여서 */
const GearSpeaker = ({
  mood,
  first,
}: Pick<GearCard, 'mood'> & { first: boolean }) =>
  first ? (
    <span className={css({ alignSelf: 'flex-start', display: 'flex' })}>
      <GearFace mood={mood} size={32} />
    </span>
  ) : (
    <span className={css({ flex: 'none', w: '8' })} />
  );

const MyAttachment = ({ entry }: { entry: ChatEntry }) =>
  entry.location !== undefined && (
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
  );

/** 말풍선 안에서 차례로 튀는 점 세 개 */
const TypingDots = () => (
  <span
    className={cx(
      'gear-typing',
      css({
        display: 'flex',
        alignItems: 'center',
        gap: '1',
        h: '5',
        '& > span': {
          w: '2',
          h: '2',
          borderRadius: 'full',
          bg: 'fg.muted',
          animation: 'typing',
        },
        '& > span:nth-child(2)': { animationDelay: 'step' },
        '& > span:nth-child(3)': { animationDelay: 'step2' },
      }),
    )}
    aria-label="생각 중"
  >
    <span />
    <span />
    <span />
  </span>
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
      vscode.postMessage({
        type: 'openShift',
        sessionId: target.sessionId,
        ...(target.tab !== undefined && { tab: target.tab }),
      });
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
          display: 'flex',
          alignItems: 'center',
          gap: '1',
          maxW: 'full',
          py: '0',
          px: '1',
          borderWidth: 'none',
          borderRadius: 'sm',
          bg: 'transparent',
          color: 'fg.muted',
          fontSize: 'sm',
          cursor: 'pointer',
          _hover: { color: 'fg', textDecoration: 'underline' },
          '&:focus:not(:focus-visible)': { outlineStyle: 'none' },
          _focusVisible: {
            outlineWidth: 'thin',
            outlineStyle: 'solid',
            outlineColor: 'accent',
          },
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

/** 기어가 기록이나 기억을 제안한 답, 알림 카드와 같은 버튼 줄 */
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
        <div className={actionRow}>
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

type Who = 'gear' | 'user' | 'event' | 'typing';

/** 화면의 한 줄, 같은 사람의 말이 이어지면 한 묶음 */
interface Row {
  key: string;
  at: number;
  who: Who;
  /** smoke와 확인용 이름 */
  className?: string;
  content: ReactNode;
}

const rowsOf = (
  gear: GearCard,
  now: number,
  onOpenView: (view: RecordView) => void,
): Row[] => {
  const notices = gear.records.filter(isOpenNotice);
  const rows: Row[] = [
    ...notices.map((record): Row => ({
      key: record.id,
      at: record.at,
      who: 'gear',
      className: 'gear-record',
      content: <RecordBody record={record} />,
    })),
    ...gear.chat.map((entry): Row => {
      const key = `${entry.at}:${entry.role}`;
      if (entry.event !== undefined)
        return {
          key,
          at: entry.at,
          who: 'event',
          content: (
            <EventLine
              entry={{ ...entry, event: entry.event }}
              onOpenView={onOpenView}
            />
          ),
        };
      if (entry.role === 'user')
        return {
          key,
          at: entry.at,
          who: 'user',
          className: 'gear-chat',
          content: (
            <>
              {entry.text}
              <MyAttachment entry={entry} />
            </>
          ),
        };
      return {
        key,
        at: entry.at,
        who: 'gear',
        className: 'gear-chat',
        content:
          entry.proposal !== undefined ? (
            <ProposalCard
              entry={{ ...entry, proposal: entry.proposal }}
              state={proposalState(gear.chat, entry.at)}
            />
          ) : (
            entry.text
          ),
      };
    }),
  ].sort((a, b) => a.at - b.at);
  if (gear.busy)
    rows.push({
      key: 'typing',
      at: now,
      who: 'typing',
      content: <TypingDots />,
    });
  return rows;
};

/** 같은 날 같은 사람의 말이 이어지는지, 활동 줄과 생각 중은 묶음에서 제외 */
const continues = (prev: Row | undefined, row: Row | undefined): boolean =>
  prev !== undefined &&
  row !== undefined &&
  prev.who === row.who &&
  (row.who === 'gear' || row.who === 'user') &&
  isSameDay(prev.at, row.at);

const DayDivider = ({ at, now }: { at: number; now: number }) => (
  <div
    className={cx(
      'gear-day',
      css({
        display: 'flex',
        alignItems: 'center',
        gap: '2',
        color: 'fg.muted',
        fontSize: 'sm',
        _before: {
          content: '""',
          flex: '1',
          borderTopWidth: 'thin',
          borderTopStyle: 'solid',
          borderTopColor: 'border',
        },
        _after: {
          content: '""',
          flex: '1',
          borderTopWidth: 'thin',
          borderTopStyle: 'solid',
          borderTopColor: 'border',
        },
      }),
    )}
  >
    {chatDayLabel(at, now)}
  </div>
);

const rowLayout = {
  gear: css({ display: 'flex', alignItems: 'flex-end', gap: '2' }),
  typing: css({ display: 'flex', alignItems: 'flex-end', gap: '2' }),
  user: css({
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: '2',
  }),
  event: css({ display: 'flex', justifyContent: 'center' }),
};

/** 새로 생긴 줄만 아래에서 올라오는 등장 */
const appear = css({
  animation: 'bubbleIn',
  _motionReduce: { animation: 'none' },
});

/** 열린 알림과 대화, 활동 줄을 시간 순으로, 바닥에 붙어 있을 때 새 항목에 맞춘 스크롤 */
export const ChatView = ({
  gear,
  onOpenView,
}: {
  gear: GearCard;
  /** 활동 줄이 가리키는 기록 화면 */
  onOpenView: (view: RecordView) => void;
}) => {
  const [now] = useState(Date.now);
  const rows = rowsOf(gear, now, onOpenView);
  const [initialKeys] = useState(() => new Set(rows.map((row) => row.key)));
  const scrollRef = useRef<HTMLDivElement>(null);
  // 위로 올려 과거를 보기 시작했을 때의 마지막 줄
  const [awayAt, setAwayAt] = useState<string>();
  const last = rows.at(-1);
  const shownKey = useRef<string>(undefined);
  const toBottom = () => {
    const node = scrollRef.current;
    if (node !== null) node.scrollTop = node.scrollHeight;
  };
  useLayoutEffect(() => {
    // 내가 보낸 말은 과거를 보고 있어도 바닥으로 스크롤
    const sent = shownKey.current !== last?.key && last?.who === 'user';
    shownKey.current = last?.key;
    if (awayAt === undefined || sent) toBottom();
  }, [last?.key, last?.who, awayAt]);
  const unseen = awayAt !== undefined && awayAt !== last?.key;
  return (
    <div
      className={css({
        position: 'relative',
        flex: '1',
        minH: '0',
        display: 'flex',
        flexDirection: 'column',
      })}
    >
      <div
        ref={scrollRef}
        className={css({
          flex: '1',
          minH: '0',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        })}
        onScroll={(event) => {
          const node = event.currentTarget;
          const away =
            node.scrollHeight - node.scrollTop - node.clientHeight >
            NEAR_BOTTOM;
          if (away !== (awayAt !== undefined))
            setAwayAt(away ? last?.key : undefined);
        }}
      >
        {rows.length === 0 && (
          <p className={cx(muted, css({ m: 'auto', textAlign: 'center' }))}>
            지난 작업, 결정, 맡길 일을 물어보세요
          </p>
        )}
        {rows.map((row, index) => {
          const prev = rows[index - 1];
          const newDay = prev === undefined || !isSameDay(prev.at, row.at);
          const first = !continues(prev, row);
          const lastOfGroup = !continues(row, rows[index + 1]);
          return (
            <div
              key={row.key}
              className={cx(
                css({ display: 'flex', flexDirection: 'column', gap: '3' }),
                index > 0 && css({ mt: first ? '3' : '1' }),
                !initialKeys.has(row.key) && appear,
              )}
            >
              {newDay && <DayDivider at={row.at} now={now} />}
              <div className={cx(row.className, rowLayout[row.who])}>
                {row.who === 'event' && row.content}
                {row.who === 'user' && (
                  <>
                    {lastOfGroup && <ChatTime at={row.at} />}
                    <div
                      className={cx(bubble, myBubble)}
                      data-last={lastOfGroup}
                    >
                      {row.content}
                    </div>
                  </>
                )}
                {(row.who === 'gear' || row.who === 'typing') && (
                  <>
                    <GearSpeaker mood={gear.mood} first={first} />
                    <div
                      className={cx(bubble, gearBubble)}
                      data-last={lastOfGroup}
                    >
                      {row.content}
                    </div>
                    {row.who === 'gear' && lastOfGroup && (
                      <ChatTime at={row.at} />
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {unseen && (
        <div
          className={css({
            position: 'absolute',
            insetX: '0',
            bottom: '2',
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          })}
        >
          <button
            className={cx(
              'gear-new',
              css({
                py: '1',
                px: '3',
                borderWidth: 'none',
                borderRadius: 'full',
                bg: 'accent',
                color: 'accent.fg',
                fontSize: 'sm',
                fontWeight: 'semibold',
                cursor: 'pointer',
                pointerEvents: 'auto',
              }),
            )}
            onClick={toBottom}
          >
            새 메시지 ↓
          </button>
        </div>
      )}
    </div>
  );
};
