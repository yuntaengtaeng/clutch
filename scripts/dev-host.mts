import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 실행 위치와 무관하게 이 파일 기준 절대 경로 사용, 상대 경로를 넘기면 익스텐션이 로드되지 않는 문제 방지
const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

// code는 Windows에서 .cmd라 셸로 실행, 셸 명령 문자열이라 공백 있는 경로는 직접 따옴표 처리
const quoteIfNeeded = (value: string): string =>
  /\s/.test(value) ? `"${value}"` : value;

const command = [
  'code',
  '--new-window',
  quoteIfNeeded(`--extensionDevelopmentPath=${repoRoot}`),
  quoteIfNeeded(repoRoot),
].join(' ');

const result = spawnSync(command, { stdio: 'inherit', shell: true });

process.exitCode = result.status ?? 1;
