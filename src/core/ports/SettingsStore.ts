/** package.json contributes.configuration의 clutch. 뒤 이름 */
export const SETTING_KEYS = [
  'categories',
  'deck',
  'devices',
  'terminalNames',
  'ports.ignore',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

/** clutch.* 사용자 설정 */
export interface SettingsStore {
  read: (key: SettingKey) => unknown;
}
