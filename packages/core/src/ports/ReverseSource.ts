import type { DecisionRecord } from '../reverse/decisions';
import type { LineHistory } from '../reverse/lineHistory';

/** 줄 하나의 git 기록과 PR, 이슈 키, 그 경우를 지키는 테스트 */
export interface ReverseSource {
  /** filePath는 절대 경로, line은 1부터. 저장소가 아니면 실패 */
  lineHistory: (
    filePath: string,
    line: number,
    symbol: string | undefined,
  ) => Promise<Omit<LineHistory, 'decisions'> & { relativePath: string }>;
}

/** 내 결정과 가져온 결정 (reverse/decisions.jsonl) */
export interface DecisionStore {
  list: () => Promise<DecisionRecord[]>;
  append: (records: DecisionRecord[]) => Promise<void>;
  /** 가져오기처럼 전체를 다시 쓸 때 */
  replace: (records: DecisionRecord[]) => Promise<void>;
}
