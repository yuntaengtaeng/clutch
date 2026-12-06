import { deckCatalog } from './catalog';
import { actionKey, type DeckButton } from './deckButton';

/** 프로젝트 덱이 비어 있을 때 미리 골라 두는 흔한 스크립트 이름 */
const COMMON_SCRIPTS = new Set(['dev', 'start', 'build', 'test', 'lint']);

export interface SetupItem {
  key: string;
  button: DeckButton;
  selected: boolean;
  /** 카드 설명 자리에 대신 보여 줄 내용 */
  detail?: string;
}

export interface SetupGroup {
  title: string;
  items: SetupItem[];
}

/** 스크립트를 뺀 카탈로그를 묶음별로, 지금 개인 덱에 있는 버튼은 골라진 상태 */
export const personalSetupGroups = (current: DeckButton[]): SetupGroup[] => {
  const present = new Set(current.map(actionKey));
  const groups: SetupGroup[] = [];
  for (const { group, button } of deckCatalog([])) {
    const key = actionKey(button);
    const item = { key, button, selected: present.has(key) };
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
  return deckCatalog(Object.keys(scripts)).flatMap(({ button }) => {
    if (button.type !== 'script') return [];
    const key = actionKey(button);
    return [
      {
        key,
        button,
        detail: scripts[button.script],
        selected:
          present.has(key) ||
          (current.length === 0 && COMMON_SCRIPTS.has(button.script)),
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
