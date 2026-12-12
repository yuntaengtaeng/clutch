import type { PlanCheck } from '../ports/GearStore';
import { planTitle, type PlanVersion } from '../shift/planVersions';

/** 판 제목, 없으면 '계획' */
export const planName = (plan: PlanVersion): string =>
  planTitle(plan) ?? '계획';

/**
 * 최신 판을 본 뒤의 검사 기록, 승인된 판에서 본 결정은 settled에 더하고 새 판이면 version 갱신
 * 바뀐 것이 없으면 받은 객체 그대로 반환
 */
export const nextCheck = (
  check: PlanCheck,
  latest: Pick<PlanVersion, 'version' | 'status'>,
  seen: readonly string[],
): PlanCheck => {
  let next = check;
  if (latest.status === 'approved') {
    const settled = [...new Set([...check.settled, ...seen])];
    if (settled.length !== check.settled.length) next = { ...next, settled };
  }
  if (latest.version > check.version)
    next = { ...next, version: latest.version };
  return next;
};
