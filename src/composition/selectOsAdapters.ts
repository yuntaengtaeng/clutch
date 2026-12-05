import type { AppLauncher } from '../core/ports/AppLauncher';
import { createMacAppLauncher } from '../adapters/macos/MacAppLauncher';
import { createWindowsAppLauncher } from '../adapters/windows/WindowsAppLauncher';

export interface OsAdapters {
  apps: AppLauncher;
}

export const selectOsAdapters = (): OsAdapters => {
  switch (process.platform) {
    case 'darwin':
      return { apps: createMacAppLauncher() };
    case 'win32':
      return { apps: createWindowsAppLauncher() };
    default:
      throw new Error(`Clutch는 ${process.platform}을 지원하지 않음`);
  }
};
