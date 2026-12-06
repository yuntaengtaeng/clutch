import { deckCatalog } from './catalog';
import { actionKey, type DeckButton } from './deckButton';

/** 프로젝트와 관계없이 덱 세팅하기에서 고를 수 있는 흔한 스크립트 이름 */
const SETUP_SCRIPTS = ['dev', 'start', 'build', 'test', 'lint'];

export interface SetupItem {
  key: string;
  button: DeckButton;
  selected: boolean;
}

export interface SetupGroup {
  title: string;
  items: SetupItem[];
}

const setupCatalog = () => deckCatalog(SETUP_SCRIPTS);

/** 카탈로그를 묶음별로, 지금 개인 덱에 있는 버튼은 골라진 상태 */
export const deckSetupGroups = (current: DeckButton[]): SetupGroup[] => {
  const present = new Set(current.map(actionKey));
  const groups: SetupGroup[] = [];
  for (const { group, button } of setupCatalog()) {
    const key = actionKey(button);
    const item = { key, button, selected: present.has(key) };
    const last = groups.at(-1);
    if (last?.title === group) last.items.push(item);
    else groups.push({ title: group, items: [item] });
  }
  return groups;
};

/** 고른 카탈로그 버튼 다음에 카탈로그에 없는 기존 버튼, 이미 있던 버튼은 그 설정 유지 */
export const applyDeckSetup = (
  current: DeckButton[],
  selectedKeys: readonly string[],
): DeckButton[] => {
  const catalog = setupCatalog().map(({ button }) => button);
  const catalogKeys = new Set(catalog.map(actionKey));
  const selected = new Set(selectedKeys);
  const existing = new Map(
    current.map((button) => [actionKey(button), button]),
  );
  return [
    ...catalog
      .filter((button) => selected.has(actionKey(button)))
      .map((button) => existing.get(actionKey(button)) ?? button),
    ...current.filter((button) => !catalogKeys.has(actionKey(button))),
  ];
};
