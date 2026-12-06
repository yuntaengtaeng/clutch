import { deckCatalog, scriptButton } from './catalog';
import { actionKey, type DeckButton } from './deckButton';

/** 프로젝트 덱이 비어 있을 때 미리 골라 두는 흔한 스크립트 이름 */
const COMMON_SCRIPTS = new Set(['dev', 'start', 'build', 'test', 'lint']);

export interface SetupItem {
  key: string;
  button: DeckButton;
  /** 지금 덱에 있는지 여부 */
  inDeck: boolean;
  /** 처음 골라진 상태, 덱에 있거나 추천 */
  selected: boolean;
  /** 카드 설명 자리에 대신 보여 줄 내용 */
  detail?: string;
}

export interface SetupGroup {
  title: string;
  items: SetupItem[];
}

const personalEntries = () =>
  deckCatalog([]).filter(({ button }) => button.type !== 'script');

/** 개인 덱 영역에 보여 주는 버튼, 스크립트는 프로젝트 덱 영역에서 */
export const personalOffered = (): DeckButton[] =>
  personalEntries().map(({ button }) => button);

/** 프로젝트 덱 영역에 보여 주는 열린 프로젝트의 스크립트 버튼 */
export const projectOffered = (scripts: Record<string, string>): DeckButton[] =>
  Object.keys(scripts).map(scriptButton);

/** 묶음별 개인 덱 버튼, 지금 개인 덱에 있는 버튼은 골라진 상태 */
export const personalSetupGroups = (current: DeckButton[]): SetupGroup[] => {
  const present = new Set(current.map(actionKey));
  const groups: SetupGroup[] = [];
  for (const { group, button } of personalEntries()) {
    const key = actionKey(button);
    const inDeck = present.has(key);
    const item = { key, button, inDeck, selected: inDeck };
    const last = groups.at(-1);
    if (last?.title === group) last.items.push(item);
    else groups.push({ title: group, items: [item] });
  }
  return groups;
};

/** 열린 프로젝트의 실제 스크립트, 설명은 실제 명령 */
export const projectSetupItems = (
  current: DeckButton[],
  scripts: Record<string, string>,
): SetupItem[] => {
  const present = new Set(current.map(actionKey));
  const preselectCommon = current.length === 0;
  return projectOffered(scripts).flatMap((button) => {
    if (button.type !== 'script') return [];
    const key = actionKey(button);
    const inDeck = present.has(key);
    return [
      {
        key,
        button,
        inDeck,
        selected:
          inDeck || (preselectCommon && COMMON_SCRIPTS.has(button.script)),
        detail: scripts[button.script],
      },
    ];
  });
};

/** 고른 버튼 다음에 보여 주지 않은 기존 버튼, 이미 있던 버튼은 그 설정 유지 */
export const applyDeckSetup = (
  current: DeckButton[],
  offered: DeckButton[],
  selectedKeys: readonly string[],
): DeckButton[] => {
  const offeredKeys = new Set(offered.map(actionKey));
  const selected = new Set(selectedKeys);
  const existing = new Map(
    current.map((button) => [actionKey(button), button]),
  );
  return [
    ...offered
      .filter((button) => selected.has(actionKey(button)))
      .map((button) => existing.get(actionKey(button)) ?? button),
    ...current.filter((button) => !offeredKeys.has(actionKey(button))),
  ];
};
