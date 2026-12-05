import { describe, expect, it } from 'vitest';

import { loadEnvironment, type EnvDeps } from '../../src/core/env/environment';
import type { DirectoryEntry } from '../../src/core/ports/FileReader';

const tree: Record<string, DirectoryEntry[]> = {
  '/home/.claude/skills': [
    { name: 'review', isDirectory: true },
    { name: 'empty', isDirectory: true },
    { name: 'note.txt', isDirectory: false },
  ],
  '/home/.claude/commands': [
    { name: 'ship.md', isDirectory: false },
    { name: 'draft', isDirectory: true },
  ],
};

const deps: EnvDeps = {
  inventories: [
    {
      label: 'npm 글로벌',
      list: async () => [{ name: 'pnpm', version: '10' }],
    },
    {
      label: 'brew',
      list: async () => {
        throw new Error('brew 없음');
      },
    },
  ],
  files: {
    list: async (path) => tree[path] ?? [],
    exists: async (path) => path === '/home/.claude/skills/review/SKILL.md',
  },
  home: '/home',
};

describe('loadEnvironment', () => {
  it('설치 도구는 실패해도 표시, Claude 폴더는 내용이 있을 때만', async () => {
    expect(await loadEnvironment(deps)).toEqual([
      {
        title: 'npm 글로벌',
        items: [{ name: 'pnpm', detail: '10' }],
        failed: false,
      },
      { title: 'brew', items: [], failed: true },
      {
        title: 'Claude 스킬',
        items: [
          { name: 'review', file: '/home/.claude/skills/review/SKILL.md' },
        ],
        failed: false,
      },
      {
        title: 'Claude 커맨드',
        items: [{ name: 'ship', file: '/home/.claude/commands/ship.md' }],
        failed: false,
      },
    ]);
  });
});
