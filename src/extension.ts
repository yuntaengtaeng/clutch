import * as vscode from 'vscode';

import { createNodeFileReader } from './adapters/node/NodeFileReader';
import { createVscodeProjectStore } from './adapters/vscode/VscodeProjectStore';
import {
  createVscodeSettingsStore,
  SETTINGS_SECTION,
} from './adapters/vscode/VscodeSettingsStore';
import { createVscodeTerminalGateway } from './adapters/vscode/VscodeTerminalGateway';
import { createVscodeWorkspaceGateway } from './adapters/vscode/VscodeWorkspaceGateway';
import { selectOsAdapters } from './composition/selectOsAdapters';
import type { ProjectMenuContext } from './ui/panel/messages';
import { createPanelProvider, PANEL_VIEW_ID } from './ui/panel/PanelProvider';
import { createProjectActions } from './ui/panel/projectActions';

const VIEW_CONTAINER_ID = 'clutch';

export const activate = (context: vscode.ExtensionContext): void => {
  const os = selectOsAdapters();
  const settings = createVscodeSettingsStore();
  const files = createNodeFileReader();
  const workspace = createVscodeWorkspaceGateway();

  const projects = createProjectActions({
    store: createVscodeProjectStore(context.globalState),
    settings,
    files,
    workspace,
    onChange: () => void panel.refresh(),
  });
  const panel = createPanelProvider({
    extensionUri: context.extensionUri,
    settings,
    files,
    projects,
    deck: {
      workspace,
      terminals: createVscodeTerminalGateway(),
      apps: os.apps,
      shell: os.shell,
    },
  });

  const projectCommand =
    (action: (id: string) => Promise<void>) => (menu: ProjectMenuContext) =>
      action(menu.projectId);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(PANEL_VIEW_ID, panel.provider),
    vscode.commands.registerCommand('clutch.addProject', projects.add),
    vscode.commands.registerCommand(
      'clutch.project.rename',
      projectCommand(projects.rename),
    ),
    vscode.commands.registerCommand(
      'clutch.project.changeCategory',
      projectCommand(projects.changeCategory),
    ),
    vscode.commands.registerCommand(
      'clutch.project.relink',
      projectCommand(projects.relink),
    ),
    vscode.commands.registerCommand(
      'clutch.project.remove',
      projectCommand(projects.remove),
    ),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(SETTINGS_SECTION)) void panel.refresh();
    }),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused) void panel.refresh();
    }),
  );

  void vscode.commands.executeCommand(
    `workbench.view.extension.${VIEW_CONTAINER_ID}`,
  );
};
