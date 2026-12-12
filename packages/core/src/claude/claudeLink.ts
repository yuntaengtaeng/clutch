import { isRecord } from '../isRecord';

/** ~/.claude.json mcpServers의 시프트 도구 서버 이름, 도구 이름은 mcp__clutch__shift_plan 형식 */
export const MCP_SERVER_NAME = 'clutch';

/** 서버 하나의 모든 도구 권한 규칙, 도구 이름 앞부분은 "claude.ai Slack" -> claude_ai_Slack */
export const mcpRule = (server: string): string =>
  `mcp__${server.replace(/[^A-Za-z0-9_-]/g, '_')}`;

/** 시프트 도구를 묻지 않고 허용하는 권한 규칙 */
export const ALLOW_RULE = mcpRule(MCP_SERVER_NAME);

export const MCP_SCRIPT_NAME = 'clutch-mcp.js';

/** ~/.claude.json 내용에 사용자 범위 시프트 도구 서버가 있는지 */
export const hasClutchMcp = (claudeJson: unknown): boolean =>
  isRecord(claudeJson) &&
  isRecord(claudeJson.mcpServers) &&
  MCP_SERVER_NAME in claudeJson.mcpServers;

const allowList = (settings: unknown): unknown[] =>
  isRecord(settings) &&
  isRecord(settings.permissions) &&
  Array.isArray(settings.permissions.allow)
    ? settings.permissions.allow
    : [];

export const hasAllowRule = (settings: unknown): boolean =>
  allowList(settings).includes(ALLOW_RULE);

/** permissions.allow에 규칙 하나만 넣거나 빼고 다른 설정은 그대로 */
export const withAllowRule = (
  settings: unknown,
  on: boolean,
): Record<string, unknown> => {
  const base = isRecord(settings) ? settings : {};
  const permissions = isRecord(base.permissions) ? base.permissions : {};
  const others = allowList(base).filter((rule) => rule !== ALLOW_RULE);
  const allow = on ? [...others, ALLOW_RULE] : others;
  const nextPermissions: Record<string, unknown> = { ...permissions, allow };
  if (allow.length === 0) delete nextPermissions.allow;
  const rest = { ...base };
  delete rest.permissions;
  return Object.keys(nextPermissions).length === 0
    ? rest
    : { ...rest, permissions: nextPermissions };
};
