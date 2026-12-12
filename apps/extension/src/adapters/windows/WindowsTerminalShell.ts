import { access } from 'node:fs/promises';
import path from 'node:path';

import type { TerminalShell } from '@clutch/core/ports/TerminalShell';
import { runCommand } from '../node/runCommand';

/** npm이 설치한 .ps1 명령(claude, pnpm 등)을 실행할 수 있는 실행 정책 */
const SCRIPT_ALLOWED_POLICIES = ['RemoteSigned', 'Unrestricted', 'Bypass'];
const DEFAULT_GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe';

const GUIDE =
  'PowerShell 실행 정책 때문에 npm으로 설치한 명령을 실행할 수 없고 Git Bash도 찾지 못함. ' +
  'PowerShell에서 Set-ExecutionPolicy -Scope CurrentUser RemoteSigned 실행 또는 Git for Windows 설치 필요';

const readExecutionPolicy = async (): Promise<string | undefined> => {
  try {
    const output = await runCommand('powershell', [
      '-NoProfile',
      '-Command',
      'Get-ExecutionPolicy',
    ]);
    return output.trim();
  } catch {
    return undefined;
  }
};

const exists = async (file: string): Promise<boolean> => {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
};

/** git.exe 위치(...\\Git\\cmd\\git.exe)에서 bash.exe 위치 추정, 기본 설치 경로도 후보 */
const findGitBash = async (): Promise<string | undefined> => {
  const candidates = [DEFAULT_GIT_BASH];
  try {
    const gitPaths = (await runCommand('where', ['git'])).split(/\r?\n/);
    for (const gitPath of gitPaths.filter(Boolean)) {
      candidates.unshift(
        path.join(path.dirname(gitPath), '..', 'bin', 'bash.exe'),
      );
    }
  } catch {
    // where가 git을 못 찾으면 기본 설치 경로만 확인
  }
  for (const candidate of candidates) {
    if (await exists(candidate)) return candidate;
  }
  return undefined;
};

export const createWindowsTerminalShell = (): TerminalShell => ({
  resolve: async () => {
    const policy = await readExecutionPolicy();
    if (policy !== undefined && SCRIPT_ALLOWED_POLICIES.includes(policy)) {
      return { kind: 'default' };
    }
    const gitBash = await findGitBash();
    if (gitBash !== undefined) return { kind: 'custom', shellPath: gitBash };
    return { kind: 'blocked', guide: GUIDE };
  },
});
