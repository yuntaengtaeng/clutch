import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const WEBVIEW_DIR = 'dist';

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
            path.basename(output.entryPoint).replace(/\.tsx?$/, '.js'),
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

const context = await esbuild.context({
  entryPoints: [
    'src/app/panel.tsx',
    'src/app/setup.tsx',
    'src/app/shift.tsx',
    'src/app/panel.css',
  ],
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': JSON.stringify(
      watch ? 'development' : 'production',
    ),
  },
  minify: !watch,
  outdir: WEBVIEW_DIR,
  platform: 'browser',
  format: 'iife',
  loader: { '.ttf': 'file' },
  entryNames: '[name]-[hash]',
  assetNames: '[name]',
  metafile: true,
  plugins: [webviewManifest],
  bundle: true,
  sourcemap: true,
  logLevel: 'info',
});

if (watch) await context.watch();
else {
  await context.rebuild();
  await context.dispose();
}
