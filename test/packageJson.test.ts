import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { deckCatalog } from '../src/core/deck/catalog';
import { actionKey, parseDeck } from '../src/core/deck/deckButton';
import { SETTING_KEYS } from '../src/core/ports/SettingsStore';
import { COMMANDS } from '../src/ui/commands';

const contributes = JSON.parse(readFileSync('package.json', 'utf8'))
  .contributes as {
  commands: { command: string }[];
  configuration: { properties: Record<string, { default?: unknown }> };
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

  it('기본 덱 버튼이 카탈로그 정의와 같음', () => {
    const catalog = new Map(
      deckCatalog([]).map(({ button }) => [actionKey(button), button]),
    );
    const defaults = parseDeck(
      contributes.configuration.properties['clutch.deck']?.default,
    );
    expect(defaults.length).toBeGreaterThan(0);
    for (const button of defaults) {
      expect(button).toEqual(catalog.get(actionKey(button)));
    }
  });

  it('카탈로그의 Clutch 명령은 등록된 명령', () => {
    const commands: string[] = Object.values(COMMANDS);
    for (const { button } of deckCatalog([])) {
      if (button.type === 'command' && button.command.startsWith('clutch.')) {
        expect(commands).toContain(button.command);
      }
    }
  });
});
