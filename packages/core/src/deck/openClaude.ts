import type { TerminalGateway } from '../ports/TerminalGateway';
import type { TerminalShell } from '../ports/TerminalShell';
import type { WorkspaceGateway } from '../ports/WorkspaceGateway';

/** 덱의 Claude 버튼, 열린 폴더에서 새 claude 세션 */
export const openClaude = async (deps: {
  workspace: Pick<WorkspaceGateway, 'currentFolder'>;
  terminals: Pick<TerminalGateway, 'open'>;
  shell: TerminalShell;
}): Promise<void> => {
  const shell = await deps.shell.resolve();
  if (shell.kind === 'blocked') throw new Error(shell.guide);
  deps.terminals.open({
    name: undefined,
    cwd: deps.workspace.currentFolder()?.path,
    run: 'claude',
    shellPath: shell.kind === 'custom' ? shell.shellPath : undefined,
  });
};
