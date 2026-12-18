import { describe, expect, it } from 'vitest';

import { nextCheck } from '../src/gear/planCheck';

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
