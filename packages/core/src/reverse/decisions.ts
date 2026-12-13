import { isRecord } from '../isRecord';
import { parseJson } from '../parseJson';
import { normalizePath } from '../paths';
import type { PlanVersion } from '../shift/planVersions';

/** 결정 기록 한 줄 (decisions.jsonl) */
export interface DecisionRecord {
  /** ISO 시각 */
  at: string;
  author: string;
  /** 저장소 이름, worktree면 원래 저장소 */
  repo: string;
  symbols?: string[];
  /** 저장소 기준 경로나 파일 이름 */
  files?: string[];
  question: string;
  decision: string;
  basis?: string;
  /** 어디서 정했는지, 예: "테이블 메모 계획 v2" */
  source: string;
  /** 다른 사람 기록을 가져온 경우 */
  imported?: boolean;
}

const isStrings = (value: unknown): boolean =>
  value === undefined ||
  (Array.isArray(value) && value.every((item) => typeof item === 'string'));

const isDecisionRecord = (value: unknown): value is DecisionRecord =>
  isRecord(value) &&
  ['at', 'author', 'repo', 'question', 'decision', 'source'].every(
    (key) => typeof value[key] === 'string',
  ) &&
  isStrings(value.symbols) &&
  isStrings(value.files);

/** 깨진 줄은 제외 */
export const parseDecisions = (text: string): DecisionRecord[] =>
  text.split('\n').flatMap((line) => {
    const value = parseJson(line);
    return isDecisionRecord(value) ? [value] : [];
  });

export const serializeDecisions = (records: DecisionRecord[]): string =>
  records.map((record) => `${JSON.stringify(record)}\n`).join('');

/** 승인된 판의 결정 사항, 파일은 체크리스트의 파일 */
export const decisionsFromPlan = (
  version: PlanVersion,
  meta: { author: string; repo: string; title: string },
): DecisionRecord[] => {
  const files = [
    ...new Set(version.plan?.checklist?.flatMap((item) => item.files ?? [])),
  ];
  return (version.plan?.decisions ?? []).map((item) => ({
    at: new Date(version.at).toISOString(),
    author: meta.author,
    repo: meta.repo,
    ...(files.length > 0 && { files }),
    question: item.question,
    decision: item.decision,
    ...(item.basis !== undefined && { basis: item.basis }),
    source: `${meta.title} 계획 v${version.version}`,
  }));
};

export const decisionKey = (record: DecisionRecord): string =>
  `${record.at}|${record.author}|${record.question}|${record.decision}`;

/** 같은 기록은 한 번만, 먼저 있던 것 유지 */
export const mergeDecisions = (
  existing: DecisionRecord[],
  incoming: DecisionRecord[],
): DecisionRecord[] => {
  const seen = new Set(existing.map(decisionKey));
  return [
    ...existing,
    ...incoming.filter((record) => {
      const key = decisionKey(record);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  ];
};

/** 같은 경로이거나 한쪽이 다른 쪽의 끝 부분, 계획에는 파일 이름만 오는 경우 포함 */
export const sameFile = (a: string, b: string): boolean => {
  const [x, y] = [normalizePath(a), normalizePath(b)];
  return x === y || x.endsWith(`/${y}`) || y.endsWith(`/${x}`);
};

/** 이 심볼에 걸린 결정만, 최근 것부터. 파일에만 걸린 결정은 파일 맨 위 CodeLens 몫 */
export const symbolDecisions = (
  records: DecisionRecord[],
  target: { repo: string; file: string; symbol?: string },
): DecisionRecord[] =>
  target.symbol === undefined
    ? []
    : records
        .filter(
          (record) =>
            record.repo === target.repo &&
            (record.symbols?.includes(target.symbol!) ?? false) &&
            (record.files?.some((file) => sameFile(file, target.file)) ?? true),
        )
        .sort((a, b) => b.at.localeCompare(a.at));

/** 이 파일이나 심볼에 걸린 결정, 최근 것부터 */
export const relevantDecisions = (
  records: DecisionRecord[],
  target: { repo: string; file: string; symbol?: string },
): DecisionRecord[] =>
  records
    .filter(
      (record) =>
        record.repo === target.repo &&
        ((record.files?.some((file) => sameFile(file, target.file)) ?? false) ||
          (target.symbol !== undefined &&
            (record.symbols?.includes(target.symbol) ?? false))),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
