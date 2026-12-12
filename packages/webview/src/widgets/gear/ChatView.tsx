import type { GearMood } from '@clutch/core/gear/mood';
import { isOpenNotice, type GearRecord } from '@clutch/core/gear/records';
import type { GearCard } from '@clutch/protocol';
import type { ReactNode } from 'react';
import { css, cx } from 'styled-system/css';

import { GearFace } from './GearFace';
import { muted, RecordBody } from './RecordsView';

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

/** 열린 알림과 대화를 시간 순으로 */
export const ChatView = ({ gear }: { gear: GearCard }) => {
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
