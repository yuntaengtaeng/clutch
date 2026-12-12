import { mkdirSync } from 'node:fs';
import path from 'node:path';

import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import {
  listNames,
  readNotes,
  readPlans,
  readReport,
  readReviews,
  readSessionInfo,
  writeNote,
} from './shiftFiles';
import { watchDebounced } from './watchDebounced';

const DEBOUNCE_MS = 200;
const SHIFT_FILE = /^(plan\.v\d+|review\.r\d+|report)\.json$/;

/** shift/<세션>/ 폴더들, root는 shiftRootOf로 구한 경로 */
export const createNodeShiftSource = (root: string): ShiftSource => {
  mkdirSync(root, { recursive: true });
  const dirOf = (sessionId: string): string => path.join(root, sessionId);
  return {
    load: async (sessionId) => {
      const dir = dirOf(sessionId);
      const names = await listNames(dir);
      const [plans, reviews, report, info, notes] = await Promise.all([
        readPlans(dir, names),
        readReviews(dir, names),
        readReport(dir),
        readSessionInfo(dir),
        readNotes(dir, names),
      ]);
      return { cwd: info?.cwd, plans, reviews, report, notes };
    },
    has: async (sessionId) =>
      (await listNames(dirOf(sessionId))).some((name) => SHIFT_FILE.test(name)),
    sessions: () => listNames(root),
    saveNote: (sessionId, note) => writeNote(dirOf(sessionId), note),
    onChange: (listener) =>
      watchDebounced(root, { delayMs: DEBOUNCE_MS, recursive: true }, listener),
  };
};
