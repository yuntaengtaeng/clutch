import * as vscode from 'vscode';

import type { TerminalGateway } from '../../core/ports/TerminalGateway';

export const createVscodeTerminalGateway = (): TerminalGateway => ({
  open: ({ name, cwd, run, shellPath }) => {
    const terminal = vscode.window.createTerminal({ name, cwd, shellPath });
    terminal.show();
    terminal.sendText(run);
  },
});
