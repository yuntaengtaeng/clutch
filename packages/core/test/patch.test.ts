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

  it('따옴표로 감싼 한글 이름, 공백 이름, 지운 파일도 파일마다 분리', () => {
    const patch = [
      'diff --git "a/\\355\\225\\234 \\352\\270\\200.md" "b/\\355\\225\\234 \\352\\270\\200.md"',
      'index 1..2 100644',
      '--- "a/\\355\\225\\234 \\352\\270\\200.md"\t',
      '+++ "b/\\355\\225\\234 \\352\\270\\200.md"\t',
      '@@ -1 +1 @@',
      '-a',
      '+b',
      'diff --git a/x b/y.ts b/x b/y.ts',
      'index 1..2 100644',
      '--- a/x b/y.ts\t',
      '+++ b/x b/y.ts\t',
      '@@ -1 +1 @@',
      '+c',
      'diff --git a/gone.ts b/gone.ts',
      'deleted file mode 100644',
      '--- a/gone.ts',
      '+++ /dev/null',
      '@@ -1 +0,0 @@',
      '-d',
    ].join('\n');
    expect(
      splitPatch(patch).map(({ file, added, removed }) => [
        file,
        added,
        removed,
      ]),
    ).toEqual([
      ['한 글.md', 1, 1],
      ['x b/y.ts', 1, 0],
      ['gone.ts', 0, 1],
    ]);
  });
});
