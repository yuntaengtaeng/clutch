import { describe, expect, it } from 'vitest';

import { activeMcpServers, mergeMcpRows } from '../../src/core/mcp/mcpList';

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

describe('mergeMcpRows', () => {
  const configRows = [
    { name: 'figma', source: 'user' as const, file: '/h/.claude.json' },
  ];

  it('CLI 목록에 설정 파일의 출처를 붙이고 커넥터와 플러그인 구분', () => {
    expect(
      mergeMcpRows(configRows, [
        { name: 'figma', status: 'needsAuth' },
        { name: 'claude.ai Gmail', status: 'connected' },
        { name: 'plugin:expo:expo', status: 'failed' },
      ]),
    ).toEqual([
      {
        name: 'figma',
        source: 'user',
        file: '/h/.claude.json',
        status: 'needsAuth',
      },
      { name: 'Gmail', source: 'connector', status: 'connected' },
      { name: 'plugin:expo:expo', source: 'plugin', status: 'failed' },
    ]);
  });

  it('CLI를 읽지 못하면 설정 파일 목록', () => {
    expect(mergeMcpRows(configRows, undefined)).toEqual(configRows);
  });
});
