import { describe, expect, it } from 'vitest';

import { parseMcpList } from '../../src/adapters/claudeCli/ClaudeMcpList';

describe('parseMcpList', () => {
  it('이름과 상태, 콜론이 든 플러그인 이름 포함', () => {
    const output = [
      'Checking MCP server health…',
      '',
      'claude.ai Gmail: https://gmail.example/mcp - ✔ Connected',
      'claude.ai Linear: https://linear.example/mcp - ! Needs authentication',
      'claude.ai Asana: https://asana.example/sse - ✘ Failed to connect — HTTP 410: {"a":1}',
      'plugin:expo:expo: npx -y expo-mcp - ✓ Connected',
      'figma-remote-mcp: https://figma.example/mcp (HTTP) - ! Needs authentication',
      // 코드 페이지가 맞지 않아 기호가 깨진 경우
      'claude.ai Slack: https://slack.example/mcp - âœ” Connected',
    ].join('\r\n');
    expect(parseMcpList(output)).toEqual([
      { name: 'claude.ai Gmail', status: 'connected' },
      { name: 'claude.ai Linear', status: 'needsAuth' },
      { name: 'claude.ai Asana', status: 'failed' },
      { name: 'plugin:expo:expo', status: 'connected' },
      { name: 'figma-remote-mcp', status: 'needsAuth' },
      { name: 'claude.ai Slack', status: 'connected' },
    ]);
  });
});
