import { describe, expect, it, vi } from 'vitest';

import type { TerminalRef } from '../../src/core/ports/TerminalGateway';
import {
  autoNameFor,
  parseNameRules,
} from '../../src/core/terminals/nameRules';
import {
  renameManually,
  startTerminalNaming,
} from '../../src/core/terminals/terminalNaming';

const rules = parseNameRules([
  { match: 'yarn start|expo start', name: 'metro' },
  { match: '^pnpm dev', name: 'dev · ${folder}' },
]);

describe('parseNameRules', () => {
  it('정규식이 잘못되거나 값이 빠진 규칙은 제외', () => {
    expect(
      parseNameRules([{ match: '(', name: 'x' }, { match: 'a' }, null]),
    ).toEqual([]);
  });
});

describe('autoNameFor', () => {
  it('처음 맞는 규칙의 이름, 폴더 이름 치환', () => {
    expect(
      autoNameFor('yarn start --reset-cache', rules, { folder: 'rn' }),
    ).toBe('metro');
    expect(autoNameFor('pnpm dev', rules, { folder: 'web' })).toBe('dev · web');
  });

  it('맞는 규칙이 없으면 이름 없음', () => {
    expect(autoNameFor('git status', rules, { folder: 'rn' })).toBeUndefined();
  });

  it('claude 명령은 규칙과 관계없이 제외', () => {
    const all = parseNameRules([{ match: '.*', name: 'any' }]);
    expect(autoNameFor('claude', all, {})).toBeUndefined();
    expect(autoNameFor('  claude --resume', all, {})).toBeUndefined();
    expect(autoNameFor('claudette', all, {})).toBe('any');
  });
});

const createDeps = (manualIds: string[] = []) => {
  let listener:
    ((terminal: TerminalRef, commandLine: string) => void) | undefined;
  const deps = {
    terminals: {
      open: vi.fn(),
      list: vi.fn(async () => []),
      onCommandStart: vi.fn((next: typeof listener) => {
        listener = next;
        return { dispose: vi.fn() };
      }),
      rename: vi.fn(),
    },
    settings: {
      read: vi.fn(() => [{ match: 'yarn start', name: 'metro' }]),
    },
    manual: {
      has: vi.fn((id: string) => manualIds.includes(id)),
      add: vi.fn(async () => {}),
    },
    workspace: {
      currentFolder: vi.fn(() => ({ name: 'rn', path: '/rn' })),
      isOpen: vi.fn(() => false),
      openFolder: vi.fn(async () => {}),
      openFile: vi.fn(async () => {}),
      executeCommand: vi.fn(async () => {}),
    },
  };
  startTerminalNaming(deps);
  const run = (terminal: Partial<TerminalRef>, commandLine: string) =>
    listener?.(
      { id: '1', name: 'bash', namedByCreator: false, ...terminal },
      commandLine,
    );
  return { deps, run };
};

describe('startTerminalNaming', () => {
  it('규칙에 맞는 명령이면 이름 변경', () => {
    const { deps, run } = createDeps();
    run({}, 'yarn start');
    expect(deps.terminals.rename).toHaveBeenCalledWith('1', 'metro');
  });

  it('수동 이름, 만든 쪽이 이름을 정한 터미널, 이미 같은 이름은 그대로', () => {
    const { deps, run } = createDeps(['2']);
    run({ id: '2' }, 'yarn start');
    run({ namedByCreator: true }, 'yarn start');
    run({ name: 'metro' }, 'yarn start');
    expect(deps.terminals.rename).not.toHaveBeenCalled();
  });
});

describe('renameManually', () => {
  it('수동 목록에 기록하고 그 터미널을 보이며 이름 변경', async () => {
    const { deps } = createDeps();
    await renameManually(deps, '3', 'api');
    expect(deps.manual.add).toHaveBeenCalledWith('3');
    expect(deps.terminals.rename).toHaveBeenCalledWith('3', 'api', {
      reveal: true,
    });
  });
});
