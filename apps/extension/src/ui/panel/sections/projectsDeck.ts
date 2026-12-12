import type { DeckButton } from '@clutch/core/deck/deckButton';
import type { DeckStore, DeckStores } from '@clutch/core/deck/deckStores';
import { addDeckButton } from '@clutch/core/deck/editDeck';
import { scriptRunCommand } from '@clutch/core/deck/packageScripts';
import {
  deckAvailability,
  runDeckButton,
  type DeckContext,
  type DeckDeps,
} from '@clutch/core/deck/runDeckButton';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import { parseCategories } from '@clutch/core/projects/project';
import { COMMANDS } from '../../commands';
import type {
  DeckCard,
  DeckMenuContext,
  DeckSource,
  PanelState,
} from '@clutch/protocol';
import type { PanelSection, PostMessage } from '../panelSection';
import { moveItem } from '@clutch/core/moveItem';
import type { ProjectActions } from '../projectActions';

export interface ProjectsDeckDeps {
  post: PostMessage;
  settings: SettingsStore;
  files: Pick<FileReader, 'exists'>;
  projects: ProjectActions;
  deck: DeckDeps;
  loadContext: () => Promise<DeckContext>;
  stores: DeckStores;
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
  const { personal: personalStore, project: projectDeck } = deps.stores;
  const storeOf = (source: DeckSource): DeckStore | undefined =>
    source === 'personal' ? personalStore : projectDeck()?.store;

  const toCard =
    (source: DeckSource, context: DeckContext) =>
    (button: DeckButton, index: number): DeckCard => {
      const availability = deckAvailability(button, deps.deck.devices, context);
      const exitsGitMode =
        button.type === 'command' &&
        button.command === COMMANDS.toggleGitMode &&
        deps.gitModeActive();
      const scriptCommand =
        button.type === 'script' ? context.scripts?.[button.script] : undefined;
      return {
        source,
        index,
        ...(exitsGitMode
          ? GIT_MODE_EXIT
          : { label: button.label, hint: button.hint, icon: button.icon }),
        disabledReason: availability.enabled ? undefined : availability.reason,
        tooltip:
          button.type === 'script' && scriptCommand !== undefined
            ? `${scriptRunCommand(context.manager, button.script)} → ${scriptCommand}`
            : undefined,
      };
    };

  const buildDeck = async (): Promise<
    Pick<PanelState, 'deck' | 'folderName'>
  > => {
    const context = await deps.loadContext();
    const project = projectDeck();
    return {
      deck: [
        ...personalStore.load().map(toCard('personal', context)),
        ...(project?.store.load() ?? []).map(toCard('project', context)),
      ],
      folderName: project?.name,
    };
  };

  const buildState = async (): Promise<PanelState> => {
    const projects = deps.projects.load();
    const [missing, deck] = await Promise.all([
      Promise.all(
        projects.map(
          async (project) => !(await deps.files.exists(project.path)),
        ),
      ),
      buildDeck(),
    ]);
    return {
      categories: parseCategories(deps.settings.read('categories')),
      projects: projects.map((project, index) => ({
        id: project.id,
        name: project.name,
        category: project.category,
        isOpen: deps.deck.workspace.isOpen(project.path),
        missing: missing[index] ?? false,
      })),
      ...deck,
    };
  };

  const refresh = async (): Promise<void> =>
    deps.post({ type: 'state', state: await buildState() });

  const section = {
    handlers: {
      addProject: () => deps.projects.add(),
      openProject: ({ id, newWindow }) => deps.projects.open(id, newWindow),
      runDeck: async ({ source, index }) => {
        const button = storeOf(source)?.load()[index];
        if (button === undefined) return;
        await runDeckButton(button, deps.deck);
      },
      moveDeckButton: async ({ source, from, to }) => {
        const store = storeOf(source);
        if (store === undefined) return;
        await store.save(moveItem(store.load(), from, to));
      },
      addDeckButton: async () => {
        await addDeckButton({
          prompt: deps.deck.devices.prompt,
          personal: personalStore,
          project: projectDeck(),
          scripts: (await deps.loadContext()).scripts,
        });
      },
    },
    onReady: refresh,
    onVisibilityChange: (visible) => {
      if (visible) void refresh();
    },
  } satisfies PanelSection;

  /** 우클릭 메뉴의 덱에서 제거, 갱신은 저장소 변경 알림으로 */
  const removeButton = async (menu: DeckMenuContext): Promise<void> => {
    const store = storeOf(menu.source);
    if (store === undefined) return;
    await store.save(store.load().filter((_, index) => index !== menu.index));
  };

  return { ...section, refresh, removeButton };
};
