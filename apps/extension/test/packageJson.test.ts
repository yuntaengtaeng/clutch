import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { deckCatalog } from '@clutch/core/deck/catalog';
import { actionKey, parseDeck } from '@clutch/core/deck/deckButton';
import { SETTING_KEYS } from '@clutch/core/ports/SettingsStore';
import { COMMANDS } from '../src/ui/commands';
import { PANEL_VIEW_ID, SHOW_CLUTCH_PANEL } from '../src/ui/viewIds';

const contributes = JSON.parse(readFileSync('package.json', 'utf8'))
  .contributes as {
  viewsContainers: Record<string, { id: string }[]>;
  views: Record<string, { id: string }[]>;
  menus: Record<string, { when?: string }[]>;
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

  it('웹뷰 view ID와 패널 열기 명령이 contributes와 같음', () => {
    const viewIds = Object.values(contributes.views).flatMap((list) =>
      list.map(({ id }) => id),
    );
    expect(viewIds).toContain(PANEL_VIEW_ID);
    const containerIds = Object.values(contributes.viewsContainers).flatMap(
      (list) => list.map(({ id }) => id),
    );
    expect(
      containerIds.map((id) => `workbench.view.extension.${id}`),
    ).toContain(SHOW_CLUTCH_PANEL);
    const menuViewIds = Object.values(contributes.menus)
      .flat()
      .flatMap(({ when }) => [
        ...(when ?? '').matchAll(/webviewId == '([^']+)'/g),
      ])
      .map((match) => match[1]);
    expect(new Set(menuViewIds)).toEqual(new Set([PANEL_VIEW_ID]));
  });
});
