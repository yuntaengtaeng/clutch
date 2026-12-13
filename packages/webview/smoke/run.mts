/// <reference lib="dom" />
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import puppeteer, { type Browser, type KeyInput } from 'puppeteer-core';

import { findChrome } from './chrome.mts';
import { webviewHtml } from '../src/shared/lib/html.ts';
import { SCENES, type Posted, type Scene } from './scenes.mts';

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const outDir = path.resolve(packageRoot, '../..', '.smoke');
const webviewDir = path.join(packageRoot, 'dist');
const manifest = JSON.parse(
  readFileSync(path.join(webviewDir, 'manifest.json'), 'utf8'),
) as Record<string, string>;
const asset = (name: string): string =>
  pathToFileURL(path.join(webviewDir, manifest[name] ?? name)).href;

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
  // 새로고침해도 남도록 sessionStorage, 실제 웹뷰 상태처럼 다시 열어도 유지
  win.acquireVsCodeApi = () => ({
    getState: () =>
      JSON.parse(sessionStorage.getItem('webviewState') ?? 'null') ?? undefined,
    setState: (state: unknown) =>
      sessionStorage.setItem('webviewState', JSON.stringify(state)),
    postMessage: (message: { type: string }) => {
      if (/^(ready|setupReady|shiftReady)$/.test(message.type)) {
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

  for (const step of scene.clicks ?? []) {
    if (typeof step !== 'string' && 'press' in step) {
      // 포커스된 요소에 키 입력, 'Shift+Enter'처럼 + 앞은 누르고 있는 키
      const [key, ...held] = step.press.split('+').reverse() as KeyInput[];
      for (const modifier of held) await page.keyboard.down(modifier);
      if (key !== undefined) await page.keyboard.press(key);
      for (const modifier of held) await page.keyboard.up(modifier);
      continue;
    }
    const selector = typeof step === 'string' ? step : step.type;
    const target = await page.$(selector);
    if (target === null) failures.push(`클릭할 요소 없음: ${selector}`);
    else if (typeof step === 'string') await target.click();
    else await target.type(step.text);
  }
  for (const [fromSelector, toSelector] of scene.drags ?? []) {
    const [from, to] = await Promise.all([
      page.$(fromSelector),
      page.$(toSelector),
    ]);
    const [fromBox, toBox] = await Promise.all([
      from?.boundingBox(),
      to?.boundingBox(),
    ]);
    if (fromBox == null || toBox == null) {
      failures.push(`끌 요소 없음: ${fromSelector} → ${toSelector}`);
      continue;
    }
    await page.mouse.move(
      fromBox.x + fromBox.width / 2,
      fromBox.y + fromBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      toBox.x + toBox.width / 2,
      toBox.y + toBox.height / 2,
      { steps: 8 },
    );
    await page.mouse.up();
  }
  if (scene.reload === true) {
    // details의 toggle 이벤트는 클릭 뒤 비동기로 와서 저장을 기다린 뒤 새로고침
    await page.waitForFunction(() => sessionStorage.getItem('webviewState'));
    await page.reload();
    await page.waitForFunction(
      () => (document.getElementById('root')?.childElementCount ?? 0) > 0,
    );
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
