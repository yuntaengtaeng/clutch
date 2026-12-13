import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

import { PNG } from 'pngjs';
import puppeteer, { type Frame, type Page } from 'puppeteer-core';

import { findChrome } from '@clutch/webview/smoke/chrome.mts';

interface GifEncoder {
  writeFrame: (
    index: Uint8Array,
    width: number,
    height: number,
    options: { palette: number[][]; delay: number },
  ) => void;
  finish: () => void;
  bytes: () => Uint8Array;
}
interface Gifenc {
  GIFEncoder: () => GifEncoder;
  quantize: (rgba: Uint8Array, maxColors: number) => number[][];
  applyPalette: (rgba: Uint8Array, palette: number[][]) => Uint8Array;
}
const { GIFEncoder, quantize, applyPalette } = createRequire(import.meta.url)(
  'gifenc',
) as Gifenc;

/** README용 GIF, pnpm demo로 만든 dist-demo를 띄워 차례로 눌러 보며 녹화 */
const ROOT = path.resolve('dist');
const REPO = path.resolve('../..');
const OUT = path.join(REPO, 'docs/demo.gif');
const FRAMES = path.join(REPO, '.smoke/demo');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const file = path.join(
    ROOT,
    url.pathname === '/' ? 'index.html' : url.pathname,
  );
  try {
    response.setHeader(
      'Content-Type',
      TYPES[path.extname(file)] ?? 'application/octet-stream',
    );
    response.end(readFileSync(file));
  } catch {
    response.statusCode = 404;
    response.end();
  }
});
await new Promise<void>((resolve) => server.listen(0, resolve));
const address = server.address();
const port = typeof address === 'object' && address !== null ? address.port : 0;

const browser = await puppeteer.launch({ executablePath: findChrome() });
const frames: { png: Uint8Array; delay: number }[] = [];
try {
  const page: Page = await browser.newPage();
  await page.setViewport({ width: 1120, height: 860 });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle0' });
  const frameOf = (name: string): Frame => {
    const found = page.frames().find((frame) => frame.url().endsWith(name));
    if (found === undefined) throw new Error(`${name} 프레임 없음`);
    return found;
  };
  const panel = frameOf('panel.html');
  const setup = frameOf('setup.html');
  const capture = async (delay: number): Promise<void> => {
    // 프레임 안 요소를 클릭하면 바깥 페이지도 스크롤되어 위치 고정
    await page.evaluate(() => window.scrollTo(0, 0));
    frames.push({ png: await page.screenshot({ type: 'png' }), delay });
  };
  const step = async (frame: Frame, selector: string, hold: number) => {
    await frame.click(selector);
    await new Promise((resolve) => setTimeout(resolve, 450));
    await capture(hold);
  };

  await capture(1800);
  await step(panel, 'button::-p-text(웹)', 1000);
  await step(panel, 'button::-p-text(전체)', 1000);
  await step(panel, '.banner', 1600);
  await step(panel, '.deck-button::-p-text(dev)', 1600);
  await step(setup, '.deck-button::-p-text(Pull)', 1000);
  await step(setup, '.primary-action', 2600);
  await step(panel, '.gear-row', 2600);
  await step(panel, '[aria-label="기록"]', 2000);
  await step(panel, '[aria-label="닫기"]', 1200);
} finally {
  await browser.close();
  server.close();
}

// 프레임별 원본은 .smoke/demo에 남겨 GIF 전에 확인
mkdirSync(FRAMES, { recursive: true });
const encoder = GIFEncoder();
for (const [i, { png, delay }] of frames.entries()) {
  writeFileSync(path.join(FRAMES, `${i}.png`), png);
  const { data, width, height } = PNG.sync.read(Buffer.from(png));
  const rgba = new Uint8Array(data);
  const palette = quantize(rgba, 256);
  encoder.writeFrame(applyPalette(rgba, palette), width, height, {
    palette,
    delay,
  });
}
encoder.finish();
writeFileSync(OUT, encoder.bytes());
console.log(`${OUT}: 프레임 ${frames.length}개`);
