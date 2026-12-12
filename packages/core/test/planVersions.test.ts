import { describe, expect, it } from 'vitest';

import {
  applyPlanEvent,
  planEventFromHook,
  planText,
  planTitle,
  type PlanVersion,
} from '../src/shift/planVersions';

const v1: PlanVersion = {
  version: 1,
  at: 1,
  status: 'pending',
  markdown: '# A',
};

describe('applyPlanEvent', () => {
  it('첫 계획은 1판', () => {
    expect(
      applyPlanEvent(undefined, { kind: 'proposed', at: 1, markdown: '# A' }),
    ).toEqual(v1);
  });

  it('같은 본문이 다시 오면 그대로', () => {
    expect(
      applyPlanEvent(v1, { kind: 'proposed', at: 2, markdown: '# A' }),
    ).toBeUndefined();
  });

  it('고쳐 달라고 한 뒤 새 계획은 다음 판', () => {
    const revised = applyPlanEvent(v1, { kind: 'revise' });
    expect(revised?.status).toBe('revise');
    expect(
      applyPlanEvent(revised, { kind: 'proposed', at: 3, markdown: '# B' }),
    ).toMatchObject({ version: 2, status: 'pending', markdown: '# B' });
  });

  it('승인 대기 판에 시프트 양식이 오면 같은 판에 합침', () => {
    expect(
      applyPlanEvent(v1, { kind: 'shared', at: 2, plan: { title: 'A' } }),
    ).toEqual({ ...v1, plan: { title: 'A' } });
  });

  it('승인은 승인 대기 판만, 없으면 그대로', () => {
    expect(applyPlanEvent(v1, { kind: 'approved' })?.status).toBe('approved');
    expect(
      applyPlanEvent({ ...v1, status: 'approved' }, { kind: 'approved' }),
    ).toBeUndefined();
    expect(applyPlanEvent(undefined, { kind: 'revise' })).toBeUndefined();
  });
});

describe('planEventFromHook', () => {
  it('ExitPlanMode 전후 사건', () => {
    expect(
      planEventFromHook(
        {
          hook_event_name: 'PreToolUse',
          tool_name: 'ExitPlanMode',
          tool_input: { plan: '# A', planFilePath: '/p.md' },
        },
        5,
      ),
    ).toEqual({ kind: 'proposed', at: 5, markdown: '# A' });
    expect(
      planEventFromHook(
        { hook_event_name: 'PostToolUse', tool_name: 'ExitPlanMode' },
        5,
      ),
    ).toEqual({ kind: 'approved' });
    expect(
      planEventFromHook(
        { hook_event_name: 'PostToolUseFailure', tool_name: 'ExitPlanMode' },
        5,
      ),
    ).toEqual({ kind: 'revise' });
    expect(
      planEventFromHook(
        { hook_event_name: 'PreToolUse', tool_name: 'Bash' },
        5,
      ),
    ).toBeUndefined();
  });
});

describe('planTitle, planText', () => {
  it('양식 제목이 없으면 본문 첫 제목 줄', () => {
    expect(planTitle({ ...v1, markdown: '설명\n## 테이블 메모\n본문' })).toBe(
      '테이블 메모',
    );
    expect(planTitle({ ...v1, plan: { title: '양식 제목' } })).toBe(
      '양식 제목',
    );
  });

  it('비교 글은 양식 칸 다음 본문', () => {
    expect(
      planText({
        ...v1,
        plan: {
          title: 'T',
          criteria: ['c1'],
          decisions: [{ question: 'q', decision: 'd' }],
        },
      }),
    ).toBe('T\nc1\nq: d\n# A');
  });
});
