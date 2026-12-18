import { isRecord } from '../isRecord';
import { WAITING_NOTIFICATIONS } from './session';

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
    matcher: Object.keys(WAITING_NOTIFICATIONS).join('|'),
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

/** Claude 설정(settings.json 내용)에 Clutch hook 항목이 하나라도 있는지 */
export const hasClutchHooks = (settings: unknown): boolean =>
  isRecord(settings) &&
  isRecord(settings.hooks) &&
  Object.values(settings.hooks).some(
    (groups) => Array.isArray(groups) && groups.some(isClutchGroup),
  );

/** Clutch 항목만 빼고 비게 된 이벤트는 삭제, 다른 설정은 그대로 */
export const removeClutchHooks = (
  settings: unknown,
): Record<string, unknown> => {
  const base = isRecord(settings) ? settings : {};
  if (!isRecord(base.hooks)) return base;
  const hooks = Object.fromEntries(
    Object.entries(base.hooks).flatMap(([event, groups]) => {
      if (!Array.isArray(groups)) return [[event, groups]];
      const kept = groups.filter((group) => !isClutchGroup(group));
      return kept.length === 0 ? [] : [[event, kept]];
    }),
  );
  const rest = { ...base };
  delete rest.hooks;
  return Object.keys(hooks).length === 0 ? rest : { ...rest, hooks };
};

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
