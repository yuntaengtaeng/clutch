import { readdirSync } from 'node:fs';

import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import commentNounEnding from './eslint-rules/comment-noun-ending.cjs';
import commentPunctuation from './eslint-rules/comment-punctuation.cjs';

const clutchPlugin = {
  rules: {
    'comment-noun-ending': commentNounEnding.rule,
    'comment-punctuation': commentPunctuation.rule,
  },
};

/** src/adapters 아래 어댑터 폴더 이름 목록 (lint 설정을 읽는 시점 기준) */
const adapterNames = readdirSync('src/adapters', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/** 경로 구분자 변환을 한 곳에 모으는 규칙, 같은 정규화가 여러 파일에 흩어졌던 일의 재발 방지 */
const pathSyntax = [
  {
    selector:
      "CallExpression[callee.property.name=/^replace(All)?$/][arguments.0.value='\\\\']",
    message:
      '경로 구분자를 직접 바꾸지 말고 core/paths.ts의 toPosixPath(셸에 넣을 경로)나 normalizePath(비교) 사용. 임시 치환 대신 그 함수를 고칠 것',
  },
];

const codeStyleSyntax = [
  {
    // 메서드, getter와 setter, this를 쓰는 함수는 예외
    selector:
      'FunctionExpression:not(MethodDefinition > FunctionExpression, Property[method=true] > FunctionExpression, Property[kind!="init"] > FunctionExpression, :has(ThisExpression))',
    message: 'function 대신 화살표 함수 사용',
  },
  {
    selector: "CallExpression[callee.property.name='then']",
    message: '.then() 대신 async/await 사용',
  },
];

export default defineConfig(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '*.vsix',
      '.claude/worktrees/**',
      '.smoke/**',
      'dist-demo/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  eslintPluginPrettierRecommended,
  {
    files: ['**/*.mjs', '**/*.cjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // 타입 정보를 쓰는 규칙: 가장 가까운 tsconfig.json으로 타입 조회
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      // 일부러 기다리지 않는 Promise는 void 표시
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    rules: {
      'func-style': ['error', 'expression'],
      'no-restricted-syntax': ['error', ...codeStyleSyntax, ...pathSyntax],
    },
  },
  {
    // core는 vscode와 OS에 의존하지 않음, 바깥과는 core/ports의 인터페이스로만 통신
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.)',
              message:
                'core는 패키지와 Node 모듈을 import하지 않음. 필요한 것은 core/ports로 받음',
            },
          ],
        },
      ],
    },
  },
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
  {
    // 웹뷰는 브라우저에서 실행, vscode와 Node 모듈 사용 불가
    files: ['src/ui/webview/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.)',
              message: '웹뷰는 패키지와 Node 모듈을 import하지 않음',
            },
          ],
        },
      ],
    },
  },
  {
    // 메시지 타입을 나눈 vscode, setupVscode를 거치도록 원본 API는 한 곳에서만
    files: ['src/ui/webview/**/*.ts'],
    ignores: ['src/ui/webview/vscodeApi.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...codeStyleSyntax,
        ...pathSyntax,
        {
          selector: "Identifier[name='acquireVsCodeApi']",
          message:
            'acquireVsCodeApi 대신 vscodeApi.ts의 vscode(사이드바)나 setupVscode(세팅 탭) 사용',
        },
      ],
    },
  },
  {
    // 계층 경계: 조립은 extension.ts, 의존 방향은 바깥 -> core
    files: ['src/**/*.ts'],
    plugins: { 'import-x': importX },
    settings: {
      ...importX.flatConfigs.typescript.settings,
      'import-x/resolver-next': [
        createTypeScriptImportResolver({
          project: ['tsconfig.json', 'src/ui/webview/tsconfig.json'],
          noWarnOnMultipleProjects: true,
        }),
      ],
    },
    rules: {
      // 서로를 import하는 모듈은 불러오는 순서에 따라 undefined 가능
      'import-x/no-cycle': 'error',
      'import-x/no-duplicates': 'error',
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/core',
              from: [
                './src/adapters',
                './src/ui',
                './src/composition',
                './src/extension.ts',
              ],
              message:
                'core는 바깥 계층을 import하지 않음. 필요한 것은 core/ports로 받음',
            },
            ...adapterNames.map((name) => ({
              target: `./src/adapters/${name}`,
              from: './src/adapters',
              except: [...new Set([`./${name}`, './node'])],
              message:
                '어댑터끼리 import하지 않음. 공통 프로세스 실행은 adapters/node',
            })),
            {
              target: './src/adapters',
              from: ['./src/ui', './src/composition', './src/extension.ts'],
              message: '어댑터는 core/ports만 구현, 조립은 extension.ts에서',
            },
            {
              target: './src/ui',
              from: [
                './src/adapters',
                './src/composition',
                './src/extension.ts',
              ],
              message:
                'ui는 어댑터를 직접 쓰지 않음. extension.ts가 주입한 포트를 사용',
            },
            {
              target: './src/composition',
              from: ['./src/ui', './src/extension.ts'],
              message: 'composition은 OS별 어댑터 선택만 담당',
            },
            {
              target: './src/ui/webview',
              from: './src/ui/panel',
              except: ['./messages.ts'],
              message:
                '웹뷰는 메시지 타입만 공유, 확장 쪽 코드는 import하지 않음',
            },
          ],
        },
      ],
    },
  },
  {
    plugins: { clutch: clutchPlugin },
    rules: {
      // 주석의 서술형 어미(-ㅁ, -다) 금지
      'clutch/comment-noun-ending': [
        'error',
        { nouns: ['프로그램', '새로고침'] },
      ],
      'clutch/comment-punctuation': 'error',
    },
  },
);
