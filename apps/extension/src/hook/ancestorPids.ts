import { runCommand } from '../adapters/node/runCommand';
import { ancestorsOf, parseMsysParents, parseParentTable } from './processTree';

const MAX_DEPTH = 16;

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

/** start부터 부모를 따라 올라간 PID, hook과 시프트 도구 서버가 자신의 claude 세션을 찾을 때 사용 */
export const ancestorPids = async (start: number): Promise<number[]> => {
  const [msys, windows] = await Promise.all([
    readMsysParents(),
    readProcessTable(),
  ]);
  return ancestorsOf(start, [msys, windows], MAX_DEPTH);
};
