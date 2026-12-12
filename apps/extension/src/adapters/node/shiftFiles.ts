import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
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

/** 세션 상태 폴더(globalStorage/sessions) 옆의 시프트 폴더, 세션마다 하위 폴더 하나 */
export const shiftRootOf = (sessionStateDir: string): string =>
  path.join(sessionStateDir, '..', 'shift');

const PLAN_FILE = /^plan\.v(\d+)\.json$/;
const REVIEW_FILE = /^review\.r(\d+)\.json$/;
const NOTE_FILE = /^gear\.v(\d+)\.json$/;

const listNames = async (dir: string): Promise<string[]> => {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
};

const readJson = async (file: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return undefined;
  }
};

/** 같은 파일을 여러 hook이 동시에 써도 반쯤 쓴 내용을 읽지 않도록 임시 파일에 쓰고 이름 변경 */
export const writeTextAtomic = async (
  file: string,
  text: string,
): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, text);
  await rename(temp, file);
};

export const writeJsonAtomic = (file: string, value: unknown): Promise<void> =>
  writeTextAtomic(file, JSON.stringify(value, null, 2));

const isPlanVersion = (value: unknown): value is PlanVersion =>
  isRecord(value) &&
  typeof value.version === 'number' &&
  typeof value.at === 'number' &&
  typeof value.status === 'string';

/** 판 번호 순서 */
export const readPlans = async (dir: string): Promise<PlanVersion[]> => {
  const names = await listNames(dir);
  const plans = await Promise.all(
    names
      .filter((name) => PLAN_FILE.test(name))
      .map((name) => readJson(path.join(dir, name))),
  );
  return plans.filter(isPlanVersion).sort((a, b) => a.version - b.version);
};

/** 파일 이름의 판 번호가 가장 큰 판 하나만 읽음, 훅이 도구 호출마다 쓰는 경로 */
export const readLatestPlan = async (
  dir: string,
): Promise<PlanVersion | undefined> => {
  const latest = (await listNames(dir))
    .map((name) => PLAN_FILE.exec(name))
    .filter((match) => match !== null)
    .sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  if (latest === undefined) return undefined;
  const value = await readJson(path.join(dir, latest[0]));
  return isPlanVersion(value) ? value : undefined;
};

export const writePlan = (dir: string, plan: PlanVersion): Promise<void> =>
  writeJsonAtomic(path.join(dir, `plan.v${plan.version}.json`), plan);

/** 차수 순서, 차수가 없던 리뷰는 올라온 순서대로 번호 */
export const readReviews = async (
  dir: string,
): Promise<(ShiftReview & { round: number })[]> => {
  const names = (await listNames(dir))
    .map((name) => REVIEW_FILE.exec(name))
    .filter((match) => match !== null)
    .map((match) => ({ name: match[0], round: Number(match[1]) }))
    .sort((a, b) => a.round - b.round);
  const reviews = await Promise.all(
    names.map(async ({ name, round }) => {
      const value = await readJson(path.join(dir, name));
      return isShiftReview(value) ? { ...value, round } : undefined;
    }),
  );
  return reviews.filter((review) => review !== undefined);
};

/** 같은 차수가 다시 오면 그 차수를 교체 */
export const writeReview = async (
  dir: string,
  review: ShiftReview,
): Promise<number> => {
  const rounds = (await listNames(dir)).flatMap((name) => {
    const match = REVIEW_FILE.exec(name);
    return match ? [Number(match[1])] : [];
  });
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
export const readNotes = async (dir: string): Promise<PlanNote[]> => {
  const notes = await Promise.all(
    (await listNames(dir))
      .filter((name) => NOTE_FILE.test(name))
      .map((name) => readJson(path.join(dir, name))),
  );
  return notes.filter(isPlanNote).sort((a, b) => a.version - b.version);
};

export const writeNote = (dir: string, note: PlanNote): Promise<void> =>
  writeJsonAtomic(path.join(dir, `gear.v${note.version}.json`), note);
