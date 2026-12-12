export interface FilePatch {
  file: string;
  added: number;
  removed: number;
  /** 첫 @@ 줄부터, 파일 머리(index, ---, +++)는 제외 */
  lines: string[];
}

/** git이 특수 문자가 든 경로를 감싸는 C 문자열 */
const QUOTED = String.raw`"(?:[^"\\]|\\.)*"`;
const FILE_HEADER = new RegExp(
  String.raw`^diff --git (?:${QUOTED}|a/.+?) (${QUOTED}|b/.+)$`,
);
/** 파일 머리의 ---, +++ 줄, 공백이 든 이름은 끝에 탭 */
const NAME_LINE = new RegExp(
  String.raw`^(?:---|\+\+\+) (${QUOTED}|[ab]/.+?)\t?$`,
);

const ESCAPES: Record<string, string> = {
  a: '\x07',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
  v: '\v',
};

/** 따옴표 경로의 이스케이프 해제, 8진수는 UTF-8 바이트 */
const unquote = (text: string): string => {
  if (!text.startsWith('"')) return text;
  const encoded = text
    .slice(1, -1)
    .replace(/\\([0-7]{3}|.)|[^\\]/gu, (char, code: string | undefined) => {
      if (code === undefined) return encodeURIComponent(char);
      if (/^[0-7]{3}$/.test(code)) {
        return `%${parseInt(code, 8).toString(16).padStart(2, '0')}`;
      }
      return encodeURIComponent(ESCAPES[code] ?? code);
    });
  try {
    return decodeURIComponent(encoded);
  } catch {
    // UTF-8이 아닌 이름은 받은 글자 그대로
    return text;
  }
};

/** a/, b/ 앞부분을 뺀 경로 */
const pathOf = (text: string): string => unquote(text).slice(2);

/** git diff 출력의 파일별 분리 */
export const splitPatch = (text: string): FilePatch[] => {
  const files: FilePatch[] = [];
  let inHunk = false;
  for (const line of text.split('\n')) {
    const header = FILE_HEADER.exec(line);
    if (header !== null) {
      files.push({ file: pathOf(header[1]!), added: 0, removed: 0, lines: [] });
      inHunk = false;
      continue;
    }
    const current = files.at(-1);
    if (current === undefined) continue;
    if (line.startsWith('@@')) inHunk = true;
    if (!inHunk) {
      // 머리 줄의 이름이 공백 때문에 모호할 수 있어 ---, +++ 줄의 이름 우선
      const name = NAME_LINE.exec(line);
      if (name !== null) current.file = pathOf(name[1]!);
      continue;
    }
    current.lines.push(line);
    if (line.startsWith('+')) current.added += 1;
    else if (line.startsWith('-')) current.removed += 1;
  }
  return files;
};
