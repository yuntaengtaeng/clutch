import { describe, expect, it } from 'vitest';

import { splitPatch } from '../src/git/patch';

const PATCH = [
  'diff --git a/src/a.ts b/src/a.ts',
  'index 1..2 100644',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -1,2 +1,2 @@',
  ' keep',
  '--- old line that starts with dashes',
  '+new',
  'diff --git a/b.md b/b.md',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/b.md',
  '@@ -0,0 +1 @@',
  '+hello',
].join('\n');

describe('splitPatch', () => {
  it('파일별 줄과 추가, 삭제 수, 내용의 --- 줄은 유지', () => {
    expect(splitPatch(PATCH)).toEqual([
      {
        file: 'src/a.ts',
        added: 1,
        removed: 1,
        lines: [
          '@@ -1,2 +1,2 @@',
          ' keep',
          '--- old line that starts with dashes',
          '+new',
        ],
      },
      {
        file: 'b.md',
        added: 1,
        removed: 0,
        lines: ['@@ -0,0 +1 @@', '+hello'],
      },
    ]);
  });
});
