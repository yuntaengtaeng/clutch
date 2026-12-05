export type McpStatus = 'connected' | 'needsAuth' | 'failed';

/** Claude Code가 실제로 불러오는 MCP 서버와 연결 상태 (claude.ai 커넥터, 플러그인 포함) */
export interface McpStatusSource {
  list: (
    cwd: string | undefined,
  ) => Promise<{ name: string; status: McpStatus }[]>;
}
