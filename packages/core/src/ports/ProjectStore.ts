/** 동기화 대상이 아닌 컴퓨터별 로컬 저장소 */
export interface ProjectStore {
  load: () => unknown;
  save: (projects: unknown) => Promise<void>;
}
