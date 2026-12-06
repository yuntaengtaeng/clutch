import type { WorkspaceGateway } from '../../../core/ports/WorkspaceGateway';
import type { PanelSection } from '../panelSection';

/** MCP, 환경 목록의 파일 행을 눌렀을 때 */
export const createOpenFileSection = (
  workspace: Pick<WorkspaceGateway, 'openFile'>,
) =>
  ({
    handlers: { openFile: ({ path }) => workspace.openFile(path) },
  }) satisfies PanelSection;
