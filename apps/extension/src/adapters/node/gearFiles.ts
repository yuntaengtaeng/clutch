import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { isGearRecord } from '@clutch/core/gear/records';
import { isUsageEntry } from '@clutch/core/gear/usage';
import { isRecord } from '@clutch/core/isRecord';
import type {
  ChatEntry,
  GearStore,
  PlanCheck,
} from '@clutch/core/ports/GearStore';
import { writeTextAtomic } from './shiftFiles';

const readText = async (file: string): Promise<string> => {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return '';
  }
};

const readLines = async <T>(
  file: string,
  valid: (value: unknown) => value is T,
): Promise<T[]> =>
  (await readText(file)).split('\n').flatMap((line) => {
    if (line.trim() === '') return [];
    try {
      const value: unknown = JSON.parse(line);
      return valid(value) ? [value] : [];
    } catch {
      return [];
    }
  });

const appendLine = async (file: string, value: unknown): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `${JSON.stringify(value)}\n`);
};

const isChatEntry = (value: unknown): value is ChatEntry =>
  isRecord(value) &&
  typeof value.at === 'number' &&
  (value.role === 'user' || value.role === 'gear') &&
  typeof value.text === 'string';

const isChecks = (value: unknown): value is Record<string, PlanCheck> =>
  isRecord(value);

/** globalStorage/gear 아래 chat.jsonl, records.jsonl, memory.md, usage.jsonl, checks.json */
export const createGearFiles = (dir: string): GearStore => {
  const file = (name: string) => path.join(dir, name);
  return {
    chat: {
      list: () => readLines(file('chat.jsonl'), isChatEntry),
      append: (entry) => appendLine(file('chat.jsonl'), entry),
    },
    records: {
      list: () => readLines(file('records.jsonl'), isGearRecord),
      replace: (records) =>
        writeTextAtomic(
          file('records.jsonl'),
          records.map((record) => `${JSON.stringify(record)}\n`).join(''),
        ),
    },
    memory: {
      read: async () =>
        (await readText(file('memory.md')))
          .split('\n')
          .filter((line) => line.trim() !== ''),
      write: (lines) =>
        writeTextAtomic(
          file('memory.md'),
          lines.map((line) => `${line}\n`).join(''),
        ),
    },
    usage: {
      list: () => readLines(file('usage.jsonl'), isUsageEntry),
      append: (entry) => appendLine(file('usage.jsonl'), entry),
    },
    heartbeat: {
      read: async () =>
        (await readText(file('heartbeat.txt'))).trim() || undefined,
      write: (slot) => writeTextAtomic(file('heartbeat.txt'), slot),
    },
    checks: {
      read: async () => {
        try {
          const value: unknown = JSON.parse(
            await readText(file('checks.json')),
          );
          return isChecks(value) ? value : {};
        } catch {
          return {};
        }
      },
      write: (checks) =>
        writeTextAtomic(file('checks.json'), JSON.stringify(checks, null, 2)),
    },
  };
};
