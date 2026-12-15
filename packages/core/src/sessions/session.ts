import { isRecord } from '../isRecord';
import type { TerminalRef } from '../ports/TerminalGateway';

export type SessionStatus = 'working' | 'waiting' | 'done';

export interface SessionRecord {
  sessionId: string;
  cwd: string;
  status: SessionStatus;
  updatedAt: number;
  /** hook 프로세스와 그 조상 PID, 터미널 셸 PID와 비교해 세션이 뜬 터미널 확인 */
  pids: number[];
}

export interface SessionView {
  sessionId: string;
  terminalId: string;
  status: SessionStatus;
  title: string;
  folder: string;
}

const STATUSES: readonly string[] = ['working', 'waiting', 'done'];

export const parseSessionRecord = (raw: unknown): SessionRecord | undefined =>
  isRecord(raw) &&
  typeof raw.sessionId === 'string' &&
  typeof raw.cwd === 'string' &&
  typeof raw.status === 'string' &&
  STATUSES.includes(raw.status) &&
  typeof raw.updatedAt === 'number' &&
  Array.isArray(raw.pids) &&
  raw.pids.every(Number.isInteger)
    ? (raw as unknown as SessionRecord)
    : undefined;

/** 답변이 필요한 알림 종류, idle_prompt는 응답 60초 뒤의 지연 알림이라 제외 */
export const WAITING_NOTIFICATIONS = new Set([
  'permission_prompt',
  'elicitation_dialog',
  'agent_needs_input',
]);

/** hook stdin의 hook_event_name 기준, 상태와 관계없는 이벤트는 undefined */
export const statusForHookEvent = (
  input: Record<string, unknown>,
): SessionStatus | 'ended' | undefined => {
  switch (input.hook_event_name) {
    case 'SessionStart':
    case 'Stop':
    case 'StopFailure':
      return 'done';
    case 'UserPromptSubmit':
    case 'PostToolUse':
    case 'PostToolUseFailure':
      return 'working';
    case 'PreToolUse':
      return input.tool_name === 'AskUserQuestion' ? 'waiting' : 'working';
    case 'PermissionRequest':
      return 'waiting';
    case 'Notification':
      return WAITING_NOTIFICATIONS.has(String(input.notification_type))
        ? 'waiting'
        : undefined;
    case 'SessionEnd':
      return 'ended';
    default:
      return undefined;
  }
};

/** Claude Code가 제목 앞에 붙이는 상태 기호(별표, 회전 표시) 제거 */
export const cleanTitle = (name: string): string =>
  name.replace(/^[^\p{L}\p{N}]+/u, '').trim();

export const folderName = (cwd: string): string =>
  cwd.split(/[\\/]/).filter(Boolean).pop() ?? cwd;

const STATUS_ORDER: Record<SessionStatus, number> = {
  waiting: 0,
  working: 1,
  done: 2,
};

/**
 * 입력 대기 중에 사용자가 이미 본 세션, 대기에서 벗어나면 빠져서 다음 대기 때 다시 알림
 * viewedTerminalId: 지금 보고 있는 터미널
 */
export const updateSeen = (
  seen: ReadonlySet<string>,
  sessions: readonly SessionView[],
  viewedTerminalId: string | undefined,
): Set<string> =>
  new Set(
    sessions
      .filter(
        (session) =>
          session.status === 'waiting' &&
          (seen.has(session.sessionId) ||
            session.terminalId === viewedTerminalId),
      )
      .map((session) => session.sessionId),
  );

/**
 * 이 창의 터미널에 연결되지 않고 claude가 아직 실행 중인 세션, 다른 창이나 다른 프로젝트
 * pids[0]은 이미 끝난 hook 자신이라 그 위 claudeDepth 단계(hook을 띄운 셸들, claude) 중 하나가 살아 있으면 실행 중 */
export const otherSessions = (
  records: readonly SessionRecord[],
  linked: readonly SessionView[],
  isAlive: (pid: number) => boolean,
  claudeDepth: number,
): SessionRecord[] =>
  records
    .filter(
      (record) =>
        !linked.some((view) => view.sessionId === record.sessionId) &&
        record.pids.slice(1, claudeDepth + 1).some(isAlive),
    )
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.updatedAt - a.updatedAt,
    );

/**
 * 어떤 프로세스(시프트 도구 서버)를 띄운 claude 세션. ancestors는 그 프로세스에서 가까운 조상부터,
 * 기록의 pids(첫 값인 hook 자신 제외)와 가장 가까이 겹치는 세션, 같으면 최근 기록
 */
export const sessionOfAncestors = (
  records: readonly SessionRecord[],
  ancestors: readonly number[],
): SessionRecord | undefined => {
  const distance = (record: SessionRecord): number => {
    const found = record.pids
      .slice(1)
      .map((pid) => ancestors.indexOf(pid))
      .filter((index) => index >= 0);
    return found.length === 0 ? Infinity : Math.min(...found);
  };
  return records
    .map((record) => ({ record, near: distance(record) }))
    .filter(({ near }) => near !== Infinity)
    .sort(
      (a, b) => a.near - b.near || b.record.updatedAt - a.record.updatedAt,
    )[0]?.record;
};

/** 터미널마다 가장 최근 세션 하나, 입력 대기가 맨 위 */
export const linkSessions = (
  records: readonly SessionRecord[],
  terminals: readonly TerminalRef[],
): SessionView[] => {
  const latest = new Map<string, SessionRecord>();
  for (const record of records) {
    const terminal = terminals.find((item) =>
      record.pids.includes(Number(item.id)),
    );
    const current = terminal && latest.get(terminal.id);
    if (terminal && (!current || current.updatedAt < record.updatedAt)) {
      latest.set(terminal.id, record);
    }
  }
  return [...latest]
    .map(([terminalId, record]) => {
      const terminal = terminals.find((item) => item.id === terminalId);
      const folder = folderName(record.cwd);
      return {
        view: {
          sessionId: record.sessionId,
          terminalId,
          status: record.status,
          title: cleanTitle(terminal?.name ?? '') || folder,
          folder,
        },
        updatedAt: record.updatedAt,
      };
    })
    .sort(
      (a, b) =>
        STATUS_ORDER[a.view.status] - STATUS_ORDER[b.view.status] ||
        b.updatedAt - a.updatedAt,
    )
    .map(({ view }) => view);
};
