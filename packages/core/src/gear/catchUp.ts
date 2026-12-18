import type { ShiftSnapshot } from '../ports/ShiftSource';
import type { SessionState, SessionStatus } from '../sessions/session';

/** 세션 하나의 제목, 상태, 시프트 항목 표시, 따라잡기 비교용 */
export interface SessionMark extends SessionState {
  title: string;
  shift: string;
}

const STATUS_CHANGE: Record<SessionStatus, string> = {
  waiting: '답을 기다리고 있어요',
  working: '다시 일하고 있어요',
  done: '일을 마쳤어요',
};

const changeOf = (mark: SessionMark): string =>
  mark.reason === 'failed' ? '오류로 멈췄어요' : STATUS_CHANGE[mark.status];

/** 계획, 리뷰, 리포트가 더해지거나 마지막 계획 상태가 바뀌면 달라지는 표시 */
export const shiftMark = (shift: ShiftSnapshot): string =>
  [
    shift.plans.length,
    shift.plans.at(-1)?.status,
    shift.reviews.length,
    shift.report === undefined ? 0 : 1,
  ].join(':');

/** 창을 떠날 때와 지금을 견준 따라잡기 줄, 떠날 때 없던 세션은 상태 줄만 */
export const catchUpLines = (
  before: ReadonlyMap<string, SessionMark>,
  now: ReadonlyMap<string, SessionMark>,
): string[] =>
  [...now].flatMap(([sessionId, item]) => {
    const left = before.get(sessionId);
    const changes: string[] = [];
    if (left === undefined || changeOf(left) !== changeOf(item))
      changes.push(`${item.title} 세션이 ${changeOf(item)}`);
    if (left !== undefined && left.shift !== item.shift)
      changes.push(`${item.title} 시프트에 새 항목이 올라왔어요`);
    return changes;
  });
