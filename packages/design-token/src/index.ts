import { definePreset } from '@pandacss/dev';

/** 크기 값은 4의 배수, 글자 크기는 12, 16, 20만 (test/scale.test.ts에서 확인) */
export const tokens = {
  colors: {
    bg: { value: '#000000' },
    surface: { value: '#121212', hover: { value: '#1c1c1c' } },
    border: { value: '#2a2a2a' },
    fg: { value: '#ffffff', muted: { value: '#8a8a8a' } },
    accent: {
      value: '#a9ff3c',
      fg: { value: '#000000' },
      // 작업 중 세션처럼 라임보다 한 단계 약하게
      dim: { value: '#5a8a22' },
    },
    transparent: { value: 'transparent' },
  },
  spacing: {
    '0': { value: '0' },
    '1': { value: '4px' },
    '2': { value: '8px' },
    '3': { value: '12px' },
    '4': { value: '16px' },
    '6': { value: '24px' },
  },
  sizes: {
    '0': { value: '0' },
    '1': { value: '4px' },
    '2': { value: '8px' },
    '4': { value: '16px' },
    full: { value: '100%' },
    cardMin: { value: '96px' },
    port: { value: '48px' },
    status: { value: '64px' },
    deckMin: { value: '112px' },
    page: { value: '720px' },
  },
  radii: {
    md: { value: '8px' },
    // 알약 모양, 4배수 규칙의 예외
    full: { value: '999px' },
  },
  borderWidths: {
    none: { value: '0' },
    // 선 두께, 4배수 규칙의 예외
    thin: { value: '1px' },
  },
  borders: {
    base: { value: '1px solid {colors.border}' },
  },
  fontSizes: {
    sm: { value: '12px' },
    md: { value: '16px' },
    lg: { value: '20px' },
  },
  fontWeights: {
    semibold: { value: '600' },
  },
  fonts: {
    // VS Code가 웹뷰에 주는 편집기 글꼴
    vscode: { value: 'var(--vscode-font-family)' },
    mono: { value: 'var(--vscode-editor-font-family)' },
  },
  opacity: {
    disabled: { value: '0.45' },
    dim: { value: '0.5' },
  },
  zIndex: {
    sticky: { value: '1' },
  },
  animations: {
    pulse: { value: 'skeleton-pulse 1.2s ease-in-out infinite' },
  },
};

/** Clutch 웹뷰의 디자인 토큰, Panda 기본 토큰 대신 이것만 사용 */
export const clutchPreset = definePreset({
  name: 'clutch',
  theme: {
    tokens,
    keyframes: {
      'skeleton-pulse': {
        '50%': { background: 'token(colors.surface.hover)' },
      },
    },
  },
});
