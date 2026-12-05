import type { AppLauncher } from '../../core/ports/AppLauncher';
import { runCommand } from '../node/runCommand';

export const createMacAppLauncher = (): AppLauncher => ({
  openApp: async (app) => {
    await runCommand('open', ['-a', app]);
  },
});
