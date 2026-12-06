import { describe, expect, it, vi } from 'vitest';

import {
  actionKey,
  parseDeck,
  serializeButton,
  type DeckButton,
} from '../../src/core/deck/deckButton';
import {
  applyDeckSetup,
  personalOffered,
  personalSetupGroups,
  projectSetupItems,
} from '../../src/core/deck/deckSetup';
import type { DeckStore } from '../../src/core/deck/deckStores';
import { addDeckButton } from '../../src/core/deck/editDeck';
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
      isTrusted: vi.fn(() => true),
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
        input: vi.fn(async (): Promise<string | undefined> => undefined),
      },
      files: {
        exists: vi.fn(async (path: string) => path.endsWith('pnpm-lock.yaml')),
        readText: vi.fn(async (): Promise<string | undefined> =>
          JSON.stringify({ scripts: { 'pos:android': 'x', start: 'y' } }),
        ),
      },
      settings: {
        read: vi.fn((): unknown => undefined),
        write: vi.fn(async () => {}),
        isUserSet: vi.fn(() => false),
      },
    },
  } satisfies DeckDeps;
  return deps;
};

const CONTEXT = { scripts: { dev: 'vite' }, manager: 'pnpm', trusted: true };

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

describe('serializeButton', () => {
  it('설정 형식으로 바꾸고 다시 읽으면 같은 버튼', () => {
    const buttons = parseDeck([
      { label: 'dev', type: 'script', script: 'dev' },
      { label: 'mcp', type: 'open', path: '.mcp.json' },
      { label: 'pull', type: 'command', command: 'git.pull' },
    ]);
    expect(parseDeck(buttons.map(serializeButton))).toEqual(buttons);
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
    expect(deckAvailability(ios!, deps.devices, CONTEXT)).toEqual({
      enabled: false,
      reason: 'macOS에서만 가능',
    });
    expect(deckAvailability(android!, deps.devices, CONTEXT).enabled).toBe(
      true,
    );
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

describe('script 버튼', () => {
  const [dev] = parseDeck([{ label: 'dev', type: 'script', script: 'dev' }]);

  it('신뢰하지 않은 작업 영역이거나 스크립트가 없으면 비활성', () => {
    const deps = createDeps();
    expect(
      deckAvailability(dev!, deps.devices, { ...CONTEXT, trusted: false })
        .enabled,
    ).toBe(false);
    expect(
      deckAvailability(dev!, deps.devices, { ...CONTEXT, scripts: {} }),
    ).toEqual({
      enabled: false,
      reason: '이 프로젝트 package.json에 dev 스크립트 없음',
    });
    expect(
      deckAvailability(dev!, deps.devices, { ...CONTEXT, scripts: undefined }),
    ).toEqual({ enabled: false, reason: '먼저 프로젝트 폴더를 열기' });
    expect(deckAvailability(dev!, deps.devices, CONTEXT).enabled).toBe(true);
  });

  it('lockfile에 맞는 패키지 매니저로 실행', async () => {
    const deps = createDeps();
    deps.devices.files.readText.mockResolvedValue(
      JSON.stringify({ scripts: { dev: 'vite' } }),
    );
    await runDeckButton(dev!, deps);
    expect(deps.terminals.open).toHaveBeenCalledWith({
      name: 'dev',
      cwd: '/work/rn',
      run: 'pnpm run dev',
      shellPath: undefined,
    });
  });

  it('열린 프로젝트에 스크립트가 없으면 실행하지 않음', async () => {
    const deps = createDeps();
    await expect(runDeckButton(dev!, deps)).rejects.toThrow(
      'dev 스크립트 없음',
    );
    expect(deps.terminals.open).not.toHaveBeenCalled();
  });
});

const memoryStore = (initial: DeckButton[] = []): DeckStore => {
  let buttons = initial;
  return {
    load: () => buttons,
    save: async (next) => {
      buttons = next;
    },
  };
};

/** 고를 항목의 label을 차례로 받아 고르는 prompt, 받은 목록도 기록 */
const scriptedPrompt = (picks: string[], inputs: string[] = []) => {
  const shown: string[][] = [];
  return {
    shown,
    pick: (async (choices: readonly { label: string; value: unknown }[]) => {
      shown.push(choices.map((choice) => choice.label));
      const label = picks.shift();
      return choices.find((choice) => choice.label === label)?.value;
    }) as ChoicePrompt['pick'],
    input: vi.fn(async () => inputs.shift()),
  };
};

describe('addDeckButton', () => {
  it('이미 덱에 있는 버튼은 목록에서 빠짐', async () => {
    const [claude] = parseDeck([
      { label: 'Claude', type: 'terminal', run: 'claude' },
    ]);
    const prompt = scriptedPrompt([]);
    const personal = memoryStore([claude!]);
    await addDeckButton({
      prompt,
      personal,
      project: undefined,
      scripts: undefined,
    });
    expect(personal.load()).toEqual([claude]);
    expect(prompt.shown[0]).not.toContain('Claude');
    expect(prompt.shown[0]).toContain('Claude 이어서');
  });

  it('스크립트는 프로젝트 덱이 먼저 나오고 고른 덱에 추가', async () => {
    const personal = memoryStore();
    const project = memoryStore();
    const prompt = scriptedPrompt(['dev', '프로젝트 덱']);
    await addDeckButton({
      prompt,
      personal,
      project: { name: 'shop', store: project },
      scripts: { dev: 'vite' },
    });
    expect(prompt.shown[1]).toEqual(['프로젝트 덱', '개인 덱']);
    expect(project.load().map(actionKey)).toEqual(['script:dev']);
    expect(personal.load()).toEqual([]);
  });

  it('폴더가 없으면 직접 입력한 명령을 개인 덱에 바로 추가', async () => {
    const personal = memoryStore();
    await addDeckButton({
      prompt: scriptedPrompt(
        ['터미널 명령 직접 입력…'],
        ['metro', 'yarn start'],
      ),
      personal,
      project: undefined,
      scripts: undefined,
    });
    expect(personal.load()).toEqual([
      { label: 'metro', icon: 'terminal', type: 'terminal', run: 'yarn start' },
    ]);
  });
});

describe('덱 세팅하기', () => {
  const current = parseDeck([
    { label: '내 Claude', type: 'terminal', run: 'claude' },
    { label: 'metro', type: 'terminal', run: 'yarn start' },
  ]);

  it('개인 덱 영역은 스크립트를 빼고, 지금 덱에 있는 버튼은 골라진 상태', () => {
    const items = personalSetupGroups(current).flatMap((group) => group.items);
    expect(
      items.filter((item) => item.selected).map((item) => item.key),
    ).toEqual([actionKey(current[0]!)]);
    expect(items.some((item) => item.button.type === 'script')).toBe(false);
  });

  it('프로젝트 영역은 실제 스크립트, 덱이 비었으면 흔한 이름만 미리 고름', () => {
    const items = projectSetupItems([], { dev: 'vite', storybook: 'sb' });
    expect(
      items.map(({ key, detail, inDeck, selected }) => ({
        key,
        detail,
        inDeck,
        selected,
      })),
    ).toEqual([
      { key: 'script:dev', detail: 'vite', inDeck: false, selected: true },
      {
        key: 'script:storybook',
        detail: 'sb',
        inDeck: false,
        selected: false,
      },
    ]);
  });

  it('고른 버튼 다음에 보여 주지 않은 버튼을 남기고, 있던 버튼은 그 설정 유지', () => {
    const next = applyDeckSetup(current, personalOffered(), [
      'command:git.pull',
      actionKey(current[0]!),
    ]);
    expect(next.map((button) => button.label)).toEqual([
      '내 Claude',
      'Pull',
      'metro',
    ]);
  });
});
