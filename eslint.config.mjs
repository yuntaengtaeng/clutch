import js from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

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

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', '*.vsix'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  eslintPluginPrettierRecommended,
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: globals.node },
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
      'no-restricted-syntax': ['error', ...codeStyleSyntax],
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
            {
              group: [
                '**/adapters/**',
                '**/ui/**',
                '**/composition/**',
                '**/extension',
              ],
              message: 'core는 바깥 계층을 import하지 않음',
            },
          ],
        },
      ],
    },
  },
  {
    // OS 분기는 한 곳에서만
    files: ['src/**/*.ts'],
    ignores: ['src/composition/selectOsAdapters.ts'],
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
);
