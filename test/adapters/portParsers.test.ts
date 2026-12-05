import { describe, expect, it } from 'vitest';

import { parseLsof } from '../../src/adapters/macos/LsofPortScanner';
import {
  parseNetstat,
  parseTasklist,
} from '../../src/adapters/windows/NetstatPortScanner';

describe('parseNetstat', () => {
  it('LISTENING 줄만, IPv4와 IPv6 주소 모두', () => {
    const output = [
      '활성 연결',
      '  프로토콜  로컬 주소   외부 주소   상태   PID',
      '  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1064',
      '  TCP    127.0.0.1:52867        127.0.0.1:65230        ESTABLISHED     25164',
      '  TCP    [::]:8081              [::]:0                 LISTENING       42',
    ].join('\r\n');
    expect(parseNetstat(output)).toEqual([
      { port: 135, pid: 1064 },
      { port: 8081, pid: 42 },
    ]);
  });
});

describe('parseTasklist', () => {
  it('이미지 이름에서 .exe 제거', () => {
    const output =
      '"System","4","Services","0","88 K"\r\n"node.exe","42","Console","1","50,000 K"';
    expect(parseTasklist(output)).toEqual(
      new Map([
        [4, 'System'],
        [42, 'node'],
      ]),
    );
  });
});

describe('parseLsof', () => {
  it('프로세스별 p, c 줄 뒤의 n 줄마다 포트', () => {
    const output =
      'p101\ncnode\nn*:3000\nn[::1]:3001\np202\ncControlCe\nn*:5000\n';
    expect(parseLsof(output)).toEqual([
      { port: 3000, pid: 101, processName: 'node' },
      { port: 3001, pid: 101, processName: 'node' },
      { port: 5000, pid: 202, processName: 'ControlCe' },
    ]);
  });
});
