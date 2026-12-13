import type { ChatEntry } from '../ports/GearStore';
import { decisionKey, type DecisionRecord } from '../reverse/decisions';
import { decisionOrigin, locationLabel, type GearLocation } from './chatReply';
import type { GearRecord } from './records';

/** 활동 줄을 누르면 가는 곳, 리버스 줄은 0부터 */
export type ChatEventTarget =
  | { kind: 'reverse'; uri: string; line: number; symbol?: string }
  | { kind: 'shift'; sessionId: string; tab?: 'plan' }
  | { kind: 'view'; view: 'notice' | 'task' | 'knowledge' };

/** 대화에 남는 Clutch 사건, 같은 key는 같은 사건 */
export interface ChatEvent {
  key: string;
  target: ChatEventTarget;
}

/** 대화에 넣을 활동 줄의 글과 사건 */
export interface ChatEventLine {
  text: string;
  event: ChatEvent;
}

/** 리버스 결과에 이어지는 기어 말, 근거가 하나도 없을 때 */
export const NO_HISTORY_LINE = '이 줄은 기록이 없어요';

/** 계획 검토에서 부딪히는 곳이 없을 때의 의견 */
export const QUIET_OPINION = '부딪히는 곳은 안 보여요';

export const reverseEvent = (
  location: GearLocation,
  uri: string,
): ChatEventLine => ({
  text: `R 리버스 · ${locationLabel(location)}`,
  event: {
    key: `reverse:${uri}:${location.line}`,
    target: {
      kind: 'reverse',
      uri,
      line: location.line - 1,
      ...(location.symbol !== undefined && { symbol: location.symbol }),
    },
  },
});

/** 맡긴 일, 이름은 worktree 이름 */
export const taskEvent = (record: GearRecord): ChatEventLine => ({
  text: `맡긴 일 · ${record.terminalName ?? record.title}`,
  event: { key: `task:${record.id}`, target: { kind: 'view', view: 'task' } },
});

export const planCheckEvent = (
  sessionId: string,
  title: string,
  version: number,
): ChatEventLine => ({
  text: `계획 검토 · ${title} v${version}`,
  event: {
    key: `planCheck:${sessionId}:${version}`,
    target: { kind: 'shift', sessionId, tab: 'plan' },
  },
});

/** 계획 검토 의견의 첫 줄 */
export const opinionLine = (opinion: string): string =>
  opinion.trim().split('\n')[0]!.trim();

/** 닫힌 다녀오신 사이, 소식 알림. 계획 충돌과 일은 제외 */
export const noticeEvent = (record: GearRecord): ChatEventLine | undefined => {
  if (record.kind !== 'notice') return undefined;
  const event: ChatEvent = {
    key: `notice:${record.id}`,
    target: { kind: 'view', view: 'notice' },
  };
  if (record.topic === 'heartbeat')
    return { text: `소식 · ${record.title}`, event };
  if (record.topic !== 'catchUp') return undefined;
  const lines = (record.detail ?? '')
    .split('\n')
    .filter((line) => line.trim() !== '');
  const gist =
    lines.length === 0
      ? record.title
      : `${lines[0]}${lines.length > 1 ? ` 외 ${lines.length - 1}가지` : ''}`;
  return { text: `다녀오신 사이 · ${gist}`, event };
};

/** 새로 늘어난 계획 결정, 같은 판(출처와 시각)끼리 한 줄 */
export const planApprovedEvents = (
  before: readonly DecisionRecord[],
  after: readonly DecisionRecord[],
): ChatEventLine[] => {
  const known = new Set(before.map(decisionKey));
  const groups = new Map<string, { source: string; count: number }>();
  for (const record of after) {
    if (known.has(decisionKey(record))) continue;
    if (decisionOrigin(record) !== '계획 결정') continue;
    const key = `planApproved:${record.source}:${record.at}`;
    const group = groups.get(key) ?? { source: record.source, count: 0 };
    groups.set(key, { ...group, count: group.count + 1 });
  }
  return [...groups].map(([key, { source, count }]) => ({
    text: `계획 승인 · ${source}, 결정 ${count}개를 지식에 남겼어요`,
    event: { key, target: { kind: 'view', view: 'knowledge' } },
  }));
};

/** 대화의 마지막 활동이 같은 사건인지 여부, 연달아 같은 사건은 한 번만 */
export const repeatsLastEvent = (
  chat: readonly ChatEntry[],
  key: string,
): boolean =>
  chat.findLast((entry) => entry.event !== undefined)?.event?.key === key;
