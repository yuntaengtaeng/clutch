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

export interface DeckCard {
  index: number;
  label: string;
  hint?: string;
  icon?: string;
  disabledReason?: string;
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
}

/** 웹뷰 우클릭 메뉴 명령이 받는 인자 (data-vscode-context) */
export interface ProjectMenuContext {
  webviewSection: 'project';
  projectId: string;
  projectMissing: boolean;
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
  | { type: 'runDeck'; index: number }
  | { type: 'openServer'; port: number }
  | { type: 'killServer'; server: ServerCard }
  | { type: 'showTerminal'; terminalId: string }
  | { type: 'nextWaitingSession' }
  | { type: 'openFile'; path: string }
  | { type: 'refreshEnvironment' }
  | { type: 'refreshMcp' }
  | { type: 'installHooks' };
