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
  shiftOpen: 'clutch.shift.open',
  reverseAsk: 'clutch.reverse.ask',
  reverseClose: 'clutch.reverse.close',
  reverseExport: 'clutch.reverse.export',
  reverseImport: 'clutch.reverse.import',
  gearRecordAt: 'clutch.gear.recordAt',
} as const;
