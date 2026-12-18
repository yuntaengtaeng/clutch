import { describe, expect, it, vi } from 'vitest';

import { openClaude } from '../src/deck/openClaude';
import type { ShellChoice } from '../src/ports/TerminalShell';

const createDeps = (shell: ShellChoice) => ({
  workspace: { currentFolder: () => ({ name: 'rn', path: '/work/rn' }) },
  terminals: { open: vi.fn() },
  shell: { resolve: async () => shell },
});

describe('openClaude', () => {
  it('열린 폴더에서 claude 실행, 고른 셸 사용', async () => {
    const deps = createDeps({ kind: 'custom', shellPath: '/bin/bash' });
    await openClaude(deps);
    expect(deps.terminals.open).toHaveBeenCalledWith({
      name: undefined,
      cwd: '/work/rn',
      run: 'claude',
      shellPath: '/bin/bash',
    });
  });

  it('셸이 막혔으면 안내와 함께 실패, 터미널은 열지 않음', async () => {
    const deps = createDeps({ kind: 'blocked', guide: 'Git Bash 설치' });
    await expect(openClaude(deps)).rejects.toThrow('Git Bash 설치');
    expect(deps.terminals.open).not.toHaveBeenCalled();
  });
});
