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

/** 한글 경로를 8진수 이스케이프 없이 그대로 출력 */
const git = (cwd: string, args: string[]): Promise<string> =>
  runCommand('git', ['-c', 'core.quotePath=false', ...args], {
    cwd,
    maxBuffer: MAX_PATCH_BYTES,
  });

export const createGitDiff = (): GitDiffSource => {
  /** 폴더마다 지난번에 찾은 기본 브랜치, 다음 조회는 이것부터 */
  const baseRefs = new Map<string, string>();

  /** 기본 브랜치와 갈라진 커밋, 찾지 못하면 HEAD */
  const baseOf = async (cwd: string): Promise<string> => {
    const known = baseRefs.get(cwd);
    const refs =
      known === undefined
        ? BASE_REFS
        : [known, ...BASE_REFS.filter((ref) => ref !== known)];
    for (const ref of refs) {
      try {
        const base = (await git(cwd, ['merge-base', 'HEAD', ref])).trim();
        baseRefs.set(cwd, ref);
        return base;
      } catch {
        // 없는 브랜치면 다음 후보
      }
    }
    return 'HEAD';
  };

  const diffFromBase = async (cwd: string, args: string[]): Promise<string> =>
    git(cwd, ['diff', ...args, await baseOf(cwd)]);

  return {
    numstat: async (cwd) => {
      try {
        return parseNumstat(await diffFromBase(cwd, ['--numstat']));
      } catch {
        return undefined;
      }
    },
    patch: async (cwd) => {
      try {
        const [patch, untracked] = await Promise.all([
          diffFromBase(cwd, []),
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
  };
};
