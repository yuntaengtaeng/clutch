import type { AppLauncher } from '../../core/ports/AppLauncher';
import { runCommand } from '../node/runCommand';

export const createWindowsAppLauncher = (): AppLauncher => ({
  openApp: async (app) => {
    // start의 첫 따옴표 인자는 창 제목이라 빈 제목을 먼저 넘김
    await runCommand('cmd', ['/c', 'start', '', app]);
  },
});
