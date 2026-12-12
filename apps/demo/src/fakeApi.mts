/// <reference lib="dom" />
import type {
  ClaudeLinkState,
  FromSetup,
  FromWebview,
  PanelSettings,
  ToSetup,
  ToWebview,
} from '@clutch/protocol';
import {
  deck,
  deckCards,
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
  | { demo: 'deckSaved'; personal: string[]; project: string[] };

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
  order: ['projects', 'sessions', 'deck', 'servers', 'mcp', 'environment'],
  hidden: [],
  notifyWaiting: true,
  reverseCodeLens: true,
};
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
      toast('시프트 탭 열기');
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
