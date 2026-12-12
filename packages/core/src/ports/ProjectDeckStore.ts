import type { Subscription } from './TerminalGateway';

/** 프로젝트 폴더별 덱, 이 컴퓨터에만 저장 */
export interface ProjectDeckStore {
  load: (folderPath: string) => unknown;
  save: (folderPath: string, buttons: unknown[]) => Promise<void>;
  /** 어느 폴더든 저장했을 때 */
  onDidChange: (listener: () => void) => Subscription;
}
