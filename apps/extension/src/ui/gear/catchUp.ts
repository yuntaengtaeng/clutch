import {
  catchUpLines,
  shiftMark,
  type SessionMark,
} from '@clutch/core/gear/catchUp';
import { upsertRecord } from '@clutch/core/gear/records';

import type { GearState } from './gearState';

/** 이만큼 창을 떠나 있다 돌아오면 따라잡기 */
const RETURN_AFTER_MS = 3 * 60_000;

/** 창을 떠날 때 상태를 적어 두고, 오래 떠났다 돌아오면 바뀐 것을 알림으로 (모델 없이) */
export const createCatchUp = ({
  deps,
  data,
  settings,
  saveRecords,
}: GearState) => {
  let away: { at: number; marks: Map<string, SessionMark> } | undefined;

  const marksNow = async (): Promise<Map<string, SessionMark>> => {
    const entries = await Promise.all(
      deps.sessions().map(
        async (session) =>
          [
            session.sessionId,
            {
              title: session.title,
              status: session.status,
              reason: session.reason,
              shift: shiftMark(await deps.shift.load(session.sessionId)),
            },
          ] as const,
      ),
    );
    return new Map(entries);
  };

  const onWindowState = async (focused: boolean): Promise<void> => {
    if (!settings().gearEnabled) return;
    if (!focused) {
      away = { at: Date.now(), marks: await marksNow() };
      return;
    }
    const left = away;
    away = undefined;
    if (left === undefined || Date.now() - left.at < RETURN_AFTER_MS) return;
    const lines = catchUpLines(left.marks, await marksNow());
    if (lines.length === 0) return;
    data.returnedAt = Date.now();
    await saveRecords(
      upsertRecord(data.records, {
        id: `catchUp:${data.returnedAt}`,
        kind: 'notice',
        topic: 'catchUp',
        at: data.returnedAt,
        title: `다녀오신 사이 ${lines.length}가지 있었어요`,
        detail: lines.join('\n'),
        state: 'open',
      }),
    );
  };

  return { onWindowState };
};
