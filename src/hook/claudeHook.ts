import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { runCommand } from '../adapters/node/runCommand';
import { isRecord } from '../core/isRecord';
import {
  parseSessionRecord,
  statusForHookEvent,
  type SessionRecord,
} from '../core/sessions/session';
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

const readPrevious = async (
  file: string,
): Promise<SessionRecord | undefined> => {
  try {
    return parseSessionRecord(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    return undefined;
  }
};

const main = async (): Promise<void> => {
  const stateDir = process.argv[2];
  const input: unknown = JSON.parse(await readStdin());
  if (stateDir === undefined || !isRecord(input)) return;
  const sessionId = input.session_id;
  const status = statusForHookEvent(input);
  if (typeof sessionId !== 'string' || status === undefined) return;

  const file = path.join(stateDir, `${sessionId}.json`);
  if (status === 'ended') {
    await rm(file, { force: true });
    return;
  }
  const previous = await readPrevious(file);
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
