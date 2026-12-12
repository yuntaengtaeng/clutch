import { expect, it } from 'vitest';

import { DEFAULT_GEAR_MODELS, gearModels } from '../src/gear/gearSettings';

it('빠지거나 잘못된 값은 기본 모델', () => {
  expect(gearModels(undefined)).toEqual(DEFAULT_GEAR_MODELS);
  expect(gearModels({ chat: 'sonnet', compare: 'opus' })).toEqual({
    ...DEFAULT_GEAR_MODELS,
    chat: 'sonnet',
  });
});
