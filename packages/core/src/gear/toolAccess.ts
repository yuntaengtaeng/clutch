const READ_VERBS = new Set([
  'get',
  'search',
  'list',
  'read',
  'fetch',
  'lookup',
  'view',
  'describe',
]);

const WRITE_VERBS = new Set([
  'add',
  'create',
  'edit',
  'update',
  'delete',
  'send',
  'set',
  'share',
  'unshare',
  'remove',
  'trash',
  'untrash',
  'move',
  'upload',
  'complete',
  'schedule',
  'apply',
  'mark',
  'unmark',
  'label',
  'unlabel',
  'copy',
  'transition',
  'certify',
  'uncertify',
  'restore',
  'resolve',
  'duplicate',
  'convert',
  'spawn',
  'stop',
  'link',
  'forward',
  'reply',
  'request',
  'save',
  'export',
  'generate',
  'use',
  'cancel',
  'run',
  'execute',
]);

/**
 * MCP 도구 이름의 앞 세 낱말에서 처음 나오는 동사로 읽기 도구인지 판단
 * slack_read_thread, notion-calendar-list-events, getJiraIssue는 읽기, slack_add_list_comment는 쓰기
 * 동사를 모르면 쓰기로 처리
 */
export const isReadTool = (name: string): boolean => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[_-]+/)
    .slice(0, 3);
  for (const word of words) {
    if (READ_VERBS.has(word)) return true;
    if (WRITE_VERBS.has(word)) return false;
  }
  return false;
};

/** MCP 서버 이름의 도구 이름 앞부분, "claude.ai Slack" -> claude_ai_Slack */
export const serverKey = (server: string): string =>
  server.replace(/[^A-Za-z0-9_-]/g, '_');

/**
 * 하트비트 권한: 고른 서버의 읽기 도구만 허용하고 나머지 MCP 도구는 이름으로 차단
 * deny는 내 settings.json의 allow보다 우선
 */
export const readOnlyPermissions = (
  tools: readonly string[],
  sources: readonly string[],
): { allow: string[]; deny: string[] } => {
  const chosen = new Set(sources.map(serverKey));
  const allow: string[] = [];
  const deny: string[] = [];
  for (const tool of tools) {
    const [prefix, server, name] = tool.split('__');
    if (prefix !== 'mcp' || server === undefined || name === undefined)
      continue;
    if (chosen.has(server) && isReadTool(name)) allow.push(tool);
    else deny.push(tool);
  }
  return { allow, deny };
};
