export interface FilePatch {
  file: string;
  added: number;
  removed: number;
  /** 첫 @@ 줄부터, 파일 머리(index, ---, +++)는 제외 */
  lines: string[];
}

const FILE_HEADER = /^diff --git a\/.+? b\/(.+)$/;

/** git diff 출력의 파일별 분리 */
export const splitPatch = (text: string): FilePatch[] => {
  const files: FilePatch[] = [];
  let inHunk = false;
  for (const line of text.split('\n')) {
    const header = FILE_HEADER.exec(line);
    if (header !== null) {
      files.push({ file: header[1]!, added: 0, removed: 0, lines: [] });
      inHunk = false;
      continue;
    }
    const current = files.at(-1);
    if (current === undefined) continue;
    if (line.startsWith('@@')) inHunk = true;
    if (!inHunk) continue;
    current.lines.push(line);
    if (line.startsWith('+')) current.added += 1;
    else if (line.startsWith('-')) current.removed += 1;
  }
  return files;
};
