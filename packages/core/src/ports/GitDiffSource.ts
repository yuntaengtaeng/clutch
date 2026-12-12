import type { FileStat } from '../git/diffStat';

export interface GitPatch {
  patch: string;
  /** 아직 git이 추적하지 않는 새 파일 */
  untracked: string[];
}

/** 기본 브랜치와 갈라진 곳부터 지금 작업 트리까지의 변경 */
export interface GitDiffSource {
  /** 저장소가 아니거나 git이 없으면 undefined */
  numstat: (cwd: string) => Promise<FileStat[] | undefined>;
  patch: (cwd: string) => Promise<GitPatch | undefined>;
}
