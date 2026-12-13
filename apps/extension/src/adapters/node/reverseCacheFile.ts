import type { ReverseCache } from '@clutch/core/ports/ReverseSource';
import {
  cachedValue,
  parseCacheEntries,
  putCacheEntry,
} from '@clutch/core/reverse/reverseCache';
import { readJson, writeJsonAtomic } from './jsonFiles';

const CACHE_LIMIT = 500;

/** [키, 값] 배열 JSON 파일, 넘치면 오래 전에 저장한 것부터 정리 */
export const createReverseCacheFile = <T>(
  file: string,
  isValue: (value: unknown) => value is T,
): ReverseCache<T> => {
  const read = async () => parseCacheEntries(await readJson(file), isValue);
  return {
    get: async (key) => cachedValue(await read(), key),
    put: async (key, value) =>
      writeJsonAtomic(
        file,
        putCacheEntry(await read(), key, value, CACHE_LIMIT),
      ),
  };
};
