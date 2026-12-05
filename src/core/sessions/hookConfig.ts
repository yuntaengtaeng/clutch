import { isRecord } from '../isRecord';

/** 설치한 hook 명령에 들어가는 파일 이름, 다시 설치할 때 이전 항목을 찾는 표식 */
export const HOOK_SCRIPT_NAME = 'clutch-claude-hook.js';

const HOOK_EVENTS: readonly { event: string; matcher?: string }[] = [
  { event: 'SessionStart' },
  { event: 'UserPromptSubmit' },
  { event: 'PreToolUse', matcher: '*' },
  { event: 'PostToolUse', matcher: '*' },
  { event: 'PostToolUseFailure', matcher: '*' },
  { event: 'PermissionRequest', matcher: '*' },
  {
    event: 'Notification',
    matcher: 'permission_prompt|elicitation_dialog|agent_needs_input',
  },
  { event: 'Stop' },
  { event: 'StopFailure' },
  { event: 'SessionEnd' },
];

const HOOK_TIMEOUT_SECONDS = 30;

const isClutchGroup = (group: unknown): boolean =>
  isRecord(group) &&
  Array.isArray(group.hooks) &&
  group.hooks.some(
    (hook) =>
      isRecord(hook) &&
      typeof hook.command === 'string' &&
      hook.command.includes(HOOK_SCRIPT_NAME),
  );

/** 다른 hooks와 설정은 그대로 두고 Clutch 항목만 추가하거나 교체 */
export const mergeClutchHooks = (
  settings: unknown,
  command: string,
): Record<string, unknown> => {
  const base = isRecord(settings) ? settings : {};
  const hooks: Record<string, unknown> = isRecord(base.hooks)
    ? { ...base.hooks }
    : {};
  for (const { event, matcher } of HOOK_EVENTS) {
    const existing = hooks[event];
    const groups: unknown[] = Array.isArray(existing) ? existing : [];
    hooks[event] = [
      ...groups.filter((group) => !isClutchGroup(group)),
      {
        ...(matcher === undefined ? {} : { matcher }),
        hooks: [{ type: 'command', command, timeout: HOOK_TIMEOUT_SECONDS }],
      },
    ];
  }
  return { ...base, hooks };
};
