import type { AppLauncher } from '@clutch/core/ports/AppLauncher';
import { runCommand } from '../node/runCommand';

export const createWindowsAppLauncher = (): AppLauncher => ({
  openApp: async (app) => {
    // start의 첫 따옴표 인자는 창 제목, 앞의 빈 문자열은 그 창 제목 자리
    await runCommand('cmd', ['/c', 'start', '', app]);
  },
});
