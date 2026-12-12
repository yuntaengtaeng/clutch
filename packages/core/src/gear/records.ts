import { isRecord } from '../isRecord';

/** notice: 알림, task: 맡긴 일, knowledge: 리버스 답 */
export type GearRecordKind = 'notice' | 'task' | 'knowledge';

/** conflict: 계획 충돌, catchUp: 따라잡기, heartbeat: 하트비트, worktree: 머지된 worktree */
export type NoticeTopic = 'conflict' | 'catchUp' | 'heartbeat' | 'worktree';

export interface GearRecord {
  id: string;
  kind: GearRecordKind;
  /** ms */
  at: number;
  title: string;
  detail?: string;
  topic?: NoticeTopic;
  sessionId?: string;
  /** 계획 충돌이면 그 판 */
  version?: number;
  /** 맡긴 일의 터미널 이름 */
  terminalName?: string;
  /** open: 열림, closed: 지난 것 */
  state: 'open' | 'closed';
}

export const isGearRecord = (value: unknown): value is GearRecord =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.kind === 'string' &&
  typeof value.at === 'number' &&
  typeof value.title === 'string' &&
  (value.state === 'open' || value.state === 'closed');

/** 같은 id면 교체, 없으면 추가 */
export const upsertRecord = (
  records: GearRecord[],
  record: GearRecord,
): GearRecord[] =>
  records.some((item) => item.id === record.id)
    ? records.map((item) => (item.id === record.id ? record : item))
    : [...records, record];

/** 새 판이 오거나 승인된 세션의 계획 충돌 알림 닫기 */
export const closeConflicts = (
  records: GearRecord[],
  sessionId: string,
  beforeVersion: number,
): GearRecord[] =>
  records.map((record) =>
    record.topic === 'conflict' &&
    record.sessionId === sessionId &&
    record.state === 'open' &&
    (record.version ?? 0) <= beforeVersion
      ? { ...record, state: 'closed' }
      : record,
  );

/** 열린 것 먼저, 그다음 최근 것부터 */
export const sortRecords = (records: GearRecord[]): GearRecord[] =>
  [...records].sort(
    (a, b) =>
      Number(b.state === 'open') - Number(a.state === 'open') || b.at - a.at,
  );
