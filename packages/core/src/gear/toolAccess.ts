/** MCP 서버 이름의 도구 이름 앞부분, "claude.ai Slack" -> claude_ai_Slack */
export const serverKey = (server: string): string =>
  server.replace(/[^A-Za-z0-9_-]/g, '_');

/** 고른 서버의 도구를 서버 단위로 모두 허용하는 권한 규칙 */
export const serverPermissions = (
  sources: readonly string[],
): { allow: string[] } => ({
  allow: sources.map((source) => `mcp__${serverKey(source)}`),
});
