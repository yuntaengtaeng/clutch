export interface InstalledPackage {
  name: string;
  version?: string;
}

/** 설치 도구 하나의 목록 (brew, winget, npm 글로벌 등) */
export interface PackageInventory {
  label: string;
  list: () => Promise<InstalledPackage[]>;
}
