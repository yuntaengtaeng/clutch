import type { ServerCard } from '../../panel/messages';
import { actionButton, el, section, skeleton } from '../dom';
import { vscode } from '../vscodeApi';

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

/** servers가 undefined면 첫 목록을 읽는 중 */
export const renderServers = (
  servers: ServerCard[] | undefined,
  failed = false,
): HTMLElement => {
  const empty = failed ? '포트 목록을 읽지 못함' : '실행 중인 개발 서버 없음';
  return section(
    '서버',
    servers === undefined
      ? skeleton(2)
      : servers.length === 0
        ? el('p', 'empty', empty)
        : el('div', 'server-list', ...servers.map(renderServerRow)),
  );
};
