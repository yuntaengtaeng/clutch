import { isQuietReply, reverseSummaryPrompt } from '@clutch/core/gear/prompts';
import { evidenceKey } from '@clutch/core/reverse/reverseCache';

import type { GearState } from './gearState';

/** 리버스 근거의 한 줄 요약, 같은 근거면 저장한 답 재사용. 기어가 꺼져 있거나 실패하거나 기록 없음이면 undefined */
export const createReverseSummary =
  ({ deps, data, settings, run }: GearState) =>
  async (evidence: string): Promise<string | undefined> => {
    if (!settings().gearEnabled) return undefined;
    const key = evidenceKey(evidence);
    try {
      const cached = await deps.reverseSummaries.get(key);
      const text =
        cached ?? (await run('reverse', reverseSummaryPrompt(evidence)));
      if (cached === undefined) await deps.reverseSummaries.put(key, text);
      if (isQuietReply(text)) {
        data.lastNoRecordAt = Date.now();
        deps.onChange();
        return undefined;
      }
      return text;
    } catch {
      return undefined;
    }
  };
