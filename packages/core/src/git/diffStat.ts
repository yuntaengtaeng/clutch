export interface FileStat {
  file: string;
  added: number;
  removed: number;
}

export interface LineStat {
  added: number;
  removed: number;
  files: number;
}

/** git diff --numstat 출력, 바이너리 파일(- -)은 0줄 */
export const parseNumstat = (text: string): FileStat[] =>
  text
    .split('\n')
    .map((line) => line.split('\t'))
    .filter((cols) => cols.length >= 3)
    .map(([added, removed, ...rest]) => ({
      file: rest.join('\t'),
      added: Number(added) || 0,
      removed: Number(removed) || 0,
    }));

const TEST_FILE =
  /(^|\/)(__tests__|tests?|spec|e2e)\/|\.(test|spec)\.[cm]?[jt]sx?$|_test\.(go|py)$|(^|\/)test_[^/]*\.py$/;

export const isTestFile = (file: string): boolean => TEST_FILE.test(file);

/** isTestFile 규칙을 덮는 git pathspec, 찾은 결과는 isTestFile로 다시 확인 */
export const TEST_PATHSPECS = [
  ':(glob)**/__tests__/**',
  ':(glob)**/test/**',
  ':(glob)**/tests/**',
  ':(glob)**/spec/**',
  ':(glob)**/e2e/**',
  ':(glob)**/*.test.*',
  ':(glob)**/*.spec.*',
  ':(glob)**/*_test.go',
  ':(glob)**/*_test.py',
  ':(glob)**/test_*.py',
];

const sum = (rows: FileStat[]): LineStat => ({
  added: rows.reduce((total, row) => total + row.added, 0),
  removed: rows.reduce((total, row) => total + row.removed, 0),
  files: rows.length,
});

/** 테스트 파일과 나머지(도메인)로 나눈 합 */
export const splitStat = (
  rows: FileStat[],
): { domain: LineStat; tests: LineStat } => ({
  domain: sum(rows.filter((row) => !isTestFile(row.file))),
  tests: sum(rows.filter((row) => isTestFile(row.file))),
});
