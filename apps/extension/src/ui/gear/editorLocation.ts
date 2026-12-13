import * as vscode from 'vscode';

import type { GearLocation } from '@clutch/core/gear/chatReply';

import { symbolAt } from '../reverse/reverse';

const SELECTION_DEBOUNCE_MS = 300;

/** 문서의 한 위치, 심볼을 주지 않으면 그 자리의 낱말 */
export const locationAt = (
  document: vscode.TextDocument,
  position: vscode.Position,
  symbol = symbolAt(document, position),
): GearLocation => ({
  file: vscode.workspace.asRelativePath(document.uri, false),
  ...(symbol !== undefined && { symbol }),
  line: position.line + 1,
});

/** activeTextEditor는 포커스가 패널 웹뷰에 있으면 마지막으로 입력이 바뀐 에디터 */
const locationOf = (
  editor: vscode.TextEditor | undefined,
): GearLocation | undefined =>
  editor?.document.uri.scheme === 'file'
    ? locationAt(editor.document, editor.selection.active)
    : undefined;

export const currentEditorLocation = (): GearLocation | undefined =>
  locationOf(vscode.window.activeTextEditor);

/** file 에디터의 위치가 바뀔 때마다, 커서 이동은 디바운스. pin으로 정한 위치는 다음 커서 이동이나 에디터 전환까지 유지 */
export const watchEditorLocation = (
  onLocation: (location: GearLocation | undefined) => void,
) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => onLocation(currentEditorLocation());
  return {
    pin: (location: GearLocation): void => {
      clearTimeout(timer);
      onLocation(location);
    },
    disposable: vscode.Disposable.from(
      vscode.window.onDidChangeActiveTextEditor(update),
      vscode.window.onDidChangeTextEditorSelection(() => {
        clearTimeout(timer);
        timer = setTimeout(update, SELECTION_DEBOUNCE_MS);
      }),
      { dispose: () => clearTimeout(timer) },
    ),
  };
};

/** 작업 영역 기준 경로를 열린 폴더들에서 찾은 절대 경로 */
export const resolveWorkspaceFile = async (
  file: string,
): Promise<string | undefined> => {
  for (const folder of vscode.workspace.workspaceFolders ?? []) {
    const uri = vscode.Uri.joinPath(folder.uri, file);
    try {
      await vscode.workspace.fs.stat(uri);
      return uri.fsPath;
    } catch {
      // 이 폴더에 없으면 다음 폴더 확인
    }
  }
  return undefined;
};
