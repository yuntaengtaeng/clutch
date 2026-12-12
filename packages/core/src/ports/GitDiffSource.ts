import type { FileStat } from '../git/diffStat';

/** 기본 브랜치와 갈라진 곳부터 지금 작업 트리까지의 변경 */
export interface GitDiffSource {
  /** 저장소가 아니거나 git이 없으면 undefined */
  numstat: (cwd: string) => Promise<FileStat[] | undefined>;
}
