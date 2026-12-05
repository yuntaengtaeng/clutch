import { describe, expect, it } from 'vitest';

import { activeMcpServers } from '../../src/core/mcp/mcpList';

describe('activeMcpServers', () => {
  const claudeJson = {
    mcpServers: { figma: {} },
    projects: {
      'C:\\work\\rn': { mcpServers: { db: {} }, enabledMcpjsonServers: ['a'] },
      'C:/work/rn': { mcpServers: { db: {} }, disabledMcpjsonServers: ['b'] },
      'C:/work/other': { mcpServers: { other: {} } },
    },
  };
  const mcpJson = { mcpServers: { a: {}, b: {}, c: {} } };

  it('유저, 이 폴더의 로컬, 승인된 프로젝트 서버', () => {
    expect(
      activeMcpServers({
        claudeJson,
        mcpJson,
        approvals: [],
        projectPath: 'c:/work/rn/',
      }),
    ).toEqual([
      { name: 'figma', source: 'user' },
      { name: 'db', source: 'local' },
      { name: 'a', source: 'project' },
    ]);
  });

  it('모두 승인이어도 거부한 서버는 제외', () => {
    expect(
      activeMcpServers({
        claudeJson,
        mcpJson,
        approvals: [{ enableAllProjectMcpServers: true }],
        projectPath: 'C:/work/rn',
      })
        .filter((server) => server.source === 'project')
        .map((server) => server.name),
    ).toEqual(['a', 'c']);
  });

  it('폴더가 없으면 유저 서버만', () => {
    expect(
      activeMcpServers({
        claudeJson,
        mcpJson: undefined,
        approvals: [],
        projectPath: undefined,
      }),
    ).toEqual([{ name: 'figma', source: 'user' }]);
  });
});
