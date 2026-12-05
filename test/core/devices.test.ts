import { describe, expect, it } from 'vitest';

import {
  deviceChoices,
  parseDeviceSettings,
  platformScripts,
} from '../../src/core/devices/runDevice';

describe('parseDeviceSettings', () => {
  it('플랫폼의 종류와 명령만 읽음', () => {
    const raw = {
      ios: { iPhone: 'iPhone 16 Pro', bad: 1 },
      android: { 폰: 'Pixel_8' },
      iosCommand: 'yarn ios --simulator "${device}"',
    };
    expect(parseDeviceSettings(raw, 'ios')).toEqual({
      kinds: [{ kind: 'iPhone', device: 'iPhone 16 Pro' }],
      command: 'yarn ios --simulator "${device}"',
    });
    expect(parseDeviceSettings(undefined, 'android')).toEqual({ kinds: [] });
  });
});

describe('deviceChoices', () => {
  it('설정한 종류가 위, 겹치지 않는 실제 기기가 아래', () => {
    expect(
      deviceChoices({ kinds: [{ kind: '폰', device: 'Pixel_8' }] }, [
        'Pixel_8',
        'Pixel_Tablet',
      ]),
    ).toEqual([
      { label: '폰', description: 'Pixel_8', value: 'Pixel_8' },
      { label: 'Pixel_Tablet', value: 'Pixel_Tablet' },
    ]);
  });
});

describe('platformScripts', () => {
  it('이름 조각에 플랫폼이 있는 스크립트', () => {
    const json = JSON.stringify({
      scripts: { ios: 'a', 'pos:ios': 'b', 'user-android': 'c', bios: 'd' },
    });
    expect(platformScripts(json, 'ios')).toEqual(['ios', 'pos:ios']);
    expect(platformScripts(json, 'android')).toEqual(['user-android']);
    expect(platformScripts(undefined, 'ios')).toEqual([]);
  });
});
