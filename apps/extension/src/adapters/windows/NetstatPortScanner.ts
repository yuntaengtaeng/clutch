import type { PortListener, PortScanner } from '@clutch/core/ports/PortScanner';
import { runCommand } from '../node/runCommand';

/** 예: "  TCP    127.0.0.1:3000    0.0.0.0:0    LISTENING    1234" (상태 이름은 한국어 Windows에서도 영어) */
const LISTENING_LINE = /^\s*TCP\s+\S*:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/;

export const parseNetstat = (output: string): { port: number; pid: number }[] =>
  output.split(/\r?\n/).flatMap((line) => {
    const match = LISTENING_LINE.exec(line);
    return match ? [{ port: Number(match[1]), pid: Number(match[2]) }] : [];
  });

/** tasklist /FO CSV /NH 출력, 첫 두 칸이 "이미지 이름","PID" */
export const parseTasklist = (output: string): Map<number, string> => {
  const names = new Map<number, string>();
  for (const line of output.split(/\r?\n/)) {
    const match = /^"([^"]+)","(\d+)"/.exec(line);
    if (match) names.set(Number(match[2]), match[1]!.replace(/\.exe$/i, ''));
  }
  return names;
};

export const createNetstatPortScanner = (): PortScanner => ({
  scan: async () => {
    const [ipv4, ipv6, tasks] = await Promise.all([
      runCommand('netstat', ['-ano', '-p', 'TCP']),
      runCommand('netstat', ['-ano', '-p', 'TCPv6']),
      runCommand('tasklist', ['/FO', 'CSV', '/NH']),
    ]);
    const names = parseTasklist(tasks);
    return [...parseNetstat(ipv4), ...parseNetstat(ipv6)].map(
      ({ port, pid }): PortListener => ({
        port,
        pid,
        processName: names.get(pid) ?? String(pid),
      }),
    );
  },
});
