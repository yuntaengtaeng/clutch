import { access } from 'node:fs/promises';
import path from 'node:path';

import { toPosixPath } from '@clutch/core/paths';
import type { ReverseSource } from '@clutch/core/ports/ReverseSource';
import {
  issueKeys,
  parseBlame,
  prNumberOf,
  type PullRequest,
  type TestHit,
} from '@clutch/core/reverse/lineHistory';
import { runCommand } from './runCommand';

/** 팀이 정한 건너뛸 커밋(포맷, 대규모 리팩터링) 목록 */
const IGNORE_REVS = '.git-blame-ignore-revs';
const MAX_TESTS = 5;
const TEST_PATHS = [
  ':(glob)**/*.test.*',
  ':(glob)**/*.spec.*',
  ':(glob)**/test/**',
  ':(glob)**/tests/**',
  ':(glob)**/__tests__/**',
];

const exists = async (file: string): Promise<boolean> => {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
};

const isPullRequest = (value: unknown): value is PullRequest =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as PullRequest).number === 'number' &&
  typeof (value as PullRequest).title === 'string' &&
  typeof (value as PullRequest).url === 'string';

/** gh가 없거나 로그인 전이면 undefined */
const findPr = async (
  root: string,
  sha: string,
  subject: string,
): Promise<PullRequest | undefined> => {
  const number = prNumberOf(subject);
  const args =
    number === undefined
      ? ['pr', 'list', '--search', sha, '--state', 'all', '--limit', '1']
      : ['pr', 'view', String(number)];
  try {
    const value: unknown = JSON.parse(
      await runCommand('gh', [...args, '--json', 'number,title,url'], {
        cwd: root,
      }),
    );
    const pr = Array.isArray(value) ? value[0] : value;
    return isPullRequest(pr) ? pr : undefined;
  } catch {
    return undefined;
  }
};

const findTests = async (root: string, symbol: string): Promise<TestHit[]> => {
  try {
    const out = await runCommand(
      'git',
      ['grep', '-n', '-w', '-I', '-e', symbol, '--', ...TEST_PATHS],
      { cwd: root, okExitCodes: [1] },
    );
    return out
      .split('\n')
      .flatMap((line) => {
        const match = /^(.+?):(\d+):(.*)$/.exec(line);
        return match === null
          ? []
          : [{ file: match[1]!, line: Number(match[2]), text: match[3]! }];
      })
      .slice(0, MAX_TESTS);
  } catch {
    return [];
  }
};

export const createReverseGit = (): ReverseSource => ({
  lineHistory: async (filePath, line, symbol) => {
    const root = (
      await runCommand('git', ['rev-parse', '--show-toplevel'], {
        cwd: path.dirname(filePath),
      })
    ).trim();
    const file = toPosixPath(path.relative(root, filePath));
    const ignore = (await exists(path.join(root, IGNORE_REVS)))
      ? ['--ignore-revs-file', IGNORE_REVS]
      : [];
    const blame = parseBlame(
      await runCommand(
        'git',
        [
          'blame',
          '--porcelain',
          '-w',
          '-M',
          '-C',
          ...ignore,
          '-L',
          `${line},${line}`,
          '--',
          file,
        ],
        { cwd: root },
      ),
    );
    const [body, pr, tests] = await Promise.all([
      blame === undefined
        ? undefined
        : runCommand('git', ['show', '-s', '--format=%b', blame.sha], {
            cwd: root,
          }).catch(() => undefined),
      blame === undefined ? undefined : findPr(root, blame.sha, blame.summary),
      symbol === undefined ? [] : findTests(root, symbol),
    ]);
    return {
      relativePath: file,
      blame,
      body,
      pr,
      issues: issueKeys([blame?.summary, body, pr?.title].join('\n')),
      tests,
    };
  },
});
