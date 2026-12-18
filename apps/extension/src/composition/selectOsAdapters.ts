import type { McpStatusSource } from '@clutch/core/ports/McpStatusSource';
import type { PackageInventory } from '@clutch/core/ports/PackageInventory';
import type { PortScanner } from '@clutch/core/ports/PortScanner';
import type { ProcessControl } from '@clutch/core/ports/ProcessControl';
import type { TerminalShell } from '@clutch/core/ports/TerminalShell';
import { createClaudeMcpList } from '../adapters/claudeCli/ClaudeMcpList';
import {
  createBrewCaskInventory,
  createBrewLeavesInventory,
} from '../adapters/macos/BrewInventory';
import { createLsofPortScanner } from '../adapters/macos/LsofPortScanner';
import { createMacProcessControl } from '../adapters/macos/MacProcessControl';
import { createMacTerminalShell } from '../adapters/macos/MacTerminalShell';
import { createNpmInventory } from '../adapters/npm/NpmInventory';
import { createNetstatPortScanner } from '../adapters/windows/NetstatPortScanner';
import { createWindowsProcessControl } from '../adapters/windows/WindowsProcessControl';
import { createWindowsTerminalShell } from '../adapters/windows/WindowsTerminalShell';
import { createWingetInventory } from '../adapters/windows/WingetInventory';

export interface OsAdapters {
  shell: TerminalShell;
  scanner: PortScanner;
  processes: ProcessControl;
  packages: PackageInventory[];
  mcpStatus: McpStatusSource;
  /** claude CLI 실행 파일과 앞 인자 */
  claude: readonly [string, ...string[]];
  /** hook에서 claude까지 단계 수, macOS는 sh 하나, Windows는 Git Bash의 fork가 하나 더 */
  claudeDepth: number;
}

const MAC_CLAUDE = ['claude'] as const;
/** npm으로 설치한 claude는 claude.cmd, 네이티브 설치는 claude.exe라 cmd로 둘 다 처리 */
const WINDOWS_CLAUDE = ['cmd', '/c', 'claude'] as const;

export const selectOsAdapters = (): OsAdapters => {
  switch (process.platform) {
    case 'darwin':
      return {
        shell: createMacTerminalShell(),
        scanner: createLsofPortScanner(),
        processes: createMacProcessControl(),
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
        shell: createWindowsTerminalShell(),
        scanner: createNetstatPortScanner(),
        processes: createWindowsProcessControl(),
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
