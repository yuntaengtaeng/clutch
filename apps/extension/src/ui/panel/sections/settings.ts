import { gearModels } from '@clutch/core/gear/gearSettings';
import { heartbeatHours } from '@clutch/core/gear/heartbeat';
import { stringList } from '@clutch/core/stringList';
import { hiddenSections, panelOrder } from '@clutch/core/panel/panelLayout';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { PanelSettings } from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';

export interface SettingsSectionDeps {
  post: PostMessage;
  settings: SettingsStore;
}

export const readPanelSettings = (settings: SettingsStore): PanelSettings => ({
  order: panelOrder(settings.read('panel.order')),
  hidden: hiddenSections(settings.read('panel.hidden')),
  notifyWaiting: settings.read('notify.waiting') !== false,
  reverseCodeLens: settings.read('reverse.codeLens') !== false,
  gearEnabled: settings.read('gear.enabled') !== false,
  gearAutoCompare: settings.read('gear.autoCompare') !== false,
  gearModels: gearModels(settings.read('gear.model')),
  heartbeatHours: heartbeatHours(settings.read('gear.heartbeat.hours')),
  heartbeatSources: stringList(settings.read('gear.heartbeat.sources')),
});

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
        if (!same(before.order, settings.order)) {
          await deps.settings.write('panel.order', settings.order);
        }
        if (!same(before.hidden, settings.hidden)) {
          await deps.settings.write('panel.hidden', settings.hidden);
        }
        if (before.notifyWaiting !== settings.notifyWaiting) {
          await deps.settings.write('notify.waiting', settings.notifyWaiting);
        }
        if (before.reverseCodeLens !== settings.reverseCodeLens) {
          await deps.settings.write(
            'reverse.codeLens',
            settings.reverseCodeLens,
          );
        }
        if (before.gearEnabled !== settings.gearEnabled) {
          await deps.settings.write('gear.enabled', settings.gearEnabled);
        }
        if (before.gearAutoCompare !== settings.gearAutoCompare) {
          await deps.settings.write(
            'gear.autoCompare',
            settings.gearAutoCompare,
          );
        }
        if (!same(before.gearModels, settings.gearModels)) {
          await deps.settings.write('gear.model', settings.gearModels);
        }
        if (!same(before.heartbeatHours, settings.heartbeatHours)) {
          await deps.settings.write(
            'gear.heartbeat.hours',
            settings.heartbeatHours,
          );
        }
        if (!same(before.heartbeatSources, settings.heartbeatSources)) {
          await deps.settings.write(
            'gear.heartbeat.sources',
            settings.heartbeatSources,
          );
        }
      },
    },
    onReady: postSettings,
  } satisfies PanelSection;

  return { ...section, postSettings };
};
