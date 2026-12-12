import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { GEAR_RULES } from '@clutch/core/gear/prompts';
import {
  gearArgs,
  initTools,
  parseGearOutput,
  type GearRunOptions,
} from '@clutch/core/gear/runner';
import type { GearRunner } from '@clutch/core/ports/GearStore';

const TIMEOUT_MS = 180_000;
const LIST_TIMEOUT_MS = 60_000;

/**
 * claude -p를 기어로 실행, CLUTCH_GEAR=1이면 Clutch 훅의 세션 기록에서 제외
 * claude는 OS별 실행 방법(Windows는 cmd /c claude), 프롬프트는 stdin
 */
export const createGearRunner = (
  claude: readonly string[],
  gearDir: string,
  /** 자식 프로세스까지 종료 (Windows는 cmd /c 아래 claude 포함) */
  kill: (pid: number) => Promise<void>,
): GearRunner => {
  const stop = (child: ChildProcess): void => {
    if (child.pid !== undefined) void kill(child.pid).catch(() => undefined);
  };
  const prepare = async (
    options: Omit<GearRunOptions, 'systemPromptFile' | 'settingsFile'>,
    permissions?: { allow: string[]; deny: string[] },
  ): Promise<{ file: string; args: string[] }> => {
    await mkdir(gearDir, { recursive: true });
    const systemPromptFile = path.join(gearDir, 'rules.md');
    await writeFile(systemPromptFile, GEAR_RULES);
    const settingsFile =
      permissions === undefined
        ? undefined
        : path.join(gearDir, 'settings.json');
    if (settingsFile !== undefined) {
      await writeFile(settingsFile, JSON.stringify({ permissions }));
    }
    const [file, ...prefix] = claude;
    return {
      file: file!,
      args: [
        ...prefix,
        ...gearArgs({ ...options, systemPromptFile, settingsFile }),
      ],
    };
  };

  const start = (file: string, args: string[], prompt: string) => {
    const child = spawn(file, args, {
      cwd: gearDir,
      env: { ...process.env, CLUTCH_GEAR: '1' },
      windowsHide: true,
    });
    child.stdin.end(prompt);
    return child;
  };

  return {
    run: async (request) => {
      const { file, args } = await prepare(
        { model: request.model },
        request.permissions,
      );
      const stdout = await new Promise<string>((resolve, reject) => {
        const child = start(file, args, request.prompt);
        const chunks: Buffer[] = [];
        const timer = setTimeout(() => {
          stop(child);
          reject(new Error('기어 실행 시간 초과'));
        }, TIMEOUT_MS);
        child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
        child.on('error', (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.on('close', () => {
          clearTimeout(timer);
          resolve(Buffer.concat(chunks).toString('utf8'));
        });
      });
      return parseGearOutput(stdout);
    },

    // 시작 이벤트(init)는 모델을 부르기 전에 나와서, 받자마자 종료
    listTools: async () => {
      const { file, args } = await prepare(
        { model: 'haiku', outputFormat: 'stream-json' },
        { allow: [], deny: [] },
      );
      return new Promise<string[]>((resolve, reject) => {
        const child = start(file, args, 'ok');
        let buffer = '';
        let done = false;
        const finish = (tools: string[] | Error) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          stop(child);
          if (tools instanceof Error) reject(tools);
          else resolve(tools);
        };
        const timer = setTimeout(
          () => finish(new Error('도구 목록 조회 시간 초과')),
          LIST_TIMEOUT_MS,
        );
        child.stdout.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8');
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const tools = initTools(line);
            if (tools !== undefined) finish(tools);
          }
        });
        child.on('error', (error) => finish(error));
        child.on('close', () => finish(new Error('도구 목록 없이 종료')));
      });
    },
  };
};
