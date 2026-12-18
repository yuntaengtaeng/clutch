import { execFile } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = 10_000;

export interface RunOptions {
  timeoutMs?: number;
  /** 0 외에 정상으로 볼 종료 코드 (lsof는 결과가 없으면 1) */
  okExitCodes?: readonly number[];
  cwd?: string;
  /** 출력 최대 바이트, 넘으면 실패 */
  maxBuffer?: number;
}

export const runCommand = (
  file: string,
  args: readonly string[],
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    okExitCodes = [],
    cwd,
    maxBuffer,
  }: RunOptions = {},
): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(
      file,
      args,
      { timeout: timeoutMs, cwd, maxBuffer },
      (error, stdout, stderr) => {
        const exitCode =
          typeof error?.code === 'number' ? error.code : undefined;
        if (
          error &&
          !(exitCode !== undefined && okExitCodes.includes(exitCode))
        ) {
          reject(
            new Error(`${file} 실행 실패: ${stderr.trim() || error.message}`),
          );
          return;
        }
        resolve(stdout);
      },
    );
  });
