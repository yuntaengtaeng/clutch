import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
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
): GearRunner => ({
  run: async (request) => {
    const systemPromptFile = path.join(gearDir, 'rules.md');
    await mkdir(gearDir, { recursive: true });
    await writeFile(systemPromptFile, GEAR_RULES);
    const mcpConfigFile =
      request.mcpServers === undefined
        ? undefined
        : path.join(gearDir, 'mcp.json');
    if (mcpConfigFile !== undefined) {
      await writeFile(
        mcpConfigFile,
        JSON.stringify({ mcpServers: request.mcpServers }),
      );
    }
    const [file, ...prefix] = claude;
    const args = [
      ...prefix,
      ...gearArgs({
        model: request.model,
        systemPromptFile,
        mcpConfigFile,
        allowedTools: request.allowedTools,
      }),
    ];
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = spawn(file!, args, {
        cwd: gearDir,
        env: { ...process.env, CLUTCH_GEAR: '1' },
        windowsHide: true,
      });
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => {
        child.kill();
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
      child.stdin.end(request.prompt);
    });
    return parseGearOutput(stdout);
  },
});
