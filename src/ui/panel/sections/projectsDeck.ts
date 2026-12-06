import { parseDeck, type DeckButton } from '../../../core/deck/deckButton';
import {
  deckAvailability,
  runDeckButton,
  type DeckDeps,
} from '../../../core/deck/runDeckButton';
import type { FileReader } from '../../../core/ports/FileReader';
import type { SettingsStore } from '../../../core/ports/SettingsStore';
import { parseCategories } from '../../../core/projects/project';
import { COMMANDS } from '../../commands';
import type { PanelState } from '../messages';
import type { PanelSection, PostMessage } from '../panelSection';
import type { ProjectActions } from '../projectActions';

export interface ProjectsDeckDeps {
  post: PostMessage;
  settings: SettingsStore;
  files: Pick<FileReader, 'exists'>;
  projects: ProjectActions;
  deck: DeckDeps;
  gitModeActive: () => boolean;
}

/** Git 모드 중에는 Git 모드 버튼이 코딩 배치로 돌아가는 버튼 */
const GIT_MODE_EXIT = {
  label: '돌아가기',
  hint: '코딩 배치로',
  icon: 'arrow-left',
};

/** 카테고리, 프로젝트 카드, 덱 버튼, 웹뷰에는 state 메시지 하나로 전달 */
export const createProjectsDeckSection = (deps: ProjectsDeckDeps) => {
  const readDeck = (): DeckButton[] => parseDeck(deps.settings.read('deck'));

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
        category: project.category,
        isOpen: deps.deck.workspace.isOpen(project.path),
        missing: missing[index] ?? false,
      })),
      deck: readDeck().map((button, index) => {
        const availability = deckAvailability(button, deps.deck.devices);
        const exitsGitMode =
          button.type === 'command' &&
          button.command === COMMANDS.toggleGitMode &&
          deps.gitModeActive();
        return {
          index,
          ...(exitsGitMode
            ? GIT_MODE_EXIT
            : { label: button.label, hint: button.hint, icon: button.icon }),
          disabledReason: availability.enabled
            ? undefined
            : availability.reason,
        };
      }),
    };
  };

  const refresh = async (): Promise<void> =>
    deps.post({ type: 'state', state: await buildState() });

  const section = {
    handlers: {
      addProject: () => deps.projects.add(),
      openProject: ({ id, newWindow }) => deps.projects.open(id, newWindow),
      runDeck: async ({ index }) => {
        const button = readDeck()[index];
        if (button === undefined) return;
        await runDeckButton(button, deps.deck);
      },
    },
    onReady: refresh,
    onVisibilityChange: (visible) => {
      if (visible) void refresh();
    },
  } satisfies PanelSection;

  return { ...section, refresh };
};
