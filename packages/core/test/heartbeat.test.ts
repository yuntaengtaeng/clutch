import { describe, expect, it } from 'vitest';

import { parseDispatch, worktreeName } from '../src/gear/dispatch';
import {
  heartbeatHours,
  heartbeatPrompt,
  heartbeatSince,
  heartbeatSlot,
  slotTime,
} from '../src/gear/heartbeat';
import { isQuietReply } from '../src/gear/prompts';

describe('heartbeat', () => {
  it('설정한 시각에만 칸 이름', () => {
    const at = new Date(2026, 11, 13, 9, 30).getTime();
    expect(heartbeatSlot(at, [9, 14])).toBe('2026-12-13T09');
    expect(heartbeatSlot(at, [14])).toBeUndefined();
  });

  it('지난 칸 이후부터, 처음이거나 하루보다 오래면 하루 전부터', () => {
    const now = new Date(2026, 11, 13, 14, 5).getTime();
    expect(slotTime('2026-12-13T11')).toBe(
      new Date(2026, 11, 13, 11).getTime(),
    );
    expect(slotTime('엉망')).toBeUndefined();
    expect(heartbeatSince(now, '2026-12-13T11')).toBe(
      new Date(2026, 11, 13, 11).getTime(),
    );
    expect(heartbeatSince(now, '2026-12-10T09')).toBe(now - 24 * 60 * 60_000);
    expect(heartbeatSince(now)).toBe(now - 24 * 60 * 60_000);
  });

  it('지시에 시작 시각, 사용자에게 온 것, 이미 알린 것', () => {
    const prompt = heartbeatPrompt({
      since: new Date(2026, 11, 13, 11).getTime(),
      work: [],
      decisions: [],
      sources: ['claude.ai Slack'],
      reported: ['ZO-1 댓글'],
    });
    expect(prompt).toContain('12월 13일 11:00 이후');
    expect(prompt).toContain('멘션, DM');
    expect(prompt).toContain('## 이미 알린 것\n- ZO-1 댓글');
    expect(prompt).not.toContain('## 최근 작업');
  });

  it('시각 설정은 0~23 정수만, 잘못되면 기본', () => {
    expect(heartbeatHours([18, 9, 9, 25, 'x'])).toEqual([9, 18]);
    expect(heartbeatHours(undefined)).toEqual([9, 11, 14, 16, 18]);
  });

  it('없음 답은 조용히', () => {
    expect(isQuietReply('없음')).toBe(true);
    expect(isQuietReply('"없음".')).toBe(true);
    expect(isQuietReply('없음\n\nSlack에서 찾지 못했습니다.')).toBe(true);
    expect(isQuietReply('기록 없음')).toBe(true);
    expect(isQuietReply('**없음**\n\n찾아본 곳 설명')).toBe(true);
    expect(isQuietReply('ZO-1 댓글: 없음 처리')).toBe(false);
    expect(isQuietReply('부딪히는 곳은 안 보여요')).toBe(false);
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
