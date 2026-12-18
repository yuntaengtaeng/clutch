import { isRecord } from '../isRecord';

/** notice: 알림, task: 맡긴 일 */
export type GearRecordKind = 'notice' | 'task';

/** conflict: 계획 충돌, heartbeat: 소식 챙기기 */
const NOTICE_TOPICS = ['conflict', 'heartbeat'] as const;
export type NoticeTopic = (typeof NOTICE_TOPICS)[number];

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
  /** open: 열림, closed: 확인 완료 */
  state: 'open' | 'closed';
}

export const isGearRecord = (value: unknown): value is GearRecord =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  (value.kind === 'notice' || value.kind === 'task') &&
  typeof value.at === 'number' &&
  typeof value.title === 'string' &&
  (value.topic === undefined ||
    (NOTICE_TOPICS as readonly unknown[]).includes(value.topic)) &&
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

/** 아직 확인하지 않은 알림 */
export const isOpenNotice = (record: GearRecord): boolean =>
  record.kind === 'notice' && record.state === 'open';

/** 시트를 열어 본 뒤 닫으면 함께 닫는 알림 (소식), 계획 충돌은 제외 */
export const closesWhenSeen = (record: GearRecord): boolean =>
  record.topic === 'heartbeat';

/** 닫힌 기록을 남겨 두는 기간 */
const CLOSED_KEEP_MS = 30 * 24 * 60 * 60_000;

/**
 * 다른 창이 쓴 파일 기록과 이 창 기록을 id로 병합, 30일 넘은 닫힌 기록은 제외
 * 같은 id는 at이 새로운 쪽, at이 같으면 닫힌 쪽, 그래도 같으면 이 창 쪽 사용
 */
export const mergeRecords = (
  mine: readonly GearRecord[],
  theirs: readonly GearRecord[],
  now: number,
): GearRecord[] => {
  const merged = new Map(theirs.map((record) => [record.id, record]));
  for (const record of mine) {
    const other = merged.get(record.id);
    const keepOther =
      other !== undefined &&
      (other.at > record.at ||
        (other.at === record.at &&
          other.state === 'closed' &&
          record.state === 'open'));
    if (!keepOther) merged.set(record.id, record);
  }
  return [...merged.values()].filter(
    (record) => record.state === 'open' || now - record.at <= CLOSED_KEEP_MS,
  );
};

/** 열린 것 먼저, 그다음 최근 것부터 */
export const sortRecords = (records: GearRecord[]): GearRecord[] =>
  [...records].sort(
    (a, b) =>
      Number(b.state === 'open') - Number(a.state === 'open') || b.at - a.at,
  );
