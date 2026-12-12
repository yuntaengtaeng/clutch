import * as vscode from 'vscode';

import {
  hasAllowRule,
  hasClutchMcp,
  MCP_SCRIPT_NAME,
  MCP_SERVER_NAME,
  withAllowRule,
} from '@clutch/core/claude/claudeLink';
import { parseJson } from '@clutch/core/parseJson';
import { toPosixPath } from '@clutch/core/paths';
import { removeClutchHooks } from '@clutch/core/sessions/hookConfig';
import type { ClaudeLinkState } from '@clutch/protocol';
import {
  editClaudeSettings,
  hooksInstalled,
  installClaudeHooks,
  type InstallHooksDeps,
} from '../sessions/installClaudeHooks';

export interface ClaudeLinkDeps extends InstallHooksDeps {
  /** ~/.claude.json, 사용자 범위 MCP 서버 목록 */
  claudeJson: vscode.Uri;
  bundledMcp: vscode.Uri;
  /** claude CLI 실행, 표준 출력 반환 */
  runClaude: (args: string[]) => Promise<string>;
}

const readJson = async (uri: vscode.Uri): Promise<unknown> => {
  try {
    return parseJson(
      new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)),
    );
  } catch {
    return undefined;
  }
};

/** 훅, 시프트 도구, 권한을 하나씩 켜고 끄는 Claude 연결 */
export const createClaudeLink = (deps: ClaudeLinkDeps) => {
  /** 익스텐션이 바뀌어도 등록한 경로가 그대로 이도록 저장 폴더에 사본 */
  const syncMcpScript = async (): Promise<vscode.Uri> => {
    const script = vscode.Uri.joinPath(deps.storage, MCP_SCRIPT_NAME);
    await vscode.workspace.fs.createDirectory(deps.storage);
    await vscode.workspace.fs.copy(deps.bundledMcp, script, {
      overwrite: true,
    });
    return script;
  };

  const state = async (): Promise<ClaudeLinkState> => ({
    hooks: await hooksInstalled(deps.claudeSettings),
    mcp: hasClutchMcp(await readJson(deps.claudeJson)),
    allowTools: hasAllowRule(await readJson(deps.claudeSettings)),
  });

  const setMcp = async (on: boolean): Promise<void> => {
    if (on) {
      const script = await syncMcpScript();
      await deps.runClaude([
        'mcp',
        'add',
        '--scope',
        'user',
        MCP_SERVER_NAME,
        '--',
        'node',
        toPosixPath(script.fsPath),
        toPosixPath(deps.sessionStateDir.fsPath),
      ]);
    } else {
      await deps.runClaude([
        'mcp',
        'remove',
        '--scope',
        'user',
        MCP_SERVER_NAME,
      ]);
    }
  };

  const set = async (
    part: keyof ClaudeLinkState,
    on: boolean,
  ): Promise<void> => {
    switch (part) {
      case 'hooks':
        if (on) await installClaudeHooks(deps);
        else {
          await editClaudeSettings(deps, removeClutchHooks, {
            question: '~/.claude/settings.json에서 Clutch hooks를 뺄까요?',
            done: 'Clutch hooks를 뺐습니다. 세션 상태와 계획 읽기가 멈춥니다.',
          });
        }
        return;
      case 'mcp':
        return setMcp(on);
      case 'allowTools':
        await editClaudeSettings(deps, (s) => withAllowRule(s, on), {
          question: on
            ? '시프트 도구를 묻지 않고 쓰도록 ~/.claude/settings.json 권한에 한 줄 추가할까요?'
            : '~/.claude/settings.json 권한에서 시프트 도구 줄을 뺄까요?',
          done: on ? '시프트 도구 권한 추가' : '시프트 도구 권한 제거',
        });
        return;
      default: {
        const unhandled: never = part;
        return unhandled;
      }
    }
  };

  /** 훅과 권한은 한 번의 확인으로, 시프트 도구 서버는 claude CLI로 제거 */
  const reset = async (): Promise<void> => {
    await editClaudeSettings(
      deps,
      (current) => withAllowRule(removeClutchHooks(current), false),
      {
        question:
          '~/.claude/settings.json에서 Clutch hooks와 권한을 모두 뺄까요?',
        done: 'Claude 설정에서 Clutch 항목을 모두 뺐습니다.',
      },
    );
    if ((await state()).mcp) await setMcp(false);
  };

  /** 이미 등록한 서버가 지금 버전의 스크립트로 실행되도록 사본 교체 */
  const syncIfRegistered = async (): Promise<void> => {
    if ((await state()).mcp) await syncMcpScript();
  };

  return { state, set, reset, syncIfRegistered };
};

export type ClaudeLink = ReturnType<typeof createClaudeLink>;
