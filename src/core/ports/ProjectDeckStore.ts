/** 프로젝트 폴더별 덱, 이 컴퓨터에만 저장 */
export interface ProjectDeckStore {
  load: (folderPath: string) => unknown;
  save: (folderPath: string, buttons: unknown[]) => Promise<void>;
}
