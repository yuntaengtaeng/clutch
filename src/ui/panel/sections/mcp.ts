import { loadMcpRows, type McpDeps } from '../../../core/mcp/mcpList';
import type { WorkspaceGateway } from '../../../core/ports/WorkspaceGateway';
import type { McpCard } from '../messages';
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
      return rows.map(({ name, source, file, status }) => ({
        name,
        source,
        status,
        file,
      }));
    },
    (servers) => deps.post({ type: 'mcp', servers }),
  );

  return {
    handlers: { refreshMcp: () => postMcp(true) },
    onReady: () => postMcp(false),
  } satisfies PanelSection;
};
