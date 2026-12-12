import type { TerminalShell } from '@clutch/core/ports/TerminalShell';

export const createMacTerminalShell = (): TerminalShell => ({
  resolve: async () => ({ kind: 'default' }),
});
