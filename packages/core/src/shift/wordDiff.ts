export type DiffKind = 'same' | 'added' | 'removed';

export interface DiffPart {
  kind: DiffKind;
  text: string;
}

/** 이보다 크면 단어 비교 대신 통째로 바뀐 것으로 처리 (LCS 표 크기) */
const MAX_CELLS = 4_000_000;

const tokens = (text: string): string[] =>
  text.split(/(\s+)/).filter((token) => token !== '');

/** 붙어 있는 같은 종류 조각은 하나로 병합 */
const push = (parts: DiffPart[], kind: DiffKind, text: string): void => {
  const last = parts.at(-1);
  if (last?.kind === kind) last.text += text;
  else parts.push({ kind, text });
};

/** 단어(공백 포함) 단위 차이, 앞 글에서 뒤 글로 */
export const wordDiff = (before: string, after: string): DiffPart[] => {
  const a = tokens(before);
  const b = tokens(after);
  const parts: DiffPart[] = [];
  if (a.length * b.length > MAX_CELLS) {
    if (before !== '') push(parts, 'removed', before);
    if (after !== '') push(parts, 'added', after);
    return parts;
  }
  const width = b.length + 1;
  // lengths[i * width + j]: a[i..], b[j..]의 공통 부분열 길이
  const lengths = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i * width + j] =
        a[i] === b[j]
          ? lengths[(i + 1) * width + j + 1]! + 1
          : Math.max(
              lengths[(i + 1) * width + j]!,
              lengths[i * width + j + 1]!,
            );
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(parts, 'same', a[i]!);
      i += 1;
      j += 1;
    } else if (lengths[(i + 1) * width + j]! >= lengths[i * width + j + 1]!) {
      push(parts, 'removed', a[i]!);
      i += 1;
    } else {
      push(parts, 'added', b[j]!);
      j += 1;
    }
  }
  for (; i < a.length; i += 1) push(parts, 'removed', a[i]!);
  for (; j < b.length; j += 1) push(parts, 'added', b[j]!);
  return parts;
};

/** 바뀐 곳 수, 공백만 바뀐 조각은 제외 */
export const changeCount = (parts: DiffPart[]): number =>
  parts.filter((part, index) => {
    if (part.kind === 'same' || part.text.trim() === '') return false;
    // 지우고 바로 쓴 자리는 한 곳
    return !(part.kind === 'added' && parts[index - 1]?.kind === 'removed');
  }).length;
