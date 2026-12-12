import { clutchPreset } from '@clutch/design-token';
import { defineConfig } from '@pandacss/dev';

export default defineConfig({
  // VS Code 웹뷰 기본 스타일 위에 그대로 그림
  preflight: false,
  include: ['./src/**/*.{ts,tsx}'],
  outdir: 'styled-system',
  // 유틸리티와 조건(_hover 등)은 preset-base, 토큰은 Clutch 것만. 토큰 밖의 값은 타입 오류
  presets: ['@pandacss/preset-base', clutchPreset],
  strictTokens: true,
});
