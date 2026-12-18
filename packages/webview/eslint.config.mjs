import {
  base,
  codeStyleSyntax,
  importRules,
  pathSyntax,
} from '@clutch/eslint-config';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';

export default defineConfig(
  ...base,
  reactHooks.configs.flat['recommended-latest'],
  importRules([
    {
      target: './src/pages',
      from: ['./src/app'],
      message:
        'FSD: 아래 층은 위 층을 import하지 않음 (app > pages > widgets > features > entities > shared)',
    },
    {
      target: './src/widgets',
      from: ['./src/app', './src/pages'],
      message:
        'FSD: 아래 층은 위 층을 import하지 않음 (app > pages > widgets > features > entities > shared)',
    },
    {
      target: './src/features',
      from: ['./src/app', './src/pages', './src/widgets'],
      message:
        'FSD: 아래 층은 위 층을 import하지 않음 (app > pages > widgets > features > entities > shared)',
    },
    {
      target: './src/entities',
      from: ['./src/app', './src/pages', './src/widgets', './src/features'],
      message:
        'FSD: 아래 층은 위 층을 import하지 않음 (app > pages > widgets > features > entities > shared)',
    },
    {
      target: './src/shared',
      from: [
        './src/app',
        './src/pages',
        './src/widgets',
        './src/features',
        './src/entities',
      ],
      message:
        'FSD: 아래 층은 위 층을 import하지 않음 (app > pages > widgets > features > entities > shared)',
    },
  ]),
  {
    // 웹뷰는 브라우저에서 실행, vscode와 Node 모듈 사용 불가
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/lib/html.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '^(?!\\.|@clutch/(protocol|core)(/|$)|react(-dom)?(/|$)|styled-system/|marked$)',
              message:
                '웹뷰는 @clutch/protocol, @clutch/core, React, styled-system, marked(마크다운 해석) 말고는 import하지 않음',
            },
          ],
        },
      ],
    },
  },
  {
    // 메시지 타입을 나눈 vscode, shiftVscode를 거치도록 원본 API는 한 곳에서만
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/api/host.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...codeStyleSyntax,
        ...pathSyntax,
        {
          selector: "Identifier[name='acquireVsCodeApi']",
          message:
            'acquireVsCodeApi 대신 shared/api/host.ts의 vscode(사이드바)나 shiftVscode(시프트 탭) 사용',
        },
      ],
    },
  },
);
