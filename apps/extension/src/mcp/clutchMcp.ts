import { createInterface } from 'node:readline';
import path from 'node:path';

import { createNodeSessionSource } from '../adapters/node/NodeSessionSource';
import {
  readPlans,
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
} from '@clutch/core/shift/forms';
import { sessionOfAncestors } from '@clutch/core/sessions/session';
import { applyPlanEvent } from '@clutch/core/shift/planVersions';
import { handleRpc, type CallTool } from './rpc';

/** claude가 띄우는 시프트 도구 서버(stdio), 받은 양식을 세션의 시프트 폴더에 쓰고 바로 응답 */
const stateDir = process.argv[2] ?? '';

const DONE = '시프트에 올림. 사람이 패널에서 보고 터미널에서 이어 말함';
const NO_SESSION =
  'Clutch가 이 claude 세션을 찾지 못해 올리지 못함 (Clutch 설정 > Claude 연결에서 훅 연결 필요)';

const sessionDir = async (): Promise<string | undefined> => {
  const records = await createNodeSessionSource(stateDir).list();
  const session = sessionOfAncestors(records, await ancestorPids(process.pid));
  if (session === undefined) return undefined;
  const dir = path.join(shiftRootOf(stateDir), session.sessionId);
  await writeSessionInfo(dir, {
    sessionId: session.sessionId,
    cwd: session.cwd,
  });
  return dir;
};

const callTool: CallTool = async (name, input) => {
  const valid =
    name === 'shift_plan'
      ? isShiftPlan(input)
      : name === 'shift_review'
        ? isShiftReview(input)
        : isShiftReport(input);
  if (!valid) {
    return { text: '양식이 맞지 않음, 필수 칸 확인 필요', isError: true };
  }
  const dir = await sessionDir();
  if (dir === undefined) return { text: NO_SESSION, isError: true };
  if (name === 'shift_plan' && isShiftPlan(input)) {
    const changed = applyPlanEvent((await readPlans(dir)).at(-1), {
      kind: 'shared',
      at: Date.now(),
      plan: input,
    });
    if (changed !== undefined) await writePlan(dir, changed);
  }
  if (name === 'shift_review' && isShiftReview(input)) {
    await writeReview(dir, input);
  }
  if (name === 'shift_report' && isShiftReport(input)) {
    await writeReport(dir, input);
  }
  return { text: DONE };
};

const lines = createInterface({ input: process.stdin });
lines.on('line', (line) => {
  void (async () => {
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const response = await handleRpc(message, callTool);
    if (response !== undefined) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  })();
});
