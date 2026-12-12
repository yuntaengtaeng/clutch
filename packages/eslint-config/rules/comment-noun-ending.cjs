/**
 * 주석의 문장이 서술형 어미(-ㅁ, -다)로 끝나면 막는 규칙
 * 검사 위치: 줄의 끝, 줄 끝 괄호의 앞과 안, 마침표로 나뉜 문장의 끝
 */

const HANGUL_START = 0xac00;
const FINAL_CONSONANT_COUNT = 28;
const FINAL_NIEUN = 4;
const FINAL_MIEUM = 16;
const FINAL_SSANG_SIOT = 20;

/** ㅁ 받침으로 끝나는 명사 중 끝 글자가 서술형 어미와 겹치는 것 */
const NOUNS = new Set([
  ...['위임', '책임', '담임', '선임', '움직임', '프레임', '타임', '런타임'],
  ...['게임', '포함', '미포함', '결함', '지침', '방침', '녹음', '소음'],
  ...['발음', '묶음', '모음', '처음', '다음', '마음', '웃음', '그림'],
  ...['알림', '울림', '실감', '민감', '공감', '질감', '이름', '흐름'],
  ...['지름', '반지름', '필름', '구름', '도움', '느낌', '볼륨', '알람'],
  ...['스트림', '힘'],
]);
/** 명사에만 쓰이는 ㅁ 받침 끝 글자 (시점, 요금, 위험, 제품, 중심, 개념, 규범, 오염, 점검, 부담, 팀, 폼, 시스템) */
const NOUN_LAST_SYLLABLES = new Set([
  ...['점', '금', '험', '품', '심', '념', '범', '염', '검', '담'],
  ...['람', '엄', '암', '참', '섬', '팀', '폼', '템'],
]);
/** 서술어 끝의 다 바로 앞 글자 */
const SYLLABLES_BEFORE_DA = new Set(['니', '이', '없', '않', '같']);

/** 도구 지시문과 링크만 있는 줄 */
const NOT_PROSE_PATTERN =
  /^\s*(eslint|prettier-ignore|@ts-|istanbul|c8|https?:\/\/|#region|#endregion)/;
const TRAILING_PARENS_PATTERN = /^(.*\S)\s*\(([^()]*)\)$/;
const TRAILING_HANGUL_PATTERN = /[가-힣]+$/;
const TRAILING_MARKS_PATTERN = /[\s)\]}"'`.,:;!?~]+$/;
const SENTENCE_BREAK_PATTERN = /\.\s+/;

const finalConsonantOf = (syllable) =>
  (syllable.charCodeAt(0) - HANGUL_START) % FINAL_CONSONANT_COUNT;

const isDeclarativeDa = (word) => {
  if (!word.endsWith('다') || word.length < 2) return false;
  const before = word[word.length - 2];
  const final = finalConsonantOf(before);
  return (
    SYLLABLES_BEFORE_DA.has(before) ||
    final === FINAL_NIEUN ||
    final === FINAL_SSANG_SIOT
  );
};

const isPredicateEnding = (word, nouns) => {
  if (nouns.has(word)) return false;
  const last = word[word.length - 1];
  const isNounByLastSyllable = word.length > 1 && NOUN_LAST_SYLLABLES.has(last);
  if (isNounByLastSyllable) return false;
  return finalConsonantOf(last) === FINAL_MIEUM || isDeclarativeDa(word);
};

/** 글의 끝에 놓인 한글 낱말, 한글로 끝나지 않으면 null */
const lastWordOf = (text) =>
  TRAILING_HANGUL_PATTERN.exec(text.replace(TRAILING_MARKS_PATTERN, ''))?.[0] ??
  null;

/** 한 줄에서 문장이 끝나는 자리의 낱말 목록 */
const sentenceEndWordsOf = (line) =>
  line.split(SENTENCE_BREAK_PATTERN).flatMap((sentence) => {
    const trimmed = sentence.trim().replace(/[.\s]+$/, '');
    const parens = TRAILING_PARENS_PATTERN.exec(trimmed);
    const ends = parens === null ? [trimmed] : [parens[1], parens[2]];
    return ends.map(lastWordOf).filter((word) => word !== null);
  });

/** 주석 줄에서 서술형 어미로 끝나는 낱말, 중복 제거 */
const predicateWordsOf = (lines, extraNouns = []) => {
  const nouns = new Set([...NOUNS, ...extraNouns]);
  const words = lines
    .filter((line) => !NOT_PROSE_PATTERN.test(line))
    .flatMap(sentenceEndWordsOf)
    .filter((word) => isPredicateEnding(word, nouns));
  return [...new Set(words)];
};

/** 주석 본문의 줄, 블록 주석은 줄머리 * 제거 */
const linesOf = (comment) =>
  comment.type === 'Line'
    ? [comment.value]
    : comment.value.split('\n').map((line) => line.replace(/^\s*\*?/, ''));

const rule = {
  meta: {
    type: 'suggestion',
    docs: { description: '주석은 명사형으로 끝낸다' },
    messages: {
      predicate:
        "주석의 '{{word}}'는 서술형 어미. 명사로 끝낼 것 (예: 조회, 반환, 처리, 사용). 명사인데 걸렸으면 nouns 옵션에 추가",
    },
    schema: [
      {
        type: 'object',
        properties: {
          nouns: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const extraNouns = context.options[0]?.nouns ?? [];
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          for (const word of predicateWordsOf(linesOf(comment), extraNouns)) {
            context.report({
              loc: comment.loc,
              messageId: 'predicate',
              data: { word },
            });
          }
        }
      },
    };
  },
};

module.exports = { rule, predicateWordsOf, linesOf };
