/** "pid ppid" 한 줄씩 (PowerShell, ps -o 출력) */
export const parseParentTable = (output: string): Map<number, number> => {
  const parents = new Map<number, number>();
  for (const line of output.split(/\r?\n/)) {
    const [pid, ppid] = line.trim().split(/\s+/).map(Number);
    if (Number.isInteger(pid) && Number.isInteger(ppid)) {
      parents.set(pid as number, ppid as number);
    }
  }
  return parents;
};

/**
 * Git Bash(MSYS)의 ps -l 출력에서 Windows PID 기준 부모. MSYS는 fork 뒤 중간 프로세스가
 * 먼저 끝나 Windows 프로세스 표로는 claude에서 터미널 셸까지 올라갈 수 없어 MSYS 기록 사용
 */
export const parseMsysParents = (output: string): Map<number, number> => {
  const rows = output.split(/\r?\n/).flatMap((line) => {
    const match = /^\D*(\d+)\s+(\d+)\s+\d+\s+(\d+)/.exec(line);
    return match
      ? [match.slice(1).map(Number) as [number, number, number]]
      : [];
  });
  const winpidOf = new Map(rows.map(([pid, , winpid]) => [pid, winpid]));
  const parents = new Map<number, number>();
  for (const [, ppid, winpid] of rows) {
    const parent = winpidOf.get(ppid);
    if (parent !== undefined) parents.set(winpid, parent);
  }
  return parents;
};

/** start부터 부모를 따라 올라간 PID 목록, MSYS 부모를 먼저 보고 없으면 Windows 부모 */
export const ancestorsOf = (
  start: number,
  tables: readonly Map<number, number>[],
  maxDepth: number,
): number[] => {
  const pids: number[] = [];
  let current: number | undefined = start;
  while (
    current !== undefined &&
    current > 0 &&
    !pids.includes(current) &&
    pids.length < maxDepth
  ) {
    pids.push(current);
    const pid: number = current;
    current = tables
      .map((table) => table.get(pid))
      .find((parent) => parent !== undefined);
  }
  return pids;
};
