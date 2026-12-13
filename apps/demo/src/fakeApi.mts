/// <reference lib="dom" />
import {
  decisionFromProposal,
  settledLine,
  type GearProposal,
} from '@clutch/core/gear/chatReply';
import { gearModels } from '@clutch/core/gear/gearSettings';
import { heartbeatHours } from '@clutch/core/gear/heartbeat';
import { noticeEvent } from '@clutch/core/gear/chatEvents';
import {
  closesWhenSeen,
  isOpenNotice,
  type GearRecord,
} from '@clutch/core/gear/records';
import { panelOrder } from '@clutch/core/panel/panelLayout';
import type {
  ClaudeLinkState,
  FromSetup,
  FromWebview,
  GearCard,
  PanelSettings,
  ToSetup,
  ToWebview,
} from '@clutch/protocol';
import {
  deck,
  deckCards,
  gearDecisions,
  mcpServers,
  otherSessions,
  panelState,
  servers,
  sessions,
  setupState,
} from './demoData.mts';

/** 데모 페이지(index.html)와 주고받는 알림 */
export type DemoNotice =
  | { demo: 'toast'; text: string }
  | { demo: 'deckSaved'; personal: string[]; project: string[] }
  /** 에디터 hover의 기어에게 기록 누르기 흉내 */
  | { demo: 'recordAt' };

const notify = (notice: DemoNotice): void => parent.postMessage(notice, '*');
const toast = (text: string): void => notify({ demo: 'toast', text });
const send = (message: ToWebview | ToSetup): void =>
  window.postMessage(message, '*');
const later = (ms: number, run: () => void): void => {
  setTimeout(run, ms);
};

let openId = '1';
let link: ClaudeLinkState = { hooks: true, mcp: true, allowTools: false };
let settings: PanelSettings = {
  order: panelOrder(undefined),
  hidden: [],
  notifyWaiting: true,
  reverseCodeLens: true,
  gearEnabled: true,
  gearAutoCompare: true,
  gearModels: gearModels(undefined),
  heartbeatHours: heartbeatHours(undefined),
  heartbeatSources: [],
};
let gear: GearCard = {
  enabled: true,
  mood: 'pleased',
  moodLabel: '헤헤',
  line: '다녀오신 사이 2가지 있었어요',
  openCount: 1,
  busy: false,
  records: [
    {
      id: 'catchUp:1',
      kind: 'notice',
      topic: 'catchUp',
      at: Date.now() - 60_000,
      title: '다녀오신 사이 2가지 있었어요',
      detail:
        '결제 리팩터 세션이 답을 기다리고 있어요\n로그인 버그 시프트에 새 항목이 올라왔어요',
      state: 'open',
    },
    {
      id: 'task:1',
      kind: 'task',
      at: Date.now() - 120_000,
      title: '주문 취소 버그',
      detail: '주문 취소 후 목록이 갱신되지 않는 버그를 고쳐 줘',
      terminalName: 'fix-order-cancel',
      state: 'open',
    },
  ],
  memory: ['커밋 메시지는 한국어로'],
  chat: [
    {
      at: Date.now() - 86_400_000,
      role: 'event',
      text: '계획 승인 · 테이블 메모 계획 v2, 결정 2개를 지식에 남겼어요',
      event: {
        key: 'planApproved:테이블 메모 계획 v2',
        target: { kind: 'view', view: 'knowledge' },
      },
    },
    {
      at: Date.now() - 300_000,
      role: 'event',
      text: 'R 리버스 · payment.ts › retryPay',
      event: {
        key: 'reverse:payment.ts:12',
        target: {
          kind: 'reverse',
          uri: 'file:///shop-app/src/payment/payment.ts',
          line: 11,
          symbol: 'retryPay',
        },
      },
    },
    {
      at: Date.now() - 299_000,
      role: 'gear',
      text: 'PG 서버가 초당 한 번만 받아서 재시도 간격을 1500ms로 늘렸어요 (PR #42)',
    },
    {
      at: Date.now() - 200_000,
      role: 'event',
      text: '계획 검토 · 테이블 메모 v2',
      event: {
        key: 'planCheck:s-a:2',
        target: { kind: 'shift', sessionId: 's-a', tab: 'plan' },
      },
    },
    {
      at: Date.now() - 199_000,
      role: 'gear',
      text: '부딪히는 곳은 안 보여요',
    },
    {
      at: Date.now() - 120_000,
      role: 'event',
      text: '맡긴 일 · fix-order-cancel',
      event: { key: 'task:1', target: { kind: 'view', view: 'task' } },
    },
  ],
  location: { file: 'src/payment/payment.ts', symbol: 'retryPay', line: 12 },
  decisions: gearDecisions(),
  usageToday: '아직 없음',
};

/** 데모 기어 답, 남겨 달라거나 기억해 달라는 말에만 제안 */
const demoProposal = (
  text: string,
  attached: boolean,
): { reply: string; proposal?: GearProposal } => {
  if (/기억|잊지/.test(text))
    return {
      reply: '이렇게 정리했어요',
      proposal: { kind: 'memory', title: '말투', text },
    };
  if (!/남겨|기록/.test(text))
    return { reply: '데모에서는 claude를 부르지 않아요' };
  if (!attached) return { reply: '그 코드 줄에 커서를 두고 다시 말해 주세요' };
  return {
    reply: 'retryPay의 재시도 간격을 이렇게 정리했어요',
    proposal: {
      kind: 'knowledge',
      title: '재시도 간격',
      text: '1500ms, 서버가 초당 한 번만 받음',
    },
  };
};

const settleProposal = (at: number, accepted: boolean): void => {
  const entry = gear.chat.find((item) => item.at === at);
  if (entry?.proposal === undefined) return;
  if (accepted && entry.proposal.kind === 'memory')
    gear = {
      ...gear,
      memory: [
        ...gear.memory,
        `${entry.proposal.title}: ${entry.proposal.text}`,
      ],
    };
  if (accepted && entry.proposal.kind === 'knowledge' && entry.location) {
    toast('결정 기록에 추가하고 CodeLens 갱신');
    gear = {
      ...gear,
      decisions: [
        decisionFromProposal(entry.proposal, entry.location, {
          at: new Date().toISOString(),
          author: 'me',
          repo: 'shop-app',
        }),
        ...gear.decisions,
      ],
    };
  }
  gear = {
    ...gear,
    chat: [
      ...gear.chat,
      {
        at: Date.now(),
        role: 'gear',
        text: settledLine(entry.proposal, entry.location, accepted),
        settles: { at, accepted },
      },
    ],
  };
  sendGear();
};
const sendGear = (): void => send({ type: 'gear', gear });
let sessionList = sessions();
let serverList = servers();

const sendSessions = (): void =>
  send({
    type: 'sessions',
    sessions: sessionList,
    others: otherSessions(),
    hooksInstalled: true,
  });

const answer = (terminalId: string): void => {
  const session = sessionList.find((item) => item.terminalId === terminalId);
  if (session === undefined) return;
  toast(`"${session.title}" 터미널로 이동`);
  // 실제 확장처럼 본 세션은 배너에서 빠지고 상태는 답할 때까지 입력 대기
  sessionList = sessionList.map((item) =>
    item.terminalId === terminalId ? { ...item, needsAnswer: false } : item,
  );
  later(300, sendSessions);
};

const panel = (message: FromWebview): void => {
  switch (message.type) {
    case 'ready':
      send({ type: 'state', state: panelState(openId) });
      sendSessions();
      send({ type: 'servers', servers: serverList, failed: false });
      send({ type: 'mcp', servers: mcpServers() });
      send({ type: 'environment', groups: [] });
      send({ type: 'settings', settings });
      send({ type: 'claudeLink', link });
      sendGear();
      return;
    case 'openProject': {
      const project = panelState(openId).projects.find(
        (item) => item.id === message.id,
      );
      openId = message.id;
      toast(`${project?.name ?? ''} 창으로 이동`);
      send({ type: 'state', state: panelState(openId) });
      return;
    }
    case 'runDeck': {
      const card = deckCards().find(
        (item) =>
          item.source === message.source && item.index === message.index,
      );
      toast(card?.tooltip ?? `${card?.label ?? ''} 실행`);
      return;
    }
    case 'nextWaitingSession': {
      const waiting = sessionList.find((item) => item.status === 'waiting');
      if (waiting !== undefined) answer(waiting.terminalId);
      return;
    }
    case 'showTerminal':
      answer(message.terminalId);
      return;
    case 'openSessionFolder':
      toast(`${message.root} 창으로 이동`);
      return;
    case 'openShift':
      toast(message.tab === 'plan' ? '시프트 계획 탭 열기' : '시프트 탭 열기');
      return;
    case 'openServer':
      toast(`브라우저에서 localhost:${message.port} 열기`);
      return;
    case 'killServer':
      serverList = serverList.filter(
        (item) => item.port !== message.server.port,
      );
      toast(`${message.server.port} 포트 서버 종료`);
      send({ type: 'servers', servers: serverList, failed: false });
      return;
    case 'refreshMcp':
      send({ type: 'mcp', servers: undefined });
      later(800, () => send({ type: 'mcp', servers: mcpServers() }));
      return;
    case 'refreshEnvironment':
      send({ type: 'environment', groups: undefined });
      later(800, () => send({ type: 'environment', groups: [] }));
      return;
    case 'addProject':
      toast('폴더 선택 창에서 프로젝트 추가');
      return;
    case 'moveDeckButton':
      toast(`덱 버튼 ${message.from + 1}번째를 ${message.to + 1}번째로`);
      return;
    case 'addDeckButton':
      toast('준비된 버튼이나 직접 입력한 명령을 골라 덱에 추가');
      return;
    case 'openFile':
      toast(`${message.path} 열기`);
      return;
    case 'updateSettings':
      settings = message.settings;
      send({ type: 'settings', settings });
      return;
    case 'setClaudeLink':
      link = { ...link, [message.part]: message.on };
      toast('실제 확장에서는 바뀔 내용을 diff로 보여 주고 확인 후 적용');
      send({ type: 'claudeLink', link });
      return;
    case 'resetClaudeLink':
      link = { hooks: false, mcp: false, allowTools: false };
      toast('Claude 설정에서 Clutch 항목을 모두 제거');
      send({ type: 'claudeLink', link });
      return;
    case 'gearSend': {
      const { location } = message;
      const { reply, proposal } = demoProposal(
        message.text,
        location !== undefined,
      );
      gear = {
        ...gear,
        chat: [
          ...gear.chat,
          {
            at: Date.now(),
            role: 'user',
            text: message.text,
            ...(location !== undefined && { location }),
          },
          {
            at: Date.now() + 1,
            role: 'gear',
            text: reply,
            ...(proposal !== undefined && {
              proposal,
              ...(proposal.kind === 'knowledge' && { location }),
            }),
          },
        ],
      };
      sendGear();
      return;
    }
    case 'gearAcceptProposal':
      settleProposal(message.at, true);
      return;
    case 'gearDeclineProposal':
      settleProposal(message.at, false);
      return;
    case 'gearDispatch':
      toast('기어가 worktree 이름과 첫 입력을 추천해 일 탭에 추가');
      return;
    case 'gearOpenRecord':
      toast('알림이 가리키는 세션의 시프트 탭 열기');
      return;
    case 'openReverse':
      toast(`에디터에서 ${message.line + 1}행 리버스 다시 열기`);
      return;
    case 'gearCloseRecord':
    case 'gearSeen': {
      const closes = (record: GearRecord): boolean =>
        message.type === 'gearSeen'
          ? isOpenNotice(record) && closesWhenSeen(record)
          : record.id === message.id;
      const closed = gear.records.filter(
        (record) => isOpenNotice(record) && closes(record),
      );
      gear = {
        ...gear,
        openCount: 0,
        records: gear.records.map((record) =>
          closes(record) ? { ...record, state: 'closed' } : record,
        ),
        chat: [
          ...gear.chat,
          ...closed.flatMap((record) => {
            const line = noticeEvent(record);
            return line === undefined
              ? []
              : [{ at: Date.now(), role: 'event' as const, ...line }];
          }),
        ],
      };
      sendGear();
      return;
    }
    case 'gearAddMemory':
      gear = { ...gear, memory: [...gear.memory, message.text] };
      sendGear();
      return;
    case 'gearRemoveMemory':
      gear = {
        ...gear,
        memory: gear.memory.filter((_line, at) => at !== message.index),
      };
      sendGear();
      return;
    case 'installHooks':
      toast('~/.claude/settings.json에 hook 추가');
      return;
    default: {
      const unhandled: never = message;
      return unhandled;
    }
  }
};

const setup = (message: FromSetup): void => {
  switch (message.type) {
    case 'setupReady':
      send({ type: 'setupState', state: setupState() });
      return;
    case 'saveDeck':
      deck.personal = message.personal;
      deck.project = message.project;
      toast('덱 저장, 사이드바 패널에 바로 반영');
      notify({
        demo: 'deckSaved',
        personal: message.personal,
        project: message.project,
      });
      send({ type: 'setupState', state: setupState() });
      return;
    case 'closeSetup':
      toast('실제 확장에서는 탭을 닫고 사이드바 패널로 이동');
      return;
    default: {
      const unhandled: never = message;
      return unhandled;
    }
  }
};

const isSetup = location.pathname.endsWith('setup.html');

// 세팅 탭에서 저장한 덱을 사이드바에 반영, 데모 페이지가 전달
window.addEventListener('message', (event: MessageEvent<DemoNotice>) => {
  if (!isSetup && event.data.demo === 'recordAt') {
    gear = {
      ...gear,
      location: {
        file: 'src/order/cancelOrder.ts',
        symbol: 'cancelOrder',
        line: 41,
      },
    };
    sendGear();
    send({ type: 'gearOpenChat' });
  }
  if (!isSetup && event.data.demo === 'deckSaved') {
    deck.personal = event.data.personal;
    deck.project = event.data.project;
    send({ type: 'state', state: panelState(openId) });
  }
});

(window as unknown as { acquireVsCodeApi: () => unknown }).acquireVsCodeApi =
  () => ({
    getState: () => undefined,
    setState: () => {},
    postMessage: (message: FromWebview | FromSetup) => {
      if (isSetup) setup(message as FromSetup);
      else panel(message as FromWebview);
    },
  });
