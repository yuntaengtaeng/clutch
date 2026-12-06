import type { SessionCard, SessionMenuContext } from '../../panel/messages';
import { actionButton, el, section } from '../dom';
import { vscode } from '../vscodeApi';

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

/** 입력 대기 세션이 없으면 빈 문자열 */
export const renderBanner = (waiting: SessionCard[]): HTMLElement | '' => {
  const first = waiting[0];
  if (first === undefined) return '';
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
  return banner;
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

/** hooks가 있고 세션이 없으면 빈 문자열 */
export const renderSessions = (
  sessions: SessionCard[],
  hooksInstalled: boolean,
): HTMLElement | '' => {
  if (!hooksInstalled) return renderHookGuide();
  return sessions.length === 0
    ? ''
    : section(
        '세션',
        el('div', 'session-list', ...sessions.map(renderSessionRow)),
      );
};
