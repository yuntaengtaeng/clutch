import { describe, expect, it } from 'vitest';

import { isTestFile, parseNumstat, splitStat } from '../src/git/diffStat';

describe('diffStat', () => {
  it('numstat 줄을 파일별로 읽고 바이너리는 0줄', () => {
    expect(parseNumstat('3\t1\tsrc/a.ts\n-\t-\tlogo.png\n')).toEqual([
      { file: 'src/a.ts', added: 3, removed: 1 },
      { file: 'logo.png', added: 0, removed: 0 },
    ]);
  });

  it('테스트 파일 구분', () => {
    expect(isTestFile('src/cancel.test.ts')).toBe(true);
    expect(isTestFile('packages/core/test/a.ts')).toBe(true);
    expect(isTestFile('pkg/order_test.go')).toBe(true);
    expect(isTestFile('src/latest.ts')).toBe(false);
  });

  it('도메인과 테스트로 나눈 합', () => {
    const rows = parseNumstat('24\t7\tsrc/a.ts\n38\t0\tsrc/a.test.ts\n');
    expect(splitStat(rows)).toEqual({
      domain: { added: 24, removed: 7, files: 1 },
      tests: { added: 38, removed: 0, files: 1 },
    });
  });
});
