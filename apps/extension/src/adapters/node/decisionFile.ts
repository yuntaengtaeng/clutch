import path from 'node:path';

import type { DecisionStore } from '@clutch/core/ports/ReverseSource';
import {
  parseDecisions,
  serializeDecisions,
} from '@clutch/core/reverse/decisions';
import { appendText, readText, writeTextAtomic } from './jsonFiles';

/** 세션 상태 폴더(globalStorage/sessions) 옆의 리버스 폴더 */
export const reverseDirOf = (sessionStateDir: string): string =>
  path.join(sessionStateDir, '..', 'reverse');

/** 리버스 폴더의 결정 기록 */
export const decisionFileOf = (sessionStateDir: string): string =>
  path.join(reverseDirOf(sessionStateDir), 'decisions.jsonl');

export const createDecisionFile = (file: string): DecisionStore => ({
  list: async () => parseDecisions(await readText(file)),
  append: async (records) => {
    if (records.length === 0) return;
    await appendText(file, serializeDecisions(records));
  },
  replace: (records) => writeTextAtomic(file, serializeDecisions(records)),
});
