import { ALL_CATEGORY } from '../../core/projects/project';
import type { PanelState, ToWebview } from '../panel/messages';
import { renderDeck } from './sections/deck';
import { renderEnvironment } from './sections/environment';
import { renderMcp } from './sections/mcp';
import { renderProjects } from './sections/projects';
import { renderServers } from './sections/servers';
import { renderBanner, renderSessions } from './sections/sessions';
import { updateState, vscode } from './vscodeApi';

const bannerArea = document.createElement('div');
bannerArea.className = 'banner-area';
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

const render = (): void => {
  if (panelState === undefined) return;
  const known = [...panelState.categories, ALL_CATEGORY];
  if (!known.includes(category)) category = ALL_CATEGORY;
  // 다시 그려도 카드 줄의 가로 스크롤 위치 유지
  const scrollLeft = projectArea.querySelector('.cards')?.scrollLeft ?? 0;
  projectArea.replaceChildren(
    renderProjects(panelState, category, (selected) => {
      category = selected;
      updateState({ category });
      render();
    }),
  );
  projectArea.querySelector('.cards')?.scrollTo({ left: scrollLeft });
  deckArea.replaceChildren(renderDeck(panelState));
};

window.addEventListener('message', (event: MessageEvent<ToWebview>) => {
  switch (event.data.type) {
    case 'state':
      panelState = event.data.state;
      render();
      return;
    case 'servers':
      serverArea.replaceChildren(
        renderServers(event.data.servers, event.data.failed),
      );
      return;
    case 'sessions': {
      const { sessions, hooksInstalled } = event.data;
      const banner = renderBanner(
        sessions.filter((session) => session.status === 'waiting'),
      );
      bannerArea.hidden = banner === '';
      bannerArea.replaceChildren(banner);
      sessionArea.replaceChildren(renderSessions(sessions, hooksInstalled));
      return;
    }
    case 'mcp':
      mcpArea.replaceChildren(renderMcp(event.data.servers));
      return;
    case 'environment':
      envArea.replaceChildren(renderEnvironment(event.data.groups));
      return;
    default: {
      // 메시지 종류를 추가하고 처리를 빠뜨리면 컴파일 오류
      const unhandled: never = event.data;
      return unhandled;
    }
  }
});

serverArea.replaceChildren(renderServers(undefined));
mcpArea.replaceChildren(renderMcp(undefined));
envArea.replaceChildren(renderEnvironment(undefined));

vscode.postMessage({ type: 'ready' });
