import type * as vscode from 'vscode';

import {
  hasAllowRule,
  hasClutchMcp,
  MCP_SCRIPT_NAME,
  MCP_SERVER_NAME,
  withAllowRule,
} from '@clutch/core/claude/claudeLink';
import { parseJson } from '@clutch/core/parseJson';
import { toPosixPath } from '@clutch/core/paths';
import {
  hasClutchHooks,
  removeClutchHooks,
} from '@clutch/core/sessions/hookConfig';
import type { ClaudeLinkState } from '@clutch/protocol';
import {
  editClaudeSettings,
  installClaudeHooks,
  readText,
  syncScript,
  type InstallHooksDeps,
} from '../sessions/installClaudeHooks';

export interface ClaudeLinkDeps extends InstallHooksDeps {
  /** ~/.claude.json, 사용자 범위 MCP 서버 목록 */
  claudeJson: vscode.Uri;
  bundledMcp: vscode.Uri;
  /** claude CLI 실행, 표준 출력 반환 */
  runClaude: (args: string[]) => Promise<string>;
}

const readJson = async (uri: vscode.Uri): Promise<unknown> =>
  parseJson((await readText(uri)) ?? '');

/** 훅, 시프트 도구, 권한을 하나씩 켜고 끄는 Claude 연결 */
export const createClaudeLink = (deps: ClaudeLinkDeps) => {
  const syncMcpScript = () =>
    syncScript(deps.storage, deps.bundledMcp, MCP_SCRIPT_NAME);

  const mcpRegistered = async (): Promise<boolean> =>
    hasClutchMcp(await readJson(deps.claudeJson));

  const state = async (): Promise<ClaudeLinkState> => {
    const [settings, mcp] = await Promise.all([
      readJson(deps.claudeSettings),
      mcpRegistered(),
    ]);
    return {
      hooks: hasClutchHooks(settings),
      mcp,
      allowTools: hasAllowRule(settings),
    };
  };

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
    if (await mcpRegistered()) await setMcp(false);
  };

  /** 이미 등록한 서버가 지금 버전의 스크립트로 실행되도록 사본 교체 */
  const syncIfRegistered = async (): Promise<void> => {
    if (await mcpRegistered()) await syncMcpScript();
  };

  return { state, set, reset, syncIfRegistered };
};

export type ClaudeLink = ReturnType<typeof createClaudeLink>;
