import { describe, expect, it, vi } from 'vitest';

import { createGitMode } from '../../src/core/git/gitMode';

describe('createGitMode', () => {
  it('누를 때마다 Git 배치와 코딩 배치를 번갈아 전환하고 바뀐 상태 알림', async () => {
    const layout = {
      showGitLayout: vi.fn(async () => {}),
      showCodingLayout: vi.fn(async () => {}),
    };
    const onChange = vi.fn();
    const gitMode = createGitMode(layout, onChange);
    await gitMode.toggle();
    expect(gitMode.isActive()).toBe(true);
    await gitMode.toggle();
    await gitMode.toggle();
    expect(layout.showGitLayout).toHaveBeenCalledTimes(2);
    expect(layout.showCodingLayout).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls).toEqual([[true], [false], [true]]);
  });
});
