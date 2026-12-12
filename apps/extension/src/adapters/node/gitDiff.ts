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

const git = (cwd: string, args: string[]): Promise<string> =>
  runCommand('git', args, { cwd });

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
});
