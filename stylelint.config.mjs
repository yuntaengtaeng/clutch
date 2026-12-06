import clutch from './stylelint-rules/clutch.mjs';

/** 값은 tokens.css에만 두고 나머지 CSS는 var(--clutch-*)로 참조 */
export default {
  plugins: clutch,
  rules: {
    'unit-disallowed-list': [['px', 'em', 'rem']],
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [['rgb', 'rgba', 'hsl', 'hsla']],
    'declaration-property-value-allowed-list': {
      'font-size': [/^var\(--clutch-font-size-/],
    },
    'clutch/comment-style': true,
  },
  overrides: [
    {
      files: ['src/ui/webview/tokens.css'],
      rules: {
        'unit-disallowed-list': null,
        'color-no-hex': null,
        'clutch/token-scale': {
          step: 4,
          fontSizePrefix: '--clutch-font-size-',
          fontSizes: [12, 16, 20],
          exceptions: {
            '--clutch-border-width': [1],
            '--clutch-radius-full': [999],
          },
        },
      },
    },
  ],
};
