import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { GEAR_RULES } from '@clutch/core/gear/prompts';
import { gearArgs, parseGearOutput } from '@clutch/core/gear/runner';
import type { GearRunner } from '@clutch/core/ports/GearStore';

const TIMEOUT_MS = 180_000;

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
  const systemPromptFile = path.join(gearDir, 'rules.md');
  let rulesReady: Promise<void> | undefined;
  const writeRules = async (): Promise<void> => {
    await mkdir(gearDir, { recursive: true });
    await writeFile(systemPromptFile, GEAR_RULES);
  };
  const [file, ...prefix] = claude;

  return {
    run: async (request) => {
      rulesReady ??= writeRules();
      await rulesReady;
      /** 동시 실행이 서로의 권한을 덮어쓰지 않게 실행마다 따로 사용 */
      const settingsFile =
        request.permissions === undefined
          ? undefined
          : path.join(gearDir, `settings-${randomUUID()}.json`);
      if (settingsFile !== undefined) {
        await writeFile(
          settingsFile,
          JSON.stringify({ permissions: request.permissions }),
        );
      }
      try {
        const stdout = await new Promise<string>((resolve, reject) => {
          const child = spawn(
            file!,
            [
              ...prefix,
              ...gearArgs({
                model: request.model,
                systemPromptFile,
                settingsFile,
                jsonSchema: request.jsonSchema,
              }),
            ],
            {
              cwd: gearDir,
              env: { ...process.env, CLUTCH_GEAR: '1' },
              windowsHide: true,
            },
          );
          child.stdin.end(request.prompt);
          const chunks: Buffer[] = [];
          const timer = setTimeout(() => {
            if (child.pid !== undefined)
              void kill(child.pid).catch(() => undefined);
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
      } finally {
        if (settingsFile !== undefined) await rm(settingsFile, { force: true });
      }
    },
  };
};
