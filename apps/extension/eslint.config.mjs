import { readdirSync } from 'node:fs';

import { base, importRules } from '@clutch/eslint-config';
import { defineConfig } from 'eslint/config';

/** src/adapters 아래 어댑터 폴더 이름 목록 (lint 설정을 읽는 시점 기준) */
const adapterNames = readdirSync('src/adapters', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

export default defineConfig(
  ...base,
  {
    // OS 분기는 한 곳에서만
    files: ['src/**/*.ts'],
    // hook 스크립트는 Claude Code가 따로 실행하는 별도 프로그램
    ignores: ['src/composition/selectOsAdapters.ts', 'src/hook/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'platform',
          message:
            'process.platform 분기는 composition/selectOsAdapters.ts에서만',
        },
      ],
    },
  },
  // 계층 경계: 조립은 extension.ts, 의존 방향은 바깥 -> core(@clutch/core)
  importRules([
    ...adapterNames.map((name) => ({
      target: `./src/adapters/${name}`,
      from: './src/adapters',
      except: [...new Set([`./${name}`, './node'])],
      message: '어댑터끼리 import하지 않음. 공통 프로세스 실행은 adapters/node',
    })),
    {
      target: './src/adapters',
      from: ['./src/ui', './src/composition', './src/extension.ts'],
      message: '어댑터는 core/ports만 구현, 조립은 extension.ts에서',
    },
    {
      target: './src/ui',
      from: ['./src/adapters', './src/composition', './src/extension.ts'],
      message:
        'ui는 어댑터를 직접 쓰지 않음. extension.ts가 주입한 포트를 사용',
    },
    {
      target: './src/composition',
      from: ['./src/ui', './src/extension.ts'],
      message: 'composition은 OS별 어댑터 선택만 담당',
    },
  ]),
);
