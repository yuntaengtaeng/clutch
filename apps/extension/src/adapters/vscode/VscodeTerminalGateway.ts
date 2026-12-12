import * as vscode from 'vscode';

import type {
  TerminalGateway,
  TerminalRef,
} from '@clutch/core/ports/TerminalGateway';

const RENAME_COMMAND = 'workbench.action.terminal.renameWithArg';

/** 이름 변경 명령은 활성 터미널에만 적용되어 대상 터미널을 먼저 활성 상태로 만든 뒤 실행 */
export const createVscodeTerminalGateway = (): TerminalGateway &
  vscode.Disposable => {
  const namedByCreator = new WeakSet<vscode.Terminal>();
  const byId = new Map<string, vscode.Terminal>();
  const pendingNames = new Map<vscode.Terminal, string>();

  const refOf = async (
    terminal: vscode.Terminal,
  ): Promise<TerminalRef | undefined> => {
    const pid = await terminal.processId;
    if (pid === undefined) return undefined;
    const id = String(pid);
    byId.set(id, terminal);
    return {
      id,
      name: terminal.name,
      namedByCreator: namedByCreator.has(terminal),
    };
  };

  const renameActive = async (name: string): Promise<void> => {
    await vscode.commands.executeCommand(RENAME_COMMAND, { name });
  };

  const subscriptions = [
    vscode.window.onDidChangeActiveTerminal((terminal) => {
      const name = terminal && pendingNames.get(terminal);
      if (terminal === undefined || name === undefined) return;
      pendingNames.delete(terminal);
      void renameActive(name);
    }),
    vscode.window.onDidCloseTerminal((terminal) => {
      pendingNames.delete(terminal);
      for (const [id, known] of byId) if (known === terminal) byId.delete(id);
    }),
  ];

  return {
    open: ({ name, cwd, run, shellPath }) => {
      const terminal = vscode.window.createTerminal({ name, cwd, shellPath });
      if (name !== undefined) namedByCreator.add(terminal);
      terminal.show();
      terminal.sendText(run);
    },
    list: async () => {
      const refs = await Promise.all(vscode.window.terminals.map(refOf));
      return refs.filter((ref) => ref !== undefined);
    },
    onCommandStart: (listener) =>
      vscode.window.onDidStartTerminalShellExecution(async (event) => {
        const ref = await refOf(event.terminal);
        if (ref !== undefined) listener(ref, event.execution.commandLine.value);
      }),
    show: (id) => {
      byId.get(id)?.show();
    },
    close: (id) => {
      byId.get(id)?.dispose();
    },
    activeId: () => {
      const active = vscode.window.activeTerminal;
      for (const [id, terminal] of byId) if (terminal === active) return id;
      return undefined;
    },
    onActiveChange: (listener) =>
      vscode.window.onDidChangeActiveTerminal(() => listener()),
    onListChange: (listener) => {
      const subscriptions = [
        vscode.window.onDidOpenTerminal(listener),
        vscode.window.onDidCloseTerminal(listener),
      ];
      return {
        dispose: () => {
          for (const subscription of subscriptions) subscription.dispose();
        },
      };
    },
    rename: (id, name, options) => {
      const terminal = byId.get(id);
      if (terminal === undefined) return;
      if (options?.reveal) {
        terminal.show();
        void renameActive(name);
        return;
      }
      if (vscode.window.activeTerminal === terminal) {
        void renameActive(name);
        return;
      }
      pendingNames.set(terminal, name);
    },
    dispose: () => {
      for (const subscription of subscriptions) subscription.dispose();
    },
  };
};
