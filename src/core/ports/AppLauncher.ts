export interface AppLauncher {
  openApp: (app: string) => Promise<void>;
}
