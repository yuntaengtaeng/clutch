import type { TerminalShell } from '../../core/ports/TerminalShell';

export const createMacTerminalShell = (): TerminalShell => ({
  resolve: async () => ({ kind: 'default' }),
});
