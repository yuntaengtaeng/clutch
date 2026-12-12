/** package.json contributes.commands의 명령 ID */
export const COMMANDS = {
  addProject: 'clutch.addProject',
  renameTerminal: 'clutch.renameTerminal',
  toggleGitMode: 'clutch.toggleGitMode',
  projectRename: 'clutch.project.rename',
  projectChangeCategory: 'clutch.project.changeCategory',
  projectRelink: 'clutch.project.relink',
  projectRemove: 'clutch.project.remove',
  installClaudeHooks: 'clutch.installClaudeHooks',
  nextWaitingSession: 'clutch.nextWaitingSession',
  sessionClose: 'clutch.session.close',
  deckRemove: 'clutch.deck.remove',
  deckSetup: 'clutch.deck.setup',
  shiftOpen: 'clutch.shift.open',
} as const;
