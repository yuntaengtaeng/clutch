import { isRecord } from '../isRecord';
import type { GearJob, GearModel } from './runner';

export interface UsageEntry {
  /** ms */
  at: number;
  job: GearJob;
  model: GearModel;
  inputTokens: number;
  outputTokens: number;
}

export const isUsageEntry = (value: unknown): value is UsageEntry =>
  isRecord(value) &&
  typeof value.at === 'number' &&
  typeof value.job === 'string' &&
  typeof value.model === 'string' &&
  typeof value.inputTokens === 'number' &&
  typeof value.outputTokens === 'number';

export interface ModelUsage {
  model: GearModel;
  runs: number;
  tokens: number;
}

/** 오늘(로컬 날짜) 모델별 실행 수와 토큰 합 */
export const todayUsage = (
  entries: UsageEntry[],
  now: number,
): ModelUsage[] => {
  const today = new Date(now).toDateString();
  const byModel = new Map<GearModel, ModelUsage>();
  for (const entry of entries) {
    if (new Date(entry.at).toDateString() !== today) continue;
    const current = byModel.get(entry.model) ?? {
      model: entry.model,
      runs: 0,
      tokens: 0,
    };
    byModel.set(entry.model, {
      model: entry.model,
      runs: current.runs + 1,
      tokens: current.tokens + entry.inputTokens + entry.outputTokens,
    });
  }
  return [...byModel.values()];
};

/** 모델별 실행 수와 토큰 문구 */
export const usageText = (usage: ModelUsage[]): string =>
  usage.length === 0
    ? '아직 없음'
    : usage
        .map(
          ({ model, runs, tokens }) =>
            `${model === 'haiku' ? 'Haiku' : 'Sonnet'} ${runs}번 · 약 ${
              tokens >= 1000 ? `${Math.round(tokens / 1000)}k` : tokens
            }`,
        )
        .join(', ');
