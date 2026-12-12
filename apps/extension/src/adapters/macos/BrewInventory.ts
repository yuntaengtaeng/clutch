import type {
  InstalledPackage,
  PackageInventory,
} from '@clutch/core/ports/PackageInventory';
import { runCommand } from '../node/runCommand';

/** "이름 버전" 또는 "이름" 한 줄씩 */
export const parseBrewList = (output: string): InstalledPackage[] =>
  output
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .flatMap(([name, version]) => (name ? [{ name, version }] : []));

/** 직접 설치한 CLI (다른 패키지의 의존성으로 깔린 것은 제외) */
export const createBrewLeavesInventory = (): PackageInventory => ({
  label: 'brew',
  list: async () => parseBrewList(await runCommand('brew', ['leaves'])),
});

export const createBrewCaskInventory = (): PackageInventory => ({
  label: 'brew 앱',
  list: async () =>
    parseBrewList(await runCommand('brew', ['list', '--cask', '--versions'])),
});
