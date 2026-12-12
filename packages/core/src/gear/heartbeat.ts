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

/** 최근 작업과 관련된 새 소식만, 없으면 "없음" 한 마디 */
export const heartbeatPrompt = (input: {
  work: string[];
  decisions: DecisionRecord[];
  sources: string[];
}): string =>
  `아래는 사용자의 최근 7일 작업이다. ${input.sources.join(', ')}에서 이 작업과 직접 관련된 새 소식(지난 하루)만 찾아 한 줄씩, 출처와 함께 알려 줘. 관련 없는 소식은 빼고, 하나도 없으면 "${QUIET_REPLY}"이라고만 답해. 읽기만 하고 아무것도 쓰거나 보내지 않는다.

## 최근 작업
${input.work.map((line) => `- ${line}`).join('\n')}
${
  input.decisions.length === 0
    ? ''
    : `
## 최근 결정
${input.decisions.map((record) => `- ${record.question}: ${record.decision}`).join('\n')}`
}`;
