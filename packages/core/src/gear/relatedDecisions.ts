import { sameFile, type DecisionRecord } from '../reverse/decisions';

/** 두 글자 이상 낱말, 흔한 말은 제외 */
const STOP_WORDS = new Set([
  '그리고',
  '하기',
  '추가',
  '수정',
  '사용',
  '있으면',
  '없으면',
  'the',
  'and',
  'for',
]);

/** 한국어 낱말 끝의 조사, 떼고 남은 말이 두 글자 이상일 때만 */
const PARTICLE =
  /(에서|에도|으로|까지|부터|은|는|이|가|을|를|에|의|로|와|과|도|만)$/u;

const stem = (word: string): string => {
  const stripped = word.replace(PARTICLE, '');
  return stripped.length >= 2 ? stripped : word;
};

export const keywordsOf = (text: string): Set<string> =>
  new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? [])
      .map(stem)
      .filter((word) => !STOP_WORDS.has(word)),
  );

/** 이 판보다 먼저 정한 결정 중 계획이 건드리는 파일이나 낱말 2개 이상이 겹치는 것 (모델 없이 코드로) */
export const relatedToPlan = (
  records: DecisionRecord[],
  plan: { repo: string; title: string; text: string; files: string[] },
): DecisionRecord[] => {
  const words = keywordsOf(plan.text);
  return records
    .filter((record) => record.repo === plan.repo)
    .filter((record) => !record.source.startsWith(`${plan.title} 계획`))
    .filter((record) => {
      const fileHit = (record.files ?? []).some((file) =>
        plan.files.some((target) => sameFile(file, target)),
      );
      if (fileHit) return true;
      const shared = [
        ...keywordsOf(
          [record.question, record.decision, ...(record.symbols ?? [])].join(
            ' ',
          ),
        ),
      ].filter((word) => words.has(word));
      return shared.length >= 2;
    })
    .sort((a, b) => b.at.localeCompare(a.at));
};
