/** MCP 서버 이름의 도구 이름 앞부분, "claude.ai Slack" -> claude_ai_Slack */
export const serverKey = (server: string): string =>
  server.replace(/[^A-Za-z0-9_-]/g, '_');

/**
 * 고른 서버는 서버 단위로 모두 허용, 나머지 서버는 서버 단위로 차단
 * 차단한 서버의 도구 설명은 모델에 실리지 않아 토큰 절약
 */
export const serverPermissions = (
  sources: readonly string[],
  servers: readonly string[],
): { allow: string[]; deny: string[] } => {
  const rule = (server: string) => `mcp__${serverKey(server)}`;
  return {
    allow: sources.map(rule),
    deny: servers.filter((server) => !sources.includes(server)).map(rule),
  };
};
