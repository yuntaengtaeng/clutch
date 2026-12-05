import type { AppLauncher } from '../core/ports/AppLauncher';
import type { PortScanner } from '../core/ports/PortScanner';
import type { ProcessControl } from '../core/ports/ProcessControl';
import type { TerminalShell } from '../core/ports/TerminalShell';
import { createLsofPortScanner } from '../adapters/macos/LsofPortScanner';
import { createMacAppLauncher } from '../adapters/macos/MacAppLauncher';
import { createMacProcessControl } from '../adapters/macos/MacProcessControl';
import { createMacTerminalShell } from '../adapters/macos/MacTerminalShell';
import { createNetstatPortScanner } from '../adapters/windows/NetstatPortScanner';
import { createWindowsAppLauncher } from '../adapters/windows/WindowsAppLauncher';
import { createWindowsProcessControl } from '../adapters/windows/WindowsProcessControl';
import { createWindowsTerminalShell } from '../adapters/windows/WindowsTerminalShell';

export interface OsAdapters {
  apps: AppLauncher;
  shell: TerminalShell;
  scanner: PortScanner;
  processes: ProcessControl;
}

export const selectOsAdapters = (): OsAdapters => {
  switch (process.platform) {
    case 'darwin':
      return {
        apps: createMacAppLauncher(),
        shell: createMacTerminalShell(),
        scanner: createLsofPortScanner(),
        processes: createMacProcessControl(),
      };
    case 'win32':
      return {
        apps: createWindowsAppLauncher(),
        shell: createWindowsTerminalShell(),
        scanner: createNetstatPortScanner(),
        processes: createWindowsProcessControl(),
      };
    default:
      throw new Error(`Clutch는 ${process.platform}을 지원하지 않음`);
  }
};
