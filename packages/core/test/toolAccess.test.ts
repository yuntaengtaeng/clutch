import { describe, expect, it } from 'vitest';

import { mcpRule } from '../src/claude/claudeLink';
import { serverPermissions } from '../src/gear/toolAccess';

describe('serverPermissions', () => {
  it('서버 이름은 도구 이름 앞부분으로', () => {
    expect(mcpRule('claude.ai Atlassian MCP')).toBe(
      'mcp__claude_ai_Atlassian_MCP',
    );
  });

  it('고른 서버는 허용, 고르지 않은 서버는 서버 단위로 차단', () => {
    expect(
      serverPermissions(
        ['claude.ai Slack', 'jira'],
        ['claude.ai Slack', 'jira', 'claude.ai Figma'],
      ),
    ).toEqual({
      allow: ['mcp__claude_ai_Slack', 'mcp__jira'],
      deny: ['mcp__claude_ai_Figma'],
    });
  });
});
