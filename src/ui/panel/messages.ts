export interface ProjectCard {
  id: string;
  name: string;
  category: string;
  isOpen: boolean;
  missing: boolean;
}

export interface DeckCard {
  index: number;
  label: string;
  hint?: string;
  icon?: string;
  disabledReason?: string;
}

export interface PanelState {
  categories: string[];
  projects: ProjectCard[];
  deck: DeckCard[];
}

/** 웹뷰 우클릭 메뉴 명령이 받는 인자 (data-vscode-context) */
export interface ProjectMenuContext {
  webviewSection: 'project';
  projectId: string;
  projectMissing: boolean;
  preventDefaultContextMenuItems: true;
}

export type ToWebview = { type: 'state'; state: PanelState };

export type FromWebview =
  | { type: 'ready' }
  | { type: 'addProject' }
  | { type: 'openProject'; id: string; newWindow: boolean }
  | { type: 'runDeck'; index: number };
