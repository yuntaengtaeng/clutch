import { describe, expect, it } from 'vitest';

import {
  decisionsFromPlan,
  mergeDecisions,
  parseDecisions,
  relevantDecisions,
  sameFile,
  serializeDecisions,
  symbolDecisions,
  type DecisionRecord,
} from '../src/reverse/decisions';
import {
  decisionsHoverMarkdown,
  escapeMarkdown,
  historyMarkdown,
  isEmptyHistory,
  isPullRequest,
  issueKeys,
  parseBlame,
  prNumberOf,
} from '../src/reverse/lineHistory';
import {
  cachedValue,
  evidenceKey,
  parseCacheEntries,
  putCacheEntry,
} from '../src/reverse/reverseCache';

const record: DecisionRecord = {
  at: '2026-11-02T00:00:00.000Z',
  author: 'me',
  repo: 'shop',
  files: ['src/order/cancelOrder.ts'],
  question: '취소',
  decision: '멱등',
  source: '결제 잠금 계획 v1',
};

describe('decisions', () => {
  it('JSONL 왕복, 깨진 줄 건너뜀', () => {
    const text = serializeDecisions([record]) + 'not json\n';
    expect(parseDecisions(text)).toEqual([record]);
  });

  it('승인된 판의 결정과 체크리스트 파일', () => {
    expect(
      decisionsFromPlan(
        {
          version: 2,
          at: Date.parse(record.at),
          status: 'approved',
          plan: {
            title: '결제 잠금',
            decisions: [{ question: '취소', decision: '멱등' }],
            checklist: [{ text: 'a', files: ['src/order/cancelOrder.ts'] }],
          },
        },
        { author: 'me', repo: 'shop', title: '결제 잠금' },
      ),
    ).toEqual([{ ...record, source: '결제 잠금 계획 v2' }]);
  });

  it('같은 기록은 한 번만', () => {
    expect(
      mergeDecisions([record], [record, { ...record, decision: '둘' }]),
    ).toHaveLength(2);
  });

  it('파일 이름만 있어도 같은 파일', () => {
    expect(sameFile('cancelOrder.ts', 'src/order/cancelOrder.ts')).toBe(true);
    expect(sameFile('Order.ts', 'src/order/cancelOrder.ts')).toBe(false);
  });

  it('저장소와 파일 또는 심볼로 고르고 최근 것부터', () => {
    const newer = {
      ...record,
      at: '2026-12-01T00:00:00.000Z',
      files: undefined,
      symbols: ['RETRY_MS'],
    };
    expect(
      relevantDecisions([record, newer, { ...record, repo: 'other' }], {
        repo: 'shop',
        file: 'src/order/cancelOrder.ts',
        symbol: 'RETRY_MS',
      }),
    ).toEqual([newer, record]);
  });
});

describe('lineHistory', () => {
  it('blame porcelain', () => {
    const text = [
      'a1b2c3d4e5 11 11 1',
      'author Kim',
      'author-time 1762041600',
      'summary 잠금을 트랜잭션 안으로 (#412)',
      'filename src/order/cancel.ts',
      '\tcode',
    ].join('\n');
    expect(parseBlame(text)).toEqual({
      sha: 'a1b2c3d4e5',
      author: 'Kim',
      time: 1762041600000,
      summary: '잠금을 트랜잭션 안으로 (#412)',
      filename: 'src/order/cancel.ts',
    });
    expect(
      parseBlame('0000000000 1 1 1\nauthor Not Committed Yet'),
    ).toBeUndefined();
  });

  it('PR 번호와 이슈 키', () => {
    expect(prNumberOf('잠금 (#412)')).toBe(412);
    expect(prNumberOf('Merge pull request #7 from a/b')).toBe(7);
    expect(prNumberOf('init')).toBeUndefined();
    expect(issueKeys('ZO-388 결제, ZO-388 다시, AB-1')).toEqual([
      'ZO-388',
      'AB-1',
    ]);
  });

  it('근거가 없으면 기록 없음', () => {
    const history = {
      blame: {
        sha: 'abcdef12',
        author: 'Kim',
        time: 0,
        summary: 'init',
        filename: 'a.ts',
      },
      issues: [],
      decisions: [],
      tests: [],
    };
    expect(isEmptyHistory(history)).toBe(true);
    expect(historyMarkdown(history)).toContain('기록 없음');
    expect(historyMarkdown({ ...history, decisions: [record] })).not.toContain(
      '기록 없음',
    );
  });
});

describe('hover 결정 기록', () => {
  it('마크다운 문법과 링크가 될 글자는 이스케이프, 줄바꿈은 공백', () => {
    expect(escapeMarkdown('[x](command:evil) *굵게*\n다음 줄')).toBe(
      '\\[x\\]\\(command:evil\\) \\*굵게\\* 다음 줄',
    );
  });

  it('머리, 질문과 결정, 출처 배지, 날짜', () => {
    expect(
      decisionsHoverMarkdown([
        { ...record, source: '내 기록' },
        { ...record, question: '<b>', imported: true },
      ]),
    ).toBe(
      [
        '결정 기록 2',
        '**취소**: 멱등 · 내 기록 · 2026-11-02',
        '**\\<b\\>**: 멱등 · 가져온 기록 · 2026-11-02',
      ].join('\n\n'),
    );
  });

  it('많으면 최근 몇 개와 외 N개, 없으면 undefined', () => {
    const markdown = decisionsHoverMarkdown(Array(5).fill(record), 3);
    expect(markdown?.split('\n\n')).toEqual([
      '결정 기록 5',
      '**취소**: 멱등 · 계획 결정 · 2026-11-02',
      '**취소**: 멱등 · 계획 결정 · 2026-11-02',
      '**취소**: 멱등 · 계획 결정 · 2026-11-02',
      '외 2개',
    ]);
    expect(decisionsHoverMarkdown([])).toBeUndefined();
  });
});

describe('리버스 다시 쓰기', () => {
  it('근거 키는 같은 근거면 같고 한 글자만 달라도 다름', () => {
    const key = evidenceKey('`abc1234` **결제 재시도**');
    expect(key).toMatch(/^[0-9a-f]{16}$/);
    expect(evidenceKey('`abc1234` **결제 재시도**')).toBe(key);
    expect(evidenceKey('`abc1234` **결제 재시도.**')).not.toBe(key);
    expect(evidenceKey('')).toBe('cbf29ce484222325');
  });

  it('같은 키는 새 값으로 맨 뒤에, 넘치면 오래된 것부터 정리', () => {
    let entries = putCacheEntry([], 'a', 1, 2);
    entries = putCacheEntry(entries, 'b', 2, 2);
    entries = putCacheEntry(entries, 'a', 3, 2);
    expect(entries).toEqual([
      ['b', 2],
      ['a', 3],
    ]);
    entries = putCacheEntry(entries, 'c', 4, 2);
    expect(entries).toEqual([
      ['a', 3],
      ['c', 4],
    ]);
    expect(cachedValue(entries, 'c')).toBe(4);
    expect(cachedValue(entries, 'b')).toBeUndefined();
  });

  it('파일 읽기, 모양이 다른 항목 제외', () => {
    const pr = { number: 412, title: '결제 재시도', url: 'https://x/412' };
    expect(
      parseCacheEntries(
        [['abc', pr], ['def', { number: '1' }], 'broken', ['ghi']],
        isPullRequest,
      ),
    ).toEqual([['abc', pr]]);
    expect(parseCacheEntries(undefined, isPullRequest)).toEqual([]);
  });
});

describe('symbolDecisions', () => {
  const base = {
    at: '2026-12-13T00:00:00.000Z',
    author: 'a',
    repo: 'clutch',
    question: 'q',
    decision: 'd',
    source: 's',
  };
  const onSymbol = {
    ...base,
    files: ['packages/core/src/gear/prompts.ts'],
    symbols: ['GEAR_RULES'],
  };
  const fileOnly = { ...base, files: ['prompts.ts'] };
  const target = { repo: 'clutch', file: 'packages/core/src/gear/prompts.ts' };
  it('그 심볼 위에서만 보임', () => {
    expect(
      symbolDecisions([onSymbol, fileOnly], {
        ...target,
        symbol: 'GEAR_RULES',
      }),
    ).toEqual([onSymbol]);
    expect(
      symbolDecisions([onSymbol, fileOnly], { ...target, symbol: 'section' }),
    ).toEqual([]);
    expect(symbolDecisions([onSymbol], target)).toEqual([]);
  });
  it('같은 이름이라도 다른 파일이면 제외', () => {
    expect(
      symbolDecisions([onSymbol], {
        ...target,
        file: 'other.ts',
        symbol: 'GEAR_RULES',
      }),
    ).toEqual([]);
  });
});
