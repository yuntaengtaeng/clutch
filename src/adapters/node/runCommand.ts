import { execFile } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = 10_000;

export const runCommand = (
  file: string,
  args: readonly string[],
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<string> =>
  new Promise((resolve, reject) => {
    execFile(file, args, { timeout: timeoutMs }, (error, stdout, stderr) => {
      if (error) {
        reject(
          new Error(`${file} 실행 실패: ${stderr.trim() || error.message}`),
        );
        return;
      }
      resolve(stdout);
    });
  });
