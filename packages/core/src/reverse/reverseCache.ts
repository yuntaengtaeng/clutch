/** 다시 쓰는 리버스 결과 파일의 항목, 뒤에 있을수록 최근에 저장 */
export type CacheEntry<T> = [key: string, value: T];

/** 올바르지 않은 항목은 제외 */
export const parseCacheEntries = <T>(
  value: unknown,
  isValue: (item: unknown) => item is T,
): CacheEntry<T>[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is CacheEntry<T> =>
          Array.isArray(item) &&
          item.length === 2 &&
          typeof item[0] === 'string' &&
          isValue(item[1]),
      )
    : [];

export const cachedValue = <T>(
  entries: CacheEntry<T>[],
  key: string,
): T | undefined => entries.find(([itemKey]) => itemKey === key)?.[1];

/** 같은 키는 맨 뒤로 옮겨 새 값으로, 넘치면 오래된 것부터 정리 */
export const putCacheEntry = <T>(
  entries: CacheEntry<T>[],
  key: string,
  value: T,
  limit: number,
): CacheEntry<T>[] =>
  [
    ...entries.filter(([itemKey]) => itemKey !== key),
    [key, value] as CacheEntry<T>,
  ].slice(-limit);

const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const UINT64 = 0xffffffffffffffffn;

/** 기어 요약을 다시 쓸 근거 마크다운의 키, FNV-1a 64비트 16진수 */
export const evidenceKey = (evidence: string): string => {
  let hash = FNV_OFFSET;
  for (let index = 0; index < evidence.length; index += 1) {
    hash ^= BigInt(evidence.charCodeAt(index));
    hash = (hash * FNV_PRIME) & UINT64;
  }
  return hash.toString(16).padStart(16, '0');
};
