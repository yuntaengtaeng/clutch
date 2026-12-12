import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import type { DecisionStore } from '@clutch/core/ports/ReverseSource';
import {
  parseDecisions,
  serializeDecisions,
} from '@clutch/core/reverse/decisions';
import { writeTextAtomic } from './shiftFiles';

/** 세션 상태 폴더(globalStorage/sessions) 옆의 리버스 결정 기록 */
export const decisionFileOf = (sessionStateDir: string): string =>
  path.join(sessionStateDir, '..', 'reverse', 'decisions.jsonl');

export const createDecisionFile = (file: string): DecisionStore => ({
  list: async () => {
    try {
      return parseDecisions(await readFile(file, 'utf8'));
    } catch {
      return [];
    }
  },
  append: async (records) => {
    if (records.length === 0) return;
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, serializeDecisions(records));
  },
  replace: (records) => writeTextAtomic(file, serializeDecisions(records)),
});
