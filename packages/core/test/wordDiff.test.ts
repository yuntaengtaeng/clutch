import { describe, expect, it } from 'vitest';

import { changeCount, wordDiff } from '../src/shift/wordDiff';

describe('wordDiff', () => {
  it('바뀐 단어만 표시', () => {
    const parts = wordDiff('메모 최대 100자', '메모 최대 200자');
    expect(parts).toEqual([
      { kind: 'same', text: '메모 최대 ' },
      { kind: 'removed', text: '100자' },
      { kind: 'added', text: '200자' },
    ]);
    expect(changeCount(parts)).toBe(1);
  });

  it('추가와 삭제를 따로 셈', () => {
    const parts = wordDiff('a b c', 'a c d');
    expect(parts.map((part) => part.kind)).toEqual([
      'same',
      'removed',
      'same',
      'added',
    ]);
    expect(changeCount(parts)).toBe(2);
  });

  it('같은 글이면 바뀐 곳 없음', () => {
    expect(changeCount(wordDiff('같은 글', '같은 글'))).toBe(0);
  });

  it('빈 글에서 시작하면 전부 추가', () => {
    expect(wordDiff('', '새 계획')).toEqual([
      { kind: 'added', text: '새 계획' },
    ]);
  });
});
