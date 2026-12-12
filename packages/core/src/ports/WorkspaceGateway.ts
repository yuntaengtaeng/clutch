export interface FolderInfo {
  name: string;
  path: string;
}

export interface WorkspaceGateway {
  currentFolder: () => FolderInfo | undefined;
  isOpen: (path: string) => boolean;
  /** 작업 영역 신뢰, 신뢰하지 않으면 스크립트 버튼 비활성 */
  isTrusted: () => boolean;
  openFolder: (path: string, options: { newWindow: boolean }) => Promise<void>;
  /** 상대 경로는 열린 폴더 기준 */
  openFile: (path: string) => Promise<void>;
  executeCommand: (command: string, args: readonly unknown[]) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
}
