import { describe, expect, it } from 'vitest';

import {
  closeConflicts,
  closesWhenSeen,
  mergeRecords,
  upsertRecord,
  type GearRecord,
} from '../src/gear/records';
import {
  codeAround,
  decisionFromProposal,
  decisionOrigin,
  locationLabel,
  locationName,
  parseChatReply,
  proposalState,
  settledLine,
} from '../src/gear/chatReply';
import {
  noticeEvent,
  planApprovedEvents,
  planCheckEvent,
  repeatsLastEvent,
  reverseEvent,
  taskEvent,
} from '../src/gear/chatEvents';
import { moodOf } from '../src/gear/mood';
import { chatPrompt } from '../src/gear/prompts';
import { relatedToPlan } from '../src/gear/relatedDecisions';
import { gearArgs, parseGearOutput } from '../src/gear/runner';
import { todayUsage, usageText } from '../src/gear/usage';
import type { DecisionRecord } from '../src/reverse/decisions';

describe('gear runner', () => {
  it('세션 저장 없이, 기본 도구와 내 MCP 없이', () => {
    const args = gearArgs({ model: 'haiku', systemPromptFile: '/g/rules.md' });
    expect(args).toEqual([
      '-p',
      '--model',
      'haiku',
      '--no-session-persistence',
      '--output-format',
      'json',
      '--system-prompt-file',
      '/g/rules.md',
      '--strict-mcp-config',
      '--tools',
      '',
    ]);
  });

  it('권한 파일이 있으면 내 MCP와 커넥터를 불러 그 파일로 허용', () => {
    const args = gearArgs({
      model: 'haiku',
      systemPromptFile: '/g/rules.md',
      settingsFile: '/g/settings.json',
    });
    expect(args).toContain('/g/settings.json');
    expect(args).not.toContain('--strict-mcp-config');
  });

  it('json 결과의 글과 토큰, 캐시도 입력에 포함', () => {
    const reply = parseGearOutput(
      JSON.stringify({
        type: 'result',
        subtype: 'success',
        is_error: false,
        result: ' 기록 없음 ',
        total_cost_usd: 0.002,
        usage: {
          input_tokens: 10,
          cache_read_input_tokens: 100,
          cache_creation_input_tokens: 5,
          output_tokens: 7,
        },
      }),
    );
    expect(reply).toEqual({
      text: '기록 없음',
      usage: { inputTokens: 115, outputTokens: 7 },
      isError: false,
    });
    expect(parseGearOutput('Error: not logged in').isError).toBe(true);
  });

  it('구조화된 답은 --json-schema로 받고 structured_output에서 읽음', () => {
    const args = gearArgs({
      model: 'haiku',
      systemPromptFile: '/g/rules.md',
      jsonSchema: '{"type":"object"}',
    });
    expect(args.slice(-2)).toEqual(['--json-schema', '{"type":"object"}']);
    const reply = parseGearOutput(
      JSON.stringify({
        subtype: 'success',
        is_error: false,
        result: '{"reply":"네"}',
        structured_output: { reply: '네' },
      }),
    );
    expect(reply.structured).toEqual({ reply: '네' });
  });
});

describe('gear chat reply', () => {
  const location = { file: 'src/pay/payment.ts', symbol: 'retryPay', line: 12 };
  const knowledge = {
    kind: 'knowledge' as const,
    title: '재시도 간격',
    text: '1500ms, 서버가 초당 한 번만 받음',
  };

  it('답과 제안 해석, 모양이 다르면 undefined', () => {
    expect(parseChatReply({ reply: ' 네 ' }, false)).toEqual({ reply: '네' });
    expect(
      parseChatReply({ reply: '정리했어요', proposal: knowledge }, true),
    ).toEqual({ reply: '정리했어요', proposal: knowledge });
    expect(parseChatReply({ text: '네' }, false)).toBeUndefined();
    expect(parseChatReply(undefined, false)).toBeUndefined();
  });

  it('위치 없는 지식 제안과 빈 제안은 제외, 기억은 위치 없이도', () => {
    expect(parseChatReply({ reply: '네', proposal: knowledge }, false)).toEqual(
      { reply: '네' },
    );
    expect(
      parseChatReply(
        { reply: '네', proposal: { kind: 'memory', title: '', text: 'x' } },
        false,
      ),
    ).toEqual({ reply: '네' });
    expect(
      parseChatReply(
        {
          reply: '네',
          proposal: { kind: 'memory', title: '커밋', text: '한국어로' },
        },
        false,
      )?.proposal?.kind,
    ).toBe('memory');
  });

  it('위치 글자, 심볼이 없으면 줄', () => {
    expect(locationLabel(location)).toBe('payment.ts › retryPay');
    expect(locationLabel({ file: 'src\\pay\\payment.ts', line: 12 })).toBe(
      'payment.ts 12행',
    );
    expect(locationName(location)).toBe('retryPay');
    expect(locationName({ file: 'src/pay/payment.ts', line: 3 })).toBe(
      'payment.ts',
    );
  });

  it('커서 주변 코드, 파일 끝에서 잘림', () => {
    const text = ['a', 'b', 'c', 'd', 'e'].join('\r\n');
    expect(codeAround(text, 2, 1)).toBe('1  a\n2> b\n3  c');
    expect(codeAround(text, 5, 6).split('\n')).toHaveLength(5);
  });

  it('제안 상태와 정해진 말', () => {
    const chat = [
      { at: 1, role: 'gear' as const, text: '정리', proposal: knowledge },
      {
        at: 2,
        role: 'gear' as const,
        text: '견줘 볼게요',
        settles: { at: 1, accepted: true },
      },
    ];
    expect(proposalState(chat, 1)).toBe('saved');
    expect(proposalState(chat.slice(0, 1), 1)).toBe('pending');
    expect(settledLine(knowledge, location, true)).toBe(
      'retryPay 쪽을 건드리는 계획이 오면 이 기록과 견줘 볼게요',
    );
    expect(
      settledLine({ kind: 'memory', title: 'a', text: 'b' }, undefined, true),
    ).toBe('앞으로 그렇게 할게요');
    expect(settledLine(knowledge, location, false)).toBe(
      '알겠어요. 고쳐서 다시 말해 주시면 다시 정리할게요',
    );
  });

  it('지식 제안은 내 기록 결정으로', () => {
    const record = decisionFromProposal(knowledge, location, {
      at: '2026-12-13T00:00:00.000Z',
      author: 'me',
      repo: 'shop-app',
    });
    expect(record).toEqual({
      at: '2026-12-13T00:00:00.000Z',
      author: 'me',
      repo: 'shop-app',
      files: ['src/pay/payment.ts'],
      symbols: ['retryPay'],
      question: '재시도 간격',
      decision: '1500ms, 서버가 초당 한 번만 받음',
      source: '내 기록',
    });
    expect(decisionOrigin(record)).toBe('내 기록');
    expect(decisionOrigin({ ...record, source: '메모 계획 v2' })).toBe(
      '계획 결정',
    );
    expect(decisionOrigin({ ...record, imported: true })).toBe('가져온 기록');
  });
});

describe('gear usage', () => {
  it('오늘 것만 모델별로', () => {
    const now = new Date(2026, 11, 13, 15).getTime();
    const usage = todayUsage(
      [
        {
          at: now - 1000,
          job: 'chat',
          model: 'haiku',
          inputTokens: 9000,
          outputTokens: 500,
        },
        {
          at: now - 2000,
          job: 'chat',
          model: 'haiku',
          inputTokens: 2000,
          outputTokens: 500,
        },
        {
          at: now - 86_400_000,
          job: 'chat',
          model: 'sonnet',
          inputTokens: 1,
          outputTokens: 1,
        },
      ],
      now,
    );
    expect(usageText(usage)).toBe('Haiku 2번 · 약 12k');
  });
});

describe('gear records, mood', () => {
  const conflict: GearRecord = {
    id: 'c1',
    kind: 'notice',
    topic: 'conflict',
    at: 1,
    title: '충돌',
    sessionId: 's',
    version: 2,
    state: 'open',
  };

  it('새 판이 오면 그 전 판의 충돌 알림 닫기', () => {
    expect(closeConflicts([conflict], 's', 2)[0]!.state).toBe('closed');
    expect(closeConflicts([conflict], 's', 1)[0]!.state).toBe('open');
    expect(
      upsertRecord([conflict], { ...conflict, title: '바뀜' }),
    ).toHaveLength(1);
  });

  it('다른 창 기록과 병합, 닫힘은 남기고 새 기록은 추가', () => {
    const catchUp: GearRecord = {
      id: 'u1',
      kind: 'notice',
      topic: 'catchUp',
      at: 1,
      title: '다녀오신 사이',
      state: 'open',
    };
    const merged = mergeRecords(
      [conflict, catchUp],
      [
        { ...conflict, state: 'closed' },
        { ...catchUp, id: 'u2' },
      ],
      2,
    );
    expect(merged.map((record) => [record.id, record.state])).toEqual([
      ['c1', 'closed'],
      ['u2', 'open'],
      ['u1', 'open'],
    ]);
    expect(
      mergeRecords(
        [{ ...conflict, at: 5 }],
        [{ ...conflict, state: 'closed' }],
        5,
      )[0]!.state,
    ).toBe('open');
  });

  it('30일 넘은 닫힌 기록은 정리', () => {
    const day = 24 * 60 * 60_000;
    const closed = { ...conflict, state: 'closed' as const };
    expect(mergeRecords([closed], [], 1 + 31 * day)).toEqual([]);
    expect(mergeRecords([closed], [], 1 + 29 * day)).toHaveLength(1);
    expect(mergeRecords([conflict], [], 1 + 31 * day)).toHaveLength(1);
  });

  it('시트를 보고 닫으면 다녀오신 사이와 소식만 닫기', () => {
    expect(closesWhenSeen(conflict)).toBe(false);
    expect(closesWhenSeen({ ...conflict, topic: 'catchUp' })).toBe(true);
    expect(closesWhenSeen({ ...conflict, topic: 'heartbeat' })).toBe(true);
  });

  it('일하는 중, 충돌, 조용함 순서', () => {
    const base = {
      openConflicts: 1,
      openNotices: 0,
      justReturned: false,
      lastFailed: false,
      lastNoRecord: false,
      activeSessions: 0,
    };
    expect(moodOf({ ...base, activity: 'reverse' })).toBe('digging');
    expect(moodOf(base)).toBe('conflict');
    expect(moodOf({ ...base, openConflicts: 0 })).toBe('sleeping');
    expect(moodOf({ ...base, openConflicts: 0, activeSessions: 1 })).toBe(
      'idle',
    );
  });
});

describe('relatedToPlan', () => {
  const lock: DecisionRecord = {
    at: '2026-11-02T00:00:00.000Z',
    author: 'me',
    repo: 'shop',
    question: '결제 뒤 주문',
    decision: '결제가 끝나면 주문을 잠근다',
    source: '결제 잠금 계획 v1',
  };

  it('낱말 2개 이상 겹치면 관련, 같은 계획의 결정은 제외', () => {
    const plan = {
      repo: 'shop',
      title: '테이블 메모',
      text: '결제 뒤에도 메모 수정, 주문에 묶인 메모',
      files: [],
    };
    expect(relatedToPlan([lock], plan)).toEqual([lock]);
    expect(
      relatedToPlan([{ ...lock, source: '테이블 메모 계획 v1' }], plan),
    ).toEqual([]);
    expect(relatedToPlan([lock], { ...plan, text: '타일 아이콘' })).toEqual([]);
  });

  it('같은 파일을 건드리면 관련', () => {
    expect(
      relatedToPlan([{ ...lock, files: ['src/order.ts'] }], {
        repo: 'shop',
        title: 'x',
        text: '',
        files: ['order.ts'],
      }),
    ).toHaveLength(1);
  });
});

describe('gear chat events', () => {
  const planDecision = (question: string, at: string): DecisionRecord => ({
    at,
    author: 'me',
    repo: 'shop',
    question,
    decision: '예',
    source: '테이블 메모 계획 v2',
  });

  it('활동 줄 문구와 누르면 갈 곳', () => {
    const uri = 'file:///shop/src/pay.ts';
    expect(
      reverseEvent({ file: 'src/pay.ts', symbol: 'retryPay', line: 12 }, uri),
    ).toEqual({
      text: 'R 리버스 · pay.ts › retryPay',
      event: {
        key: `reverse:${uri}:12`,
        target: { kind: 'reverse', uri, line: 11, symbol: 'retryPay' },
      },
    });
    expect(reverseEvent({ file: 'src/pay.ts', line: 3 }, uri).text).toBe(
      'R 리버스 · pay.ts 3행',
    );
    expect(
      taskEvent({
        id: 'task:1',
        kind: 'task',
        at: 1,
        title: '버그',
        terminalName: 'fix-bug',
        state: 'open',
      }).text,
    ).toBe('맡긴 일 · fix-bug');
    expect(planCheckEvent('s-a', '테이블 메모', 2)).toEqual({
      text: '계획 검토 · 테이블 메모 v2',
      event: {
        key: 'planCheck:s-a:2',
        target: { kind: 'shift', sessionId: 's-a', tab: 'plan' },
      },
    });
  });

  it('닫힌 알림은 요지 한 줄, 계획 충돌과 일은 제외', () => {
    const notice = (patch: Partial<GearRecord>): GearRecord => ({
      id: 'n',
      kind: 'notice',
      at: 1,
      title: '다녀오신 사이 2가지 있었어요',
      state: 'open',
      ...patch,
    });
    expect(
      noticeEvent(
        notice({
          topic: 'catchUp',
          detail:
            'bash 세션이 일을 마쳤어요\n로그인 시프트에 새 항목이 올라왔어요',
        }),
      )?.text,
    ).toBe('다녀오신 사이 · bash 세션이 일을 마쳤어요 외 1가지');
    expect(
      noticeEvent(notice({ topic: 'heartbeat', title: 'PR 리뷰 요청 2건' }))
        ?.text,
    ).toBe('소식 · PR 리뷰 요청 2건');
    expect(noticeEvent(notice({ topic: 'conflict' }))).toBeUndefined();
    expect(noticeEvent(notice({ kind: 'task' }))).toBeUndefined();
  });

  it('직전 활동과 같은 사건이면 생략, 사이에 말이 있어도', () => {
    const line = taskEvent({
      id: 'task:1',
      kind: 'task',
      at: 1,
      title: '버그',
      state: 'open',
    });
    const chat = [
      { at: 1, role: 'event' as const, ...line },
      { at: 2, role: 'gear' as const, text: '요약' },
    ];
    expect(repeatsLastEvent(chat, line.event.key)).toBe(true);
    expect(repeatsLastEvent(chat, 'task:task:2')).toBe(false);
    expect(repeatsLastEvent([], line.event.key)).toBe(false);
  });

  it('대화 맥락에 활동은 [활동] 한 줄', () => {
    const prompt = chatPrompt({
      memory: '',
      notices: [],
      history: [
        { role: 'event', text: 'R 리버스 · pay.ts › retryPay' },
        { role: 'gear', text: '재시도 간격 근거' },
        { role: 'user', text: '왜?' },
      ],
      message: '고마워',
    });
    expect(prompt).toContain(
      '[활동] R 리버스 · pay.ts › retryPay\n기어: 재시도 간격 근거\n사용자: 왜?',
    );
  });

  it('새로 늘어난 계획 결정만 판마다 한 줄, 내 기록과 가져온 기록 제외', () => {
    const old = planDecision('타일 아이콘', '2026-12-01T00:00:00.000Z');
    const at = '2026-12-13T05:00:00.000Z';
    const added = [
      planDecision('메모 길이', at),
      planDecision('저장 시점', at),
    ];
    const mine = { ...planDecision('간격', at), source: '내 기록' };
    const imported = { ...planDecision('색', at), imported: true };
    expect(planApprovedEvents([old], [old, ...added, mine, imported])).toEqual([
      {
        text: '계획 승인 · 테이블 메모 계획 v2, 결정 2개를 지식에 남겼어요',
        event: {
          key: `planApproved:테이블 메모 계획 v2:${at}`,
          target: { kind: 'view', view: 'knowledge' },
        },
      },
    ]);
    expect(planApprovedEvents([old, ...added], [old, ...added])).toEqual([]);
  });
});
