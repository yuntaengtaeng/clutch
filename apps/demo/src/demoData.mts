import type { DecisionRecord } from '@clutch/core/reverse/decisions';
import type {
  DeckCard,
  McpCard,
  OtherSessionCard,
  PanelState,
  ServerCard,
  SessionCard,
  SetupCard,
  SetupState,
} from '@clutch/protocol';

type Face = Pick<DeckCard, 'label' | 'hint' | 'icon' | 'tooltip'>;

/** 데모에서 고를 수 있는 버튼, 키는 실제 확장의 actionKey 형식 */
const PERSONAL: { title: string; items: [string, Face][] }[] = [
  {
    title: 'Agent',
    items: [
      [
        'terminal:claude',
        { label: 'Claude', hint: '새 세션', icon: 'sparkle' },
      ],
      [
        'terminal:claude --continue',
        {
          label: 'Claude 이어서',
          hint: '마지막 세션 이어 하기',
          icon: 'history',
        },
      ],
    ],
  },
  {
    title: 'Git',
    items: [
      [
        'command:clutch.toggleGitMode',
        { label: 'Git 모드', hint: '변경 사항 보기', icon: 'git-branch' },
      ],
      [
        'command:git.pull',
        { label: 'Pull', hint: '원격 변경 가져오기', icon: 'repo-pull' },
      ],
    ],
  },
  {
    title: '디바이스',
    items: [
      [
        'device:ios',
        { label: 'iOS 실행', hint: '시뮬레이터 선택', icon: 'device-mobile' },
      ],
      [
        'device:android',
        {
          label: 'Android 실행',
          hint: '에뮬레이터 선택',
          icon: 'device-mobile',
        },
      ],
    ],
  },
  {
    title: '파일',
    items: [
      [
        'open:CLAUDE.md',
        { label: 'CLAUDE.md', hint: '프로젝트 지침', icon: 'book' },
      ],
    ],
  },
];

const SCRIPTS: Record<string, string> = {
  dev: 'vite',
  build: 'vite build',
  test: 'vitest',
  lint: 'eslint .',
  storybook: 'storybook dev -p 6006',
};

export const FOLDER = 'shop-app';

const faceOf = (key: string): Face | undefined => {
  if (key.startsWith('script:')) {
    const name = key.slice('script:'.length);
    return {
      label: name,
      hint: 'package.json 스크립트',
      icon: 'play',
      tooltip: `pnpm run ${name} -> ${SCRIPTS[name] ?? ''}`,
    };
  }
  return PERSONAL.flatMap((group) => group.items).find(([k]) => k === key)?.[1];
};

export const deck = {
  personal: [
    'terminal:claude',
    'command:clutch.toggleGitMode',
    'device:android',
  ],
  project: ['script:dev', 'script:test'],
};

export const deckCards = (): DeckCard[] =>
  (['personal', 'project'] as const).flatMap((source) =>
    deck[source].flatMap((key, index) => {
      const face = faceOf(key);
      return face === undefined ? [] : [{ source, index, ...face }];
    }),
  );

export const panelState = (openId: string): PanelState => {
  const projects = [
    { id: '1', name: 'shop-app', category: '앱' },
    { id: '2', name: 'admin-web', category: '웹' },
    { id: '3', name: 'landing', category: '웹' },
    { id: '4', name: 'api-server', category: '서버' },
  ];
  return {
    categories: ['앱', '웹', '서버'],
    projects: projects.map((project) => ({
      ...project,
      isOpen: project.id === openId,
      missing: false,
    })),
    deck: deckCards(),
    folderName: projects.find((project) => project.id === openId)?.name,
  };
};

export const sessions = (): SessionCard[] => [
  {
    sessionId: 's-a',
    terminalId: 'a',
    hasShift: true,
    status: 'waiting',
    title: 'API 타입 정리',
    project: 'api-server',
    branch: 'main',
    needsAnswer: true,
  },
  {
    sessionId: 's-b',
    terminalId: 'b',
    hasShift: false,
    status: 'working',
    title: '결제 화면 구현',
    project: 'shop-app',
    branch: 'worktree-pay',
    needsAnswer: false,
  },
  {
    sessionId: 's-c',
    terminalId: 'c',
    hasShift: false,
    status: 'done',
    title: '테스트 보강',
    project: 'admin-web',
    branch: 'main',
    needsAnswer: false,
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

const card = (key: string, face: Face, inDeck: boolean): SetupCard => ({
  key,
  label: face.label,
  hint: face.hint,
  icon: face.icon,
  inDeck,
  selected: inDeck,
});

export const setupState = (): SetupState => ({
  firstRun: false,
  personal: PERSONAL.map((group) => ({
    title: group.title,
    items: group.items.map(([key, face]) =>
      card(key, face, deck.personal.includes(key)),
    ),
  })),
  project: {
    folderName: FOLDER,
    scripts: Object.entries(SCRIPTS).map(([name, command]) => {
      const key = `script:${name}`;
      return {
        ...card(key, { label: name, icon: 'play' }, deck.project.includes(key)),
        hint: command,
      };
    }),
  },
});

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
