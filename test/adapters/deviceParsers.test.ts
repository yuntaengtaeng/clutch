import { describe, expect, it } from 'vitest';

import {
  parseAvdList,
  parseEmulatorSerials,
} from '../../src/adapters/androidSdk/AvdDeviceCatalog';
import { parseSimctlDevices } from '../../src/adapters/macos/SimctlDeviceCatalog';

describe('parseAvdList', () => {
  it('진단 메시지 줄은 제외', () => {
    expect(
      parseAvdList(
        'INFO    | Storing crashdata in: C:\\x\r\nPixel_8\r\nPixel_Tablet\r\n',
      ),
    ).toEqual(['Pixel_8', 'Pixel_Tablet']);
  });
});

describe('parseEmulatorSerials', () => {
  it('준비된 에뮬레이터만', () => {
    expect(
      parseEmulatorSerials(
        'List of devices attached\nemulator-5554\tdevice\nemulator-5556\toffline\nR3CN\tdevice\n',
      ),
    ).toEqual(['emulator-5554']);
  });
});

describe('parseSimctlDevices', () => {
  it('iOS 런타임만, 이름이 겹치면 최신 런타임', () => {
    const json = JSON.stringify({
      devices: {
        'com.apple.CoreSimulator.SimRuntime.iOS-17-5': [
          { name: 'iPhone 15', udid: 'old' },
        ],
        'com.apple.CoreSimulator.SimRuntime.iOS-18-2': [
          { name: 'iPhone 15', udid: 'new' },
          { name: 'iPad Air', udid: 'ipad' },
        ],
        'com.apple.CoreSimulator.SimRuntime.watchOS-11-0': [
          { name: 'Apple Watch', udid: 'w' },
        ],
      },
    });
    expect(parseSimctlDevices(json)).toEqual([
      { name: 'iPhone 15', udid: 'new' },
      { name: 'iPad Air', udid: 'ipad' },
    ]);
  });
});
