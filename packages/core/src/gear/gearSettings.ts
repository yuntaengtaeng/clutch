import { isRecord } from '../isRecord';
import type { GearJob, GearModel } from './runner';

/** 뜻이 부딪히는지 판단하는 계획 검토만 Sonnet, 나머지는 Haiku */
export const DEFAULT_GEAR_MODELS: Record<GearJob, GearModel> = {
  chat: 'haiku',
  compare: 'sonnet',
  reverse: 'haiku',
  heartbeat: 'haiku',
  dispatch: 'haiku',
};

const isModel = (value: unknown): value is GearModel =>
  value === 'haiku' || value === 'sonnet';

/** clutch.gear.model, 빠지거나 잘못된 값은 기본 모델 */
export const gearModels = (value: unknown): Record<GearJob, GearModel> => {
  const saved = isRecord(value) ? value : {};
  return Object.fromEntries(
    Object.entries(DEFAULT_GEAR_MODELS).map(([job, model]) => [
      job,
      isModel(saved[job]) ? saved[job] : model,
    ]),
  ) as Record<GearJob, GearModel>;
};
