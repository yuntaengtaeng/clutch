import { isRecord } from '@clutch/core/isRecord';
import type { DeviceCatalog } from '@clutch/core/ports/DeviceCatalog';
import { runCommand } from '../node/runCommand';

const BOOT_TIMEOUT_MS = 180_000;

interface Simulator {
  name: string;
  udid: string;
}

/** 런타임 키 끝의 버전 (…SimRuntime.iOS-18-2 -> [18, 2]) */
const runtimeVersion = (runtime: string): number[] =>
  (runtime.match(/\d+/g) ?? []).map(Number);

const newerFirst = (a: string, b: string): number => {
  const [va, vb] = [runtimeVersion(a), runtimeVersion(b)];
  for (let index = 0; index < Math.max(va.length, vb.length); index += 1) {
    const diff = (vb[index] ?? 0) - (va[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

/** simctl list devices available --json, 이름이 겹치면 최신 런타임의 기기 */
export const parseSimctlDevices = (json: string): Simulator[] => {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed) || !isRecord(parsed.devices)) return [];
  const devices = parsed.devices;
  const byName = new Map<string, Simulator>();
  for (const runtime of Object.keys(devices).sort(newerFirst)) {
    if (!/iOS/.test(runtime)) continue;
    const list = devices[runtime];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (
        isRecord(item) &&
        typeof item.name === 'string' &&
        typeof item.udid === 'string' &&
        !byName.has(item.name)
      ) {
        byName.set(item.name, { name: item.name, udid: item.udid });
      }
    }
  }
  return [...byName.values()];
};

export const createSimctlDeviceCatalog = (): DeviceCatalog => {
  const simulators = async (): Promise<Simulator[]> =>
    parseSimctlDevices(
      await runCommand('xcrun', [
        'simctl',
        'list',
        'devices',
        'available',
        '--json',
      ]),
    );

  return {
    list: async () => (await simulators()).map(({ name }) => name),
    boot: async (name) => {
      const simulator = (await simulators()).find((item) => item.name === name);
      if (simulator === undefined) throw new Error(`${name} 시뮬레이터가 없음`);
      await runCommand(
        'xcrun',
        ['simctl', 'bootstatus', simulator.udid, '-b'],
        {
          timeoutMs: BOOT_TIMEOUT_MS,
        },
      );
      await runCommand('open', ['-a', 'Simulator']);
    },
  };
};
