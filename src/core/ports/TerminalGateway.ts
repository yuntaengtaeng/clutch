export interface TerminalGateway {
  open: (options: {
    name: string;
    cwd: string | undefined;
    run: string;
    shellPath?: string;
  }) => void;
}
