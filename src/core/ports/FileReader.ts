export interface FileReader {
  exists: (path: string) => Promise<boolean>;
}
