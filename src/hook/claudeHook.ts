import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { runCommand } from '../adapters/node/runCommand';
import { isRecord } from '../core/isRecord';
import {
  parseSessionRecord,
  statusForHookEvent,
  type SessionRecord,
} from '../core/sessions/session';

/** Claude Code hook으로 실행, 인자로 받은 폴더에 세션별 상태 파일 기록. 어떤 오류도 Claude 동작을 막지 않도록 출력 없이 종료 */
const MAX_DEPTH = 16;

const readStdin = async (): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
};

const readProcessTable = async (): Promise<Map<number, number>> => {
  const output =
    process.platform === 'win32'
      ? await runCommand('powershell', [
          '-NoProfile',
          '-Command',
          'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId)" }',
        ])
      : await runCommand('ps', ['-A', '-o', 'pid=', '-o', 'ppid=']);
  const parents = new Map<number, number>();
  for (const line of output.split(/\r?\n/)) {
    const [pid, ppid] = line.trim().split(/\s+/).map(Number);
    if (pid !== undefined && ppid !== undefined) parents.set(pid, ppid);
  }
  return parents;
};

const ancestorPids = async (start: number): Promise<number[]> => {
  const parents = await readProcessTable();
  const pids: number[] = [];
  let current: number | undefined = start;
  while (current !== undefined && current > 0 && pids.length < MAX_DEPTH) {
    pids.push(current);
    current = parents.get(current);
  }
  return pids;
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
    pids: previous?.pids ?? (await ancestorPids(process.ppid)),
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
