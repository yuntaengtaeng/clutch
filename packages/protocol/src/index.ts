import type { GearLocation } from '@clutch/core/gear/chatReply';
import type { GearMood } from '@clutch/core/gear/mood';
import type { GearRecord } from '@clutch/core/gear/records';
import type { GearJob, GearModel } from '@clutch/core/gear/runner';
import type { McpSource } from '@clutch/core/mcp/mcpList';
import type { ChatEntry } from '@clutch/core/ports/GearStore';
import type { PanelSectionKey } from '@clutch/core/panel/panelLayout';
import type { McpStatus } from '@clutch/core/ports/McpStatusSource';
import type { SessionStatus } from '@clutch/core/sessions/session';
import type { LineStat } from '@clutch/core/git/diffStat';
import type { FilePatch } from '@clutch/core/git/patch';
import type { ShiftSnapshot } from '@clutch/core/ports/ShiftSource';
import type { DecisionRecord } from '@clutch/core/reverse/decisions';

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
  sessionId: string;
  terminalId: string;
  status: SessionStatus;
  title: string;
  /** 저장소 이름, worktree면 원래 저장소, 저장소가 아니면 폴더 이름 */
  project: string;
  branch?: string;
  /** 입력 대기 중 사용자가 그 터미널을 아직 안 본 상태 여부, 배너 대상 */
  needsAnswer: boolean;
  /** 올라온 시프트 항목이 있으면 카드에 점, 누르면 시프트 탭 */
  hasShift: boolean;
}

/** 다른 창에서 실행 중인 세션, 터미널 제목을 알 수 없어 프로젝트와 브랜치만 */
export interface OtherSessionCard {
  sessionId: string;
  status: SessionStatus;
  project: string;
  branch?: string;
  /** 저장소 폴더, worktree면 원래 저장소. 이 폴더를 연 창으로 이동 */
  root: string;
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

/** 패널 안 설정 화면에서 고치는 값 */
export interface PanelSettings {
  order: PanelSectionKey[];
  hidden: PanelSectionKey[];
  /** 입력 대기로 바뀐 세션 알림 */
  notifyWaiting: boolean;
  /** 결정 기록이 있는 곳 위 R 리버스 CodeLens */
  reverseCodeLens: boolean;
  /** 끄면 기억을 쓰는 도움(관련 결정, 리버스 요약, 대화)도 중지 */
  gearEnabled: boolean;
  /** 관련 결정이 있으면 바로 계획 검토, 끄면 버튼으로만 */
  gearAutoCompare: boolean;
  gearModels: Record<GearJob, GearModel>;
  /** 하트비트 시각(시), 로컬 시간 */
  heartbeatHours: number[];
  /** 하트비트가 읽는 유저 MCP 서버와 claude.ai 커넥터(claude.ai 붙인 이름), 비어 있으면 하트비트 중지 */
  heartbeatSources: string[];
}

/** 패널의 기어 한 줄과 대화 시트 */
export interface GearCard {
  enabled: boolean;
  mood: GearMood;
  moodLabel: string;
  /** 기어 줄의 한 문장 */
  line: string;
  /** 열린 알림 수 */
  openCount: number;
  busy: boolean;
  /** 알림, 일. 열린 것 먼저 */
  records: GearRecord[];
  memory: string[];
  chat: ChatEntry[];
  /** 마지막으로 입력이 바뀐 file 에디터의 위치, 에디터가 없으면 undefined */
  location?: GearLocation;
  /** 지식 탭의 결정 기록, 새것부터 */
  decisions: DecisionRecord[];
  /** 모델별 오늘 실행 수와 토큰, 예: Haiku 4번, 약 12k */
  usageToday: string;
}

/** Claude 설정에 Clutch가 넣은 것 */
export interface ClaudeLinkState {
  /** ~/.claude/settings.json hooks, 세션 상태와 계획 읽기 */
  hooks: boolean;
  /** 사용자 범위 MCP 서버, 시프트 도구 */
  mcp: boolean;
  /** 시프트 도구를 묻지 않는 권한 규칙 */
  allowTools: boolean;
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
  | {
      type: 'sessions';
      sessions: SessionCard[];
      others: OtherSessionCard[];
      hooksInstalled: boolean;
    }
  /** servers가 undefined면 읽는 중 */
  | { type: 'mcp'; servers: McpCard[] | undefined }
  /** groups가 undefined면 읽는 중 */
  | { type: 'environment'; groups: EnvGroupCard[] | undefined }
  | { type: 'settings'; settings: PanelSettings }
  | { type: 'claudeLink'; link: ClaudeLinkState }
  | { type: 'gear'; gear: GearCard }
  /** 기어 시트를 대화 화면으로 열고 입력창에 포커스, 첨부 칩은 켠 상태 */
  | { type: 'gearOpenChat' };

export type FromWebview =
  | { type: 'ready' }
  | { type: 'addProject' }
  | { type: 'openProject'; id: string; newWindow: boolean }
  | { type: 'runDeck'; source: DeckSource; index: number }
  | { type: 'addDeckButton' }
  /** 같은 덱 안에서 from 자리 버튼을 to 자리로 */
  | { type: 'moveDeckButton'; source: DeckSource; from: number; to: number }
  | { type: 'openServer'; port: number }
  | { type: 'killServer'; server: ServerCard }
  | { type: 'showTerminal'; terminalId: string }
  /** 다른 창의 세션, 그 폴더가 열린 창으로 이동 */
  | { type: 'openSessionFolder'; root: string }
  | { type: 'nextWaitingSession' }
  /** tab이 있으면 그 탭으로, 없으면 가장 높은 단 */
  | { type: 'openShift'; sessionId: string; tab?: ShiftTabKey }
  | { type: 'openFile'; path: string }
  | { type: 'refreshEnvironment' }
  | { type: 'refreshMcp' }
  | { type: 'installHooks' }
  | { type: 'updateSettings'; settings: PanelSettings }
  | { type: 'setClaudeLink'; part: keyof ClaudeLinkState; on: boolean }
  | { type: 'resetClaudeLink' }
  /** location은 첨부 칩이 켜져 있을 때만 */
  | { type: 'gearSend'; text: string; location?: GearLocation }
  /** 기어 제안 카드의 기록, at은 제안 말의 at */
  | { type: 'gearAcceptProposal'; at: number }
  | { type: 'gearDeclineProposal'; at: number }
  /** 맡길 일, 기어가 worktree 이름과 첫 입력을 추천해 일 기록으로 */
  | { type: 'gearDispatch'; text: string }
  /** 알림이 가리키는 세션의 시프트 탭이나 터미널로 */
  | { type: 'gearOpenRecord'; id: string }
  | { type: 'gearCloseRecord'; id: string }
  /** 대화의 리버스 활동 줄, 그 줄로 리버스 다시 열기 (line은 0부터) */
  | { type: 'openReverse'; uri: string; line: number; symbol?: string }
  /** 시트를 열어 본 뒤 닫음, 어떤 알림을 닫을지는 확장이 결정 */
  | { type: 'gearSeen' }
  | { type: 'gearAddMemory'; text: string }
  | { type: 'gearRemoveMemory'; index: number };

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

/** 세션별 시프트 탭, 올라온 그대로 보여 주는 읽기 전용 화면 */
export interface ShiftState extends Omit<ShiftSnapshot, 'cwd'> {
  title: string;
  project?: string;
  branch?: string;
  /** 이 창 터미널에 연결된 세션이면 이동 버튼 */
  canFocus: boolean;
  /** 기본 브랜치와 갈라진 곳부터 지금까지, 저장소가 아니면 undefined */
  progress?: { domain: LineStat; tests: LineStat };
  /** 꺼져 있으면 관련 결정과 의견 제외 */
  gearEnabled: boolean;
}

/** 변경 탭, 기본 브랜치와 갈라진 곳부터 지금 작업 트리까지 */
export interface ShiftChanges {
  files: FilePatch[];
  untracked: string[];
}

export type ShiftTabKey = 'plan' | 'progress' | 'review' | 'report' | 'changes';

export type ToShift =
  | { type: 'shiftState'; state: ShiftState }
  /** 이미 열린 탭이나 새로 연 탭에서 고를 탭 */
  | { type: 'shiftShowTab'; tab: ShiftTabKey }
  /** changes가 undefined면 저장소가 아니거나 git 읽기 실패 */
  | { type: 'shiftChanges'; changes: ShiftChanges | undefined };

export type FromShift =
  | { type: 'shiftReady' }
  | { type: 'focusSession' }
  /** 관련 결정과 이 판 검토, 바로 검토를 끈 경우의 버튼 */
  | { type: 'compareDecisions'; version: number }
  /** 변경 탭을 열 때 한 번, 다시 누르면 새로 읽기 */
  | { type: 'loadChanges' }
  /** 상대 경로는 세션 폴더 기준, line은 1부터 */
  | { type: 'openFile'; path: string; line?: number };
