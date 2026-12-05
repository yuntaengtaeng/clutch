/** 값은 tokens.css에만 두고 나머지 CSS는 var(--clutch-*)로 참조 */
export default {
  rules: {
    'unit-disallowed-list': [['px', 'em', 'rem']],
  },
  overrides: [
    {
      files: ['src/ui/webview/tokens.css'],
      rules: { 'unit-disallowed-list': null },
    },
  ],
};
