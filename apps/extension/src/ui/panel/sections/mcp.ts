import { loadMcpRows, type McpDeps } from '@clutch/core/mcp/mcpList';
import type { WorkspaceGateway } from '@clutch/core/ports/WorkspaceGateway';
import type { McpCard } from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';
import { cachedList } from './cachedList';

export interface McpSectionDeps {
  post: PostMessage;
  mcp: McpDeps;
  workspace: Pick<WorkspaceGateway, 'currentFolder'>;
  onCount: (count: number) => void;
}

export const createMcpSection = (deps: McpSectionDeps) => {
  const postMcp = cachedList(
    async (): Promise<McpCard[]> => {
      const rows = await loadMcpRows(
        deps.mcp,
        deps.workspace.currentFolder()?.path,
      );
      deps.onCount(rows.length);
      return rows;
    },
    (servers) => deps.post({ type: 'mcp', servers }),
  );

  return {
    handlers: { refreshMcp: () => postMcp(true) },
    onReady: () => postMcp(false),
  } satisfies PanelSection;
};
