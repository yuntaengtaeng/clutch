import { readFile, rm } from 'node:fs/promises';
import { userInfo } from 'node:os';
import path from 'node:path';

import {
  createDecisionFile,
  decisionFileOf,
} from '../adapters/node/decisionFile';
import { readSessionRecord } from '../adapters/node/NodeSessionSource';
import {
  readLatestPlan,
  shiftRootOf,
  writeJsonAtomic,
  writePlan,
  writeSessionInfo,
} from '../adapters/node/shiftFiles';
import { folderName } from '@clutch/core/sessions/session';
import { locateGit } from '@clutch/core/git/gitLocation';
import { isRecord } from '@clutch/core/isRecord';
import { decisionsFromPlan } from '@clutch/core/reverse/decisions';
import {
  statusForHookEvent,
  type SessionRecord,
} from '@clutch/core/sessions/session';
import {
  applyPlanEvent,
  planEventFromHook,
  planTitle,
  type PlanVersion,
} from '@clutch/core/shift/planVersions';
import { ancestorPids } from './ancestorPids';

/** Claude Code hook으로 실행, 인자로 받은 폴더에 세션별 상태 파일 기록. 어떤 오류도 Claude 동작을 막지 않도록 출력 없이 종료 */

const readStdin = async (): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
};

/** tool_input에 계획 본문이 없고 계획 파일 경로만 있으면 파일 내용 사용 */
const withPlanText = async (
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> => {
  const toolInput = isRecord(input.tool_input) ? input.tool_input : undefined;
  if (
    toolInput === undefined ||
    typeof toolInput.plan === 'string' ||
    typeof toolInput.planFilePath !== 'string'
  ) {
    return input;
  }
  try {
    const plan = await readFile(toolInput.planFilePath, 'utf8');
    return { ...input, tool_input: { ...toolInput, plan } };
  } catch {
    return input;
  }
};

const readText = (file: string): Promise<string | undefined> =>
  readFile(file, 'utf8').catch(() => undefined);

/** 승인된 판의 결정 사항을 리버스 결정 기록에 추가 */
const recordDecisions = async (
  stateDir: string,
  cwd: string,
  version: PlanVersion,
): Promise<void> => {
  const place = await locateGit(cwd, { readText });
  await createDecisionFile(decisionFileOf(stateDir)).append(
    decisionsFromPlan(version, {
      author: userInfo().username,
      repo: place?.project ?? folderName(cwd),
      title: planTitle(version) ?? '계획',
    }),
  );
};

/** 계획 모드의 계획을 시프트 판으로 저장하고 승인, 고침 표시 */
const recordPlan = async (
  stateDir: string,
  sessionId: string,
  input: Record<string, unknown>,
): Promise<void> => {
  const event = planEventFromHook(await withPlanText(input), Date.now());
  if (event === undefined) return;
  const dir = path.join(shiftRootOf(stateDir), sessionId);
  const changed = applyPlanEvent(await readLatestPlan(dir), event);
  if (changed === undefined) return;
  if (typeof input.cwd === 'string') {
    await writeSessionInfo(dir, { sessionId, cwd: input.cwd });
  }
  await writePlan(dir, changed);
  if (changed.status === 'approved' && typeof input.cwd === 'string') {
    await recordDecisions(stateDir, input.cwd, changed);
  }
};

const main = async (): Promise<void> => {
  // 기어가 실행한 claude -p는 세션 목록에서 제외
  if (process.env.CLUTCH_GEAR === '1') return;
  const stateDir = process.argv[2];
  const input: unknown = JSON.parse(await readStdin());
  if (stateDir === undefined || !isRecord(input)) return;
  const sessionId = input.session_id;
  if (typeof sessionId !== 'string') return;
  await recordPlan(stateDir, sessionId, input);
  const status = statusForHookEvent(input);
  if (status === undefined) return;

  const file = path.join(stateDir, `${sessionId}.json`);
  if (status === 'ended') {
    await rm(file, { force: true });
    return;
  }
  const previous = await readSessionRecord(file);
  const record: SessionRecord = {
    sessionId,
    cwd: typeof input.cwd === 'string' ? input.cwd : (previous?.cwd ?? ''),
    status,
    updatedAt: Date.now(),
    pids: previous?.pids ?? (await ancestorPids(process.pid)),
  };
  await writeJsonAtomic(file, record);
};

const run = async (): Promise<void> => {
  try {
    await main();
  } catch {
    // 상태 표시용 기록이라 실패해도 Claude 세션은 그대로 진행
  }
};

void run();
