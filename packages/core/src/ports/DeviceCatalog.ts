/** 시뮬레이터나 에뮬레이터 목록과 부팅 */
export interface DeviceCatalog {
  list: () => Promise<string[]>;
  /** 이미 켜져 있으면 그대로, 아니면 켜고 부팅이 끝날 때까지 대기 */
  boot: (name: string) => Promise<void>;
}
