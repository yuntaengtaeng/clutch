import { mkdirSync, watch } from 'node:fs';
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';

import type { SessionSource } from '@clutch/core/ports/SessionSource';
import {
  parseSessionRecord,
  type SessionRecord,
} from '@clutch/core/sessions/session';

/** SessionEnd 없이 끝난 세션의 기록을 지우는 기준 */
const STALE_MS = 7 * 24 * 60 * 60 * 1000;
const DEBOUNCE_MS = 100;

export const readSessionRecord = async (
  file: string,
): Promise<SessionRecord | undefined> => {
  try {
    return parseSessionRecord(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    return undefined;
  }
};

export const createNodeSessionSource = (dir: string): SessionSource => {
  mkdirSync(dir, { recursive: true });
  const recordFiles = async (): Promise<string[]> =>
    (await readdir(dir))
      .filter((name) => name.endsWith('.json'))
      .map((name) => path.join(dir, name));
  return {
    list: async () => {
      const records = await Promise.all(
        (await recordFiles()).map(readSessionRecord),
      );
      return records.filter((record) => record !== undefined);
    },
    pruneStale: async () => {
      const files = await recordFiles();
      const records = await Promise.all(files.map(readSessionRecord));
      const now = Date.now();
      await Promise.all(
        records.map(async (record, index) => {
          if (record !== undefined && now - record.updatedAt > STALE_MS) {
            await rm(files[index]!, { force: true });
          }
        }),
      );
    },
    onChange: (listener) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const watcher = watch(dir, () => {
        clearTimeout(timer);
        timer = setTimeout(listener, DEBOUNCE_MS);
      });
      return {
        dispose: () => {
          clearTimeout(timer);
          watcher.close();
        },
      };
    },
  };
};
