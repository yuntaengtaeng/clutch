import { describe, expect, it } from 'vitest';

import {
  ancestorsOf,
  parseMsysParents,
  parseParentTable,
} from '../../src/hook/processTree';

describe('ancestorsOf', () => {
  it('Windows 표가 끊긴 곳은 MSYS 부모로 이어서 터미널 셸까지', () => {
    // 실제 관찰: hook(21944) -> 11424 -> claude(23876) -> sh(21556) -> 끝난 fork(9684)
    const windows = parseParentTable(
      [
        '21944 11424',
        '11424 23876',
        '23876 21556',
        '21556 9684',
        '15808 5216',
        '5216 5280',
      ].join('\r\n'),
    );
    const msys = parseMsysParents(
      [
        '      PID    PPID    PGID     WINPID   TTY         UID    STIME COMMAND',
        '     2762    2735    2762      23876  cons1     197610 03:46:02 /c/x/claude',
        '     2735       1    2735      15808  cons1     197610 03:46:01 /usr/bin/bash',
        'I    1205       1    1205      10144  cons0     197610 03:04:47 /usr/bin/bash',
      ].join('\n'),
    );
    expect(ancestorsOf(21944, [msys, windows], 16)).toEqual([
      21944, 11424, 23876, 15808, 5216, 5280,
    ]);
  });

  it('순환이 있어도 멈춤', () => {
    expect(
      ancestorsOf(
        1,
        [
          new Map([
            [1, 2],
            [2, 1],
          ]),
        ],
        16,
      ),
    ).toEqual([1, 2]);
  });
});
