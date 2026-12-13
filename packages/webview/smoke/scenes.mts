import type {
  FromSetup,
  FromShift,
  FromWebview,
  GearCard,
  OtherSessionCard,
  PanelSettings,
  PanelState,
  SetupState,
  ShiftState,
  ToSetup,
  ToShift,
  ToWebview,
} from '@clutch/protocol';

/** 웹뷰가 보낸 메시지, 준비 신호는 제외하고 기록 */
export type Posted = FromWebview | FromSetup | FromShift;

export interface Scene {
  name: string;
  /** VERIFY.md 기능 지도의 한 줄 */
  feature: string;
  page: 'panel' | 'setup' | 'shift';
  width: number;
  /** 웹뷰가 준비되면 확장이 보내는 메시지 */
  messages: ToWebview[] | ToSetup[] | ToShift[];
  /** 차례로 클릭할 puppeteer 선택자, type이면 그 요소에 글자 입력, press면 포커스된 요소에 키 입력('Shift+Enter') */
  clicks?: (string | { type: string; text: string } | { press: string })[];
  /** 클릭 뒤 차례로 끌어 놓을 [잡을 요소, 놓을 요소] */
  drags?: [string, string][];
  /** 클릭 뒤 웹뷰를 다시 열고 확인, 패널을 숨겼다 다시 보인 경우 */
  reload?: boolean;
  expect: {
    visible?: string[];
    count?: Record<string, number>;
    /** 선택자: 포함해야 하는 글자 */
    text?: Record<string, string>;
    posted?: Posted[];
  };
}

const PANEL_STATE: PanelState = {
  categories: ['앱', '웹'],
  projects: [
    { id: '1', name: 'shop-app', category: '앱', isOpen: true, missing: false },
    {
      id: '2',
      name: 'admin-web',
      category: '웹',
      isOpen: false,
      missing: false,
    },
    { id: '3', name: 'old-blog', category: '웹', isOpen: false, missing: true },
  ],
  deck: [
    {
      source: 'personal',
      index: 0,
      label: 'Claude',
      hint: '새 세션',
      icon: 'sparkle',
    },
    {
      source: 'personal',
      index: 1,
      label: 'Git 모드',
      hint: '변경 사항 보기',
      icon: 'git-branch',
    },
    {
      source: 'project',
      index: 0,
      label: 'dev',
      hint: 'package.json 스크립트',
      icon: 'play',
      tooltip: 'pnpm run dev → vite',
    },
    {
      source: 'project',
      index: 1,
      label: 'storybook',
      hint: 'package.json 스크립트',
      icon: 'play',
      disabledReason: '이 프로젝트 package.json에 storybook 스크립트 없음',
    },
  ],
  folderName: 'shop-app',
};

const SETUP_STATE: SetupState = {
  firstRun: false,
  personal: [
    {
      title: 'Agent',
      items: [
        {
          key: 'terminal:claude',
          label: 'Claude',
          hint: '새 세션',
          icon: 'sparkle',
          inDeck: true,
          selected: true,
        },
      ],
    },
    {
      title: 'Git',
      items: [
        {
          key: 'command:git.pull',
          label: 'Pull',
          hint: '원격 변경 가져오기',
          icon: 'repo-pull',
          inDeck: false,
          selected: false,
        },
      ],
    },
  ],
  project: {
    folderName: 'shop-app',
    scripts: [
      {
        key: 'script:dev',
        label: 'dev',
        hint: 'vite',
        icon: 'play',
        inDeck: true,
        selected: true,
      },
    ],
  },
};

const OTHERS: OtherSessionCard[] = [
  {
    sessionId: 'o1',
    status: 'waiting',
    project: 'pitstop',
    branch: 'main',
    root: '/work/pitstop',
  },
  {
    sessionId: 'o2',
    status: 'working',
    project: 'admin-web',
    branch: 'worktree-login',
    root: '/work/admin-web',
  },
  {
    sessionId: 'o3',
    status: 'done',
    project: 'pitstop',
    root: '/work/pitstop',
  },
];

const SETTINGS: PanelSettings = {
  order: ['projects', 'sessions', 'deck', 'servers', 'mcp', 'environment'],
  hidden: [],
  notifyWaiting: true,
  reverseCodeLens: true,
  gearEnabled: true,
  gearAutoCompare: true,
  gearModels: {
    chat: 'haiku',
    compare: 'sonnet',
    reverse: 'haiku',
    heartbeat: 'haiku',
    dispatch: 'haiku',
  },
  heartbeatHours: [9, 11, 14, 16, 18],
  heartbeatSources: [],
};

const SHIFT_STATE: ShiftState = {
  title: '테이블 메모',
  project: 'shop-app',
  branch: 'worktree-table-memo',
  canFocus: true,
  gearEnabled: true,
  notes: [],
  plans: [
    {
      version: 1,
      at: Date.UTC(2026, 11, 13, 4, 40),
      status: 'revise',
      plan: {
        title: '테이블 메모',
        goal: 'Dining 테이블에 메모를 쓴다',
        criteria: ['길게 누르면 시트, 저장하면 아이콘'],
        decisions: [{ question: '메모 최대 길이', decision: '100자' }],
      },
    },
    {
      version: 2,
      at: Date.UTC(2026, 11, 13, 5, 2),
      status: 'pending',
      plan: {
        title: '테이블 메모',
        goal: 'Dining 테이블에 메모를 쓴다. 메모가 있으면 타일에 아이콘',
        criteria: [
          '길게 누르면 시트, 저장하면 아이콘',
          '저장 실패해도 시트를 닫지 않고 입력 유지',
          '결제 뒤에도 메모 수정',
        ],
        decisions: [
          {
            question: '메모 최대 길이',
            decision: '200자',
            basis: 'v1 · 13:40',
          },
          { question: '다른 기기 변경', decision: '화면 진입, Refresh' },
        ],
        checklist: [
          { text: 'Table 엔티티에 memo', files: ['entities/table.ts'] },
          { text: '메모 시트', files: ['TableMemoSheet.tsx'] },
        ],
      },
      markdown:
        '## 구현 순서\n\n1. **엔티티** 먼저\n2. `useUpdateTableMemo` 훅\n\n| 화면 | 파일 |\n|---|---|\n| 시트 | TableMemoSheet.tsx |',
    },
  ],
  reviews: [],
  progress: {
    domain: { added: 24, removed: 7, files: 3 },
    tests: { added: 38, removed: 0, files: 1 },
  },
};

const STAGED_STATE: ShiftState = {
  ...SHIFT_STATE,
  plans: SHIFT_STATE.plans.map((plan) => ({ ...plan, status: 'approved' })),
  reviews: [
    {
      title: '장바구니',
      round: 1,
      reviewer: '/code-review',
      findings: [{ id: 'R1', title: '로그아웃해도 장바구니가 남음' }],
    },
    {
      title: '장바구니',
      round: 2,
      reviewer: '/code-review',
      findings: [
        {
          id: 'R1',
          title: '로그아웃해도 장바구니가 남음',
          labels: ['높음', 'P1'],
          file: 'features/menu/providers/CartProvider.tsx',
          line: 47,
          snippet: [
            {
              line: 46,
              text: 'export const CartProvider = ({ children }) => {',
            },
            {
              line: 47,
              text: '  const [store] = useState(createCartStore);',
              highlight: true,
            },
          ],
          path: '메뉴판 > 담기 > Sign out > 다른 계정 로그인',
          guard: '없음, signOut이 장바구니를 모름',
          state: 'open',
          history: [
            '1차 지적',
            'signOut 뒤 clear',
            '2차: 뒤로 가기면 그대로 남음',
          ],
          group: '세션',
        },
        {
          id: 'R2',
          title: '품절 아이템이 합계에 들어감',
          labels: ['보통'],
          file: 'features/menu/components/CartSheet.tsx',
          line: 70,
          state: 'new',
          extra: { 영향: '결제 금액' },
          group: '세션',
        },
        { id: 'R3', title: '빈 장바구니 문구', state: 'resolved' },
      ],
    },
  ],
  report: {
    title: '테이블 메모',
    stats: { commits: 4, files: 7, added: 182, removed: 40, tests: 6 },
    built: [
      { title: '타일을 길게 누르면 메모 시트', detail: '메모가 있으면 아이콘' },
    ],
    flow: {
      columns: ['라우트', '화면', 'api'],
      nodes: [
        { id: 'dining.tsx', column: 0, change: 'same' },
        { id: 'TableMemoSheet', column: 1, change: 'new', pins: ['R1'] },
        { id: 'PATCH /tables/{id}/memo', column: 2, change: 'changed' },
      ],
      edges: [
        ['dining.tsx', 'TableMemoSheet'],
        ['TableMemoSheet', 'PATCH /tables/{id}/memo'],
      ],
    },
    planVsActual: [
      { plan: '메모 200자 제한', actual: 'maxLength 200', status: 'same' },
      { plan: '타일 아이콘', actual: '실시간 갱신 없음', status: 'different' },
    ],
    checks: [{ id: 'C1', title: '다른 기기에서 바꾼 메모는 다시 열 때 반영' }],
    tests: [
      {
        name: 'TableMemoSheet',
        file: 'TableMemoSheet.test.tsx',
        cases: ['저장 실패 시 입력 유지'],
      },
    ],
    todos: [{ where: 'TableTile.tsx:12', text: '아이콘 크기 토큰' }],
    reportPath: 'docs/handoff.html',
  },
};

const RELATED_STATE: ShiftState = {
  ...SHIFT_STATE,
  notes: [
    {
      version: 2,
      related: [
        {
          at: '2026-11-02T03:00:00.000Z',
          author: 'me',
          repo: 'shop-app',
          question: '테이블 타일 아이콘',
          decision: '상태 아이콘 하나만',
          source: '테이블 상태 계획 v3',
        },
      ],
    },
  ],
};

const PAY_LOCATION = {
  file: 'src/payment/payment.ts',
  symbol: 'retryPay',
  line: 12,
};

/** 기어 대화 장면의 기본 카드, 첨부 위치와 지난 대화 하나 */
const gearCard = (patch: Partial<GearCard>): GearCard => ({
  enabled: true,
  mood: 'idle',
  moodLabel: '멍',
  line: '지켜보는 중',
  openCount: 0,
  busy: false,
  records: [],
  memory: [],
  chat: [],
  location: PAY_LOCATION,
  decisions: [],
  usageToday: '아직 없음',
  ...patch,
});

/** 며칠 전 그 시각(로컬), 날짜 구분선 장면용 */
const daysAgo = (days: number, hours: number, minutes: number): number => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
};

/** 어제와 오늘에 걸친 대화, 이어진 말과 활동 줄로 끊긴 묶음 */
const GROUPED_CHAT: GearCard['chat'] = [
  { at: daysAgo(1, 15, 10), role: 'user', text: '결제 재시도 간격 왜 이래?' },
  {
    at: daysAgo(1, 15, 11),
    role: 'gear',
    text: 'PG 서버가 초당 한 번만 받아서 1500ms로 늘렸어요',
  },
  {
    at: daysAgo(1, 15, 12),
    role: 'gear',
    text: '근거는 PR #42에 있어요. 리뷰에서 Mina님이 서버 제한을 짚었고, 그 뒤로 실패율이 내려갔어요',
  },
  { at: daysAgo(0, 9, 30), role: 'user', text: '주문 취소 버그 봐 줘' },
  { at: daysAgo(0, 9, 31), role: 'user', text: '목록이 안 바뀌어' },
  {
    at: daysAgo(0, 9, 32),
    role: 'event',
    text: '맡긴 일 · fix-order-cancel',
    event: { key: 'task:task:9', target: { kind: 'view', view: 'task' } },
  },
  { at: daysAgo(0, 9, 33), role: 'gear', text: '새 worktree에서 맡겼어요' },
];

/** 활동 줄 장면의 대화, 다섯 종류와 리버스 요약 말 */
const EVENT_CHAT: GearCard['chat'] = [
  {
    at: 1,
    role: 'event',
    text: '다녀오신 사이 · bash 세션이 일을 마쳤어요',
    event: {
      key: 'notice:catchUp:1',
      target: { kind: 'view', view: 'notice' },
    },
  },
  {
    at: 2,
    role: 'event',
    text: 'R 리버스 · payment.ts › retryPay',
    event: {
      key: 'reverse:file:///shop-app/src/payment/payment.ts:12',
      target: {
        kind: 'reverse',
        uri: 'file:///shop-app/src/payment/payment.ts',
        line: 11,
        symbol: 'retryPay',
      },
    },
  },
  {
    at: 3,
    role: 'gear',
    text: 'PG 서버가 초당 한 번만 받아 1500ms로 늘렸어요',
  },
  {
    at: 4,
    role: 'event',
    text: '맡긴 일 · fix-order-cancel',
    event: { key: 'task:task:4', target: { kind: 'view', view: 'task' } },
  },
  {
    at: 5,
    role: 'event',
    text: '계획 검토 · 테이블 메모 v2',
    event: {
      key: 'planCheck:s-a:2',
      target: { kind: 'shift', sessionId: 's-a', tab: 'plan' },
    },
  },
  { at: 6, role: 'gear', text: '부딪히는 곳은 안 보여요' },
  {
    at: 7,
    role: 'event',
    text: '계획 승인 · 테이블 메모 계획 v2, 결정 2개를 지식에 남겼어요',
    event: {
      key: 'planApproved:테이블 메모 계획 v2:2026-12-13T05:00:00.000Z',
      target: { kind: 'view', view: 'knowledge' },
    },
  },
];

export const SCENES: Scene[] = [
  {
    name: 'panel-overview',
    feature:
      '패널 첫 화면: 답변 필요 배너, 열린 프로젝트 강조, 폴더가 사라진 카드, 세 상태 세션 카드와 프로젝트 (브랜치), 개인 덱과 프로젝트 덱 구분선, MCP 인증 필요 강조',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'state', state: PANEL_STATE },
      {
        type: 'sessions',
        hooksInstalled: true,
        sessions: [
          {
            sessionId: 's-a',
            terminalId: 'a',
            hasShift: true,
            status: 'waiting',
            title: 'API 타입 정리',
            project: 'shop-app',
            branch: 'worktree-api',
            needsAnswer: true,
          },
          {
            sessionId: 's-c',
            terminalId: 'c',
            hasShift: false,
            status: 'waiting',
            title: '이미 본 세션',
            project: 'shop-app',
            branch: 'main',
            needsAnswer: false,
          },
          {
            sessionId: 's-b',
            terminalId: 'b',
            hasShift: false,
            status: 'working',
            title: '결제 화면',
            project: 'shop-app',
            branch: 'worktree-pay',
            needsAnswer: false,
          },
          {
            sessionId: 's-d',
            terminalId: 'd',
            hasShift: false,
            status: 'done',
            title: '메뉴 검색',
            project: 'shop-app',
            needsAnswer: false,
          },
        ],
        others: OTHERS,
      },
      {
        type: 'servers',
        failed: false,
        servers: [
          { port: 5173, pid: 1, title: 'shop-app', detail: 'node · PID 1' },
        ],
      },
      {
        type: 'mcp',
        servers: [{ name: 'Notion', source: 'connector', status: 'needsAuth' }],
      },
      { type: 'environment', groups: [] },
    ],
    expect: {
      visible: [
        '.banner',
        '.card.open',
        '.card.missing',
        '.deck-divider',
        '.mcp-needsAuth',
      ],
      count: {
        '.deck-button': 4,
        ".deck-button[aria-disabled='true']": 1,
        // 세 상태 카드, 접힌 다른 프로젝트 그룹 안은 제외
        ".session-card[data-status='waiting']:not(details *)": 2,
        ".session-card[data-status='working']:not(details *)": 1,
        ".session-card[data-status='done']:not(details *)": 1,
      },
      text: {
        '.deck-divider': 'shop-app 프로젝트',
        '.card.missing': '폴더 사라짐',
        ".session-card[data-status='working']:not(details *)":
          'shop-app (worktree-pay)',
        // 이미 본 입력 대기 세션은 배너에서 제외되어 2건이 아닌 1건
        '.banner': 'API 타입 정리 답변 필요',
      },
    },
  },
  {
    name: 'other-projects',
    feature:
      '다른 창의 세션은 접힌 한 줄에 프로젝트별 상태 점, 펼쳐서 카드를 누르면 openSessionFolder 전송',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'sessions', hooksInstalled: true, sessions: [], others: OTHERS },
    ],
    clicks: [
      'summary::-p-text(다른 프로젝트)',
      ".session-card[data-status='working']",
    ],
    expect: {
      text: { summary: 'pitstop' },
      count: { '.session-card': 3, "summary [aria-label='입력 대기']": 1 },
      posted: [{ type: 'openSessionFolder', root: '/work/admin-web' }],
    },
  },
  {
    name: 'panel-order',
    feature: '설정한 순서대로 섹션을 그리고 숨긴 섹션은 빠짐',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'state', state: PANEL_STATE },
      { type: 'mcp', servers: [] },
      {
        type: 'settings',
        settings: {
          ...SETTINGS,
          order: [
            'deck',
            'projects',
            'sessions',
            'servers',
            'mcp',
            'environment',
          ],
          hidden: ['mcp'],
        },
      },
    ],
    expect: {
      text: { 'section h2': '덱' },
      count: { "::-p-xpath(//h2[text()='MCP'])": 0 },
    },
  },
  {
    name: 'settings-order',
    feature:
      '설정 > 패널에서 손잡이를 끌어 순서를 바꾸고 스위치로 섹션을 숨기면 바뀐 설정 전체를 updateSettings로 전송',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'state', state: PANEL_STATE },
      { type: 'settings', settings: SETTINGS },
    ],
    clicks: [
      '.settings-button',
      '.settings-row::-p-text(패널)',
      "[aria-label='MCP 보이기']",
    ],
    drags: [["[aria-label='프로젝트 옮기기']", "[aria-label='세션 옮기기']"]],
    expect: {
      posted: [
        {
          type: 'updateSettings',
          settings: { ...SETTINGS, hidden: ['mcp'] },
        },
        {
          type: 'updateSettings',
          settings: {
            ...SETTINGS,
            order: [
              'sessions',
              'projects',
              'deck',
              'servers',
              'mcp',
              'environment',
            ],
            hidden: ['mcp'],
          },
        },
      ],
    },
  },
  {
    name: 'deck-reorder',
    feature:
      '덱 버튼을 끌어 같은 덱 안 다른 버튼 위에 놓으면 moveDeckButton 전송, 끈 버튼은 실행하지 않음',
    page: 'panel',
    width: 360,
    messages: [{ type: 'state', state: PANEL_STATE }],
    drags: [
      ['.deck-button::-p-text(Git 모드)', '.deck-button::-p-text(Claude)'],
    ],
    expect: {
      posted: [{ type: 'moveDeckButton', source: 'personal', from: 1, to: 0 }],
    },
  },
  {
    name: 'gear-sheet',
    feature:
      '패널 기어 한 줄(얼굴, 문장, 열린 알림 수), 누르면 알림, 일, 지식, 기억 시트와 대화 입력, 알림 확인했어요는 gearCloseRecord 전송',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: {
          enabled: true,
          mood: 'conflict',
          moodLabel: '헉',
          line: '테이블 메모 계획이 지난 결정과 부딪혀요',
          openCount: 1,
          busy: false,
          records: [
            {
              id: 'conflict:s-a:2',
              kind: 'notice',
              topic: 'conflict',
              at: Date.UTC(2026, 11, 13, 5, 3),
              title: '테이블 메모 계획이 지난 결정과 부딪혀요',
              detail: '타일 아이콘을 하나만 두기로 했어요',
              sessionId: 's-a',
              version: 2,
              state: 'open',
            },
          ],
          memory: ['커밋 메시지는 한국어로'],
          chat: [
            { at: 1, role: 'user', text: '어제 뭐 했지?' },
            { at: 2, role: 'gear', text: '테이블 메모 계획 v2를 올렸어요' },
          ],
          decisions: [],
          usageToday: 'Sonnet 1번 · 약 4k',
        },
      },
    ],
    clicks: ['.gear-row', 'button::-p-text(확인했어요)'],
    expect: {
      visible: ['.gear-sheet'],
      text: { '.gear-row': '테이블 메모 계획이 지난 결정과 부딪혀요' },
      count: { '.gear-record': 1, '.gear-chat': 2, '.gear-attach': 0 },
      posted: [{ type: 'gearCloseRecord', id: 'conflict:s-a:2' }],
    },
  },
  {
    name: 'gear-seen',
    feature:
      '시트를 닫으면 gearSeen 전송(닫을 알림은 확장이 고름, 계획 충돌 제외), 다녀오신 사이 알림은 기어 말투',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: {
          enabled: true,
          mood: 'pleased',
          moodLabel: '헤헤',
          line: '다녀오신 사이 1가지 있었어요',
          openCount: 2,
          busy: false,
          records: [
            {
              id: 'catchUp:1',
              kind: 'notice',
              topic: 'catchUp',
              at: Date.UTC(2026, 11, 13, 5, 1),
              title: '다녀오신 사이 1가지 있었어요',
              detail: '결제 리팩터 세션이 일을 마쳤어요',
              state: 'open',
            },
            {
              id: 'conflict:s-a:2',
              kind: 'notice',
              topic: 'conflict',
              at: Date.UTC(2026, 11, 13, 5, 3),
              title: '테이블 메모 계획이 지난 결정과 부딪혀요',
              detail: '타일 아이콘을 하나만 두기로 했어요',
              sessionId: 's-a',
              version: 2,
              state: 'open',
            },
          ],
          memory: [],
          chat: [],
          decisions: [],
          usageToday: '아직 없음',
        },
      },
    ],
    clicks: ['.gear-row', "button[title='닫기']"],
    expect: {
      text: { '.gear-row': '다녀오신 사이 1가지 있었어요' },
      posted: [{ type: 'gearSeen' }],
    },
  },
  {
    name: 'gear-task',
    feature:
      '기어 일 탭: 맡긴 일과 추천 첫 입력, 맡길 일 입력, 터미널 열기는 gearOpenRecord 전송 (확장이 claude -w 터미널만 열고, 추천 첫 입력은 목록에서 복사)',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: {
          enabled: true,
          mood: 'idle',
          moodLabel: '멍',
          line: '지켜보는 중',
          openCount: 0,
          busy: false,
          records: [
            {
              id: 'task:1',
              kind: 'task',
              at: Date.UTC(2026, 11, 13, 5, 10),
              title: '주문 취소 버그',
              detail: '주문 취소 후 목록이 갱신되지 않는 버그를 고쳐 줘',
              terminalName: 'fix-order-cancel',
              state: 'open',
            },
          ],
          memory: [],
          chat: [],
          decisions: [],
          usageToday: 'Haiku 1번 · 약 1k',
        },
      },
    ],
    clicks: [
      '.gear-row',
      "[aria-label='기록']",
      '[role=tab]::-p-text(일)',
      'button::-p-text(터미널 열기)',
    ],
    expect: {
      visible: ["[aria-label='맡길 일 (새 worktree 세션)']"],
      count: { '.gear-record': 1 },
      posted: [{ type: 'gearOpenRecord', id: 'task:1' }],
    },
  },
  {
    name: 'gear-attach',
    feature:
      '기어 입력창 위 첨부 칩 "payment.ts › retryPay", 켠 채 보내면 gearSend에 location, 보낸 말풍선 아래 첨부 표시',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({
          chat: [
            {
              at: 1,
              role: 'user',
              text: '결제 재시도는 어디서 해?',
              location: PAY_LOCATION,
            },
          ],
        }),
      },
    ],
    clicks: [
      '.gear-row',
      { type: "[aria-label='기어에게 말하기']", text: '이 간격 왜 이래?' },
      "button[aria-label='보내기']",
    ],
    expect: {
      text: {
        '.gear-attach': 'payment.ts › retryPay',
        '.gear-attached': 'retryPay',
      },
      posted: [
        { type: 'gearSend', text: '이 간격 왜 이래?', location: PAY_LOCATION },
      ],
    },
  },
  {
    name: 'gear-attach-off',
    feature:
      '첨부 칩을 누르면 꺼져 흐리게, 줄 긋기, "안 보냄" 표기, 끈 채 보내면 location 없음, 위치가 없으면 칩 없음은 gear-sheet',
    page: 'panel',
    width: 360,
    messages: [{ type: 'gear', gear: gearCard({}) }],
    clicks: [
      '.gear-row',
      '.gear-attach',
      { type: "[aria-label='기어에게 말하기']", text: '오늘 뭐 했지?' },
      "button[aria-label='보내기']",
    ],
    expect: {
      visible: [".gear-attach[aria-pressed='false']"],
      text: { '.gear-attach': '안 보냄' },
      posted: [{ type: 'gearSend', text: '오늘 뭐 했지?' }],
    },
  },
  {
    name: 'gear-open-chat',
    feature:
      'hover나 리버스 기록 없음의 기어에게 기록: 확장이 보낸 gearOpenChat으로 시트가 대화 화면으로 열리고 입력창 포커스, 첨부 칩은 누른 줄의 위치로 켬',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({
          location: {
            file: 'src/order/cancelOrder.ts',
            symbol: 'cancelOrder',
            line: 41,
          },
        }),
      },
      { type: 'gearOpenChat' },
    ],
    expect: {
      visible: [
        '.gear-sheet',
        "[aria-label='기록'][aria-pressed='false']",
        "textarea[aria-label='기어에게 말하기']:focus",
        ".gear-attach[aria-pressed='true']",
      ],
      text: { '.gear-attach': 'cancelOrder.ts › cancelOrder' },
      posted: [],
    },
  },
  {
    name: 'gear-proposal',
    feature:
      '남겨 달라는 말에 기어 답이 확인 카드: 지식은 "지식에 기록할까요?"와 위치 줄, 기억은 "기억해 둘까요?", 기록은 gearAcceptProposal 전송',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({
          chat: [
            {
              at: 1,
              role: 'user',
              text: '이 간격 남겨 줘',
              location: PAY_LOCATION,
            },
            {
              at: 2,
              role: 'gear',
              text: 'retryPay의 재시도 간격을 이렇게 정리했어요',
              location: PAY_LOCATION,
              proposal: {
                kind: 'knowledge',
                title: '재시도 간격',
                text: '1500ms, 서버가 초당 한 번만 받음',
              },
            },
            { at: 3, role: 'user', text: '커밋 메시지는 한국어로, 기억해 줘' },
            {
              at: 4,
              role: 'gear',
              text: '이렇게 정리했어요',
              proposal: {
                kind: 'memory',
                title: '커밋 메시지',
                text: '한국어로 씀',
              },
            },
          ],
        }),
      },
    ],
    clicks: ['.gear-row', '.gear-proposal button::-p-text(기록)'],
    expect: {
      count: { '.gear-proposal': 2 },
      text: {
        '.gear-proposal': '지식에 기록할까요?payment.ts › retryPay재시도 간격',
      },
      visible: ['.gear-proposal button::-p-text(기억)'],
      posted: [{ type: 'gearAcceptProposal', at: 2 }],
    },
  },
  {
    name: 'gear-proposal-saved',
    feature:
      '받은 제안은 "✓ 지식에 남겼어요"로 버튼 없이, 거절한 제안은 "기록하지 않았어요", 이어지는 기어 정해진 말',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({
          chat: [
            {
              at: 2,
              role: 'gear',
              text: 'retryPay의 재시도 간격을 이렇게 정리했어요',
              location: PAY_LOCATION,
              proposal: {
                kind: 'knowledge',
                title: '재시도 간격',
                text: '1500ms, 서버가 초당 한 번만 받음',
              },
            },
            {
              at: 3,
              role: 'gear',
              text: 'retryPay 쪽을 건드리는 계획이 오면 이 기록과 견줘 볼게요',
              settles: { at: 2, accepted: true },
            },
            {
              at: 4,
              role: 'gear',
              text: '이렇게 정리했어요',
              proposal: { kind: 'memory', title: '말투', text: '반말' },
            },
            {
              at: 5,
              role: 'gear',
              text: '알겠어요. 고쳐서 다시 말해 주시면 다시 정리할게요',
              settles: { at: 4, accepted: false },
            },
          ],
        }),
      },
    ],
    clicks: ['.gear-row'],
    expect: {
      count: { '.gear-proposal button': 0, '.gear-chat': 4 },
      text: {
        '.gear-proposal': '✓ 지식에 남겼어요',
        '.gear-proposal[data-state=declined]': '기록하지 않았어요',
      },
    },
  },
  {
    name: 'gear-knowledge',
    feature:
      '기어 기록의 지식 탭은 결정 기록 새것부터: 제목, 결정, 출처 배지(내 기록, 계획 결정, 가져온 기록), 파일 › 심볼, 날짜, 누르면 openFile 전송',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({
          decisions: [
            {
              at: '2026-12-13T05:00:00.000Z',
              author: 'me',
              repo: 'shop-app',
              files: ['src/payment/payment.ts'],
              symbols: ['retryPay'],
              question: '재시도 간격',
              decision: '1500ms, 서버가 초당 한 번만 받음',
              source: '내 기록',
            },
            {
              at: '2026-12-12T09:30:00.000Z',
              author: 'me',
              repo: 'shop-app',
              files: ['TableMemoSheet.tsx'],
              question: '메모 최대 길이',
              decision: '200자',
              source: '테이블 메모 계획 v2',
            },
            {
              at: '2026-12-10T02:00:00.000Z',
              author: 'mina',
              repo: 'shop-app',
              question: '로그아웃 시 장바구니',
              decision: '비움',
              source: '내 기록',
              imported: true,
            },
          ],
        }),
      },
    ],
    clicks: [
      '.gear-row',
      "[aria-label='기록']",
      '[role=tab]::-p-text(지식)',
      '.gear-decision',
    ],
    expect: {
      count: { '.gear-decision': 3 },
      text: {
        '.gear-decision':
          '재시도 간격내 기록1500ms, 서버가 초당 한 번만 받음payment.ts › retryPay',
        '.gear-decision:nth-child(2)': '계획 결정',
        '.gear-decision:nth-child(3)': '가져온 기록',
      },
      posted: [{ type: 'openFile', path: 'src/payment/payment.ts' }],
    },
  },
  {
    name: 'gear-events',
    feature:
      '대화 속 활동 줄 다섯 종류(리버스, 맡긴 일, 계획 검토, 계획 승인, 다녀오신 사이)가 말풍선과 구분된 가운데 줄로, 리버스 줄은 openReverse(주소, 0부터 줄, 심볼), 계획 검토 줄은 openShift 전송',
    page: 'panel',
    width: 360,
    messages: [{ type: 'gear', gear: gearCard({ chat: EVENT_CHAT }) }],
    clicks: [
      '.gear-row',
      '.gear-event[data-kind=reverse]',
      '.gear-event[data-kind=shift]',
    ],
    expect: {
      count: { '.gear-event': 5, '.gear-chat': 2 },
      text: {
        '.gear-event[data-kind=reverse]': 'R 리버스 · payment.ts › retryPay',
        '.gear-event[data-kind=task]': '맡긴 일 · fix-order-cancel',
        '.gear-event[data-kind=shift]': '계획 검토 · 테이블 메모 v2',
        '.gear-event[data-kind=knowledge]':
          '계획 승인 · 테이블 메모 계획 v2, 결정 2개를 지식에 남겼어요',
        '.gear-event[data-kind=notice]':
          '다녀오신 사이 · bash 세션이 일을 마쳤어요',
      },
      posted: [
        {
          type: 'openReverse',
          uri: 'file:///shop-app/src/payment/payment.ts',
          line: 11,
          symbol: 'retryPay',
        },
        { type: 'openShift', sessionId: 's-a', tab: 'plan' },
      ],
    },
  },
  {
    name: 'gear-event-views',
    feature:
      '기록 화면을 가리키는 활동 줄: 맡긴 일은 일 칩, 계획 승인은 지식 칩, 다녀오신 사이는 알림 칩을 연 기록 화면으로, 보낸 메시지 없음',
    page: 'panel',
    width: 360,
    messages: [{ type: 'gear', gear: gearCard({ chat: EVENT_CHAT }) }],
    clicks: [
      '.gear-row',
      '.gear-event[data-kind=task]',
      '[role=tab][aria-selected=true]::-p-text(일)',
      "[aria-label='대화로']",
      '.gear-event[data-kind=knowledge]',
      '[role=tab][aria-selected=true]::-p-text(지식)',
      "[aria-label='대화로']",
      '.gear-event[data-kind=notice]',
    ],
    expect: {
      visible: ['[role=tab][aria-selected=true]::-p-text(알림)'],
      count: { '.gear-event': 0 },
      posted: [],
    },
  },
  {
    name: 'gear-groups',
    feature:
      '연달아 온 말은 한 묶음(기어는 첫 말에만 얼굴), 묶음 마지막 말 옆 시각, 날짜가 바뀌는 곳에 "어제", "오늘" 구분선, 활동 줄은 묶음을 끊음, 생각 중이면 튀는 점 세 개',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'gear',
        gear: gearCard({ chat: GROUPED_CHAT, busy: true, mood: 'thinking' }),
      },
    ],
    clicks: ['.gear-row'],
    expect: {
      visible: ['.gear-typing'],
      count: {
        '.gear-day': 2,
        '.gear-day::-p-text(오늘)': 1,
        '.gear-chat': 6,
        '.gear-chat svg': 2,
        '.gear-time': 4,
      },
      text: { '.gear-day': '어제', '.gear-time': '오후 3:10' },
    },
  },
  {
    name: 'gear-input-lines',
    feature:
      'Shift+Enter는 줄바꿈이라 보내지 않고 입력창이 늘어나며 모서리가 덜 둥글게',
    page: 'panel',
    width: 360,
    messages: [{ type: 'gear', gear: gearCard({}) }],
    clicks: [
      '.gear-row',
      { type: "[aria-label='기어에게 말하기']", text: '첫 줄' },
      { press: 'Shift+Enter' },
      { type: "[aria-label='기어에게 말하기']", text: '둘째 줄' },
      { press: 'Shift+Enter' },
      { type: "[aria-label='기어에게 말하기']", text: '셋째 줄' },
    ],
    expect: {
      visible: ['form[data-multiline=true]'],
      posted: [],
    },
  },
  {
    name: 'gear-enter-send',
    feature: 'Enter는 보내기, Shift+Enter로 넣은 줄바꿈은 그대로 gearSend',
    page: 'panel',
    width: 360,
    messages: [{ type: 'gear', gear: gearCard({}) }],
    clicks: [
      '.gear-row',
      { type: "[aria-label='기어에게 말하기']", text: '한 줄' },
      { press: 'Shift+Enter' },
      { type: "[aria-label='기어에게 말하기']", text: '두 줄' },
      { press: 'Enter' },
    ],
    expect: {
      visible: ['form[data-multiline=false]'],
      posted: [
        { type: 'gearSend', text: '한 줄\n두 줄', location: PAY_LOCATION },
      ],
    },
  },
  {
    name: 'settings-heartbeat',
    feature:
      '설정 > 기어 소식 챙겨 볼 곳: 유저 MCP 서버와 claude.ai 커넥터가 후보(프로젝트 서버 제외), 커넥터를 고르면 claude.ai 붙인 이름으로 heartbeatSources가 바뀐 updateSettings 전송',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'settings', settings: SETTINGS },
      {
        type: 'mcp',
        servers: [
          { name: 'jira', source: 'user', status: 'connected' },
          { name: 'Slack', source: 'connector', status: 'connected' },
          { name: 'shop-db', source: 'project', status: 'connected' },
        ],
      },
    ],
    clicks: [
      '.settings-button',
      '.settings-row::-p-text(기어)',
      '.heartbeat-sources button::-p-text(Slack)',
    ],
    expect: {
      count: {
        '.heartbeat-sources button': 2,
        '.heartbeat-hours [aria-pressed=true]': 5,
      },
      posted: [
        {
          type: 'updateSettings',
          settings: { ...SETTINGS, heartbeatSources: ['claude.ai Slack'] },
        },
      ],
    },
  },
  {
    name: 'settings-gear',
    feature:
      '설정 > 기어: 켜기, 새 계획 바로 검토, 일마다 Haiku와 Sonnet 고르기, 인증은 내 claude와 같음',
    page: 'panel',
    width: 360,
    messages: [{ type: 'settings', settings: SETTINGS }],
    clicks: [
      '.settings-button',
      '.settings-row::-p-text(기어)',
      'button::-p-text(Sonnet)',
    ],
    expect: {
      count: { "[role='switch'][aria-checked='true']": 2 },
      posted: [
        {
          type: 'updateSettings',
          settings: {
            ...SETTINGS,
            gearModels: { ...SETTINGS.gearModels, chat: 'sonnet' },
          },
        },
      ],
    },
  },
  {
    name: 'claude-link',
    feature:
      '설정 > Claude 연결: 훅, 시프트 도구, 권한 상태 표시, 권한 켜기는 setClaudeLink, 모두 되돌리기는 resetClaudeLink 전송',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'settings', settings: SETTINGS },
      {
        type: 'claudeLink',
        link: { hooks: true, mcp: true, allowTools: false },
      },
    ],
    clicks: [
      '.settings-button',
      '.settings-row::-p-text(Claude 연결)',
      "[aria-label='시프트 도구 권한 묻지 않기']",
      'button::-p-text(모두 되돌리기)',
    ],
    expect: {
      count: { "[role='switch'][aria-checked='true']": 2 },
      posted: [
        { type: 'setClaudeLink', part: 'allowTools', on: true },
        { type: 'resetClaudeLink' },
      ],
    },
  },
  {
    name: 'deck-run',
    feature: '덱 버튼 클릭은 runDeck 전송, 비활성 버튼은 전송하지 않음',
    page: 'panel',
    width: 360,
    messages: [{ type: 'state', state: PANEL_STATE }],
    clicks: [
      ".deck-button:not([aria-disabled='true'])",
      ".deck-button[aria-disabled='true']",
    ],
    expect: { posted: [{ type: 'runDeck', source: 'personal', index: 0 }] },
  },
  {
    name: 'hooks-guide',
    feature: 'hooks가 없으면 세션 자리에 설치 안내, 버튼은 installHooks 전송',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'sessions', hooksInstalled: false, sessions: [], others: [] },
    ],
    clicks: ['button::-p-text(hooks 설치)'],
    expect: { posted: [{ type: 'installHooks' }] },
  },
  {
    name: 'mcp-refresh',
    feature: 'MCP 새로고침 버튼은 refreshMcp 전송',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'mcp',
        servers: [{ name: 'github', source: 'user', status: 'connected' }],
      },
    ],
    clicks: [
      "::-p-xpath(//section[.//h2[text()='MCP']]//button[contains(@class,'codicon-refresh')])",
    ],
    expect: { posted: [{ type: 'refreshMcp' }] },
  },
  {
    name: 'fold-remember',
    feature:
      '접은 그룹은 패널을 다시 열어도 접힌 상태 유지, 인증 필요가 있어 처음엔 펼쳐진 커넥터 그룹 포함',
    page: 'panel',
    width: 360,
    messages: [
      {
        type: 'mcp',
        servers: [
          { name: 'github', source: 'user', status: 'connected' },
          { name: 'Notion', source: 'connector', status: 'needsAuth' },
        ],
      },
    ],
    clicks: ['summary::-p-text(커넥터)'],
    reload: true,
    expect: { count: { 'details[open]': 0 } },
  },
  {
    name: 'setup-save',
    feature:
      '덱 세팅하기: 카드를 켜면 바뀐 개수 표시, 저장은 고른 키로 saveDeck 전송',
    page: 'setup',
    width: 1000,
    messages: [{ type: 'setupState', state: SETUP_STATE }],
    clicks: ['.deck-button::-p-text(Pull)', '.primary-action'],
    expect: {
      text: { '.setup-summary': '개인 2 · 프로젝트 1 · 1개 추가' },
      posted: [
        {
          type: 'saveDeck',
          personal: ['terminal:claude', 'command:git.pull'],
          project: ['script:dev'],
        },
      ],
    },
  },
  {
    name: 'session-shift-dot',
    feature:
      '시프트가 올라온 세션 카드에만 점, 누르면 openShift 전송 (탭은 저절로 열리지 않음)',
    page: 'panel',
    width: 360,
    messages: [
      { type: 'state', state: PANEL_STATE },
      {
        type: 'sessions',
        hooksInstalled: true,
        others: [],
        sessions: [
          {
            sessionId: 's-a',
            terminalId: 'a',
            hasShift: true,
            status: 'working',
            title: '테이블 메모',
            project: 'shop-app',
            needsAnswer: false,
          },
          {
            sessionId: 's-b',
            terminalId: 'b',
            hasShift: false,
            status: 'done',
            title: '메뉴 검색',
            project: 'shop-app',
            needsAnswer: false,
          },
        ],
      },
    ],
    clicks: ['.shift-dot'],
    expect: {
      count: { '.shift-dot': 1 },
      posted: [{ type: 'openShift', sessionId: 's-a' }],
    },
  },
  {
    name: 'shift-plan',
    feature:
      '시프트 1단 계획: 판 칩, 머리(브랜치, 판, 시각, 승인 대기), 앞 판과 단어 비교, 완료 기준 번호, 결정 표, 접힌 체크리스트, 본문 마크다운, 세션으로 이동',
    page: 'shift',
    width: 720,
    messages: [{ type: 'shiftState', state: SHIFT_STATE }],
    clicks: ['.focus-session button'],
    expect: {
      text: {
        '.shift-title': '1단 계획 · 테이블 메모',
        '.plan-status': '승인 대기',
        '.plan-diff summary': 'v1에서 달라진 것',
        '.plan-markdown h2': '구현 순서',
      },
      count: {
        '.plan-version': 2,
        '.criterion': 3,
        '.decision-row': 2,
        'details:not([open]) li': 2,
        '.plan-diff ins': 4,
      },
      posted: [{ type: 'focusSession' }],
    },
  },
  {
    name: 'shift-related',
    feature:
      '시프트 계획 탭: 기어가 찾은 관련 지난 결정, 의견이 없으면 기어에게 검토 받기 버튼으로 compareDecisions 전송',
    page: 'shift',
    width: 720,
    messages: [{ type: 'shiftState', state: RELATED_STATE }],
    clicks: ['.plan-related button'],
    expect: {
      text: { '.plan-related h3': '관련 있어 보이는 지난 결정 1' },
      count: { '.plan-related li': 1, '.plan-opinion': 0 },
      posted: [{ type: 'compareDecisions', version: 2 }],
    },
  },
  {
    name: 'shift-progress',
    feature:
      '시프트 2단 진행: 최신 판의 완료 기준과 결정 목록(판정 없음), 도메인과 테스트 변경 막대',
    page: 'shift',
    width: 720,
    messages: [{ type: 'shiftState', state: SHIFT_STATE }],
    clicks: ['.shift-tab:nth-child(2)'],
    expect: {
      text: {
        '.shift-title': '2단 진행',
        '.change-stat': '도메인 +24 −7',
      },
      count: { '.criterion': 3 },
    },
  },
  {
    name: 'shift-review',
    feature:
      '시프트 3단 리뷰: 차수 칩, 상태별 수, 리뷰한 곳, 꼬리표 그대로, 코드 조각, 재현 경로, 막는 장치, 이력, 에디터에서 열기',
    page: 'shift',
    width: 720,
    messages: [{ type: 'shiftState', state: STAGED_STATE }],
    clicks: ['.shift-tab:nth-child(3)', '.open-file'],
    expect: {
      text: {
        '.shift-title': '3단 리뷰',
        '.review-counts': '1 남음 · 1 새로 · 1 해결',
      },
      count: {
        '.review-round': 2,
        '.finding': 3,
        '.finding-label': 3,
        '[data-highlight=true]': 1,
      },
      posted: [
        {
          type: 'openFile',
          path: 'features/menu/providers/CartProvider.tsx',
          line: 47,
        },
      ],
    },
  },
  {
    name: 'shift-report',
    feature:
      '시프트 4단 리포트: 리포트가 오면 처음 탭, 숫자, 30초 요약, 흐름, 계획과 실제, 확인해 주세요, 테스트, TODO, 프로젝트 리포트 열기',
    page: 'shift',
    width: 720,
    messages: [{ type: 'shiftState', state: STAGED_STATE }],
    clicks: ['.report-link button'],
    expect: {
      text: {
        '.shift-title': '4단 리포트',
        '.report-stats': '커밋 4 · 7 파일 · +182 · −40 · 테스트 6',
      },
      count: { '.flow-row': 3, '.plan-actual': 2, '.report-check': 1 },
      posted: [{ type: 'openFile', path: 'docs/handoff.html' }],
    },
  },
  {
    name: 'shift-show-tab',
    feature:
      '시프트 탭 지정 열기: 리포트까지 올라온 세션도 계획 검토 활동 줄, 계획에서 보기로 열면 계획 탭 (shiftShowTab)',
    page: 'shift',
    width: 720,
    messages: [
      { type: 'shiftState', state: STAGED_STATE },
      { type: 'shiftShowTab', tab: 'plan' },
    ],
    expect: {
      visible: ['.shift-tab[aria-selected=true]:nth-child(1)'],
    },
  },
  {
    name: 'shift-changes',
    feature:
      '시프트 변경: 처음 열 때 loadChanges 요청, 파일별 diff와 추가 삭제 수, 추적 안 하는 새 파일',
    page: 'shift',
    width: 720,
    messages: [
      { type: 'shiftState', state: STAGED_STATE },
      {
        type: 'shiftChanges',
        changes: {
          files: [
            {
              file: 'src/cart.ts',
              added: 1,
              removed: 1,
              lines: ['@@ -1,2 +1,2 @@', ' keep', '-old', '+new'],
            },
          ],
          untracked: ['src/memo.ts'],
        },
      },
    ],
    clicks: ['.shift-tab:nth-child(5)'],
    expect: {
      text: { '.changes-summary': '1 파일 +1 −1' },
      count: { '.changed-file': 1, '.untracked-file': 1 },
      posted: [{ type: 'loadChanges' }],
    },
  },
];
