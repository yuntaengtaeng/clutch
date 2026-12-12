import type { ProjectDeckStore } from '../ports/ProjectDeckStore';
import type { SettingsStore } from '../ports/SettingsStore';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';
import { parseDeck, serializeButton, type DeckButton } from './deckButton';

export interface DeckStore {
  load: () => DeckButton[];
  save: (buttons: DeckButton[]) => Promise<void>;
}

export interface ProjectDeck {
  name: string;
  store: DeckStore;
}

/** 개인 덱은 사용자 설정, 프로젝트 덱은 열린 폴더 경로별 저장소 */
export const createDeckStores = (deps: {
  settings: SettingsStore;
  projectDecks: ProjectDeckStore;
  workspace: Pick<WorkspaceGateway, 'currentFolder'>;
}) => {
  const personal: DeckStore = {
    load: () => parseDeck(deps.settings.read('deck')),
    save: (buttons) =>
      deps.settings.write('deck', buttons.map(serializeButton)),
  };
  /** 폴더를 열지 않았으면 undefined */
  const project = (): ProjectDeck | undefined => {
    const folder = deps.workspace.currentFolder();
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
  return { personal, project };
};

export type DeckStores = ReturnType<typeof createDeckStores>;
