/** 알림에 보여 줄 오류 글 */
export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
