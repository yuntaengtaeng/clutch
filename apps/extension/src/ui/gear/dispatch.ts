import { dispatchPrompt, parseDispatch } from '@clutch/core/gear/dispatch';
import { upsertRecord } from '@clutch/core/gear/records';

import type { GearState } from './gearState';

/** 맡길 일에 worktree 이름과 첫 입력 추천, 터미널은 사용자가 열기 */
export const createDispatch =
  ({ data, settings, activity, saveRecords, run }: GearState) =>
  async (text: string): Promise<void> => {
    if (!settings().gearEnabled || activity() !== undefined) return;
    const now = Date.now();
    const reply = await run(
      'dispatch',
      dispatchPrompt({ text, memory: data.memory.join('\n') }),
    ).catch(() => '');
    const { name, prompt } = parseDispatch(reply, text, now);
    await saveRecords(
      upsertRecord(data.records, {
        id: `task:${now}`,
        kind: 'task',
        at: now,
        title: text,
        detail: prompt,
        terminalName: name,
        state: 'open',
      }),
    );
  };
