import { describe, expect, it } from 'vitest';

import { hasClutchHooks, mergeClutchHooks } from '../src/sessions/hookConfig';
import {
  cleanTitle,
  linkSessions,
  otherSessions,
  parseSessionRecord,
  sessionOfAncestors,
  stateForHookEvent,
  updateSeen,
  type SessionView,
  type SessionRecord,
} from '../src/sessions/session';

describe('stateForHookEvent', () => {
  it.each([
    [{ hook_event_name: 'UserPromptSubmit' }, { status: 'working' }],
    [
      { hook_event_name: 'PreToolUse', tool_name: 'Bash' },
      { status: 'working' },
    ],
    [
      { hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion' },
      { status: 'waiting', reason: 'question' },
    ],
    [
      { hook_event_name: 'PermissionRequest' },
      { status: 'waiting', reason: 'permission' },
    ],
    [
      {
        hook_event_name: 'Notification',
        notification_type: 'permission_prompt',
      },
      { status: 'waiting', reason: 'permission' },
    ],
    [
      {
        hook_event_name: 'Notification',
        notification_type: 'elicitation_dialog',
      },
      { status: 'waiting', reason: 'question' },
    ],
    [
      {
        hook_event_name: 'Notification',
        notification_type: 'agent_needs_input',
      },
      { status: 'waiting' },
    ],
    [
      { hook_event_name: 'Notification', notification_type: 'idle_prompt' },
      undefined,
    ],
    [{ hook_event_name: 'Stop' }, { status: 'done' }],
    [{ hook_event_name: 'StopFailure' }, { status: 'done', reason: 'failed' }],
    [{ hook_event_name: 'SessionEnd' }, 'ended'],
    [{ hook_event_name: 'PreCompact' }, undefined],
  ])('%o -> %o', (input, expected) => {
    expect(stateForHookEvent(input)).toEqual(expected);
  });
});

describe('cleanTitle', () => {
  it('앞의 상태 기호 제거', () => {
    expect(cleanTitle('✳ Patches 리뷰')).toBe('Patches 리뷰');
    expect(cleanTitle('⠂ 작업 중 제목')).toBe('작업 중 제목');
    expect(cleanTitle('bash')).toBe('bash');
  });
});

const record = (overrides: Partial<SessionRecord>): SessionRecord => ({
  sessionId: 's1',
  cwd: 'C:\\work\\rn',
  status: 'done',
  updatedAt: 1,
  pids: [900, 100, 1],
  ...overrides,
});

describe('parseSessionRecord', () => {
  it('이유가 없는 예전 기록은 그대로, 모르는 이유는 제외', () => {
    expect(parseSessionRecord(record({}))).toEqual(record({}));
    expect(
      parseSessionRecord(record({ status: 'waiting', reason: 'question' })),
    ).toEqual(record({ status: 'waiting', reason: 'question' }));
    expect(parseSessionRecord({ ...record({}), reason: 'x' })).toBeUndefined();
  });
});

describe('linkSessions', () => {
  const terminals = [
    { id: '100', name: '✳ Patches 리뷰', namedByCreator: false },
    { id: '200', name: 'bash', namedByCreator: false },
  ];

  it('조상 PID에 터미널 셸 PID가 있는 세션만, 터미널마다 최근 하나, 입력 대기가 먼저', () => {
    const views = linkSessions(
      [
        record({ sessionId: 'old', updatedAt: 1 }),
        record({ sessionId: 'new', updatedAt: 5 }),
        record({
          sessionId: 'b',
          pids: [300, 200],
          status: 'waiting',
          reason: 'permission',
          updatedAt: 2,
        }),
        record({ sessionId: 'gone', pids: [999] }),
      ],
      terminals,
    );
    expect(views).toEqual([
      {
        sessionId: 'b',
        terminalId: '200',
        status: 'waiting',
        reason: 'permission',
        title: 'bash',
        folder: 'rn',
      },
      {
        sessionId: 'new',
        terminalId: '100',
        status: 'done',
        title: 'Patches 리뷰',
        folder: 'rn',
      },
    ]);
  });
});

describe('sessionOfAncestors', () => {
  it('claude 프로세스로 겹치는 세션, 같은 터미널의 지난 세션보다 우선', () => {
    // 시프트 서버 -> claude(50) -> 터미널 셸(10)
    const ancestors = [99, 50, 10, 1];
    const found = sessionOfAncestors(
      [
        record({ sessionId: 'old', pids: [7, 8, 40, 10], updatedAt: 9 }),
        record({ sessionId: 'now', pids: [7, 60, 50, 10], updatedAt: 2 }),
        record({ sessionId: 'far', pids: [7, 70] }),
      ],
      ancestors,
    );
    expect(found?.sessionId).toBe('now');
    expect(sessionOfAncestors([], ancestors)).toBeUndefined();
  });
});

describe('otherSessions', () => {
  const linked: SessionView[] = [
    {
      sessionId: 'here',
      terminalId: '100',
      status: 'done',
      title: 'a',
      folder: 'rn',
    },
  ];

  it('이 창에 연결된 세션과 claude가 끝난 세션은 제외, 입력 대기가 먼저', () => {
    const alive = new Set([10, 21]);
    const others = otherSessions(
      [
        record({ sessionId: 'here', pids: [1, 10] }),
        record({ sessionId: 'dead', pids: [1, 30, 31] }),
        record({ sessionId: 'idle', pids: [1, 10], updatedAt: 9 }),
        record({ sessionId: 'ask', pids: [1, 20, 21], status: 'waiting' }),
        // 살아 있는 터미널 셸(세 번째 위)은 실행 중 판단에서 제외
        record({ sessionId: 'shell', pids: [1, 30, 31, 10] }),
      ],
      linked,
      (pid) => alive.has(pid),
      2,
    );
    expect(others.map((item) => item.sessionId)).toEqual(['ask', 'idle']);
  });

  it('Windows는 claude가 hook 세 단계 위, 그 위 터미널 셸은 제외', () => {
    const alive = new Set([40, 50]);
    const others = otherSessions(
      [
        record({ sessionId: 'win', pids: [1, 30, 31, 40] }),
        record({ sessionId: 'shell', pids: [1, 30, 31, 32, 50] }),
      ],
      linked,
      (pid) => alive.has(pid),
      3,
    );
    expect(others.map((item) => item.sessionId)).toEqual(['win']);
  });
});

describe('mergeClutchHooks', () => {
  const command = 'node "C:/x/clutch-claude-hook.js" "C:/x/sessions"';

  it('다른 설정과 hooks는 유지하고 Clutch 항목 추가', () => {
    const userHook = {
      matcher: 'Bash',
      hooks: [{ type: 'command', command: 'echo hi' }],
    };
    const merged = mergeClutchHooks(
      { model: 'opus', hooks: { PreToolUse: [userHook] } },
      command,
    );
    expect(merged.model).toBe('opus');
    const preToolUse = (merged.hooks as Record<string, unknown[]>).PreToolUse;
    expect(preToolUse).toEqual([
      userHook,
      { matcher: '*', hooks: [{ type: 'command', command, timeout: 30 }] },
    ]);
  });

  it('다시 설치하면 이전 Clutch 항목을 교체, 결과가 같음', () => {
    const once = mergeClutchHooks({}, 'node "old/clutch-claude-hook.js"');
    const twice = mergeClutchHooks(mergeClutchHooks(once, command), command);
    expect(twice).toEqual(mergeClutchHooks({}, command));
  });
});

describe('hasClutchHooks', () => {
  it('설치한 설정에서만 true', () => {
    const command = 'node "C:/x/clutch-claude-hook.js" "C:/x/sessions"';
    expect(hasClutchHooks(mergeClutchHooks({ model: 'opus' }, command))).toBe(
      true,
    );
    expect(
      hasClutchHooks({
        hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo' }] }] },
      }),
    ).toBe(false);
    expect(hasClutchHooks(undefined)).toBe(false);
  });
});

describe('updateSeen', () => {
  const view = (sessionId: string, status: SessionView['status']) => ({
    sessionId,
    terminalId: `t${sessionId}`,
    status,
    title: sessionId,
    folder: 'app',
  });

  it('보고 있는 터미널의 입력 대기 세션은 본 것으로 기록', () => {
    const sessions = [view('1', 'waiting'), view('2', 'waiting')];
    expect([...updateSeen(new Set(), sessions, 't1')]).toEqual(['1']);
  });

  it('본 세션은 입력 대기 동안 유지, 대기에서 벗어나면 빠져 다음 대기 때 다시 알림', () => {
    const seen = new Set(['1']);
    expect([...updateSeen(seen, [view('1', 'waiting')], undefined)]).toEqual([
      '1',
    ]);
    const afterAnswer = updateSeen(seen, [view('1', 'working')], undefined);
    expect([...afterAnswer]).toEqual([]);
    expect([
      ...updateSeen(afterAnswer, [view('1', 'waiting')], undefined),
    ]).toEqual([]);
  });
});
