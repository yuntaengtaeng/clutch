import type { DecisionRecord } from '../reverse/decisions';
import { QUIET_REPLY } from './prompts';

export const DEFAULT_HEARTBEAT_HOURS = [9, 11, 14, 16, 18];

const pad = (value: number): string => String(value).padStart(2, '0');

/** 지금이 하트비트 시각이면 그 칸 이름(로컬 날짜와 시), 아니면 undefined */
export const heartbeatSlot = (
  now: number,
  hours: readonly number[],
): string | undefined => {
  const date = new Date(now);
  if (!hours.includes(date.getHours())) return undefined;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}`;
};

/** clutch.gear.heartbeat.hours, 0~23 정수만 */
export const heartbeatHours = (value: unknown): number[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (hour): hour is number =>
              Number.isInteger(hour) && hour >= 0 && hour <= 23,
          ),
        ),
      ].sort((a, b) => a - b)
    : DEFAULT_HEARTBEAT_HOURS;

/** 칸 이름의 시작 시각 (로컬), 못 읽으면 undefined */
export const slotTime = (slot: string): number | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})$/.exec(slot);
  if (match === null) return undefined;
  const [, year, month, day, hour] = match.map(Number);
  return new Date(year!, month! - 1, day!, hour!).getTime();
};

const DAY_MS = 24 * 60 * 60_000;

/** 지난 칸 이후, 처음이거나 하루보다 오래면 하루 전부터 */
export const heartbeatSince = (now: number, previous?: string): number =>
  Math.max(
    (previous === undefined ? undefined : slotTime(previous)) ?? 0,
    now - DAY_MS,
  );

const sinceLabel = (at: number): string => {
  const date = new Date(at);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const list = (title: string, lines: readonly string[]): string =>
  lines.length === 0
    ? ''
    : `\n\n## ${title}\n${lines.map((line) => `- ${line}`).join('\n')}`;

/** 지난 칸 이후 사용자가 챙길 것만, 없으면 "없음" 한 마디 */
export const heartbeatPrompt = (input: {
  since: number;
  work: string[];
  decisions: DecisionRecord[];
  sources: string[];
  reported: string[];
}): string =>
  `${input.sources.join(', ')}에서 ${sinceLabel(input.since)} 이후 새로 생긴 것 중 사용자가 직접 챙겨야 할 것만 찾아 한 줄씩, 출처와 함께 알려 줘. 사용자는 이 커넥터에 로그인한 사람이다.

찾는 순서
1. 사용자에게 온 것: 멘션, DM, 사용자가 글을 남긴 스레드의 새 답글, 사용자에게 온 메일
2. 아래 최근 작업과 직접 관련된 소식

검색은 기간 조건으로 좁히고, 곳마다 몇 번 안에 끝낸다. 채널이나 DM 대화방을 하나씩 열어 훑지 말고 검색으로 찾는다. 검색에 걸린 것 중 중요해 보이는 스레드나 메일만 원문을 끝까지 읽고, 미리보기만으로 판단하지 않는다.

사용자가 이미 답했거나 처리한 것, 아래 이미 알린 것, 광고와 자동 알림은 뺀다. 하나도 없으면 "${QUIET_REPLY}"이라고만 답해. 읽기만 하고 아무것도 쓰거나 보내지 않는다.${list('최근 작업', input.work)}${list(
    '최근 결정',
    input.decisions.map((record) => `${record.question}: ${record.decision}`),
  )}${list('이미 알린 것', input.reported)}`;
