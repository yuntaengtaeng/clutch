/// <reference lib="dom" />
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import puppeteer, { type Browser } from 'puppeteer-core';

import { webviewHtml } from '../../src/ui/panel/webviewHtml.ts';
import { SCENES, type Posted, type Scene } from './scenes.mts';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const outDir = path.join(repoRoot, '.smoke');
const webviewDir = path.join(repoRoot, 'dist', 'webview');
const manifest = JSON.parse(
  readFileSync(path.join(webviewDir, 'manifest.json'), 'utf8'),
) as Record<string, string>;
const asset = (name: string): string =>
  pathToFileURL(path.join(webviewDir, manifest[name] ?? name)).href;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
];

const findChrome = (): string => {
  const found = CHROME_CANDIDATES.find(
    (candidate) => candidate !== undefined && existsSync(candidate),
  );
  if (found === undefined) {
    throw new Error(
      'Chrome을 찾지 못함, CHROME_PATH 환경 변수로 실행 파일 경로 지정',
    );
  }
  return found;
};

const SMOKE_NONCE = 'smoke';

/** 확장이 쓰는 것과 같은 웹뷰 HTML, 파일 주소라 CSP 출처는 file: */
const harnessHtml = (scene: Scene): string =>
  webviewHtml({
    cspSource: 'file:',
    nonce: SMOKE_NONCE,
    cssHref: asset('panel.css'),
    scriptSrc: asset(`${scene.page}.js`),
  });

/** acquireVsCodeApi 대신 보낸 메시지를 기록하고 준비 신호에 장면 메시지로 응답, CSP와 관계없이 페이지 스크립트보다 먼저 실행 */
const installFakeApi = (sceneMessages: unknown[]): void => {
  const win = window as unknown as {
    __posted: unknown[];
    acquireVsCodeApi: () => unknown;
  };
  win.__posted = [];
  win.acquireVsCodeApi = () => ({
    getState: () => undefined,
    setState: () => {},
    postMessage: (message: { type: string }) => {
      if (message.type === 'ready' || message.type === 'setupReady') {
        for (const m of sceneMessages) window.postMessage(m, '*');
        return;
      }
      win.__posted.push(message);
    },
  });
};

const runScene = async (browser: Browser, scene: Scene): Promise<string[]> => {
  const failures: string[] = [];
  const page = await browser.newPage();
  page.on('pageerror', (error) =>
    failures.push(`페이지 오류: ${String(error)}`),
  );
  await page.setViewport({ width: scene.width, height: 800 });
  await page.evaluateOnNewDocument(installFakeApi, scene.messages);
  const htmlPath = path.join(outDir, `${scene.name}.html`);
  writeFileSync(htmlPath, harnessHtml(scene));
  await page.goto(pathToFileURL(htmlPath).href);
  await page.waitForFunction(
    () => (document.getElementById('root')?.childElementCount ?? 0) > 0,
  );

  for (const selector of scene.clicks ?? []) {
    const target = await page.$(selector);
    if (target === null) failures.push(`클릭할 요소 없음: ${selector}`);
    else await target.click();
  }

  const { visible = [], count = {}, text = {}, posted } = scene.expect;
  for (const selector of visible) {
    if ((await page.$(selector)) === null)
      failures.push(`보이지 않음: ${selector}`);
  }
  for (const [selector, expected] of Object.entries(count)) {
    const actual = (await page.$$(selector)).length;
    if (actual !== expected)
      failures.push(`${selector} 개수 ${actual}, 기대 ${expected}`);
  }
  for (const [selector, expected] of Object.entries(text)) {
    const actual = await page
      .$eval(selector, (node) => node.textContent ?? '')
      .catch(() => '');
    if (!actual.includes(expected))
      failures.push(`${selector} 글자 "${actual}", 기대 "${expected}" 포함`);
  }
  if (posted !== undefined) {
    const actual = await page.evaluate(
      () => (window as unknown as { __posted: Posted[] }).__posted,
    );
    if (!isDeepStrictEqual(actual, posted)) {
      failures.push(
        `보낸 메시지 ${JSON.stringify(actual)}, 기대 ${JSON.stringify(posted)}`,
      );
    }
  }

  await page.screenshot({
    path: path.join(outDir, `${scene.name}.png`),
    fullPage: true,
  });
  await page.close();
  return failures;
};

const filter = process.argv.slice(2);
const scenes =
  filter.length === 0
    ? SCENES
    : SCENES.filter((scene) => filter.includes(scene.name));
if (scenes.length === 0) throw new Error(`장면 없음: ${filter.join(', ')}`);

mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  args: ['--allow-file-access-from-files', '--no-sandbox'],
});
let failed = 0;
try {
  for (const scene of scenes) {
    const failures = await runScene(browser, scene);
    if (failures.length > 0) failed += 1;
    console.log(
      `${failures.length === 0 ? 'ok  ' : 'FAIL'} ${scene.name} - ${scene.feature}`,
    );
    for (const failure of failures) console.log(`     ${failure}`);
  }
} finally {
  await browser.close();
}
console.log(`스크린샷과 하네스 HTML: ${outDir}`);
process.exitCode = failed === 0 ? 0 : 1;
