import { describe, expect, it } from 'vitest';

import { catchUpLines, type SessionMark } from '../src/gear/catchUp';
import { nextCheck } from '../src/gear/planCheck';

describe('catchUpLines', () => {
  const mark = (status: SessionMark['status'], shift = '1:pending:0:0') => ({
    title: '결제',
    status,
    shift,
  });

  it('상태가 바뀌거나 시프트 항목이 늘면 줄마다 알림', () => {
    const before = new Map([['a', mark('working')]]);
    const now = new Map([['a', mark('done', '2:pending:0:0')]]);
    expect(catchUpLines(before, now)).toEqual([
      '결제 세션이 일을 마쳤어요',
      '결제 시프트에 새 항목이 올라왔어요',
    ]);
  });

  it('오류로 멈추면 마친 것과 따로, 입력 대기 이유만 바뀌면 줄 없음', () => {
    const before = new Map([['a', mark('done')]]);
    const failed = new Map([
      ['a', { ...mark('done'), reason: 'failed' as const }],
    ]);
    expect(catchUpLines(before, failed)).toEqual([
      '결제 세션이 오류로 멈췄어요',
    ]);
    const asked = new Map([
      ['a', { ...mark('waiting'), reason: 'question' as const }],
    ]);
    const permit = new Map([
      ['a', { ...mark('waiting'), reason: 'permission' as const }],
    ]);
    expect(catchUpLines(asked, permit)).toEqual([]);
  });

  it('그대로면 빈 목록, 떠난 뒤 생긴 세션은 상태 줄만', () => {
    const before = new Map([['a', mark('working')]]);
    expect(catchUpLines(before, before)).toEqual([]);
    expect(catchUpLines(new Map(), before)).toEqual([
      '결제 세션이 다시 일하고 있어요',
    ]);
  });
});

describe('nextCheck', () => {
  const check = { version: 1, settled: ['a'] };

  it('새 판이면 version만 갱신', () => {
    expect(nextCheck(check, { version: 2, status: 'pending' }, ['b'])).toEqual({
      version: 2,
      settled: ['a'],
    });
  });

  it('승인된 판에서 본 결정은 중복 없이 settled에 추가', () => {
    expect(
      nextCheck(check, { version: 1, status: 'approved' }, ['a', 'b']),
    ).toEqual({ version: 1, settled: ['a', 'b'] });
  });

  it('바뀐 것이 없으면 같은 객체', () => {
    expect(nextCheck(check, { version: 1, status: 'approved' }, ['a'])).toBe(
      check,
    );
  });
});
