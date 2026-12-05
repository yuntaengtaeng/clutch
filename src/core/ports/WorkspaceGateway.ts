export interface FolderInfo {
  name: string;
  path: string;
}

export interface WorkspaceGateway {
  currentFolder: () => FolderInfo | undefined;
  isOpen: (path: string) => boolean;
  openFolder: (path: string, options: { newWindow: boolean }) => Promise<void>;
  /** 상대 경로는 열린 폴더 기준 */
  openFile: (path: string) => Promise<void>;
  executeCommand: (command: string, args: readonly unknown[]) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
}
