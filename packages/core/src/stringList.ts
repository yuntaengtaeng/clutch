/** 배열에서 문자열만, 배열이 아니면 빈 배열 */
export const stringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
