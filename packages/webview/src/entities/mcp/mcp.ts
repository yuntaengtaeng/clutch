import type { McpSource } from '@clutch/core/mcp/mcpList';
import type { McpStatus } from '@clutch/core/ports/McpStatusSource';

const MCP_SOURCE_LABELS: Record<McpSource, string> = {
  user: '유저',
  local: '로컬',
  project: '프로젝트',
  connector: '커넥터',
  plugin: '플러그인',
};

export const MCP_STATUS_LABELS: Record<McpStatus, string> = {
  connected: '연결됨',
  needsAuth: '인증 필요',
  failed: '연결 실패',
};

export const sourceLabel = (source: McpSource | undefined): string =>
  source === undefined ? '기타' : MCP_SOURCE_LABELS[source];
