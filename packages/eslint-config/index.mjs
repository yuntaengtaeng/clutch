import js from '@eslint/js';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import commentNounEnding from './rules/comment-noun-ending.cjs';
import commentPunctuation from './rules/comment-punctuation.cjs';

const clutchPlugin = {
  rules: {
    'comment-noun-ending': commentNounEnding.rule,
    'comment-punctuation': commentPunctuation.rule,
  },
};

/** 경로 구분자 변환을 한 곳에 모으는 규칙, 같은 정규화가 여러 파일에 흩어졌던 일의 재발 방지 */
const pathSyntax = [
  {
    selector:
      "CallExpression[callee.property.name=/^replace(All)?$/][arguments.0.value='\\\\']",
    message:
      '경로 구분자를 직접 바꾸지 말고 core/paths.ts의 toPosixPath(셸에 넣을 경로)나 normalizePath(비교) 사용. 임시 치환 대신 그 함수를 고칠 것',
  },
];

export const codeStyleSyntax = [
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

export { pathSyntax };

/** 모든 패키지가 쓰는 공통 규칙 */
export const base = [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '*.vsix',
      '.turbo/**',
      'styled-system/**',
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
    files: ['**/*.{ts,tsx}'],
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
];

/** import 순환과 중복 금지, zones는 패키지 안의 계층 경계 */
export const importRules = (zones = []) => ({
  files: ['src/**/*.{ts,tsx}'],
  plugins: { 'import-x': importX },
  settings: {
    ...importX.flatConfigs.typescript.settings,
    'import-x/resolver-next': [
      createTypeScriptImportResolver({ project: 'tsconfig.json' }),
    ],
  },
  rules: {
    // 서로를 import하는 모듈은 불러오는 순서에 따라 undefined 가능
    'import-x/no-cycle': 'error',
    'import-x/no-duplicates': 'error',
    ...(zones.length > 0
      ? { 'import-x/no-restricted-paths': ['error', { zones }] }
      : {}),
  },
});
