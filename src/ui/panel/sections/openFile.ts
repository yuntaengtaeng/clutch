import type { WorkspaceGateway } from '../../../core/ports/WorkspaceGateway';
import type { PanelSection } from '../panelSection';

export const createOpenFileSection = (
  workspace: Pick<WorkspaceGateway, 'openFile'>,
) =>
  ({
    handlers: { openFile: ({ path }) => workspace.openFile(path) },
  }) satisfies PanelSection;
