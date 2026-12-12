import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import * as esbuild from 'esbuild';

import { webviewHtml } from '@clutch/webview/html';

/** GitHub Pages에 올리는 데모, 빌드한 웹뷰에 가짜 VS Code API를 붙인 정적 페이지 */
const OUT = 'dist';
/** @clutch/webview가 빌드한 웹뷰 */
const WEBVIEW = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve('@clutch/webview/package.json'),
  ),
  'dist',
);
const NONCE = 'demo';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(WEBVIEW, path.join(OUT, 'webview'), { recursive: true });
const manifest = JSON.parse(
  readFileSync(path.join(WEBVIEW, 'manifest.json'), 'utf8'),
) as Record<string, string>;

await esbuild.build({
  entryPoints: ['src/fakeApi.mts'],
  outfile: path.join(OUT, 'fake-api.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
});

for (const page of ['panel', 'setup']) {
  const html = webviewHtml({
    cspSource: "'self'",
    nonce: NONCE,
    cssHref: `webview/${manifest['panel.css']}`,
    scriptSrc: `webview/${manifest[`${page}.js`]}`,
  }).replace(
    '<script nonce=',
    `<script nonce="${NONCE}" src="fake-api.js"></script>\n  <script nonce=`,
  );
  writeFileSync(path.join(OUT, `${page}.html`), html);
}
copyFileSync('src/index.html', path.join(OUT, 'index.html'));
console.log(`데모: ${path.resolve(OUT, 'index.html')}`);
