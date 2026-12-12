import type { ProcessControl } from '@clutch/core/ports/ProcessControl';
import { runCommand } from '../node/runCommand';

export const createWindowsProcessControl = (): ProcessControl => ({
  kill: async (pid) => {
    // 개발 서버가 띄운 자식 프로세스까지 함께 종료
    await runCommand('taskkill', ['/PID', String(pid), '/T', '/F']);
  },
  cwdOf: async () => undefined,
});
