import * as vscode from 'vscode';

import type { TerminalGateway } from '../../core/ports/TerminalGateway';

export const createVscodeTerminalGateway = (): TerminalGateway => ({
  open: ({ name, cwd, run }) => {
    const terminal = vscode.window.createTerminal({ name, cwd });
    terminal.show();
    terminal.sendText(run);
  },
});
