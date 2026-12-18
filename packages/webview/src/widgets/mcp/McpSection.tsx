import type { McpSource } from '@clutch/core/mcp/mcpList';
import type { McpCard } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { MCP_STATUS_LABELS, sourceLabel } from '../../entities/mcp/mcp';
import { FoldGroup } from '../../features/fold-group/FoldGroup';
import { openFile } from '../../shared/api/host';
import { FileRow } from '../../shared/ui/FileRow';
import { Skeleton } from '../../shared/ui/Skeleton';
import { StatusPill } from '../../shared/ui/StatusPill';
import { ellipsis, emptyText, list } from '../../shared/ui/styles';

const McpRow = ({ server }: { server: McpCard }) => (
  <FileRow file={server.file} onOpen={openFile}>
    <span className={css(ellipsis, { flex: '1', fontWeight: 'semibold' })}>
      {server.name}
    </span>
    {server.status !== undefined && (
      <StatusPill
        tone={server.status === 'connected' ? 'plain' : 'alert'}
        // mcp-상태는 smoke 선택자
        className={`mcp-${server.status}`}
      >
        {MCP_STATUS_LABELS[server.status]}
      </StatusPill>
    )}
  </FileRow>
);

/** 출처별 그룹, 제목에 연결된 수와 전체 수, 연결되지 않은 서버가 있는 그룹은 펼친 상태로 시작 */
const McpGroups = ({ servers }: { servers: McpCard[] }) => {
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
    const label = sourceLabel(source);
    return (
      <FoldGroup
        key={label}
        foldKey={`mcp:${label}`}
        summary={`${label} ${counts}`}
        defaultOpen={hasProblem}
      >
        {items.map((server) => (
          <McpRow key={server.name} server={server} />
        ))}
      </FoldGroup>
    );
  });
};

const countOf = (servers: McpCard[], status: McpCard['status']): number =>
  servers.filter((server) => server.status === status).length;

const summaryOf = (servers: McpCard[] | undefined): string => {
  if (servers === undefined) return '읽는 중';
  if (servers.length === 0) return '없음';
  const hasStatus = servers.some((server) => server.status !== undefined);
  return hasStatus
    ? `${countOf(servers, 'connected')} 연결`
    : `${servers.length}개`;
};

/** 접힌 한 줄에 연결 수, 인증 필요와 연결 실패는 접혀 있어도 알약으로, 펼치면 출처별 그룹 */
export const McpFold = ({ servers }: { servers: McpCard[] | undefined }) => {
  const problems = (['needsAuth', 'failed'] as const)
    .map((status) => ({ status, count: countOf(servers ?? [], status) }))
    .filter(({ count }) => count > 0);
  return (
    <FoldGroup
      foldKey="mcp"
      summary={
        <>
          MCP{' '}
          <span className={css({ color: 'fg.muted' })}>
            {summaryOf(servers)}
          </span>
          {problems.map(({ status, count }) => (
            <StatusPill
              key={status}
              tone="alert"
              className={cx(`mcp-${status}`, css({ ml: '2' }))}
            >
              {MCP_STATUS_LABELS[status]} {count}
            </StatusPill>
          ))}
        </>
      }
    >
      {servers === undefined ? (
        <Skeleton rows={2} />
      ) : servers.length === 0 ? (
        <p className={emptyText}>활성화된 MCP 서버 없음</p>
      ) : (
        <div className={list}>
          <McpGroups servers={servers} />
        </div>
      )}
    </FoldGroup>
  );
};
