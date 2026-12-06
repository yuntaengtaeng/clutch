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
  | { type: 'device'; platform: DevicePlatform };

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
