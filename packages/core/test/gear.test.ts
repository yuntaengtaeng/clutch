import { describe, expect, it } from 'vitest';

import {
  closeConflicts,
  closesWhenSeen,
  mergeRecords,
  upsertRecord,
  type GearRecord,
} from '../src/gear/records';
import { moodOf } from '../src/gear/mood';
import { relatedToPlan } from '../src/gear/relatedDecisions';
import { gearArgs, parseGearOutput } from '../src/gear/runner';
import { todayUsage, usageText } from '../src/gear/usage';
import type { DecisionRecord } from '../src/reverse/decisions';

describe('gear runner', () => {
  it('세션 저장 없이, 기본 도구와 내 MCP 없이', () => {
    const args = gearArgs({ model: 'haiku', systemPromptFile: '/g/rules.md' });
    expect(args).toEqual([
      '-p',
      '--model',
      'haiku',
      '--no-session-persistence',
      '--output-format',
      'json',
      '--system-prompt-file',
      '/g/rules.md',
      '--strict-mcp-config',
      '--tools',
      '',
    ]);
  });

  it('권한 파일이 있으면 내 MCP와 커넥터를 불러 그 파일로 허용', () => {
    const args = gearArgs({
      model: 'haiku',
      systemPromptFile: '/g/rules.md',
      settingsFile: '/g/settings.json',
    });
    expect(args).toContain('/g/settings.json');
    expect(args).not.toContain('--strict-mcp-config');
  });

  it('json 결과의 글과 토큰, 캐시도 입력에 포함', () => {
    const reply = parseGearOutput(
      JSON.stringify({
        type: 'result',
        subtype: 'success',
        is_error: false,
        result: ' 기록 없음 ',
        total_cost_usd: 0.002,
        usage: {
          input_tokens: 10,
          cache_read_input_tokens: 100,
          cache_creation_input_tokens: 5,
          output_tokens: 7,
        },
      }),
    );
    expect(reply).toEqual({
      text: '기록 없음',
      usage: { inputTokens: 115, outputTokens: 7 },
      isError: false,
    });
    expect(parseGearOutput('Error: not logged in').isError).toBe(true);
  });
});

describe('gear usage', () => {
  it('오늘 것만 모델별로', () => {
    const now = new Date(2026, 11, 13, 15).getTime();
    const usage = todayUsage(
      [
        {
          at: now - 1000,
          job: 'chat',
          model: 'haiku',
          inputTokens: 9000,
          outputTokens: 500,
        },
        {
          at: now - 2000,
          job: 'chat',
          model: 'haiku',
          inputTokens: 2000,
          outputTokens: 500,
        },
        {
          at: now - 86_400_000,
          job: 'chat',
          model: 'sonnet',
          inputTokens: 1,
          outputTokens: 1,
        },
      ],
      now,
    );
    expect(usageText(usage)).toBe('Haiku 2번 · 약 12k');
  });
});

describe('gear records, mood', () => {
  const conflict: GearRecord = {
    id: 'c1',
    kind: 'notice',
    topic: 'conflict',
    at: 1,
    title: '충돌',
    sessionId: 's',
    version: 2,
    state: 'open',
  };

  it('새 판이 오면 그 전 판의 충돌 알림 닫기', () => {
    expect(closeConflicts([conflict], 's', 2)[0]!.state).toBe('closed');
    expect(closeConflicts([conflict], 's', 1)[0]!.state).toBe('open');
    expect(
      upsertRecord([conflict], { ...conflict, title: '바뀜' }),
    ).toHaveLength(1);
  });

  it('다른 창 기록과 병합, 닫힘은 남기고 새 기록은 추가', () => {
    const catchUp: GearRecord = {
      id: 'u1',
      kind: 'notice',
      topic: 'catchUp',
      at: 1,
      title: '다녀오신 사이',
      state: 'open',
    };
    const merged = mergeRecords(
      [conflict, catchUp],
      [
        { ...conflict, state: 'closed' },
        { ...catchUp, id: 'u2' },
      ],
      2,
    );
    expect(merged.map((record) => [record.id, record.state])).toEqual([
      ['c1', 'closed'],
      ['u2', 'open'],
      ['u1', 'open'],
    ]);
    expect(
      mergeRecords(
        [{ ...conflict, at: 5 }],
        [{ ...conflict, state: 'closed' }],
        5,
      )[0]!.state,
    ).toBe('open');
  });

  it('30일 넘은 닫힌 기록은 정리', () => {
    const day = 24 * 60 * 60_000;
    const closed = { ...conflict, state: 'closed' as const };
    expect(mergeRecords([closed], [], 1 + 31 * day)).toEqual([]);
    expect(mergeRecords([closed], [], 1 + 29 * day)).toHaveLength(1);
    expect(mergeRecords([conflict], [], 1 + 31 * day)).toHaveLength(1);
  });

  it('시트를 보고 닫으면 다녀오신 사이와 소식만 닫기', () => {
    expect(closesWhenSeen(conflict)).toBe(false);
    expect(closesWhenSeen({ ...conflict, topic: 'catchUp' })).toBe(true);
    expect(closesWhenSeen({ ...conflict, topic: 'heartbeat' })).toBe(true);
  });

  it('일하는 중, 충돌, 조용함 순서', () => {
    const base = {
      openConflicts: 1,
      openNotices: 0,
      justReturned: false,
      lastFailed: false,
      lastNoRecord: false,
      activeSessions: 0,
    };
    expect(moodOf({ ...base, activity: 'reverse' })).toBe('digging');
    expect(moodOf(base)).toBe('conflict');
    expect(moodOf({ ...base, openConflicts: 0 })).toBe('sleeping');
    expect(moodOf({ ...base, openConflicts: 0, activeSessions: 1 })).toBe(
      'idle',
    );
  });
});

describe('relatedToPlan', () => {
  const lock: DecisionRecord = {
    at: '2026-11-02T00:00:00.000Z',
    author: 'me',
    repo: 'shop',
    question: '결제 뒤 주문',
    decision: '결제가 끝나면 주문을 잠근다',
    source: '결제 잠금 계획 v1',
  };

  it('낱말 2개 이상 겹치면 관련, 같은 계획의 결정은 제외', () => {
    const plan = {
      repo: 'shop',
      title: '테이블 메모',
      text: '결제 뒤에도 메모 수정, 주문에 묶인 메모',
      files: [],
    };
    expect(relatedToPlan([lock], plan)).toEqual([lock]);
    expect(
      relatedToPlan([{ ...lock, source: '테이블 메모 계획 v1' }], plan),
    ).toEqual([]);
    expect(relatedToPlan([lock], { ...plan, text: '타일 아이콘' })).toEqual([]);
  });

  it('같은 파일을 건드리면 관련', () => {
    expect(
      relatedToPlan([{ ...lock, files: ['src/order.ts'] }], {
        repo: 'shop',
        title: 'x',
        text: '',
        files: ['order.ts'],
      }),
    ).toHaveLength(1);
  });
});
