import * as vscode from 'vscode';

import type { LayoutGateway } from '../../core/ports/LayoutGateway';

const run = async (commands: readonly string[]): Promise<void> => {
  for (const command of commands) {
    await vscode.commands.executeCommand(command);
  }
};

/** 사용자가 직접 연 파일, 편집기 터미널, 웹뷰는 유지, diff와 변경 사항 보기만 대상 */
const isGitView = (tab: vscode.Tab): boolean =>
  !(
    tab.input instanceof vscode.TabInputText ||
    tab.input instanceof vscode.TabInputCustom ||
    tab.input instanceof vscode.TabInputWebview ||
    tab.input instanceof vscode.TabInputNotebook ||
    tab.input instanceof vscode.TabInputTerminal
  );

const openTabs = (): Set<vscode.Tab> =>
  new Set(vscode.window.tabGroups.all.flatMap((group) => group.tabs));

export const createVscodeLayoutGateway = (
  clutchViewContainerId: string,
): LayoutGateway => {
  let previousTab: vscode.Tab | undefined;
  let openedInGit: vscode.Tab[] = [];
  let watching: vscode.Disposable | undefined;

  const restoreEditors = async (): Promise<void> => {
    watching?.dispose();
    watching = undefined;
    const open = openTabs();
    await vscode.window.tabGroups.close(
      openedInGit.filter((tab) => open.has(tab) && isGitView(tab)),
    );
    openedInGit = [];
    const tab = previousTab;
    previousTab = undefined;
    if (tab?.input instanceof vscode.TabInputText && openTabs().has(tab)) {
      await vscode.window.showTextDocument(tab.input.uri, {
        viewColumn: tab.group.viewColumn,
      });
    }
  };

  return {
    showGitLayout: async () => {
      watching?.dispose();
      previousTab = vscode.window.tabGroups.activeTabGroup.activeTab;
      openedInGit = [];
      watching = vscode.window.tabGroups.onDidChangeTabs(({ opened }) => {
        openedInGit.push(...opened);
      });
      await run([
        'workbench.view.scm',
        'workbench.action.closePanel',
        'git.viewChanges',
      ]);
    },
    showCodingLayout: async () => {
      await restoreEditors();
      await run([
        'workbench.view.explorer',
        'workbench.action.focusPanel',
        `workbench.view.extension.${clutchViewContainerId}`,
        'workbench.action.focusActiveEditorGroup',
      ]);
    },
  };
};
