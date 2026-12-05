import { describe, expect, it, vi } from 'vitest';

import { parseDeck } from '../../src/core/deck/deckButton';
import { fillTemplate } from '../../src/core/deck/fillTemplate';
import {
  deckAvailability,
  runDeckButton,
  type DeckDeps,
} from '../../src/core/deck/runDeckButton';
import type { ChoicePrompt } from '../../src/core/ports/ChoicePrompt';
import type { ShellChoice } from '../../src/core/ports/TerminalShell';

const createDeps = (folder = { name: 'rn-mobile', path: '/work/rn' }) => {
  const deps = {
    workspace: {
      currentFolder: vi.fn(() => folder),
      isOpen: vi.fn(() => false),
      openFolder: vi.fn(async () => {}),
      openFile: vi.fn(async () => {}),
      executeCommand: vi.fn(async () => {}),
      openExternal: vi.fn(async () => {}),
    },
    terminals: { open: vi.fn() },
    shell: {
      resolve: vi.fn(async (): Promise<ShellChoice> => ({ kind: 'default' })),
    },
    apps: { openApp: vi.fn(async () => {}) },
    devices: {
      catalogs: {
        android: {
          list: vi.fn(async () => ['Pixel_8']),
          boot: vi.fn(async () => {}),
        },
      },
      prompt: {
        // vi.fn은 제네릭 시그니처를 잃어서 포트 타입으로 지정
        pick: vi.fn(
          async (choices: readonly { value: unknown }[]) => choices[0]?.value,
        ) as ChoicePrompt['pick'],
        withProgress: vi.fn((_title: string, task: () => Promise<unknown>) =>
          task(),
        ) as ChoicePrompt['withProgress'],
      },
      files: {
        exists: vi.fn(async (path: string) => path.endsWith('pnpm-lock.yaml')),
        readText: vi.fn(async (): Promise<string | undefined> =>
          JSON.stringify({ scripts: { 'pos:android': 'x', start: 'y' } }),
        ),
      },
      settings: { read: vi.fn((): unknown => undefined) },
    },
  } satisfies DeckDeps;
  return deps;
};

describe('parseDeck', () => {
  it('open은 path와 app으로 나뉨', () => {
    expect(
      parseDeck([
        { label: 'mcp', type: 'open', path: '.mcp.json' },
        { label: 'studio', type: 'open', app: 'Android Studio' },
      ]),
    ).toEqual([
      {
        label: 'mcp',
        hint: undefined,
        icon: undefined,
        type: 'openFile',
        path: '.mcp.json',
      },
      {
        label: 'studio',
        hint: undefined,
        icon: undefined,
        type: 'openApp',
        app: 'Android Studio',
      },
    ]);
  });

  it('필수 값이 빠진 버튼은 제외', () => {
    expect(
      parseDeck([
        { label: 'x', type: 'terminal' },
        { type: 'command', command: 'a' },
        { label: 'y', type: 'device', platform: 'web' },
        { label: 'z', type: 'unknown' },
      ]),
    ).toEqual([]);
  });
});

describe('fillTemplate', () => {
  it('알려진 key만 바꿈', () => {
    expect(fillTemplate('claude · ${folder} ${x}', { folder: 'rn' })).toBe(
      'claude · rn ${x}',
    );
  });
});

describe('runDeckButton', () => {
  it('terminal: 이름을 채워 열린 폴더에서 실행', async () => {
    const deps = createDeps();
    const [button] = parseDeck([
      {
        label: 'claude',
        type: 'terminal',
        run: 'claude',
        terminalName: 'claude · ${folder}',
      },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.terminals.open).toHaveBeenCalledWith({
      name: 'claude · rn-mobile',
      cwd: '/work/rn',
      run: 'claude',
      shellPath: undefined,
    });
  });

  it('terminal: 다른 셸이 골라지면 그 셸로 실행', async () => {
    const deps = createDeps();
    deps.shell.resolve.mockResolvedValue({
      kind: 'custom',
      shellPath: 'C:/Git/bin/bash.exe',
    });
    const [button] = parseDeck([
      { label: 'c', type: 'terminal', run: 'claude' },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.terminals.open).toHaveBeenCalledWith(
      expect.objectContaining({ shellPath: 'C:/Git/bin/bash.exe' }),
    );
  });

  it('terminal: 쓸 수 있는 셸이 없으면 안내 문구로 오류', async () => {
    const deps = createDeps();
    deps.shell.resolve.mockResolvedValue({ kind: 'blocked', guide: '안내' });
    const [button] = parseDeck([
      { label: 'c', type: 'terminal', run: 'claude' },
    ]);
    await expect(runDeckButton(button!, deps)).rejects.toThrow('안내');
    expect(deps.terminals.open).not.toHaveBeenCalled();
  });

  it('terminal: 이름이 없으면 지정하지 않음', async () => {
    const deps = createDeps();
    const [button] = parseDeck([
      { label: 'metro', type: 'terminal', run: 'yarn start' },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.terminals.open).toHaveBeenCalledWith(
      expect.objectContaining({ name: undefined }),
    );
  });

  it('command: 인자와 함께 실행', async () => {
    const deps = createDeps();
    const [button] = parseDeck([
      { label: 'c', type: 'command', command: 'a.b', args: [1] },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.workspace.executeCommand).toHaveBeenCalledWith('a.b', [1]);
  });

  it('device: 이 OS에서 쓸 수 없는 플랫폼은 비활성', () => {
    const deps = createDeps();
    const [ios, android] = parseDeck([
      { label: 'iOS', type: 'device', platform: 'ios' },
      { label: 'Android', type: 'device', platform: 'android' },
    ]);
    expect(deckAvailability(ios!, deps.devices)).toEqual({
      enabled: false,
      reason: 'macOS에서만 가능',
    });
    expect(deckAvailability(android!, deps.devices).enabled).toBe(true);
  });

  it('device: 기기를 부팅하고 플랫폼 스크립트를 패키지 매니저로 실행', async () => {
    const deps = createDeps();
    const [button] = parseDeck([
      { label: 'Android', type: 'device', platform: 'android' },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.devices.catalogs.android.boot).toHaveBeenCalledWith('Pixel_8');
    expect(deps.terminals.open).toHaveBeenCalledWith({
      name: 'android · Pixel_8',
      cwd: '/work/rn',
      run: 'pnpm run pos:android',
      shellPath: undefined,
    });
  });

  it('device: 기기 선택을 취소하면 부팅하지 않음', async () => {
    const deps = createDeps();
    vi.mocked(deps.devices.prompt.pick).mockImplementation(
      async () => undefined,
    );
    const [button] = parseDeck([
      { label: 'Android', type: 'device', platform: 'android' },
    ]);
    await runDeckButton(button!, deps);
    expect(deps.devices.catalogs.android.boot).not.toHaveBeenCalled();
    expect(deps.terminals.open).not.toHaveBeenCalled();
  });
});
