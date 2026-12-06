import { isRecord } from '../isRecord';
import { parseJson } from '../parseJson';
import type { Choice, ChoicePrompt } from '../ports/ChoicePrompt';
import type { DeviceCatalog } from '../ports/DeviceCatalog';
import type { FileReader } from '../ports/FileReader';
import type { SettingsStore } from '../ports/SettingsStore';
import type { FolderInfo } from '../ports/WorkspaceGateway';
import { fillTemplate } from '../deck/fillTemplate';

export const DEVICE_PLATFORMS = ['ios', 'android'] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

export const isDevicePlatform = (value: unknown): value is DevicePlatform =>
  DEVICE_PLATFORMS.some((platform) => platform === value);

export interface DeviceDeps {
  /** 이 컴퓨터에서 쓸 수 없는 플랫폼은 undefined */
  catalogs: Partial<Record<DevicePlatform, DeviceCatalog>>;
  prompt: ChoicePrompt;
  files: Pick<FileReader, 'readText' | 'exists'>;
  settings: SettingsStore;
}

export interface DeviceSettings {
  /** 종류 이름과 기기 이름, 예: iPhone -> iPhone 16 Pro */
  kinds: { kind: string; device: string }[];
  command?: string;
}

export const parseDeviceSettings = (
  raw: unknown,
  platform: DevicePlatform,
): DeviceSettings => {
  if (!isRecord(raw)) return { kinds: [] };
  const kinds = raw[platform];
  const command = raw[`${platform}Command`];
  return {
    kinds: isRecord(kinds)
      ? Object.entries(kinds).flatMap(([kind, device]) =>
          typeof device === 'string' ? [{ kind, device }] : [],
        )
      : [],
    command: typeof command === 'string' ? command : undefined,
  };
};

/** 설정한 종류가 위, 그 아래에 나머지 실제 기기 */
export const deviceChoices = (
  settings: DeviceSettings,
  available: readonly string[],
): Choice<string>[] => [
  ...settings.kinds.map(({ kind, device }) => ({
    label: kind,
    description: device,
    value: device,
  })),
  ...available
    .filter((name) => !settings.kinds.some(({ device }) => device === name))
    .map((name) => ({ label: name, value: name })),
];

/** 이름을 :, -, _ 등으로 나눈 조각에 플랫폼 이름이 있는 스크립트, 예: pos:android */
export const platformScripts = (
  packageJson: string | undefined,
  platform: DevicePlatform,
): string[] => {
  const parsed = parseJson(packageJson);
  if (!isRecord(parsed) || !isRecord(parsed.scripts)) return [];
  return Object.keys(parsed.scripts).filter((name) =>
    name
      .toLowerCase()
      .split(/[^a-z]+/)
      .includes(platform),
  );
};

const LOCKFILES: readonly [string, string][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
];

const packageManager = async (
  folder: FolderInfo,
  files: DeviceDeps['files'],
): Promise<string> => {
  for (const [lockfile, manager] of LOCKFILES) {
    if (await files.exists(`${folder.path}/${lockfile}`)) return manager;
  }
  return 'npm';
};

const NO_DEVICE_GUIDE: Record<DevicePlatform, string> = {
  ios: 'iOS 시뮬레이터가 없음. Xcode에서 시뮬레이터를 추가한 뒤 다시 시도',
  android:
    'Android 에뮬레이터가 없음. Android Studio의 Device Manager에서 만든 뒤 다시 시도',
};

const PLATFORM_LABEL: Record<DevicePlatform, string> = {
  ios: 'iOS',
  android: 'Android',
};

export interface DeviceRun {
  device: string;
  command: string;
}

/** 실행할 기기와 명령 고르기, 취소하면 undefined */
export const chooseDeviceRun = async (
  platform: DevicePlatform,
  folder: FolderInfo,
  deps: DeviceDeps,
): Promise<DeviceRun | undefined> => {
  const catalog = deps.catalogs[platform];
  if (catalog === undefined) {
    throw new Error(`${PLATFORM_LABEL[platform]} 실행은 macOS에서만 가능`);
  }
  const settings = parseDeviceSettings(deps.settings.read('devices'), platform);
  const choices = deviceChoices(settings, await catalog.list());
  if (choices.length === 0) {
    throw new Error(NO_DEVICE_GUIDE[platform]);
  }
  const device = await deps.prompt.pick(choices, '실행할 기기');
  if (device === undefined) return undefined;

  let command = settings.command;
  if (command === undefined) {
    const scripts = platformScripts(
      await deps.files.readText(`${folder.path}/package.json`),
      platform,
    );
    if (scripts.length === 0) {
      throw new Error(
        `package.json에 ${platform} 스크립트가 없음. 설정 clutch.devices의 ${platform}Command로 실행 명령 지정`,
      );
    }
    const script =
      scripts.length === 1
        ? scripts[0]
        : await deps.prompt.pick(
            scripts.map((name) => ({ label: name, value: name })),
            '실행할 스크립트',
          );
    if (script === undefined) return undefined;
    command = `${await packageManager(folder, deps.files)} run ${script}`;
  }

  return { device, command: fillTemplate(command, { device }) };
};

/** 기기를 켜고 부팅이 끝날 때까지 진행 표시 */
export const bootDevice = async (
  platform: DevicePlatform,
  device: string,
  deps: Pick<DeviceDeps, 'catalogs' | 'prompt'>,
): Promise<void> => {
  const catalog = deps.catalogs[platform];
  if (catalog === undefined) {
    throw new Error(`${PLATFORM_LABEL[platform]} 실행은 macOS에서만 가능`);
  }
  await deps.prompt.withProgress(`${device} 부팅 중`, () =>
    catalog.boot(device),
  );
};
