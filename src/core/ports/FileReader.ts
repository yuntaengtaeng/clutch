export interface DirectoryEntry {
  name: string;
  isDirectory: boolean;
}

export interface FileReader {
  exists: (path: string) => Promise<boolean>;
  /** 없거나 읽을 수 없으면 undefined */
  readText: (path: string) => Promise<string | undefined>;
  /** 없거나 읽을 수 없으면 빈 목록 */
  list: (path: string) => Promise<DirectoryEntry[]>;
}
