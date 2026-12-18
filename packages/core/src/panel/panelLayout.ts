/** 패널 섹션, 배열 순서가 기본 순서 */
export const PANEL_SECTIONS = ['sessions', 'servers', 'connections'] as const;
export type PanelSectionKey = (typeof PANEL_SECTIONS)[number];

const isSectionKey = (value: unknown): value is PanelSectionKey =>
  PANEL_SECTIONS.includes(value as PanelSectionKey);

/** 연결 섹션으로 합친 옛 섹션 키 */
const MERGED: Record<string, PanelSectionKey> = {
  mcp: 'connections',
  environment: 'connections',
};

const knownKeys = (saved: unknown[]): PanelSectionKey[] => [
  ...new Set(
    saved
      .map((value) =>
        typeof value === 'string' && Object.hasOwn(MERGED, value)
          ? MERGED[value]
          : value,
      )
      .filter(isSectionKey),
  ),
];

/** 저장된 순서에서 아는 섹션만 남기고, 빠진 섹션(새로 생긴 섹션 포함)은 기본 순서대로 뒤에 추가 */
export const panelOrder = (saved: unknown): PanelSectionKey[] => {
  const known = Array.isArray(saved) ? knownKeys(saved) : [];
  return [...known, ...PANEL_SECTIONS.filter((key) => !known.includes(key))];
};

/** 숨긴 섹션, 모르는 값은 제외 */
export const hiddenSections = (saved: unknown): PanelSectionKey[] =>
  Array.isArray(saved) ? knownKeys(saved) : [];
