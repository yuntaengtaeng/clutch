import { describe, expect, it } from 'vitest';

import {
  isReadTool,
  readOnlyPermissions,
  serverKey,
} from '../src/gear/toolAccess';

describe('isReadTool', () => {
  it.each([
    ['slack_read_thread', true],
    ['slack_search_public', true],
    ['slack_add_list_comment', false],
    ['slack_send_message', false],
    ['searchJiraIssuesUsingJql', true],
    ['getJiraIssue', true],
    ['createJiraIssue', false],
    ['addCommentToJiraIssue', false],
    ['notion-calendar-list-events', true],
    ['notion-create-pages', false],
    ['atlassianUserInfo', false],
    ['executeRead', false],
    ['logs_query', false],
  ])('%s -> %s', (name, read) => {
    expect(isReadTool(name)).toBe(read);
  });
});

describe('readOnlyPermissions', () => {
  it('고른 서버의 읽기 도구만 허용, 나머지는 차단', () => {
    expect(serverKey('claude.ai Atlassian MCP')).toBe(
      'claude_ai_Atlassian_MCP',
    );
    expect(
      readOnlyPermissions(
        [
          'mcp__claude_ai_Slack__slack_read_thread',
          'mcp__claude_ai_Slack__slack_send_message',
          'mcp__claude_ai_Gmail__search_threads',
          'Read',
        ],
        ['claude.ai Slack'],
      ),
    ).toEqual({
      allow: ['mcp__claude_ai_Slack__slack_read_thread'],
      deny: [
        'mcp__claude_ai_Slack__slack_send_message',
        'mcp__claude_ai_Gmail__search_threads',
      ],
    });
  });
});
