import { openClaude } from '@clutch/core/deck/openClaude';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { TerminalGateway } from '@clutch/core/ports/TerminalGateway';
import type { TerminalShell } from '@clutch/core/ports/TerminalShell';
import type { WorkspaceGateway } from '@clutch/core/ports/WorkspaceGateway';
import { parseCategories } from '@clutch/core/projects/project';
import type { PanelState } from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';
import type { ProjectActions } from '../projectActions';

export interface ProjectsDeckDeps {
  post: PostMessage;
  settings: SettingsStore;
  files: Pick<FileReader, 'exists'>;
  projects: ProjectActions;
  workspace: WorkspaceGateway;
  terminals: Pick<TerminalGateway, 'open'>;
  shell: TerminalShell;
  gitMode: { isActive: () => boolean; toggle: () => Promise<void> };
}

/** 카테고리, 프로젝트 카드, 덱 상태, 웹뷰에는 state 메시지 하나로 전달 */
export const createProjectsDeckSection = (deps: ProjectsDeckDeps) => {
  const buildState = async (): Promise<PanelState> => {
    const projects = deps.projects.load();
    const missing = await Promise.all(
      projects.map(async (project) => !(await deps.files.exists(project.path))),
    );
    return {
      categories: parseCategories(deps.settings.read('categories')),
      projects: projects.map((project, index) => ({
        id: project.id,
        name: project.name,
        path: project.path,
        category: project.category,
        isOpen: deps.workspace.isOpen(project.path),
        missing: missing[index] ?? false,
      })),
      gitMode: deps.gitMode.isActive(),
    };
  };

  const refresh = async (): Promise<void> =>
    deps.post({ type: 'state', state: await buildState() });

  const section = {
    handlers: {
      addProject: () => deps.projects.add(),
      openProject: ({ id, newWindow }) => deps.projects.open(id, newWindow),
      runDeck: ({ button }) =>
        button === 'claude' ? openClaude(deps) : deps.gitMode.toggle(),
    },
    onReady: refresh,
    onVisibilityChange: (visible) => {
      if (visible) void refresh();
    },
  } satisfies PanelSection;

  return { ...section, refresh };
};
