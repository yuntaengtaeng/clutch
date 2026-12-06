import { isDevicePlatform, type DevicePlatform } from '../devices/runDevice';
import { isRecord } from '../isRecord';

interface ButtonFace {
  label: string;
  hint?: string;
  icon?: string;
}

export type DeckAction =
  | { type: 'terminal'; run: string; terminalName?: string }
  | { type: 'command'; command: string; args: unknown[] }
  | { type: 'openFile'; path: string }
  | { type: 'openApp'; app: string }
  | { type: 'device'; platform: DevicePlatform }
  /** 열린 프로젝트 package.json의 같은 이름 스크립트를 패키지 매니저로 실행 */
  | { type: 'script'; script: string };

export type DeckButton = ButtonFace & DeckAction;

const optionalString = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

const parseAction = (raw: Record<string, unknown>): DeckAction | undefined => {
  switch (raw.type) {
    case 'terminal':
      return typeof raw.run === 'string'
        ? {
            type: 'terminal',
            run: raw.run,
            terminalName: optionalString(raw.terminalName),
          }
        : undefined;
    case 'command':
      return typeof raw.command === 'string'
        ? {
            type: 'command',
            command: raw.command,
            args: Array.isArray(raw.args) ? raw.args : [],
          }
        : undefined;
    case 'open':
      if (typeof raw.path === 'string')
        return { type: 'openFile', path: raw.path };
      if (typeof raw.app === 'string') return { type: 'openApp', app: raw.app };
      return undefined;
    case 'device':
      return isDevicePlatform(raw.platform)
        ? { type: 'device', platform: raw.platform }
        : undefined;
    case 'script':
      return typeof raw.script === 'string'
        ? { type: 'script', script: raw.script }
        : undefined;
    default:
      return undefined;
  }
};

/** 형식이 맞지 않는 버튼은 제외, 설정 화면의 스키마 경고로 사용자가 확인 */
export const parseDeck = (raw: unknown): DeckButton[] => {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!isRecord(item) || typeof item.label !== 'string') return [];
    const action = parseAction(item);
    if (action === undefined) return [];
    return [
      {
        label: item.label,
        hint: optionalString(item.hint),
        icon: optionalString(item.icon),
        ...action,
      },
    ];
  });
};

/** 설정에 저장하는 형식, parseDeck의 반대 */
export const serializeButton = (
  button: DeckButton,
): Record<string, unknown> => {
  const face = { label: button.label, hint: button.hint, icon: button.icon };
  switch (button.type) {
    case 'terminal':
      return {
        ...face,
        type: 'terminal',
        run: button.run,
        terminalName: button.terminalName,
      };
    case 'command':
      return {
        ...face,
        type: 'command',
        command: button.command,
        args: button.args.length === 0 ? undefined : button.args,
      };
    case 'openFile':
      return { ...face, type: 'open', path: button.path };
    case 'openApp':
      return { ...face, type: 'open', app: button.app };
    case 'device':
      return { ...face, type: 'device', platform: button.platform };
    case 'script':
      return { ...face, type: 'script', script: button.script };
  }
};

/** 라벨과 관계없이 같은 동작이면 같은 값, 덱에 이미 있는 버튼 찾기에 사용 */
export const actionKey = (action: DeckAction): string => {
  switch (action.type) {
    case 'terminal':
      return `terminal:${action.run}`;
    case 'command':
      return `command:${action.command}`;
    case 'openFile':
      return `openFile:${action.path}`;
    case 'openApp':
      return `openApp:${action.app}`;
    case 'device':
      return `device:${action.platform}`;
    case 'script':
      return `script:${action.script}`;
  }
};
