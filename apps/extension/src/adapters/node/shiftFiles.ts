import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { isRecord } from '@clutch/core/isRecord';
import {
  isShiftReport,
  isShiftReview,
  type ShiftReport,
  type ShiftReview,
} from '@clutch/core/shift/forms';
import type { PlanVersion } from '@clutch/core/shift/planVersions';
import type { PlanNote } from '@clutch/core/ports/GearStore';
import { readJson, writeJsonAtomic } from './jsonFiles';

/** 세션 상태 폴더(globalStorage/sessions) 옆의 시프트 폴더, 세션마다 하위 폴더 하나 */
export const shiftRootOf = (sessionStateDir: string): string =>
  path.join(sessionStateDir, '..', 'shift');

const PLAN_FILE = /^plan\.v(\d+)\.json$/;
const REVIEW_FILE = /^review\.r(\d+)\.json$/;
const NOTE_FILE = /^gear\.v(\d+)\.json$/;

/** 폴더가 없으면 빈 목록 */
export const listNames = async (dir: string): Promise<string[]> => {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
};

/** 이름이 pattern에 맞는 파일과 이름 속 번호, 번호 순서 */
const numbered = (
  names: readonly string[],
  pattern: RegExp,
): { name: string; number: number }[] =>
  names
    .flatMap((name) => {
      const match = pattern.exec(name);
      return match ? [{ name, number: Number(match[1]) }] : [];
    })
    .sort((a, b) => a.number - b.number);

/** 번호 붙은 파일을 번호 순서로 읽고 양식이 맞는 것만 반환 */
const readVersions = async <T>(
  dir: string,
  names: readonly string[],
  pattern: RegExp,
  valid: (value: unknown) => value is T,
): Promise<{ value: T; number: number }[]> => {
  const files = numbered(names, pattern);
  const values = await Promise.all(
    files.map(({ name }) => readJson(path.join(dir, name))),
  );
  return files.flatMap(({ number }, index) => {
    const value = values[index];
    return valid(value) ? [{ value, number }] : [];
  });
};

const isPlanVersion = (value: unknown): value is PlanVersion =>
  isRecord(value) &&
  typeof value.version === 'number' &&
  typeof value.at === 'number' &&
  typeof value.status === 'string';

/** 판 번호 순서, names는 그 폴더의 파일 이름 */
export const readPlans = async (
  dir: string,
  names: readonly string[],
): Promise<PlanVersion[]> =>
  (await readVersions(dir, names, PLAN_FILE, isPlanVersion)).map(
    ({ value }) => value,
  );

/** 파일 이름의 판 번호가 가장 큰 판 하나만 읽음, 훅이 도구 호출마다 쓰는 경로 */
export const readLatestPlan = async (
  dir: string,
): Promise<PlanVersion | undefined> => {
  const latest = numbered(await listNames(dir), PLAN_FILE).at(-1);
  if (latest === undefined) return undefined;
  const value = await readJson(path.join(dir, latest.name));
  return isPlanVersion(value) ? value : undefined;
};

export const writePlan = (dir: string, plan: PlanVersion): Promise<void> =>
  writeJsonAtomic(path.join(dir, `plan.v${plan.version}.json`), plan);

/** 차수 순서, 차수가 없던 리뷰는 올라온 순서대로 번호 */
export const readReviews = async (
  dir: string,
  names: readonly string[],
): Promise<(ShiftReview & { round: number })[]> =>
  (await readVersions(dir, names, REVIEW_FILE, isShiftReview)).map(
    ({ value, number }) => ({ ...value, round: number }),
  );

/** 같은 차수가 다시 오면 그 차수를 교체 */
export const writeReview = async (
  dir: string,
  review: ShiftReview,
): Promise<number> => {
  const rounds = numbered(await listNames(dir), REVIEW_FILE).map(
    ({ number }) => number,
  );
  const round = review.round ?? Math.max(0, ...rounds) + 1;
  await writeJsonAtomic(path.join(dir, `review.r${round}.json`), {
    ...review,
    round,
  });
  return round;
};

export const readReport = async (
  dir: string,
): Promise<ShiftReport | undefined> => {
  const value = await readJson(path.join(dir, 'report.json'));
  return isShiftReport(value) ? value : undefined;
};

export const writeReport = (dir: string, report: ShiftReport): Promise<void> =>
  writeJsonAtomic(path.join(dir, 'report.json'), report);

export interface ShiftSessionInfo {
  sessionId: string;
  cwd: string;
}

/** 세션이 끝나 상태 기록이 지워져도 시프트 탭에서 폴더를 알 수 있도록 별도 기록 */
export const writeSessionInfo = (
  dir: string,
  info: ShiftSessionInfo,
): Promise<void> => writeJsonAtomic(path.join(dir, 'session.json'), info);

export const readSessionInfo = async (
  dir: string,
): Promise<ShiftSessionInfo | undefined> => {
  const value = await readJson(path.join(dir, 'session.json'));
  return isRecord(value) &&
    typeof value.sessionId === 'string' &&
    typeof value.cwd === 'string'
    ? { sessionId: value.sessionId, cwd: value.cwd }
    : undefined;
};

const isPlanNote = (value: unknown): value is PlanNote =>
  isRecord(value) &&
  typeof value.version === 'number' &&
  Array.isArray(value.related);

/** 기어가 판마다 남긴 관련 결정과 의견, 판 번호 순서 */
export const readNotes = async (
  dir: string,
  names: readonly string[],
): Promise<PlanNote[]> =>
  (await readVersions(dir, names, NOTE_FILE, isPlanNote)).map(
    ({ value }) => value,
  );

export const writeNote = (dir: string, note: PlanNote): Promise<void> =>
  writeJsonAtomic(path.join(dir, `gear.v${note.version}.json`), note);
