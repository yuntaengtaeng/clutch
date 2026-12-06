import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const WEBVIEW_DIR = 'dist/webview';

/** 파일 이름에 내용 해시를 넣어 바뀐 빌드만 새로 읽도록, 확장과 smoke는 manifest.json으로 실제 이름 조회 */
const webviewManifest = {
  name: 'webview-manifest',
  setup: (build) => {
    build.onEnd((result) => {
      if (result.metafile === undefined) return;
      const manifest = Object.fromEntries(
        Object.entries(result.metafile.outputs)
          .filter(([, output]) => output.entryPoint !== undefined)
          .map(([file, output]) => [
            path.basename(output.entryPoint).replace(/\.ts$/, '.js'),
            path.basename(file),
          ]),
      );
      writeFileSync(
        path.join(WEBVIEW_DIR, 'manifest.json'),
        JSON.stringify(manifest, null, 2),
      );
    });
  },
};

rmSync(WEBVIEW_DIR, { recursive: true, force: true });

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
    entryPoints: [
      'src/ui/webview/panel.ts',
      'src/ui/webview/setup.ts',
      'src/ui/webview/panel.css',
    ],
    outdir: WEBVIEW_DIR,
    platform: 'browser',
    format: 'iife',
    loader: { '.ttf': 'file' },
    entryNames: '[name]-[hash]',
    assetNames: '[name]',
    metafile: true,
    plugins: [webviewManifest],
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
