import type { DecisionRecord } from '@clutch/core/reverse/decisions';
import type {
  McpCard,
  OtherSessionCard,
  PanelState,
  ServerCard,
  SessionCard,
} from '@clutch/protocol';

export const panelState = (openId: string, gitMode: boolean): PanelState => {
  const projects = [
    { id: '1', name: 'shop-app', path: '/work/shop-app', category: '앱' },
    { id: '2', name: 'admin-web', path: '/work/admin-web', category: '웹' },
    { id: '3', name: 'landing', path: '/work/landing', category: '웹' },
    { id: '4', name: 'api-server', path: '/work/api-server', category: '서버' },
  ];
  return {
    categories: ['앱', '웹', '서버'],
    projects: projects.map((project) => ({
      ...project,
      isOpen: project.id === openId,
      missing: false,
    })),
    gitMode,
  };
};

export const sessions = (): SessionCard[] => [
  {
    sessionId: 's-a',
    terminalId: 'a',
    hasShift: true,
    status: 'waiting',
    reason: 'permission',
    title: 'API 타입 정리',
    project: 'api-server',
    branch: 'main',
  },
  {
    sessionId: 's-b',
    terminalId: 'b',
    hasShift: false,
    status: 'working',
    title: '결제 화면 구현',
    project: 'shop-app',
    branch: 'worktree-pay',
  },
  {
    sessionId: 's-c',
    terminalId: 'c',
    hasShift: false,
    status: 'done',
    title: '테스트 보강',
    project: 'admin-web',
    branch: 'main',
  },
];

export const otherSessions = (): OtherSessionCard[] => [
  {
    sessionId: 'o1',
    status: 'waiting',
    project: 'landing',
    branch: 'main',
    root: '/work/landing',
  },
];

export const servers = (): ServerCard[] => [
  { port: 5173, pid: 4120, title: 'shop-app', detail: 'node · vite' },
  { port: 8080, pid: 5332, title: 'api-server', detail: 'node · express' },
];

export const mcpServers = (): McpCard[] => [
  { name: 'github', source: 'user', status: 'connected' },
  { name: 'playwright', source: 'project', status: 'connected' },
  { name: 'claude.ai Notion', source: 'connector', status: 'needsAuth' },
];

export const gearDecisions = (): DecisionRecord[] => [
  {
    at: '2026-12-12T09:30:00.000Z',
    author: 'me',
    repo: 'shop-app',
    files: ['src/table/TableMemoSheet.tsx'],
    question: '메모 최대 길이',
    decision: '200자',
    source: '테이블 메모 계획 v2',
  },
  {
    at: '2026-12-10T02:00:00.000Z',
    author: 'mina',
    repo: 'shop-app',
    files: ['src/cart/CartProvider.tsx'],
    symbols: ['CartProvider'],
    question: '로그아웃 시 장바구니',
    decision: '비움, 다른 계정에 남지 않게',
    source: '내 기록',
    imported: true,
  },
];
