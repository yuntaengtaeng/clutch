import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { readSessionRecord } from '../adapters/node/NodeSessionSource';
import {
  readPlans,
  shiftRootOf,
  writePlan,
  writeSessionInfo,
} from '../adapters/node/shiftFiles';
import { runCommand } from '../adapters/node/runCommand';
import { isRecord } from '@clutch/core/isRecord';
import {
  statusForHookEvent,
  type SessionRecord,
} from '@clutch/core/sessions/session';
import {
  applyPlanEvent,
  planEventFromHook,
} from '@clutch/core/shift/planVersions';
import { ancestorsOf, parseMsysParents, parseParentTable } from './processTree';

/** Claude Code hook으로 실행, 인자로 받은 폴더에 세션별 상태 파일 기록. 어떤 오류도 Claude 동작을 막지 않도록 출력 없이 종료 */
const MAX_DEPTH = 16;

const readStdin = async (): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
};

const readProcessTable = async (): Promise<Map<number, number>> =>
  parseParentTable(
    process.platform === 'win32'
      ? await runCommand('powershell', [
          '-NoProfile',
          '-Command',
          'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId)" }',
        ])
      : await runCommand('ps', ['-A', '-o', 'pid=', '-o', 'ppid=']),
  );

/** Git Bash에서 실행한 claude만 해당, ps가 없는 환경(PowerShell 등)은 빈 표 */
const readMsysParents = async (): Promise<Map<number, number>> => {
  if (process.platform !== 'win32') return new Map();
  try {
    return parseMsysParents(await runCommand('ps', ['-l']));
  } catch {
    return new Map();
  }
};

const ancestorPids = async (start: number): Promise<number[]> => {
  const [msys, windows] = await Promise.all([
    readMsysParents(),
    readProcessTable(),
  ]);
  return ancestorsOf(start, [msys, windows], MAX_DEPTH);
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

/** 계획 모드의 계획을 시프트 판으로 저장하고 승인, 고침 표시 */
const recordPlan = async (
  stateDir: string,
  sessionId: string,
  input: Record<string, unknown>,
): Promise<void> => {
  const event = planEventFromHook(await withPlanText(input), Date.now());
  if (event === undefined) return;
  const dir = path.join(shiftRootOf(stateDir), sessionId);
  const changed = applyPlanEvent((await readPlans(dir)).at(-1), event);
  if (changed === undefined) return;
  if (typeof input.cwd === 'string') {
    await writeSessionInfo(dir, { sessionId, cwd: input.cwd });
  }
  await writePlan(dir, changed);
};

const main = async (): Promise<void> => {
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
  await mkdir(stateDir, { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(record));
  await rename(temp, file);
};

const run = async (): Promise<void> => {
  try {
    await main();
  } catch {
    // 상태 표시용 기록이라 실패해도 Claude 세션은 그대로 진행
  }
};

void run();
