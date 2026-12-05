/** 컴퓨터별 로컬 저장소, 동기화하지 않음 */
export interface ProjectStore {
  load: () => unknown;
  save: (projects: unknown) => Promise<void>;
}
