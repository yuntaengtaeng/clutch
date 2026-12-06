import type { LayoutGateway } from '../ports/LayoutGateway';

/** 배치 상태는 VS Code에서 읽을 수 없어 이 창에서 마지막으로 바꾼 배치를 기준으로 전환 */
export const createGitMode = (
  layout: LayoutGateway,
  onChange: (active: boolean) => void,
) => {
  let active = false;
  return {
    isActive: (): boolean => active,
    toggle: async (): Promise<void> => {
      if (active) {
        await layout.showCodingLayout();
      } else {
        await layout.showGitLayout();
      }
      active = !active;
      onChange(active);
    },
  };
};
