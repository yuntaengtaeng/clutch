import type { McpSource } from '../../core/mcp/mcpList';
import type { McpStatus } from '../../core/ports/McpStatusSource';
import type { SessionStatus } from '../../core/sessions/session';

export interface ProjectCard {
  id: string;
  name: string;
  category: string;
  isOpen: boolean;
  missing: boolean;
}

/** personal: 사용자 설정의 개인 덱, project: 열린 폴더의 프로젝트 덱 */
export type DeckSource = 'personal' | 'project';

export interface DeckCard {
  source: DeckSource;
  /** 그 덱 안의 위치 */
  index: number;
  label: string;
  hint?: string;
  icon?: string;
  disabledReason?: string;
  /** 마우스를 올리면 보이는 실제 실행 내용 */
  tooltip?: string;
}

export interface DeckSetupGroup {
  title: string;
  items: {
    key: string;
    label: string;
    hint?: string;
    icon?: string;
    selected: boolean;
  }[];
}

export interface ServerCard {
  port: number;
  pid: number;
  title: string;
  detail: string;
}

export interface SessionCard {
  terminalId: string;
  status: SessionStatus;
  title: string;
  folder: string;
}

export interface McpCard {
  name: string;
  source?: McpSource;
  status?: McpStatus;
  file?: string;
}

export interface EnvGroupCard {
  title: string;
  items: { name: string; detail?: string; file?: string }[];
  failed: boolean;
}

export interface PanelState {
  categories: string[];
  projects: ProjectCard[];
  deck: DeckCard[];
  /** 프로젝트 덱 구분선에 쓸 열린 폴더 이름 */
  folderName?: string;
  /** 있으면 덱 대신 덱 세팅하기 화면 */
  deckSetup?: DeckSetupGroup[];
}

/** 웹뷰 우클릭 메뉴 명령이 받는 인자 (data-vscode-context) */
export interface ProjectMenuContext {
  webviewSection: 'project';
  projectId: string;
  projectMissing: boolean;
  preventDefaultContextMenuItems: true;
}

export interface DeckMenuContext {
  webviewSection: 'deck';
  source: DeckSource;
  index: number;
  preventDefaultContextMenuItems: true;
}

export interface SessionMenuContext {
  webviewSection: 'session';
  terminalId: string;
  title: string;
  preventDefaultContextMenuItems: true;
}

export type ToWebview =
  | { type: 'state'; state: PanelState }
  | { type: 'servers'; servers: ServerCard[]; failed: boolean }
  | { type: 'sessions'; sessions: SessionCard[]; hooksInstalled: boolean }
  /** servers가 undefined면 읽는 중 */
  | { type: 'mcp'; servers: McpCard[] | undefined }
  /** groups가 undefined면 읽는 중 */
  | { type: 'environment'; groups: EnvGroupCard[] | undefined };

export type FromWebview =
  | { type: 'ready' }
  | { type: 'addProject' }
  | { type: 'openProject'; id: string; newWindow: boolean }
  | { type: 'runDeck'; source: DeckSource; index: number }
  | { type: 'addDeckButton' }
  | { type: 'finishDeckSetup'; keys: string[] }
  | { type: 'skipDeckSetup' }
  | { type: 'openServer'; port: number }
  | { type: 'killServer'; server: ServerCard }
  | { type: 'showTerminal'; terminalId: string }
  | { type: 'nextWaitingSession' }
  | { type: 'openFile'; path: string }
  | { type: 'refreshEnvironment' }
  | { type: 'refreshMcp' }
  | { type: 'installHooks' };
