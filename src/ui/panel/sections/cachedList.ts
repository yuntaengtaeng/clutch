/**
 * 수 초 걸리는 목록(claude mcp list, 설치 도구)은 창마다 한 번 읽고 새로고침 때만 다시 읽기
 * 다시 읽는 동안 undefined를 보내 웹뷰가 스켈레톤 표시
 */
export const cachedList = <T>(
  load: () => Promise<T>,
  send: (value: T | undefined) => Promise<void>,
) => {
  let cache: Promise<T> | undefined;
  return async (reload: boolean): Promise<void> => {
    if (reload || cache === undefined) {
      cache = load();
      await send(undefined);
    }
    await send(await cache);
  };
};
