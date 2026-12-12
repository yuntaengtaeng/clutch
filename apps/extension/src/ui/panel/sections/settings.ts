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
});

/** 패널 안 설정 화면, 값은 VS Code 사용자 설정에 저장 */
export const createSettingsSection = (deps: SettingsSectionDeps) => {
  const postSettings = () =>
    deps.post({ type: 'settings', settings: readPanelSettings(deps.settings) });

  const section = {
    handlers: {
      updateSettings: async ({ settings }) => {
        await deps.settings.write('panel.order', settings.order);
        await deps.settings.write('panel.hidden', settings.hidden);
        await deps.settings.write('notify.waiting', settings.notifyWaiting);
      },
    },
    onReady: postSettings,
  } satisfies PanelSection;

  return { ...section, postSettings };
};
