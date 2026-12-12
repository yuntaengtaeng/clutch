import { describe, expect, it } from 'vitest';

import {
  decisionsFromPlan,
  mergeDecisions,
  parseDecisions,
  relevantDecisions,
  sameFile,
  serializeDecisions,
  type DecisionRecord,
} from '../src/reverse/decisions';
import {
  historyMarkdown,
  isEmptyHistory,
  issueKeys,
  parseBlame,
  prNumberOf,
} from '../src/reverse/lineHistory';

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
