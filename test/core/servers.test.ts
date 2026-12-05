import { describe, expect, it } from 'vitest';

import {
  candidateListeners,
  parseIgnoredPorts,
  projectOfCwd,
  toServerRows,
} from '../../src/core/servers/serverList';

const project = {
  id: '1',
  name: 'rn-mobile',
  path: 'C:\\work\\rn',
  category: '앱',
};

describe('candidateListeners', () => {
  it('시스템 포트, 임시 포트, 무시 목록 제외, 같은 포트는 하나만, 포트 순', () => {
    const listeners = [
      { port: 8081, pid: 1, processName: 'node' },
      { port: 135, pid: 2, processName: 'svchost' },
      { port: 49664, pid: 3, processName: 'lsass' },
      { port: 5000, pid: 4, processName: 'ControlCenter' },
      { port: 3000, pid: 5, processName: 'node' },
      { port: 8081, pid: 1, processName: 'node' },
    ];
    expect(candidateListeners(listeners, [5000]).map((l) => l.port)).toEqual([
      3000, 8081,
    ]);
  });
});

describe('projectOfCwd', () => {
  it('대소문자와 구분자가 달라도 프로젝트 안이면 찾음', () => {
    expect(projectOfCwd('c:/work/rn/packages/app', [project])).toBe(project);
    expect(projectOfCwd('C:\\work\\rn', [project])).toBe(project);
    expect(projectOfCwd('C:\\work\\rn-old', [project])).toBeUndefined();
    expect(projectOfCwd(undefined, [project])).toBeUndefined();
  });
});

describe('toServerRows', () => {
  it('개발 런타임이거나 프로젝트 안에서 실행된 것만, 프로젝트 이름 연결', () => {
    const rows = toServerRows(
      [
        { port: 3000, pid: 1, processName: 'node' },
        { port: 6463, pid: 2, processName: 'Discord' },
        { port: 9000, pid: 3, processName: 'custom-server' },
      ],
      [undefined, undefined, 'C:\\work\\rn'],
      [project],
    );
    expect(rows).toEqual([
      { port: 3000, pid: 1, processName: 'node', projectName: undefined },
      {
        port: 9000,
        pid: 3,
        processName: 'custom-server',
        projectName: 'rn-mobile',
      },
    ]);
  });
});

describe('parseIgnoredPorts', () => {
  it('정수만 남김', () => {
    expect(parseIgnoredPorts([5000, '7000', 1.5, 7000])).toEqual([5000, 7000]);
  });
});
