import {
  parseDeck,
  serializeButton,
  type DeckButton,
} from '../../../core/deck/deckButton';
import { applyDeckSetup, deckSetupGroups } from '../../../core/deck/deckSetup';
import { addDeckButton, type DeckStore } from '../../../core/deck/editDeck';
import { scriptRunCommand } from '../../../core/deck/packageScripts';
import {
  deckAvailability,
  loadDeckContext,
  runDeckButton,
  type DeckContext,
  type DeckDeps,
} from '../../../core/deck/runDeckButton';
import type { FileReader } from '../../../core/ports/FileReader';
import type { ProjectDeckStore } from '../../../core/ports/ProjectDeckStore';
import type { SettingsStore } from '../../../core/ports/SettingsStore';
import { parseCategories } from '../../../core/projects/project';
import { COMMANDS } from '../../commands';
import type {
  DeckCard,
  DeckMenuContext,
  DeckSource,
  PanelState,
} from '../messages';
import type { PanelSection, PostMessage } from '../panelSection';
import type { ProjectActions } from '../projectActions';

export interface ProjectsDeckDeps {
  post: PostMessage;
  settings: SettingsStore;
  files: Pick<FileReader, 'exists'>;
  projects: ProjectActions;
  deck: DeckDeps;
  projectDecks: ProjectDeckStore;
  gitModeActive: () => boolean;
  /** 덱 세팅하기를 끝냈거나 건너뛰었는지 */
  setup: { isDone: () => boolean; markDone: () => Promise<void> };
}

/** Git 모드 중에는 Git 모드 버튼이 코딩 배치로 돌아가는 버튼 */
const GIT_MODE_EXIT = {
  label: '돌아가기',
  hint: '코딩 배치로',
  icon: 'arrow-left',
};

/** 카테고리, 프로젝트 카드, 덱 버튼, 웹뷰에는 state 메시지 하나로 전달 */
export const createProjectsDeckSection = (deps: ProjectsDeckDeps) => {
  const personalStore: DeckStore = {
    load: () => parseDeck(deps.settings.read('deck')),
    save: (buttons) =>
      deps.settings.write('deck', buttons.map(serializeButton)),
  };
  const projectDeck = (): { name: string; store: DeckStore } | undefined => {
    const folder = deps.deck.workspace.currentFolder();
    if (folder === undefined) return undefined;
    return {
      name: folder.name,
      store: {
        load: () => parseDeck(deps.projectDecks.load(folder.path)),
        save: (buttons) =>
          deps.projectDecks.save(folder.path, buttons.map(serializeButton)),
      },
    };
  };
  const storeOf = (source: DeckSource): DeckStore | undefined =>
    source === 'personal' ? personalStore : projectDeck()?.store;

  /** 명령으로 다시 연 덱 세팅하기 */
  let setupRequested = false;
  const closeSetup = async (): Promise<void> => {
    setupRequested = false;
    await deps.setup.markDone();
    await refresh();
  };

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
    Pick<PanelState, 'deck' | 'folderName' | 'deckSetup'>
  > => {
    const context = await loadDeckContext(deps.deck);
    const project = projectDeck();
    return {
      deck: [
        ...personalStore.load().map(toCard('personal', context)),
        ...(project?.store.load() ?? []).map(toCard('project', context)),
      ],
      folderName: project?.name,
      deckSetup:
        setupRequested || !deps.setup.isDone()
          ? deckSetupGroups(personalStore.load()).map((group) => ({
              title: group.title,
              items: group.items.map(({ key, button, selected }) => ({
                key,
                label: button.label,
                hint: button.hint,
                icon: button.icon,
                selected,
              })),
            }))
          : undefined,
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
      addDeckButton: async () => {
        const added = await addDeckButton({
          prompt: deps.deck.devices.prompt,
          personal: personalStore,
          project: projectDeck(),
          scripts: (await loadDeckContext(deps.deck)).scripts,
        });
        if (added) await refresh();
      },
      finishDeckSetup: async ({ keys }) => {
        await personalStore.save(applyDeckSetup(personalStore.load(), keys));
        await closeSetup();
      },
      skipDeckSetup: closeSetup,
    },
    onReady: refresh,
    onVisibilityChange: (visible) => {
      if (visible) void refresh();
    },
  } satisfies PanelSection;

  /** 우클릭 메뉴의 덱에서 제거 */
  const removeButton = async (menu: DeckMenuContext): Promise<void> => {
    const store = storeOf(menu.source);
    if (store === undefined) return;
    await store.save(store.load().filter((_, index) => index !== menu.index));
    await refresh();
  };

  const openSetup = async (): Promise<void> => {
    setupRequested = true;
    await refresh();
  };

  return { ...section, refresh, removeButton, openSetup };
};
