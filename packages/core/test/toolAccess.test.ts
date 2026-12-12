import { describe, expect, it } from 'vitest';

import { serverKey, serverPermissions } from '../src/gear/toolAccess';

describe('serverPermissions', () => {
  it('서버 이름은 도구 이름 앞부분으로', () => {
    expect(serverKey('claude.ai Atlassian MCP')).toBe(
      'claude_ai_Atlassian_MCP',
    );
  });

  it('고른 서버마다 서버 단위 허용 한 줄', () => {
    expect(serverPermissions(['claude.ai Slack', 'jira'])).toEqual({
      allow: ['mcp__claude_ai_Slack', 'mcp__jira'],
    });
  });
});
