/** clutch.* 사용자 설정, key는 clutch. 뒤의 이름 */
export interface SettingsStore {
  read: (key: string) => unknown;
}
