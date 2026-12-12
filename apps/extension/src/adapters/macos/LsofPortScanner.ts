import type { PortListener, PortScanner } from '@clutch/core/ports/PortScanner';
import { runCommand } from '../node/runCommand';

/** lsof -F pcn 출력, 프로세스마다 p<pid>, c<명령>, 소켓마다 n<주소:포트> 줄 */
export const parseLsof = (output: string): PortListener[] => {
  const listeners: PortListener[] = [];
  let pid = 0;
  let processName = '';
  for (const line of output.split('\n')) {
    const value = line.slice(1);
    if (line.startsWith('p')) pid = Number(value);
    if (line.startsWith('c')) processName = value;
    if (line.startsWith('n')) {
      const port = Number(value.slice(value.lastIndexOf(':') + 1));
      if (Number.isInteger(port)) listeners.push({ port, pid, processName });
    }
  }
  return listeners;
};

export const createLsofPortScanner = (): PortScanner => ({
  scan: async () =>
    parseLsof(
      await runCommand('lsof', ['-iTCP', '-sTCP:LISTEN', '-P', '-n', '-Fpcn'], {
        okExitCodes: [1],
      }),
    ),
});
