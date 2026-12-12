import type { DeviceCatalog } from '@clutch/core/ports/DeviceCatalog';
import { runCommand, startDetached } from '../node/runCommand';

const BOOT_TIMEOUT_MS = 180_000;
const POLL_MS = 2_000;

/** emulator -list-avds 출력, 진단 메시지 줄은 제외 (AVD 이름은 영문, 숫자, ._- 만 가능) */
export const parseAvdList = (output: string): string[] =>
  output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[\w.-]+$/.test(line));

/** adb devices 출력에서 실행 중인 에뮬레이터 serial */
export const parseEmulatorSerials = (output: string): string[] =>
  output
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter(
      ([serial, state]) =>
        serial?.startsWith('emulator-') && state === 'device',
    )
    .map(([serial]) => serial ?? '');

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** sdkRoot는 Android SDK 폴더 (emulator, platform-tools가 들어 있는 곳) */
export const createAvdDeviceCatalog = (sdkRoot: string): DeviceCatalog => {
  const emulator = `${sdkRoot}/emulator/emulator`;
  const adb = `${sdkRoot}/platform-tools/adb`;

  /** 실행 중인 AVD 이름 -> serial */
  const running = async (): Promise<Map<string, string>> => {
    const serials = parseEmulatorSerials(await runCommand(adb, ['devices']));
    const entries = await Promise.all(
      serials.map(async (serial) => {
        const output = await runCommand(adb, [
          '-s',
          serial,
          'emu',
          'avd',
          'name',
        ]);
        return [output.split(/\r?\n/)[0]?.trim() ?? '', serial] as const;
      }),
    );
    return new Map(entries);
  };

  const isBooted = async (serial: string): Promise<boolean> =>
    (
      await runCommand(adb, [
        '-s',
        serial,
        'shell',
        'getprop',
        'sys.boot_completed',
      ])
    ).trim() === '1';

  return {
    list: async () => {
      try {
        return parseAvdList(await runCommand(emulator, ['-list-avds']));
      } catch {
        throw new Error(
          `Android SDK를 찾지 못함 (${sdkRoot}). ANDROID_HOME 환경 변수로 SDK 위치 지정`,
        );
      }
    },
    boot: async (name) => {
      if (!(await running()).has(name)) startDetached(emulator, ['-avd', name]);
      const deadline = Date.now() + BOOT_TIMEOUT_MS;
      let serial: string | undefined;
      while (Date.now() < deadline) {
        serial ??= (await running()).get(name);
        if (serial !== undefined && (await isBooted(serial))) return;
        await sleep(POLL_MS);
      }
      throw new Error(
        `${name} 부팅이 ${BOOT_TIMEOUT_MS / 1000}초 안에 끝나지 않음`,
      );
    },
  };
};
