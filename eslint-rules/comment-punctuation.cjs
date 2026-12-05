/**
 * 주석에 쓰지 않는 문장 부호를 막는 규칙
 * 검사 대상: 줄 끝의 마침표, 가운뎃점, 대시, 유니코드 화살표, 원문자, 이모지
 */

/** 도구 지시문과 링크만 있는 줄 */
const NOT_PROSE_PATTERN =
  /^\s*(eslint|prettier-ignore|@ts-|istanbul|c8|https?:\/\/|#region|#endregion)/;
/** 마침표 하나로 끝나는 줄 (말줄임표 제외) */
const TRAILING_PERIOD_PATTERN = /[^.]\.\s*$/;
const FORBIDDEN_MARKS = [
  { pattern: /[·•]/u, name: '가운뎃점', instead: '쉼표' },
  { pattern: /[–—]/u, name: '대시', instead: '쉼표나 괄호' },
  { pattern: /[←→↔⇒⇐↑↓]/u, name: '유니코드 화살표', instead: 'ASCII ->' },
  { pattern: /[①-⓿❶-➓]/u, name: '원문자', instead: '1) 2)' },
  { pattern: /\p{Extended_Pictographic}/u, name: '이모지', instead: '낱말' },
];

/** 주석 본문의 줄, 블록 주석은 줄머리 * 제거 */
const linesOf = (comment) =>
  comment.type === 'Line'
    ? [comment.value]
    : comment.value.split('\n').map((line) => line.replace(/^\s*\*?/, ''));

const rule = {
  meta: {
    type: 'suggestion',
    docs: { description: '주석에 마침표와 장식 문장 부호를 쓰지 않는다' },
    messages: {
      period: '주석 끝의 마침표 제거',
      mark: "주석의 {{name}} '{{mark}}' 대신 {{instead}}",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const lines = linesOf(comment).filter(
            (line) => !NOT_PROSE_PATTERN.test(line),
          );
          if (lines.some((line) => TRAILING_PERIOD_PATTERN.test(line))) {
            context.report({ loc: comment.loc, messageId: 'period' });
          }
          for (const { pattern, name, instead } of FORBIDDEN_MARKS) {
            const mark = lines.join('\n').match(pattern)?.[0];
            if (mark === undefined) continue;
            context.report({
              loc: comment.loc,
              messageId: 'mark',
              data: { name, mark, instead },
            });
          }
        }
      },
    };
  },
};

module.exports = { rule };
