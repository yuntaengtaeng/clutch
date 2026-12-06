import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { SETTING_KEYS } from '../src/core/ports/SettingsStore';
import { COMMANDS } from '../src/ui/commands';

const contributes = JSON.parse(readFileSync('package.json', 'utf8'))
  .contributes as {
  commands: { command: string }[];
  configuration: { properties: Record<string, unknown> };
};

describe('package.json', () => {
  it('명령 ID 상수가 contributes.commands와 같음', () => {
    expect(Object.values(COMMANDS).sort()).toEqual(
      contributes.commands.map(({ command }) => command).sort(),
    );
  });

  it('설정 키 상수가 contributes.configuration과 같음', () => {
    expect(SETTING_KEYS.map((key) => `clutch.${key}`).sort()).toEqual(
      Object.keys(contributes.configuration.properties).sort(),
    );
  });
});
