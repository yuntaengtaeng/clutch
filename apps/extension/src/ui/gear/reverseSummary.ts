import { isQuietReply, reverseSummaryPrompt } from '@clutch/core/gear/prompts';
import { upsertRecord } from '@clutch/core/gear/records';

import type { GearState } from './gearState';

/** 리버스 근거의 한 줄 요약, 기어가 꺼져 있거나 실패하거나 기록 없음이면 undefined */
export const createReverseSummary =
  ({ deps, data, settings, saveRecords, run }: GearState) =>
  async (evidence: string, where: string): Promise<string | undefined> => {
    if (!settings().gearEnabled) return undefined;
    try {
      const text = await run('reverse', reverseSummaryPrompt(evidence));
      if (isQuietReply(text)) {
        data.lastNoRecordAt = Date.now();
        deps.onChange();
        return undefined;
      }
      await saveRecords(
        upsertRecord(data.records, {
          id: `knowledge:${where}`,
          kind: 'knowledge',
          at: Date.now(),
          title: `${where} ${text}`,
          detail: evidence,
          state: 'open',
        }),
      );
      return text;
    } catch {
      return undefined;
    }
  };
