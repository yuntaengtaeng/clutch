/** 같은 날(로컬 시간)인지 */
export const isSameDay = (a: number, b: number): boolean =>
  new Date(a).toDateString() === new Date(b).toDateString();

/** 대화 날짜 구분선의 글, 오늘과 어제 말고는 "12월 12일" */
export const chatDayLabel = (at: number, now: number): string => {
  if (isSameDay(at, now)) return '오늘';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(at, yesterday.getTime())) return '어제';
  const date = new Date(at);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
};

/** 말풍선 옆 시각, "오후 3:12" */
export const chatTimeLabel = (at: number): string => {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours < 12 ? '오전' : '오후'} ${hours % 12 || 12}:${minutes}`;
};
