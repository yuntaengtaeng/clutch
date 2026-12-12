import { describe, expect, it } from 'vitest';

import {
  heartbeatHours,
  heartbeatServers,
  heartbeatSlot,
  isQuietReply,
  parseDispatch,
  parseWorktreeList,
  worktreeName,
} from '../src/gear/heartbeat';

describe('heartbeat', () => {
  it('설정한 시각에만 칸 이름', () => {
    const at = new Date(2026, 11, 13, 9, 30).getTime();
    expect(heartbeatSlot(at, [9, 14])).toBe('2026-12-13T09');
    expect(heartbeatSlot(at, [14])).toBeUndefined();
  });

  it('시각 설정은 0~23 정수만, 잘못되면 기본', () => {
    expect(heartbeatHours([18, 9, 9, 25, 'x'])).toEqual([9, 18]);
    expect(heartbeatHours(undefined)).toEqual([9, 11, 14, 16, 18]);
  });

  it('고른 유저 서버만 mcp-config로', () => {
    const claudeJson = { mcpServers: { jira: { command: 'j' }, other: {} } };
    expect(heartbeatServers(claudeJson, ['jira', 'gone'])).toEqual({
      jira: { command: 'j' },
    });
  });

  it('없음 답은 조용히', () => {
    expect(isQuietReply('없음')).toBe(true);
    expect(isQuietReply('"없음".')).toBe(true);
    expect(isQuietReply('ZO-1 댓글: 없음 처리')).toBe(false);
  });
});

describe('dispatch', () => {
  it('worktree 이름은 영문 소문자와 하이픈', () => {
    expect(worktreeName('Fix Order Cancel!!', 0)).toBe('fix-order-cancel');
    expect(worktreeName('주문 취소', 36 ** 6)).toMatch(/^task-[0-9a-z]+$/);
  });

  it('JSON 추천을 읽고, 못 읽으면 맡길 일 그대로', () => {
    expect(
      parseDispatch(
        '추천: {"name": "order-cancel", "prompt": "주문 취소 버그 고쳐 줘"}',
        '주문 취소',
        0,
      ),
    ).toEqual({ name: 'order-cancel', prompt: '주문 취소 버그 고쳐 줘' });
    expect(parseDispatch('몰라요', 'menu search', 0)).toEqual({
      name: 'menu-search',
      prompt: 'menu search',
    });
  });
});

describe('parseWorktreeList', () => {
  it('경로와 브랜치, 분리된 HEAD는 브랜치 없이', () => {
    const porcelain = [
      'worktree /work/shop',
      'HEAD aaa',
      'branch refs/heads/main',
      '',
      'worktree /work/shop/.claude/worktrees/memo',
      'HEAD bbb',
      'branch refs/heads/worktree-memo',
      '',
      'worktree /work/detached',
      'HEAD ccc',
      'detached',
      '',
    ].join('\n');
    expect(parseWorktreeList(porcelain)).toEqual([
      { path: '/work/shop', branch: 'main' },
      { path: '/work/shop/.claude/worktrees/memo', branch: 'worktree-memo' },
      { path: '/work/detached' },
    ]);
  });
});
