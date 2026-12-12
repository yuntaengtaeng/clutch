import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { isRecord } from '@clutch/core/isRecord';
import type { PlanVersion } from '@clutch/core/shift/planVersions';

/** 세션 상태 폴더(globalStorage/sessions) 옆의 시프트 폴더, 세션마다 하위 폴더 하나 */
export const shiftRootOf = (sessionStateDir: string): string =>
  path.join(sessionStateDir, '..', 'shift');

const PLAN_FILE = /^plan\.v(\d+)\.json$/;

const readJson = async (file: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return undefined;
  }
};

/** 같은 파일을 여러 hook이 동시에 써도 반쯤 쓴 내용을 읽지 않도록 임시 파일에 쓰고 이름 변경 */
export const writeJsonAtomic = async (
  file: string,
  value: unknown,
): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2));
  await rename(temp, file);
};

const isPlanVersion = (value: unknown): value is PlanVersion =>
  isRecord(value) &&
  typeof value.version === 'number' &&
  typeof value.at === 'number' &&
  typeof value.status === 'string';

/** 판 번호 순서 */
export const readPlans = async (dir: string): Promise<PlanVersion[]> => {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const plans = await Promise.all(
    names
      .filter((name) => PLAN_FILE.test(name))
      .map((name) => readJson(path.join(dir, name))),
  );
  return plans.filter(isPlanVersion).sort((a, b) => a.version - b.version);
};

export const writePlan = (dir: string, plan: PlanVersion): Promise<void> =>
  writeJsonAtomic(path.join(dir, `plan.v${plan.version}.json`), plan);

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
