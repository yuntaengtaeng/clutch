import {
  MOOD_LABELS,
  moodOf,
  type GearActivity,
  type GearMood,
} from '@clutch/core/gear/mood';
import {
  isOpenNotice,
  sortRecords,
  type GearRecord,
} from '@clutch/core/gear/records';
import { todayUsage, usageText } from '@clutch/core/gear/usage';
import type { GearCard } from '@clutch/protocol';

import type { GearState } from './gearState';

const HELLO_MS = 60_000;
const FAIL_MS = 10 * 60_000;
const NO_RECORD_MS = 60_000;
const SHOWN = 50;

const ACTIVITY_LINES: Record<GearActivity, string> = {
  chat: '생각 중',
  compare: '계획 검토 중',
  reverse: '리버스 파는 중',
  heartbeat: '소식 둘러보는 중',
  dispatch: '세션 맡기는 중',
};

/** 패널에 보낼 기어 얼굴, 한 줄, 기록 */
export const createCard =
  ({ deps, data, settings, activity }: GearState) =>
  (): GearCard => {
    /** 기어 줄의 한 문장, 일하는 중, 충돌, 실패, 열린 알림 순 */
    const lineOf = (
      mood: GearMood,
      conflicts: GearRecord[],
      open: GearRecord[],
    ): string => {
      const doing = activity();
      if (doing !== undefined) return ACTIVITY_LINES[doing];
      if (conflicts[0] !== undefined) return conflicts[0].title;
      if (mood === 'sweating')
        return '연결 실패, claude 로그인을 확인해 주세요';
      if (open[0] !== undefined) return open[0].title;
      return mood === 'sleeping' ? '조용히 지켜보는 중' : '지켜보는 중';
    };

    const now = Date.now();
    const open = data.records.filter(isOpenNotice);
    const conflicts = open.filter((record) => record.topic === 'conflict');
    const mood = moodOf({
      activity: activity(),
      openConflicts: conflicts.length,
      openNotices: open.length - conflicts.length,
      justReturned: now - data.returnedAt < HELLO_MS,
      lastFailed: now - data.lastFailedAt < FAIL_MS,
      lastNoRecord: now - data.lastNoRecordAt < NO_RECORD_MS,
      activeSessions: deps
        .sessions()
        .filter((session) => session.status !== 'done').length,
    });
    return {
      enabled: settings().gearEnabled,
      mood,
      moodLabel: MOOD_LABELS[mood],
      line: lineOf(mood, conflicts, open),
      openCount: open.length,
      busy: activity() !== undefined,
      records: sortRecords(data.records).slice(0, SHOWN),
      memory: data.memory,
      chat: data.chat.slice(-SHOWN),
      ...(data.location !== undefined && { location: data.location }),
      decisions: [...data.decisions]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, SHOWN),
      usageToday: usageText(todayUsage(data.usage, now)),
    };
  };
