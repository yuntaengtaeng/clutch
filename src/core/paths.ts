/** 경로 구분자를 / 로 통일, 셸 명령에 넣을 경로 */
export const toPosixPath = (path: string): string => path.replaceAll('\\', '/');

/** Windows와 macOS 경로를 같은 형식으로 비교 (구분자, 끝 슬래시, 대소문자) */
export const normalizePath = (path: string): string =>
  toPosixPath(path).replace(/\/+$/, '').toLowerCase();
