import {
  base,
  codeStyleSyntax,
  importRules,
  pathSyntax,
} from '@clutch/eslint-config';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  ...base,
  importRules(),
  {
    // 웹뷰는 브라우저에서 실행, vscode와 Node 모듈 사용 불가. 화면 쪽 타입과 core의 순수 함수만
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.|@clutch/(protocol|core)(/|$))',
              message:
                '웹뷰는 @clutch/protocol, @clutch/core 말고는 패키지와 Node 모듈을 import하지 않음',
            },
          ],
        },
      ],
    },
  },
  {
    // 메시지 타입을 나눈 vscode, setupVscode를 거치도록 원본 API는 한 곳에서만
    files: ['src/**/*.ts'],
    ignores: ['src/vscodeApi.ts'],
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
);
