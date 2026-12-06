import { ALL_CATEGORY, filterByCategory } from '../../core/projects/project';
import type { McpSource } from '../../core/mcp/mcpList';
import type { McpStatus } from '../../core/ports/McpStatusSource';
import type {
  DeckCard,
  EnvGroupCard,
  FromWebview,
  McpCard,
  PanelState,
  ProjectCard,
  ProjectMenuContext,
  ServerCard,
  SessionCard,
  SessionMenuContext,
  ToWebview,
} from '../panel/messages';

interface WebviewState {
  category: string;
}

declare const acquireVsCodeApi: () => {
  postMessage: (message: FromWebview) => void;
  getState: () => WebviewState | undefined;
  setState: (state: WebviewState) => void;
};

const vscode = acquireVsCodeApi();
const bannerArea = document.createElement('div');
const projectArea = document.createElement('div');
const sessionArea = document.createElement('div');
const deckArea = document.createElement('div');
const serverArea = document.createElement('div');
const mcpArea = document.createElement('div');
const envArea = document.createElement('div');
document
  .getElementById('root')
  ?.append(
    bannerArea,
    projectArea,
    sessionArea,
    deckArea,
    serverArea,
    mcpArea,
    envArea,
  );
let panelState: PanelState | undefined;
let category = vscode.getState()?.category ?? ALL_CATEGORY;

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
};

/** 수 초 걸리는 목록을 읽는 동안 자리 표시 */
const skeleton = (rows: number): HTMLElement =>
  el(
    'div',
    'list',
    ...Array.from({ length: rows }, () => el('div', 'skeleton-row')),
  );

const section = (title: string, ...children: Node[]): HTMLElement =>
  el('section', 'section', el('h2', 'section-title', title), ...children);

/** 제목 오른쪽에 새로고침 아이콘이 있는 섹션 */
const refreshableSection = (
  title: string,
  onRefresh: () => void,
  ...children: Node[]
): HTMLElement => {
  const refresh = el('button', 'icon-button codicon codicon-refresh');
  refresh.title = '새로고침';
  refresh.addEventListener('click', onRefresh);
  return el(
    'section',
    'section',
    el('div', 'section-header', el('h2', 'section-title', title), refresh),
    ...children,
  );
};

const renderChips = (categories: string[]): HTMLElement =>
  el(
    'div',
    'chips',
    ...[...categories, ALL_CATEGORY].map((name) => {
      const chip = el(
        'button',
        name === category ? 'chip selected' : 'chip',
        name,
      );
      chip.addEventListener('click', () => {
        category = name;
        vscode.setState({ category });
        render();
      });
      return chip;
    }),
  );

const renderProjectCard = (project: ProjectCard): HTMLElement => {
  const classes = [
    'card',
    project.isOpen && 'open',
    project.missing && 'missing',
  ];
  const card = el(
    'button',
    classes.filter(Boolean).join(' '),
    el('span', 'card-name', project.name),
    el('span', 'card-sub', project.missing ? '폴더 없음' : project.category),
  );
  card.title = '클릭: 열린 창으로 이동, 없으면 새 창. Ctrl/Cmd+클릭: 현재 창';
  const menu: ProjectMenuContext = {
    webviewSection: 'project',
    projectId: project.id,
    projectMissing: project.missing,
    preventDefaultContextMenuItems: true,
  };
  card.dataset.vscodeContext = JSON.stringify(menu);
  card.addEventListener('click', (event) => {
    vscode.postMessage({
      type: 'openProject',
      id: project.id,
      newWindow: !(event.ctrlKey || event.metaKey),
    });
  });
  return card;
};

const renderProjects = (state: PanelState): HTMLElement => {
  const visible = filterByCategory(state.projects, category);
  const add = el('button', 'card add', '+ 프로젝트 추가');
  add.addEventListener('click', () =>
    vscode.postMessage({ type: 'addProject' }),
  );
  return section(
    '프로젝트',
    renderChips(state.categories),
    el('div', 'cards', ...visible.map(renderProjectCard), add),
  );
};

const renderDeckButton = (button: DeckCard): HTMLElement => {
  const node = el(
    'button',
    'deck-button',
    el(
      'span',
      button.icon === undefined
        ? 'deck-icon'
        : `deck-icon codicon codicon-${button.icon}`,
    ),
    el('span', 'deck-label', button.label),
    el('span', 'deck-hint', button.hint ?? ''),
  );
  if (button.disabledReason !== undefined) {
    node.disabled = true;
    node.title = button.disabledReason;
  }
  node.addEventListener('click', () =>
    vscode.postMessage({ type: 'runDeck', index: button.index }),
  );
  return node;
};

const renderDeck = (state: PanelState): HTMLElement =>
  section('덱', el('div', 'deck', ...state.deck.map(renderDeckButton)));

/** 파일이 있으면 누르면 여는 행, 없으면 표시만 */
const fileRow = (
  file: string | undefined,
  ...children: (Node | string)[]
): HTMLElement => {
  if (file === undefined) return el('div', 'list-row', ...children);
  const row = el('button', 'list-row', ...children);
  row.title = file;
  row.addEventListener('click', () =>
    vscode.postMessage({ type: 'openFile', path: file }),
  );
  return row;
};

/** 제목만 보이는 접힌 그룹 */
const foldGroup = (summary: string, rows: HTMLElement[]): HTMLElement =>
  el(
    'details',
    'env-group',
    el('summary', 'env-summary', summary),
    el('div', 'list', ...rows),
  );

const MCP_SOURCE_LABELS: Record<McpSource, string> = {
  user: '유저',
  local: '로컬',
  project: '프로젝트',
  connector: '커넥터',
  plugin: '플러그인',
};

const MCP_STATUS_LABELS: Record<McpStatus, string> = {
  connected: '연결됨',
  needsAuth: '인증 필요',
  failed: '연결 실패',
};

const sourceLabel = (source: McpSource | undefined): string =>
  source === undefined ? '기타' : MCP_SOURCE_LABELS[source];

const renderMcpRow = (server: McpCard): HTMLElement =>
  fileRow(
    server.file,
    el('span', 'list-title', server.name),
    el('span', 'list-detail', sourceLabel(server.source)),
    server.status === undefined
      ? ''
      : el(
          'span',
          `status mcp-${server.status}`,
          MCP_STATUS_LABELS[server.status],
        ),
  );

/** 출처별 접힌 그룹, 제목에 연결된 수와 전체 수 */
const groupMcp = (servers: McpCard[]): HTMLElement[] => {
  const groups = new Map<McpSource | undefined, McpCard[]>();
  for (const server of servers) {
    groups.set(server.source, [...(groups.get(server.source) ?? []), server]);
  }
  return [...groups].map(([source, items]) => {
    const connected = items.filter((item) => item.status === 'connected');
    const counts = items.some((item) => item.status !== undefined)
      ? `${connected.length}/${items.length}`
      : String(items.length);
    return foldGroup(
      `${sourceLabel(source)} ${counts}`,
      items.map(renderMcpRow),
    );
  });
};

const renderMcp = (servers: McpCard[] | undefined): void => {
  const body =
    servers === undefined
      ? skeleton(4)
      : servers.length === 0
        ? el('p', 'empty', '활성화된 MCP 서버 없음')
        : el('div', 'list', ...groupMcp(servers));
  mcpArea.replaceChildren(
    refreshableSection(
      'MCP',
      () => vscode.postMessage({ type: 'refreshMcp' }),
      body,
    ),
  );
};

const render = (): void => {
  if (panelState === undefined) return;
  const known = [...panelState.categories, ALL_CATEGORY];
  if (!known.includes(category)) category = ALL_CATEGORY;
  projectArea.replaceChildren(renderProjects(panelState));
  deckArea.replaceChildren(renderDeck(panelState));
};

const actionButton = (label: string, onClick: () => void): HTMLElement => {
  const button = el('button', 'row-action', label);
  button.addEventListener('click', onClick);
  return button;
};

const renderServerRow = (server: ServerCard): HTMLElement =>
  el(
    'div',
    'server-row',
    el('span', 'server-port', String(server.port)),
    el(
      'span',
      'server-info',
      el('span', 'server-title', server.title),
      el('span', 'server-detail', server.detail),
    ),
    actionButton('열기', () =>
      vscode.postMessage({ type: 'openServer', port: server.port }),
    ),
    actionButton('종료', () =>
      vscode.postMessage({ type: 'killServer', server }),
    ),
  );

const STATUS_LABELS: Record<SessionCard['status'], string> = {
  waiting: '입력 대기',
  working: '작업 중',
  done: '완료',
};

const renderSessionRow = (session: SessionCard): HTMLElement => {
  const row = el(
    'button',
    'session-row',
    el(
      'span',
      `status status-${session.status}`,
      STATUS_LABELS[session.status],
    ),
    el(
      'span',
      'session-info',
      el('span', 'session-title', session.title),
      el('span', 'session-folder', session.folder),
    ),
  );
  const menu: SessionMenuContext = {
    webviewSection: 'session',
    terminalId: session.terminalId,
    title: session.title,
    preventDefaultContextMenuItems: true,
  };
  row.dataset.vscodeContext = JSON.stringify(menu);
  row.addEventListener('click', () =>
    vscode.postMessage({
      type: 'showTerminal',
      terminalId: session.terminalId,
    }),
  );
  return row;
};

const renderBanner = (waiting: SessionCard[]): void => {
  const first = waiting[0];
  if (first === undefined) {
    bannerArea.replaceChildren();
    return;
  }
  const text =
    waiting.length === 1
      ? `${first.title} 답변 필요`
      : `답변 필요 ${waiting.length}건`;
  const banner = el(
    'button',
    'banner',
    el('span', 'banner-text', text),
    el('span', 'banner-action', '이동'),
  );
  banner.addEventListener('click', () =>
    vscode.postMessage({ type: 'nextWaitingSession' }),
  );
  bannerArea.replaceChildren(banner);
};

const renderHookGuide = (): HTMLElement =>
  section(
    '세션',
    el(
      'p',
      'empty',
      'claude 세션의 작업 중, 입력 대기 상태를 보려면 Claude hooks 설치가 필요함 (~/.claude/settings.json에 Clutch 항목 추가, 기존 hooks 유지)',
    ),
    actionButton('hooks 설치', () =>
      vscode.postMessage({ type: 'installHooks' }),
    ),
  );

const renderSessions = (
  sessions: SessionCard[],
  hooksInstalled: boolean,
): void => {
  renderBanner(sessions.filter((session) => session.status === 'waiting'));
  if (!hooksInstalled) {
    sessionArea.replaceChildren(renderHookGuide());
    return;
  }
  sessionArea.replaceChildren(
    sessions.length === 0
      ? ''
      : section(
          '세션',
          el('div', 'session-list', ...sessions.map(renderSessionRow)),
        ),
  );
};

const renderServers = (servers: ServerCard[], failed: boolean): void => {
  const empty = failed ? '포트 목록을 읽지 못함' : '실행 중인 개발 서버 없음';
  serverArea.replaceChildren(
    section(
      '서버',
      servers.length === 0
        ? el('p', 'empty', empty)
        : el('div', 'server-list', ...servers.map(renderServerRow)),
    ),
  );
};

const renderEnvItem = (item: EnvGroupCard['items'][number]): HTMLElement =>
  fileRow(
    item.file,
    el('span', 'list-title', item.name),
    el('span', 'list-detail', item.detail ?? ''),
  );

const renderEnvGroup = (group: EnvGroupCard): HTMLElement =>
  foldGroup(
    group.failed
      ? `${group.title} (읽지 못함)`
      : `${group.title} ${group.items.length}`,
    group.items.map(renderEnvItem),
  );

const renderEnvironment = (groups: EnvGroupCard[] | undefined): void => {
  envArea.replaceChildren(
    refreshableSection(
      '환경',
      () => vscode.postMessage({ type: 'refreshEnvironment' }),
      groups === undefined
        ? skeleton(3)
        : el('div', 'list', ...groups.map(renderEnvGroup)),
    ),
  );
};

window.addEventListener('message', (event: MessageEvent<ToWebview>) => {
  switch (event.data.type) {
    case 'state':
      panelState = event.data.state;
      render();
      return;
    case 'servers':
      renderServers(event.data.servers, event.data.failed);
      return;
    case 'sessions':
      renderSessions(event.data.sessions, event.data.hooksInstalled);
      return;
    case 'mcp':
      renderMcp(event.data.servers);
      return;
    case 'environment':
      renderEnvironment(event.data.groups);
      return;
    default: {
      // 메시지 종류를 추가하고 처리를 빠뜨리면 컴파일 오류
      const unhandled: never = event.data;
      return unhandled;
    }
  }
});

serverArea.replaceChildren(section('서버', skeleton(2)));
renderMcp(undefined);
renderEnvironment(undefined);

vscode.postMessage({ type: 'ready' });
