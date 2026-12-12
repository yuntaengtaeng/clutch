import { base, importRules } from '@clutch/eslint-config';
import { defineConfig } from 'eslint/config';

export default defineConfig(...base, importRules(), {
  // core는 vscode와 OS에 의존하지 않음, 바깥과는 ports의 인터페이스로만 통신
  files: ['src/**/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: '^(?!\\.)',
            message:
              'core는 패키지와 Node 모듈을 import하지 않음. 필요한 것은 ports로 받음',
          },
        ],
      },
    ],
  },
});
