import { homedir } from 'node:os';

import type { DevicePlatform } from '@clutch/core/devices/runDevice';
import type { AppLauncher } from '@clutch/core/ports/AppLauncher';
import type { DeviceCatalog } from '@clutch/core/ports/DeviceCatalog';
import type { McpStatusSource } from '@clutch/core/ports/McpStatusSource';
import type { PackageInventory } from '@clutch/core/ports/PackageInventory';
import type { PortScanner } from '@clutch/core/ports/PortScanner';
import type { ProcessControl } from '@clutch/core/ports/ProcessControl';
import type { TerminalShell } from '@clutch/core/ports/TerminalShell';
import { createClaudeMcpList } from '../adapters/claudeCli/ClaudeMcpList';
import { createAvdDeviceCatalog } from '../adapters/androidSdk/AvdDeviceCatalog';
import {
  createBrewCaskInventory,
  createBrewLeavesInventory,
} from '../adapters/macos/BrewInventory';
import { createLsofPortScanner } from '../adapters/macos/LsofPortScanner';
import { createMacAppLauncher } from '../adapters/macos/MacAppLauncher';
import { createMacProcessControl } from '../adapters/macos/MacProcessControl';
import { createMacTerminalShell } from '../adapters/macos/MacTerminalShell';
import { createSimctlDeviceCatalog } from '../adapters/macos/SimctlDeviceCatalog';
import { createNpmInventory } from '../adapters/npm/NpmInventory';
import { createNetstatPortScanner } from '../adapters/windows/NetstatPortScanner';
import { createWindowsAppLauncher } from '../adapters/windows/WindowsAppLauncher';
import { createWindowsProcessControl } from '../adapters/windows/WindowsProcessControl';
import { createWindowsTerminalShell } from '../adapters/windows/WindowsTerminalShell';
import { createWingetInventory } from '../adapters/windows/WingetInventory';

export interface OsAdapters {
  apps: AppLauncher;
  shell: TerminalShell;
  scanner: PortScanner;
  processes: ProcessControl;
  /** 이 OS에서 쓸 수 있는 플랫폼만 포함 */
  devices: Partial<Record<DevicePlatform, DeviceCatalog>>;
  packages: PackageInventory[];
  mcpStatus: McpStatusSource;
  /** claude CLI 실행 파일과 앞 인자 */
  claude: readonly [string, ...string[]];
  /** hook에서 claude까지 단계 수, macOS는 sh 하나, Windows는 Git Bash의 fork가 하나 더 */
  claudeDepth: number;
}

/** Android Studio가 SDK를 설치하는 기본 위치, ANDROID_HOME이 있으면 우선 */
const androidSdkRoot = (defaultRoot: string): string =>
  process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? defaultRoot;

const MAC_CLAUDE = ['claude'] as const;
/** npm으로 설치한 claude는 claude.cmd, 네이티브 설치는 claude.exe라 cmd로 둘 다 처리 */
const WINDOWS_CLAUDE = ['cmd', '/c', 'claude'] as const;

export const selectOsAdapters = (): OsAdapters => {
  switch (process.platform) {
    case 'darwin':
      return {
        apps: createMacAppLauncher(),
        shell: createMacTerminalShell(),
        scanner: createLsofPortScanner(),
        processes: createMacProcessControl(),
        devices: {
          ios: createSimctlDeviceCatalog(),
          android: createAvdDeviceCatalog(
            androidSdkRoot(`${homedir()}/Library/Android/sdk`),
          ),
        },
        packages: [
          createBrewLeavesInventory(),
          createBrewCaskInventory(),
          createNpmInventory(['npm']),
        ],
        mcpStatus: createClaudeMcpList(MAC_CLAUDE),
        claude: MAC_CLAUDE,
        claudeDepth: 2,
      };
    case 'win32':
      return {
        apps: createWindowsAppLauncher(),
        shell: createWindowsTerminalShell(),
        scanner: createNetstatPortScanner(),
        processes: createWindowsProcessControl(),
        devices: {
          android: createAvdDeviceCatalog(
            androidSdkRoot(
              `${process.env.LOCALAPPDATA ?? homedir()}/Android/Sdk`,
            ),
          ),
        },
        packages: [
          createWingetInventory(),
          // npm은 npm.cmd라 cmd를 거쳐 실행
          createNpmInventory(['cmd', '/c', 'npm']),
        ],
        mcpStatus: createClaudeMcpList(WINDOWS_CLAUDE),
        claude: WINDOWS_CLAUDE,
        claudeDepth: 3,
      };
    default:
      throw new Error(`Clutch는 ${process.platform}을 지원하지 않음`);
  }
};
