import stylelint from 'stylelint';

import commentNounEnding from '@clutch/eslint-config/rules/comment-noun-ending.cjs';
import commentPunctuation from '@clutch/eslint-config/rules/comment-punctuation.cjs';

const {
  createPlugin,
  utils: { report, validateOptions },
} = stylelint;

const PX_PATTERN = /(-?\d*\.?\d+)px\b/g;

const NOUN_MESSAGE = commentNounEnding.rule.meta.messages.predicate;
const MARK_MESSAGES = commentPunctuation.rule.meta.messages;

/** ESLint 규칙의 메시지 틀에 data 채우기 */
const fill = (template, data) =>
  template.replace(/{{(\w+)}}/g, (_, key) => data[key]);

const tokenScaleName = 'clutch/token-scale';

/** tokens.css의 px 값을 디자인 배수와 글자 크기 목록으로 제한 */
const tokenScale = (options) => (root, result) => {
  const valid = validateOptions(result, tokenScaleName, {
    actual: options,
    possible: {
      step: [(value) => Number.isInteger(value)],
      fontSizes: [(value) => Number.isInteger(value)],
      fontSizePrefix: [(value) => typeof value === 'string'],
      exceptions: [(value) => typeof value === 'object'],
    },
  });
  if (!valid) return;
  const { step, fontSizes, fontSizePrefix, exceptions } = options;
  root.walkDecls(/^--/, (decl) => {
    for (const [, raw] of decl.value.matchAll(PX_PATTERN)) {
      const px = Number(raw);
      const isFontSize = decl.prop.startsWith(fontSizePrefix);
      const allowed = isFontSize
        ? fontSizes.includes(px)
        : px % step === 0 || (exceptions[decl.prop] ?? []).includes(px);
      if (allowed) continue;
      report({
        ruleName: tokenScaleName,
        result,
        node: decl,
        word: `${raw}px`,
        message: isFontSize
          ? `${decl.prop}: ${raw}px는 글자 크기 목록(${fontSizes.join(', ')})에 없는 값`
          : `${decl.prop}: ${raw}px는 ${step}의 배수가 아닌 값`,
      });
    }
  });
};
tokenScale.ruleName = tokenScaleName;

const commentStyleName = 'clutch/comment-style';

/** ESLint의 주석 규칙(명사형 어미, 문장 부호)을 CSS 주석에도 적용 */
const commentStyle = (options) => (root, result) => {
  const extraNouns = options?.nouns ?? [];
  root.walkComments((comment) => {
    const lines = commentNounEnding.linesOf({
      type: 'Block',
      value: comment.text,
    });
    const messages = [
      ...commentNounEnding
        .predicateWordsOf(lines, extraNouns)
        .map((word) => fill(NOUN_MESSAGE, { word })),
      ...commentPunctuation
        .punctuationProblemsOf(lines)
        .map(({ messageId, data }) => fill(MARK_MESSAGES[messageId], data)),
    ];
    for (const message of messages) {
      report({ ruleName: commentStyleName, result, node: comment, message });
    }
  });
};
commentStyle.ruleName = commentStyleName;

export default [
  createPlugin(tokenScaleName, tokenScale),
  createPlugin(commentStyleName, commentStyle),
];
