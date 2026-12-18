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
      // 기어 줄처럼 라임을 옅게 두른 테두리
      line: { value: '#a9ff3c55' },
      // 작업 중 세션 블록 바탕
      soft: { value: '#a9ff3c26' },
    },
    // 패널 위로 올라오는 시트 바탕
    sheet: { value: '#0b0b0b' },
    scrim: { value: '#000000a0' },
    transparent: { value: 'transparent' },
  },
  spacing: {
    '0': { value: '0' },
    '1': { value: '4px' },
    '2': { value: '8px' },
    '3': { value: '12px' },
    '4': { value: '16px' },
    '6': { value: '24px' },
    '12': { value: '48px' },
    '16': { value: '64px' },
  },
  sizes: {
    '0': { value: '0' },
    '1': { value: '4px' },
    '2': { value: '8px' },
    '3': { value: '12px' },
    '4': { value: '16px' },
    '5': { value: '20px' },
    '6': { value: '24px' },
    '8': { value: '32px' },
    '12': { value: '48px' },
    '16': { value: '64px' },
    '32': { value: '128px' },
    full: { value: '100%' },
    // 떠 있는 기어 알약의 최대 폭, 오른쪽 16px과 왼쪽 여유 8px
    fab: { value: 'calc(100% - 24px)' },
    cardMin: { value: '96px' },
    port: { value: '48px' },
    status: { value: '64px' },
    deckMin: { value: '112px' },
    page: { value: '720px' },
    // 대화 말풍선 최대 폭
    bubble: { value: '80%' },
    // 늘어나는 입력창의 최대 높이, 다섯 줄
    inputMax: { value: '5lh' },
  },
  radii: {
    sm: { value: '4px' },
    md: { value: '8px' },
    lg: { value: '12px' },
    xl: { value: '16px' },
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
    // 프로젝트 목록, 떠 있는 기어처럼 패널 내용 위에 뜨는 것
    float: { value: '2' },
    sheet: { value: '10' },
  },
  shadows: {
    sheet: { value: '0 -16px 32px #000000' },
    float: { value: '0 16px 32px #000000' },
  },
  animations: {
    pulse: { value: 'skeleton-pulse 1.2s ease-in-out infinite' },
    blink: { value: 'gear-blink 4s infinite' },
    wiggle: { value: 'gear-wiggle 1.6s ease-in-out infinite' },
    sheetIn: { value: 'gear-sheet-in 0.16s ease-out' },
    spin: { value: 'clutch-spin 1s linear infinite' },
    typing: { value: 'gear-typing 1.2s ease-in-out infinite' },
    bubbleIn: { value: 'gear-bubble-in 0.16s ease-out' },
    none: { value: 'none' },
  },
  durations: {
    // 생각 중 점이 차례로 튀는 간격
    step: { value: '0.16s' },
    step2: { value: '0.32s' },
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
      'gear-blink': {
        '0%, 92%, 100%': { transform: 'scaleY(1)' },
        '96%': { transform: 'scaleY(0.1)' },
      },
      'gear-wiggle': {
        '0%, 100%': { transform: 'rotate(0)' },
        '50%': { transform: 'rotate(-12deg)' },
      },
      'clutch-spin': {
        to: { transform: 'rotate(360deg)' },
      },
      // 시트 몸통은 불투명하게, 올라오기만
      'gear-sheet-in': {
        from: { transform: 'translateY(16px)' },
        to: { transform: 'translateY(0)' },
      },
      'gear-typing': {
        '0%, 60%, 100%': { transform: 'translateY(0)' },
        '30%': { transform: 'translateY(-4px)' },
      },
      'gear-bubble-in': {
        from: { transform: 'translateY(4px)', opacity: '0' },
        to: { transform: 'translateY(0)', opacity: '1' },
      },
    },
  },
});
