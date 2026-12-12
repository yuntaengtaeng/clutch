import type { ShiftPlan } from './forms';

/** pending: 승인 대기, approved: 승인, revise: 수정 요청 */
export type PlanStatus = 'pending' | 'approved' | 'revise';

/** 계획 한 판, 계획 모드의 본문(markdown)과 시프트 도구의 양식(plan) 중 하나 이상 */
export interface PlanVersion {
  version: number;
  at: number;
  status: PlanStatus;
  markdown?: string;
  plan?: ShiftPlan;
  planFilePath?: string;
}

export type PlanEvent =
  /** 계획 모드 종료 요청(ExitPlanMode) */
  | { kind: 'proposed'; at: number; markdown: string; planFilePath?: string }
  /** 시프트 도구 shift_plan */
  | { kind: 'shared'; at: number; plan: ShiftPlan }
  | { kind: 'approved' }
  | { kind: 'revise' };

const next = (
  latest: PlanVersion | undefined,
  at: number,
  body: Pick<PlanVersion, 'markdown' | 'plan' | 'planFilePath'>,
): PlanVersion => ({
  version: (latest?.version ?? 0) + 1,
  at,
  status: 'pending',
  ...body,
});

/**
 * 최신 판에 사건을 적용한 결과 판, 바뀔 것이 없으면 undefined
 * 승인 대기 판에 아직 없는 쪽(본문이나 양식)이 오면 같은 판에 병합
 */
export const applyPlanEvent = (
  latest: PlanVersion | undefined,
  event: PlanEvent,
): PlanVersion | undefined => {
  const pending = latest?.status === 'pending' ? latest : undefined;
  switch (event.kind) {
    case 'proposed':
      if (pending?.markdown === event.markdown) return undefined;
      if (pending !== undefined && pending.markdown === undefined) {
        return {
          ...pending,
          markdown: event.markdown,
          planFilePath: event.planFilePath,
        };
      }
      return next(latest, event.at, {
        markdown: event.markdown,
        planFilePath: event.planFilePath,
      });
    case 'shared':
      if (pending !== undefined && pending.plan === undefined) {
        return { ...pending, plan: event.plan };
      }
      return next(latest, event.at, { plan: event.plan });
    case 'approved':
    case 'revise':
      return (
        pending && {
          ...pending,
          status: event.kind === 'approved' ? 'approved' : 'revise',
        }
      );
    default: {
      const unhandled: never = event;
      return unhandled;
    }
  }
};

/** 계획 모드 도구 사건, 관계없는 hook 입력은 undefined */
export const planEventFromHook = (
  input: Record<string, unknown>,
  at: number,
): PlanEvent | undefined => {
  if (input.tool_name !== 'ExitPlanMode') return undefined;
  const toolInput =
    typeof input.tool_input === 'object' && input.tool_input !== null
      ? (input.tool_input as Record<string, unknown>)
      : {};
  switch (input.hook_event_name) {
    case 'PreToolUse':
      return typeof toolInput.plan === 'string'
        ? {
            kind: 'proposed',
            at,
            markdown: toolInput.plan,
            planFilePath:
              typeof toolInput.planFilePath === 'string'
                ? toolInput.planFilePath
                : undefined,
          }
        : undefined;
    case 'PostToolUse':
      return { kind: 'approved' };
    case 'PostToolUseFailure':
      return { kind: 'revise' };
    default:
      return undefined;
  }
};
