import * as vscode from 'vscode';

import {
  hasClutchHooks,
  HOOK_SCRIPT_NAME,
  mergeClutchHooks,
} from '../../core/sessions/hookConfig';

export interface InstallHooksDeps {
  /** ~/.claude/settings.json */
  claudeSettings: vscode.Uri;
  /** 빌드된 hook 스크립트 (dist) */
  bundledHook: vscode.Uri;
  /** 익스텐션 버전이 바뀌어도 그대로인 저장 폴더 (globalStorage) */
  storage: vscode.Uri;
  sessionStateDir: vscode.Uri;
}

const APPLY = '적용';
const BACKUP_SUFFIX = '.clutch-backup';

export type InstallResult =
  'applied' | 'unchanged' | 'cancelled' | 'invalidJson';
const INVALID_JSON = Symbol('invalid json');

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return INVALID_JSON;
  }
};

const readText = async (uri: vscode.Uri): Promise<string | undefined> => {
  try {
    return new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
  } catch {
    return undefined;
  }
};

const writeText = async (uri: vscode.Uri, text: string): Promise<void> => {
  await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(text));
};

/** 셸 종류(Git Bash, PowerShell, sh)와 관계없이 동작하는 따옴표 안의 슬래시 경로 */
const quotedPath = (uri: vscode.Uri): string =>
  `"${uri.fsPath.replaceAll('\\', '/')}"`;

/** 설정의 hook 명령이 가리키는 저장 폴더 사본을 지금 버전의 스크립트로 교체 */
export const syncHookScript = async (
  deps: Pick<InstallHooksDeps, 'bundledHook' | 'storage'>,
): Promise<vscode.Uri> => {
  const hookScript = vscode.Uri.joinPath(deps.storage, HOOK_SCRIPT_NAME);
  await vscode.workspace.fs.createDirectory(deps.storage);
  await vscode.workspace.fs.copy(deps.bundledHook, hookScript, {
    overwrite: true,
  });
  return hookScript;
};

export const hooksInstalled = async (
  claudeSettings: vscode.Uri,
): Promise<boolean> =>
  hasClutchHooks(parseJson((await readText(claudeSettings)) ?? '{}'));

export const installClaudeHooks = async (
  deps: InstallHooksDeps,
): Promise<InstallResult> => {
  const hookScript = await syncHookScript(deps);

  const currentText = await readText(deps.claudeSettings);
  const current = parseJson(currentText ?? '{}');
  if (current === INVALID_JSON) {
    void vscode.window.showErrorMessage(
      `${deps.claudeSettings.fsPath}이 올바른 JSON이 아니라 hooks를 추가하지 못함`,
    );
    return 'invalidJson';
  }
  const command = `node ${quotedPath(hookScript)} ${quotedPath(deps.sessionStateDir)}`;
  const nextText =
    JSON.stringify(mergeClutchHooks(current, command), null, 2) + '\n';
  if (nextText === currentText) {
    void vscode.window.showInformationMessage('Claude hooks가 이미 설치됨');
    return 'unchanged';
  }

  const before = vscode.Uri.joinPath(
    deps.storage,
    'claude-settings.before.json',
  );
  const after = vscode.Uri.joinPath(deps.storage, 'claude-settings.after.json');
  await writeText(before, currentText ?? '');
  await writeText(after, nextText);
  await vscode.commands.executeCommand(
    'vscode.diff',
    before,
    after,
    'Claude 설정 변경 미리보기',
  );
  const answer = await vscode.window.showInformationMessage(
    `~/.claude/settings.json에 Clutch hooks를 추가할까요? 다른 설정과 hooks는 그대로 두고, 적용 전 파일은 settings.json${BACKUP_SUFFIX}으로 남깁니다.`,
    { modal: true },
    APPLY,
  );
  if (answer !== APPLY) return 'cancelled';
  if (currentText !== undefined) {
    await writeText(
      deps.claudeSettings.with({
        path: `${deps.claudeSettings.path}${BACKUP_SUFFIX}`,
      }),
      currentText,
    );
  }
  await writeText(deps.claudeSettings, nextText);
  void vscode.window.showInformationMessage(
    'Claude hooks 설치 완료. 새로 시작하는 claude 세션부터 상태가 표시됩니다.',
  );
  return 'applied';
};
