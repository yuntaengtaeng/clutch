import { describe, expect, it } from 'vitest';

import { tokens } from '../src/index';

/** 중첩된 토큰에서 value만 모음 */
const values = (group: object): string[] =>
  Object.values(group).flatMap((token: Record<string, unknown>) => [
    ...(typeof token.value === 'string' ? [token.value] : []),
    ...values(
      Object.fromEntries(
        Object.entries(token).filter(([key]) => key !== 'value'),
      ),
    ),
  ]);

const pixels = (group: object): number[] =>
  values(group)
    .filter((value) => value.endsWith('px'))
    .map((value) => Number.parseFloat(value));

describe('디자인 토큰 크기 규칙', () => {
  it('간격, 크기, 모서리는 4의 배수 (알약 모서리 999px 예외)', () => {
    const all = [
      ...pixels(tokens.spacing),
      ...pixels(tokens.sizes),
      ...pixels(tokens.radii).filter((value) => value !== 999),
    ];
    expect(all.length).toBeGreaterThan(0);
    for (const value of all) expect(value % 4).toBe(0);
  });

  it('글자 크기는 12, 16, 20만', () => {
    expect(pixels(tokens.fontSizes).sort()).toEqual([12, 16, 20]);
  });

  it('선 두께는 1px만', () => {
    expect(pixels(tokens.borderWidths)).toEqual([1]);
  });
});
