import { decisionOrigin } from '../gear/chatReply';
import { isRecord } from '../isRecord';
import type { DecisionRecord } from './decisions';

export interface BlameLine {
  sha: string;
  author: string;
  /** ms */
  time: number;
  summary: string;
  /** 줄을 옮긴 커밋이면 원래 파일 */
  filename: string;
}

const UNCOMMITTED = /^0+$/;

/** git blame --porcelain 한 줄 결과, 아직 커밋하지 않은 줄은 undefined */
export const parseBlame = (text: string): BlameLine | undefined => {
  const lines = text.split('\n');
  const sha = lines[0]?.split(' ')[0];
  if (sha === undefined || sha === '' || UNCOMMITTED.test(sha))
    return undefined;
  const field = (name: string): string =>
    lines.find((line) => line.startsWith(`${name} `))?.slice(name.length + 1) ??
    '';
  return {
    sha,
    author: field('author'),
    time: Number(field('author-time')) * 1000,
    summary: field('summary'),
    filename: field('filename'),
  };
};

/** 커밋, PR 글의 이슈 키 (예: ZO-388) */
export const issueKeys = (text: string): string[] => [
  ...new Set(text.match(/\b[A-Z][A-Z0-9]{1,9}-\d+\b/g) ?? []),
];

/** "제목 (#412)", "Merge pull request #412" 형식의 PR 번호 */
export const prNumberOf = (subject: string): number | undefined => {
  const match = /\(#(\d+)\)\s*$|^Merge pull request #(\d+)/.exec(subject);
  const number = match?.[1] ?? match?.[2];
  return number === undefined ? undefined : Number(number);
};

export interface PullRequest {
  number: number;
  title: string;
  url: string;
}

export const isPullRequest = (value: unknown): value is PullRequest =>
  isRecord(value) &&
  typeof value.number === 'number' &&
  typeof value.title === 'string' &&
  typeof value.url === 'string';

export interface TestHit {
  file: string;
  line: number;
  text: string;
}

/** 리버스가 찾은 근거, 찾는 순서는 blame, PR, 이슈, 결정, 테스트 */
export interface LineHistory {
  blame?: BlameLine;
  /** 커밋 메시지 본문 */
  body?: string;
  pr?: PullRequest;
  issues: string[];
  decisions: DecisionRecord[];
  tests: TestHit[];
}

/** 커밋 하나 말고는 아무 근거가 없는 상태 */
export const isEmptyHistory = (history: LineHistory): boolean =>
  history.pr === undefined &&
  history.issues.length === 0 &&
  history.decisions.length === 0 &&
  history.tests.length === 0 &&
  (history.body ?? '').trim() === '';

const dateText = (time: number | string): string =>
  new Date(time).toISOString().slice(0, 10);

/** 줄 아래 펼침에 그릴 마크다운 */
export const historyMarkdown = (history: LineHistory): string => {
  const { blame, pr, issues, decisions, tests, body } = history;
  const lines: string[] = [];
  if (blame === undefined) {
    lines.push('아직 커밋하지 않은 줄이에요.');
  } else {
    lines.push(
      `\`${blame.sha.slice(0, 7)}\` **${blame.summary}** · ${blame.author} · ${dateText(blame.time)}`,
    );
    if ((body ?? '').trim() !== '')
      lines.push('', `> ${body!.trim().replaceAll('\n', '\n> ')}`);
  }
  if (pr !== undefined)
    lines.push('', `PR [#${pr.number} ${pr.title}](${pr.url})`);
  if (issues.length > 0) lines.push('', `이슈 ${issues.join(', ')}`);
  for (const record of decisions) {
    lines.push(
      '',
      `결정 **${record.question}**: ${record.decision}` +
        (record.basis === undefined ? '' : ` (${record.basis})`) +
        ` · ${record.source} · ${dateText(record.at)}` +
        (record.imported === true ? ` · ${record.author}` : ''),
    );
  }
  for (const test of tests) {
    lines.push('', `테스트 \`${test.file}:${test.line}\` ${test.text.trim()}`);
  }
  if (isEmptyHistory(history)) {
    lines.push(
      '',
      blame === undefined
        ? '기록 없음. 짐작하지 않을게요.'
        : `기록 없음. 커밋 "${blame.summary}" 말고는 PR, 이슈, 결정, 테스트가 없어요. 짐작하지 않을게요.`,
    );
  }
  return lines.join('\n');
};

const MARKDOWN_SPECIAL = /[\\`*_{}[\]()#+.!|<>~&-]/g;

/** 사용자 글이 마크다운 문법이나 링크로 해석되지 않도록, 줄바꿈은 공백 */
export const escapeMarkdown = (text: string): string =>
  text.replace(/\s*\n\s*/g, ' ').replace(MARKDOWN_SPECIAL, '\\$&');

const HOVER_DECISIONS = 3;

/** hover 위쪽의 결정 기록, 최근 것부터 max개와 나머지 수, 없으면 undefined */
export const decisionsHoverMarkdown = (
  records: DecisionRecord[],
  max = HOVER_DECISIONS,
): string | undefined => {
  if (records.length === 0) return undefined;
  const rest = records.length - max;
  return [
    `결정 기록 ${records.length}`,
    ...records
      .slice(0, max)
      .map(
        (record) =>
          `**${escapeMarkdown(record.question)}**: ${escapeMarkdown(record.decision)}` +
          ` · ${decisionOrigin(record)} · ${dateText(record.at)}`,
      ),
    ...(rest > 0 ? [`외 ${rest}개`] : []),
  ].join('\n\n');
};
