import { gearModels } from '@clutch/core/gear/gearSettings';
import { heartbeatHours } from '@clutch/core/gear/heartbeat';
import { stringList } from '@clutch/core/stringList';
import { hiddenSections, panelOrder } from '@clutch/core/panel/panelLayout';
import type {
  SettingKey,
  SettingsStore,
} from '@clutch/core/ports/SettingsStore';
import type { PanelSettings } from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';

export interface SettingsSectionDeps {
  post: PostMessage;
  settings: SettingsStore;
}

/** 기본값이 켬인 켬/끔 설정 */
const isOn = (value: unknown): boolean => value !== false;

/** 화면 값마다 저장하는 설정 키와 읽은 값 정리 */
const FIELDS: {
  [Field in keyof PanelSettings]: readonly [
    key: SettingKey,
    read: (value: unknown) => PanelSettings[Field],
  ];
} = {
  order: ['panel.order', panelOrder],
  hidden: ['panel.hidden', hiddenSections],
  notifyWaiting: ['notify.waiting', isOn],
  reverseCodeLens: ['reverse.codeLens', isOn],
  gearEnabled: ['gear.enabled', isOn],
  gearAutoCompare: ['gear.autoCompare', isOn],
  gearModels: ['gear.model', gearModels],
  heartbeatHours: ['gear.heartbeat.hours', heartbeatHours],
  heartbeatSources: ['gear.heartbeat.sources', stringList],
};

const FIELD_NAMES = Object.keys(FIELDS) as (keyof PanelSettings)[];

export const readPanelSettings = (settings: SettingsStore): PanelSettings =>
  Object.fromEntries(
    FIELD_NAMES.map((field) => {
      const [key, read] = FIELDS[field];
      return [field, read(settings.read(key))];
    }),
  ) as unknown as PanelSettings;

/** 패널 안 설정 화면, 값은 VS Code 사용자 설정에 저장 */
export const createSettingsSection = (deps: SettingsSectionDeps) => {
  const postSettings = () =>
    deps.post({ type: 'settings', settings: readPanelSettings(deps.settings) });

  const section = {
    handlers: {
      // 바뀐 키만 저장, 쓸 때마다 설정 변경 이벤트로 패널을 다시 그려서
      updateSettings: async ({ settings }) => {
        const before = readPanelSettings(deps.settings);
        const same = (a: unknown, b: unknown) =>
          JSON.stringify(a) === JSON.stringify(b);
        for (const field of FIELD_NAMES) {
          if (!same(before[field], settings[field])) {
            await deps.settings.write(FIELDS[field][0], settings[field]);
          }
        }
      },
    },
    onReady: postSettings,
  } satisfies PanelSection;

  return { ...section, postSettings };
};
