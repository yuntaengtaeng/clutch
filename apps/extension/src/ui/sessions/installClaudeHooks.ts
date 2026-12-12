import * as vscode from 'vscode';

import { parseJson } from '@clutch/core/parseJson';
import { toPosixPath } from '@clutch/core/paths';
import {
  hasClutchHooks,
  HOOK_SCRIPT_NAME,
  mergeClutchHooks,
} from '@clutch/core/sessions/hookConfig';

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

export const readText = async (
  uri: vscode.Uri,
): Promise<string | undefined> => {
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
const quotedPath = (uri: vscode.Uri): string => `"${toPosixPath(uri.fsPath)}"`;

/** 익스텐션 폴더(버전마다 바뀜)의 스크립트를 저장 폴더에 복사, Claude 설정은 이 사본 경로 사용 */
export const syncScript = async (
  storage: vscode.Uri,
  bundled: vscode.Uri,
  name: string,
): Promise<vscode.Uri> => {
  const script = vscode.Uri.joinPath(storage, name);
  await vscode.workspace.fs.createDirectory(storage);
  await vscode.workspace.fs.copy(bundled, script, { overwrite: true });
  return script;
};

/** 설정의 hook 명령이 가리키는 저장 폴더 사본을 지금 버전의 스크립트로 교체 */
export const syncHookScript = (
  deps: Pick<InstallHooksDeps, 'bundledHook' | 'storage'>,
): Promise<vscode.Uri> =>
  syncScript(deps.storage, deps.bundledHook, HOOK_SCRIPT_NAME);

export const hooksInstalled = async (
  claudeSettings: vscode.Uri,
): Promise<boolean> =>
  hasClutchHooks(parseJson(await readText(claudeSettings)));

export interface SettingsEdit {
  /** 확인 창 질문 */
  question: string;
  done: string;
}

/** ~/.claude/settings.json을 바꾸기 전 diff를 보여 주고 확인을 받아 적용, 적용 전 파일은 백업 */
export const editClaudeSettings = async (
  deps: Pick<InstallHooksDeps, 'claudeSettings' | 'storage'>,
  change: (current: unknown) => Record<string, unknown>,
  texts: SettingsEdit,
): Promise<'applied' | 'unchanged' | 'cancelled'> => {
  const currentText = await readText(deps.claudeSettings);
  const current = parseJson(currentText ?? '{}');
  if (current === undefined) {
    void vscode.window.showErrorMessage(
      `${deps.claudeSettings.fsPath}이 올바른 JSON이 아니라 바꾸지 못함`,
    );
    return 'cancelled';
  }
  const nextText = JSON.stringify(change(current), null, 2) + '\n';
  if (nextText === currentText) return 'unchanged';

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
    `${texts.question} 다른 설정은 그대로 두고, 적용 전 파일은 settings.json${BACKUP_SUFFIX}으로 남깁니다.`,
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
  void vscode.window.showInformationMessage(texts.done);
  return 'applied';
};

export const installClaudeHooks = async (
  deps: InstallHooksDeps,
): Promise<void> => {
  const hookScript = await syncHookScript(deps);
  const command = `node ${quotedPath(hookScript)} ${quotedPath(deps.sessionStateDir)}`;
  const result = await editClaudeSettings(
    deps,
    (current) => mergeClutchHooks(current, command),
    {
      question: '~/.claude/settings.json에 Clutch hooks를 추가할까요?',
      done: 'Claude hooks 설치 완료. 새로 시작하는 claude 세션부터 상태가 표시됩니다.',
    },
  );
  if (result === 'unchanged') {
    void vscode.window.showInformationMessage('Claude hooks가 이미 설치됨');
  }
};
