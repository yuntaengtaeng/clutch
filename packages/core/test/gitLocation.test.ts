import { describe, expect, it } from 'vitest';

import { locateGit } from '../src/git/gitLocation';

const reader = (files: Record<string, string>) => ({
  readText: async (path: string) => files[path],
});

describe('locateGit', () => {
  it('하위 폴더에서 위로 올라가 저장소와 브랜치를 찾음', async () => {
    const files = reader({
      'C:/work/shop/.git/HEAD': 'ref: refs/heads/main\n',
    });
    expect(await locateGit('C:\\work\\shop\\src\\app', files)).toEqual({
      project: 'shop',
      root: 'C:/work/shop',
      branch: 'main',
    });
  });

  it('worktree는 원래 저장소 이름과 worktree 브랜치', async () => {
    const files = reader({
      '/w/shop/.claude/worktrees/memo/.git':
        'gitdir: /w/shop/.git/worktrees/memo\n',
      '/w/shop/.git/worktrees/memo/HEAD': 'ref: refs/heads/worktree-memo\n',
    });
    expect(await locateGit('/w/shop/.claude/worktrees/memo', files)).toEqual({
      project: 'shop',
      root: '/w/shop',
      branch: 'worktree-memo',
    });
  });

  it('분리된 HEAD는 커밋 앞 7자리', async () => {
    const files = reader({ '/w/a/.git/HEAD': 'abcdef1234567890\n' });
    expect(await locateGit('/w/a', files)).toEqual({
      project: 'a',
      root: '/w/a',
      branch: 'abcdef1',
    });
  });

  it('저장소가 아니면 undefined', async () => {
    expect(await locateGit('/w/none', reader({}))).toBeUndefined();
  });
});
