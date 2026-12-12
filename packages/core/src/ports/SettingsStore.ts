/** package.json contributes.configuration의 clutch. 뒤 이름 */
export const SETTING_KEYS = [
  'categories',
  'deck',
  'devices',
  'terminalNames',
  'ports.ignore',
  'panel.order',
  'panel.hidden',
  'notify.waiting',
  'reverse.codeLens',
  'gear.enabled',
  'gear.autoCompare',
  'gear.model',
  'gear.heartbeat.hours',
  'gear.heartbeat.sources',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

/** clutch.* 사용자 설정 */
export interface SettingsStore {
  read: (key: SettingKey) => unknown;
  /** 사용자 설정(모든 프로젝트)에 저장 */
  write: (key: SettingKey, value: unknown) => Promise<void>;
  /** 기본값이 아니라 사용자 설정에 값이 있는지, 설정 동기화로 받은 값 포함 */
  isUserSet: (key: SettingKey) => boolean;
}
