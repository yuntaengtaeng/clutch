/** Windows와 macOS 경로를 같은 형식으로 비교 (구분자, 끝 슬래시, 대소문자) */
export const normalizePath = (path: string): string =>
  path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
