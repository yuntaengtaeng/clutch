import path from 'node:path';

import { isTestFile, TEST_PATHSPECS } from '@clutch/core/git/diffStat';
import { parseJson } from '@clutch/core/parseJson';
import { toPosixPath } from '@clutch/core/paths';
import type {
  ReverseCache,
  ReverseSource,
} from '@clutch/core/ports/ReverseSource';
import {
  isPullRequest,
  issueKeys,
  parseBlame,
  prNumberOf,
  type PullRequest,
  type TestHit,
} from '@clutch/core/reverse/lineHistory';
import { exists } from './NodeFileReader';
import { runCommand } from './runCommand';

/** 팀이 정한 건너뛸 커밋(포맷, 대규모 리팩터링) 목록 */
const IGNORE_REVS = '.git-blame-ignore-revs';
const MAX_TESTS = 5;

/** 찾은 PR은 커밋마다 저장해 재사용, 못 찾은 결과는 나중에 PR이 생길 수 있어 저장 제외. gh가 없거나 로그인 전이면 undefined */
const findPr = async (
  root: string,
  sha: string,
  subject: string,
  saved: ReverseCache<PullRequest>,
): Promise<PullRequest | undefined> => {
  const cached = await saved.get(sha);
  if (cached !== undefined) return cached;
  const number = prNumberOf(subject);
  const args =
    number === undefined
      ? ['pr', 'list', '--search', sha, '--state', 'all', '--limit', '1']
      : ['pr', 'view', String(number)];
  try {
    const value = parseJson(
      await runCommand('gh', [...args, '--json', 'number,title,url'], {
        cwd: root,
      }),
    );
    const pr: unknown = Array.isArray(value) ? value[0] : value;
    if (!isPullRequest(pr)) return undefined;
    await saved.put(sha, pr);
    return pr;
  } catch {
    return undefined;
  }
};

const findTests = async (root: string, symbol: string): Promise<TestHit[]> => {
  try {
    const out = await runCommand(
      'git',
      ['grep', '-n', '-w', '-I', '-e', symbol, '--', ...TEST_PATHSPECS],
      { cwd: root, okExitCodes: [1] },
    );
    return out
      .split('\n')
      .flatMap((line) => {
        const match = /^(.+?):(\d+):(.*)$/.exec(line);
        return match === null || !isTestFile(match[1]!)
          ? []
          : [{ file: match[1]!, line: Number(match[2]), text: match[3]! }];
      })
      .slice(0, MAX_TESTS);
  } catch {
    return [];
  }
};

export const createReverseGit = (
  prs: ReverseCache<PullRequest>,
): ReverseSource => ({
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
      blame === undefined
        ? undefined
        : findPr(root, blame.sha, blame.summary, prs),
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
