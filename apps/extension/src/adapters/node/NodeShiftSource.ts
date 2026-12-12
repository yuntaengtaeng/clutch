import { mkdirSync, watch } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import {
  readNotes,
  readPlans,
  readReport,
  readReviews,
  readSessionInfo,
  writeNote,
} from './shiftFiles';

const DEBOUNCE_MS = 200;
const SHIFT_FILE = /^(plan\.v\d+|review\.r\d+|report)\.json$/;

/** shift/<세션>/ 폴더들, root는 shiftRootOf로 구한 경로 */
export const createNodeShiftSource = (root: string): ShiftSource => {
  mkdirSync(root, { recursive: true });
  const dirOf = (sessionId: string): string => path.join(root, sessionId);
  return {
    load: async (sessionId) => {
      const dir = dirOf(sessionId);
      const [plans, reviews, report, info, notes] = await Promise.all([
        readPlans(dir),
        readReviews(dir),
        readReport(dir),
        readSessionInfo(dir),
        readNotes(dir),
      ]);
      return { cwd: info?.cwd, plans, reviews, report, notes };
    },
    has: async (sessionId) => {
      try {
        return (await readdir(dirOf(sessionId))).some((name) =>
          SHIFT_FILE.test(name),
        );
      } catch {
        return false;
      }
    },
    sessions: async () => {
      try {
        return await readdir(root);
      } catch {
        return [];
      }
    },
    saveNote: (sessionId, note) => writeNote(dirOf(sessionId), note),
    onChange: (listener) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const watcher = watch(root, { recursive: true }, () => {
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
