import type { McpSource } from '../../../core/mcp/mcpList';
import type { McpStatus } from '../../../core/ports/McpStatusSource';
import type { McpCard } from '../../panel/messages';
import { el, fileRow, foldGroup, refreshableSection, skeleton } from '../dom';
import { vscode } from '../vscodeApi';

const MCP_SOURCE_LABELS: Record<McpSource, string> = {
  user: '유저',
  local: '로컬',
  project: '프로젝트',
  connector: '커넥터',
  plugin: '플러그인',
};

const MCP_STATUS_LABELS: Record<McpStatus, string> = {
  connected: '연결됨',
  needsAuth: '인증 필요',
  failed: '연결 실패',
};

const sourceLabel = (source: McpSource | undefined): string =>
  source === undefined ? '기타' : MCP_SOURCE_LABELS[source];

const renderMcpRow = (server: McpCard): HTMLElement =>
  fileRow(
    server.file,
    el('span', 'list-title', server.name),
    server.status === undefined
      ? ''
      : el(
          'span',
          `status mcp-${server.status}`,
          MCP_STATUS_LABELS[server.status],
        ),
  );

/** 출처별 그룹, 제목에 연결된 수와 전체 수, 연결되지 않은 서버가 있는 그룹은 펼친 상태로 시작 */
const groupMcp = (servers: McpCard[]): HTMLElement[] => {
  const groups = new Map<McpSource | undefined, McpCard[]>();
  for (const server of servers) {
    const group = groups.get(server.source);
    if (group === undefined) groups.set(server.source, [server]);
    else group.push(server);
  }
  return [...groups].map(([source, items]) => {
    const connected = items.filter((item) => item.status === 'connected');
    const counts = items.some((item) => item.status !== undefined)
      ? `${connected.length}/${items.length}`
      : String(items.length);
    const hasProblem = items.some(
      (item) => item.status !== undefined && item.status !== 'connected',
    );
    return foldGroup(
      `mcp:${sourceLabel(source)}`,
      `${sourceLabel(source)} ${counts}`,
      items.map(renderMcpRow),
      hasProblem,
    );
  });
};

export const renderMcp = (servers: McpCard[] | undefined): HTMLElement => {
  const body =
    servers === undefined
      ? skeleton(4)
      : servers.length === 0
        ? el('p', 'empty', '활성화된 MCP 서버 없음')
        : el('div', 'list', ...groupMcp(servers));
  return refreshableSection(
    'MCP',
    () => vscode.postMessage({ type: 'refreshMcp' }),
    body,
  );
};
