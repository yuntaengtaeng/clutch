import { createInterface } from 'node:readline';
import path from 'node:path';

import { createNodeSessionSource } from '../adapters/node/NodeSessionSource';
import {
  readLatestPlan,
  shiftRootOf,
  writePlan,
  writeReport,
  writeReview,
  writeSessionInfo,
} from '../adapters/node/shiftFiles';
import { ancestorPids } from '../hook/ancestorPids';
import {
  isShiftPlan,
  isShiftReport,
  isShiftReview,
  type ShiftPlan,
} from '@clutch/core/shift/forms';
import { parseJson } from '@clutch/core/parseJson';
import { sessionOfAncestors } from '@clutch/core/sessions/session';
import { applyPlanEvent } from '@clutch/core/shift/planVersions';
import { handleRpc, type CallTool } from './rpc';
import type { ShiftToolName } from './shiftTools';

/** claude가 띄우는 시프트 도구 서버(stdio), 받은 양식을 세션의 시프트 폴더에 쓰고 바로 응답 */
const stateDir = process.argv[2] ?? '';

const DONE = '시프트에 올림. 사람이 패널에서 보고 터미널에서 이어 말함';
const NO_SESSION =
  'Clutch가 이 claude 세션을 찾지 못해 올리지 못함 (Clutch 설정 > Claude 연결에서 훅 연결 필요)';

/** 서버가 살아 있는 동안 조상(claude)은 그대로라 한 번만 조회 */
let ancestors: Promise<number[]> | undefined;

const sessionDir = async (): Promise<string | undefined> => {
  ancestors ??= ancestorPids(process.pid);
  const records = await createNodeSessionSource(stateDir).list();
  const session = sessionOfAncestors(records, await ancestors);
  if (session === undefined) return undefined;
  const dir = path.join(shiftRootOf(stateDir), session.sessionId);
  await writeSessionInfo(dir, {
    sessionId: session.sessionId,
    cwd: session.cwd,
  });
  return dir;
};

/** 도구마다 양식 확인과 저장, 도구가 늘면 여기 한 줄 */
const TOOLS: Record<
  ShiftToolName,
  {
    valid: (input: unknown) => boolean;
    save: (dir: string, input: never) => Promise<unknown>;
  }
> = {
  shift_plan: {
    valid: isShiftPlan,
    save: async (dir, plan: ShiftPlan) => {
      const changed = applyPlanEvent(await readLatestPlan(dir), {
        kind: 'shared',
        at: Date.now(),
        plan,
      });
      if (changed !== undefined) await writePlan(dir, changed);
    },
  },
  shift_review: { valid: isShiftReview, save: writeReview },
  shift_report: { valid: isShiftReport, save: writeReport },
};

const callTool: CallTool = async (name, input) => {
  const tool = TOOLS[name];
  if (!tool.valid(input)) {
    return { text: '양식이 맞지 않음, 필수 칸 확인 필요', isError: true };
  }
  const dir = await sessionDir();
  if (dir === undefined) return { text: NO_SESSION, isError: true };
  await tool.save(dir, input as never);
  return { text: DONE };
};

const lines = createInterface({ input: process.stdin });
lines.on('line', (line) => {
  void (async () => {
    const message = parseJson(line);
    if (message === undefined) return;
    const response = await handleRpc(message, callTool);
    if (response !== undefined) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  })();
});
