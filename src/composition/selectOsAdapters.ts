import type { AppLauncher } from '../core/ports/AppLauncher';
import type { TerminalShell } from '../core/ports/TerminalShell';
import { createMacAppLauncher } from '../adapters/macos/MacAppLauncher';
import { createMacTerminalShell } from '../adapters/macos/MacTerminalShell';
import { createWindowsAppLauncher } from '../adapters/windows/WindowsAppLauncher';
import { createWindowsTerminalShell } from '../adapters/windows/WindowsTerminalShell';

export interface OsAdapters {
  apps: AppLauncher;
  shell: TerminalShell;
}

export const selectOsAdapters = (): OsAdapters => {
  switch (process.platform) {
    case 'darwin':
      return { apps: createMacAppLauncher(), shell: createMacTerminalShell() };
    case 'win32':
      return {
        apps: createWindowsAppLauncher(),
        shell: createWindowsTerminalShell(),
      };
    default:
      throw new Error(`Clutch는 ${process.platform}을 지원하지 않음`);
  }
};
