import type { McpSource } from '@clutch/core/mcp/mcpList';
import type { McpStatus } from '@clutch/core/ports/McpStatusSource';
import type { SessionStatus } from '@clutch/core/sessions/session';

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
  /** 입력 대기 중 사용자가 그 터미널을 아직 안 본 상태 여부, 배너 대상 */
  needsAnswer: boolean;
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
  | { type: 'openServer'; port: number }
  | { type: 'killServer'; server: ServerCard }
  | { type: 'showTerminal'; terminalId: string }
  | { type: 'nextWaitingSession' }
  | { type: 'openFile'; path: string }
  | { type: 'refreshEnvironment' }
  | { type: 'refreshMcp' }
  | { type: 'installHooks' };

/** 덱 세팅하기 페이지(에디터 탭)의 토글 카드 */
export interface SetupCard {
  key: string;
  label: string;
  hint?: string;
  icon?: string;
  /** 지금 덱에 있음, 바뀐 개수 비교 기준 */
  inDeck: boolean;
  /** 처음 골라진 상태 */
  selected: boolean;
}

export interface SetupState {
  /** 처음 설치 후 자동으로 연 경우 */
  firstRun: boolean;
  personal: { title: string; items: SetupCard[] }[];
  /** 고를 스크립트가 없으면 이유 안내 */
  project: { folderName: string; scripts: SetupCard[] } | { notice: string };
}

export type ToSetup = { type: 'setupState'; state: SetupState };

export type FromSetup =
  | { type: 'setupReady' }
  | { type: 'saveDeck'; personal: string[]; project: string[] }
  | { type: 'closeSetup' };
