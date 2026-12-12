import { cpSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

/** @clutch/webview가 따로 빌드한 웹뷰, 확장 패키지에 함께 넣도록 dist/webview로 복사 */
const webviewDist = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve('@clutch/webview/package.json'),
  ),
  'dist',
);
rmSync('dist/webview', { recursive: true, force: true });
cpSync(webviewDist, 'dist/webview', { recursive: true });

const targets = [
  {
    entryPoints: ['src/extension.ts'],
    outfile: 'dist/extension.js',
    platform: 'node',
    format: 'cjs',
    external: ['vscode'],
  },
  {
    entryPoints: ['src/hook/claudeHook.ts'],
    outfile: 'dist/clutch-claude-hook.js',
    platform: 'node',
    format: 'cjs',
  },
  {
    entryPoints: ['src/mcp/clutchMcp.ts'],
    outfile: 'dist/clutch-mcp.js',
    platform: 'node',
    format: 'cjs',
  },
];

const contexts = await Promise.all(
  targets.map((target) =>
    esbuild.context({
      ...target,
      bundle: true,
      sourcemap: true,
      logLevel: 'info',
    }),
  ),
);

if (watch) {
  await Promise.all(contexts.map((context) => context.watch()));
} else {
  await Promise.all(contexts.map((context) => context.rebuild()));
  await Promise.all(contexts.map((context) => context.dispose()));
}
