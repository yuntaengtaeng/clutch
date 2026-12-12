import { describe, expect, it } from 'vitest';

import {
  ALLOW_RULE,
  hasAllowRule,
  hasClutchMcp,
  withAllowRule,
} from '../src/claude/claudeLink';
import {
  hasClutchHooks,
  mergeClutchHooks,
  removeClutchHooks,
} from '../src/sessions/hookConfig';

const command = 'node "/s/clutch-claude-hook.js" "/s/sessions"';

describe('removeClutchHooks', () => {
  it('설치 후 제거하면 다른 hooks와 설정은 처음 그대로', () => {
    const before = {
      model: 'opus',
      hooks: { Stop: [{ hooks: [{ type: 'command', command: 'say hi' }] }] },
    };
    const after = removeClutchHooks(mergeClutchHooks(before, command));
    expect(hasClutchHooks(after)).toBe(false);
    expect(after).toEqual(before);
  });

  it('hooks가 Clutch 것뿐이면 hooks 키까지 삭제', () => {
    expect(removeClutchHooks(mergeClutchHooks({ a: 1 }, command))).toEqual({
      a: 1,
    });
  });
});

describe('withAllowRule', () => {
  it('켜고 끄면 처음 그대로, 다른 규칙 유지', () => {
    const before = { permissions: { allow: ['Bash(ls)'], deny: ['x'] } };
    const on = withAllowRule(before, true);
    expect(hasAllowRule(on)).toBe(true);
    expect((on.permissions as { allow: string[] }).allow).toEqual([
      'Bash(ls)',
      ALLOW_RULE,
    ]);
    expect(withAllowRule(on, false)).toEqual(before);
    expect(withAllowRule(withAllowRule({}, true), false)).toEqual({});
  });
});

describe('hasClutchMcp', () => {
  it('사용자 범위 mcpServers에 clutch', () => {
    expect(hasClutchMcp({ mcpServers: { clutch: {} } })).toBe(true);
    expect(hasClutchMcp({ mcpServers: { github: {} } })).toBe(false);
    expect(hasClutchMcp(undefined)).toBe(false);
  });
});
