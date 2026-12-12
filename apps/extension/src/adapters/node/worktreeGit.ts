import { parseWorktreeList } from '@clutch/core/gear/heartbeat';
import type { WorktreeEntry } from '@clutch/core/gear/heartbeat';
import { runCommand } from './runCommand';

const BASE_REFS = [
  'origin/HEAD',
  'origin/main',
  'origin/master',
  'main',
  'master',
];

/** 기본 브랜치의 첫 부모 줄기에서 볼 커밋 수 */
const FIRST_PARENT_DEPTH = 2000;

const git = (cwd: string, args: string[]): Promise<string> =>
  runCommand('git', args, { cwd, maxBuffer: 16 * 1024 * 1024 });

const succeeds = async (cwd: string, args: string[]): Promise<boolean> => {
  try {
    await git(cwd, args);
    return true;
  } catch {
    return false;
  }
};

const baseRef = async (root: string): Promise<string | undefined> => {
  for (const ref of BASE_REFS) {
    if (await succeeds(root, ['rev-parse', '--verify', '--quiet', ref])) {
      return ref;
    }
  }
  return undefined;
};

/**
 * 머지된 것으로 보이는 worktree (지우는 건 사용자 몫)
 * 원격 브랜치가 지워졌거나([gone]), 머지 커밋으로 기본 브랜치에 들어간 브랜치
 * 방금 만든 worktree는 기본 브랜치 줄기 위의 커밋이라 제외
 */
export const mergedWorktrees = async (
  root: string,
): Promise<WorktreeEntry[]> => {
  try {
    const base = await baseRef(root);
    if (base === undefined) return [];
    const [list, refs, line] = await Promise.all([
      git(root, ['worktree', 'list', '--porcelain']),
      git(root, [
        'for-each-ref',
        '--format=%(refname:short)%09%(upstream:track)',
        'refs/heads',
      ]),
      git(root, [
        'rev-list',
        '--first-parent',
        `--max-count=${FIRST_PARENT_DEPTH}`,
        base,
      ]),
    ]);
    const gone = new Set(
      refs
        .split('\n')
        .filter((row) => row.includes('[gone]'))
        .map((row) => row.split('\t')[0]!),
    );
    const firstParent = new Set(line.split('\n').map((sha) => sha.trim()));
    const worktrees = parseWorktreeList(list).slice(1);
    const merged = await Promise.all(
      worktrees.map(async (entry) => {
        if (entry.branch === undefined) return false;
        if (gone.has(entry.branch)) return true;
        const tip = (await git(root, ['rev-parse', entry.branch])).trim();
        return (
          !firstParent.has(tip) &&
          (await succeeds(root, ['merge-base', '--is-ancestor', tip, base]))
        );
      }),
    );
    return worktrees.filter((_entry, index) => merged[index]);
  } catch {
    return [];
  }
};
