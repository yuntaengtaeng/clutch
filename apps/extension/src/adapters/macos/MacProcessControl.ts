import type { ProcessControl } from '@clutch/core/ports/ProcessControl';
import { runCommand } from '../node/runCommand';

export const createMacProcessControl = (): ProcessControl => ({
  kill: async (pid) => {
    await runCommand('kill', [String(pid)]);
  },
  cwdOf: async (pid) => {
    const output = await runCommand(
      'lsof',
      ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'],
      { okExitCodes: [1] },
    );
    const line = output.split('\n').find((item) => item.startsWith('n'));
    return line?.slice(1);
  },
});
