import { describe, expect, it } from 'vitest';

import { chatDayLabel, chatTimeLabel, isSameDay } from '../src/gear/chatTime';

const at = (day: number, hours: number, minutes = 0): number =>
  new Date(2026, 11, day, hours, minutes).getTime();

describe('기어 대화 날짜와 시각', () => {
  const now = at(13, 15, 12);

  it('같은 날이면 오늘, 하루 전이면 어제', () => {
    expect(chatDayLabel(at(13, 0), now)).toBe('오늘');
    expect(chatDayLabel(at(12, 23, 59), now)).toBe('어제');
    expect(chatDayLabel(at(12, 0), now)).toBe('어제');
  });

  it('그 외는 월과 일', () => {
    expect(chatDayLabel(at(11, 23, 59), now)).toBe('12월 11일');
    expect(chatDayLabel(new Date(2026, 0, 1).getTime(), now)).toBe('1월 1일');
  });

  it('달이 바뀌어도 하루 전은 어제', () => {
    const firstDay = new Date(2027, 0, 1, 9).getTime();
    expect(chatDayLabel(new Date(2026, 11, 31, 22).getTime(), firstDay)).toBe(
      '어제',
    );
  });

  it('오전과 오후, 12시와 0시', () => {
    expect(chatTimeLabel(at(13, 15, 12))).toBe('오후 3:12');
    expect(chatTimeLabel(at(13, 9, 5))).toBe('오전 9:05');
    expect(chatTimeLabel(at(13, 0, 0))).toBe('오전 12:00');
    expect(chatTimeLabel(at(13, 12, 30))).toBe('오후 12:30');
  });

  it('같은 날 판단은 시각과 관계없이 날짜로', () => {
    expect(isSameDay(at(13, 0), at(13, 23, 59))).toBe(true);
    expect(isSameDay(at(12, 23, 59), at(13, 0))).toBe(false);
  });
});
