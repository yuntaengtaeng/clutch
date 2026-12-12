import { parseNumstat } from '@clutch/core/git/diffStat';
import type { GitDiffSource } from '@clutch/core/ports/GitDiffSource';
import { runCommand } from './runCommand';

/** 앞에서부터 처음 있는 것을 기본 브랜치로 사용 */
const BASE_REFS = [
  'origin/HEAD',
  'origin/main',
  'origin/master',
  'main',
  'master',
];

/** 변경 탭이 그리는 diff 최대 크기 */
const MAX_PATCH_BYTES = 16 * 1024 * 1024;

const git = (cwd: string, args: string[]): Promise<string> =>
  runCommand('git', args, { cwd, maxBuffer: MAX_PATCH_BYTES });

/** 기본 브랜치와 갈라진 커밋, 찾지 못하면 HEAD */
const baseOf = async (cwd: string): Promise<string> => {
  for (const ref of BASE_REFS) {
    try {
      return (await git(cwd, ['merge-base', 'HEAD', ref])).trim();
    } catch {
      // 없는 브랜치면 다음 후보
    }
  }
  return 'HEAD';
};

export const createGitDiff = (): GitDiffSource => ({
  numstat: async (cwd) => {
    try {
      return parseNumstat(
        await git(cwd, ['diff', '--numstat', await baseOf(cwd)]),
      );
    } catch {
      return undefined;
    }
  },
  patch: async (cwd) => {
    try {
      const [patch, untracked] = await Promise.all([
        git(cwd, ['diff', await baseOf(cwd)]),
        git(cwd, ['ls-files', '--others', '--exclude-standard']),
      ]);
      return {
        patch,
        untracked: untracked.split('\n').filter((line) => line !== ''),
      };
    } catch {
      return undefined;
    }
  },
});
