import { isRecord } from '../isRecord';
import { parseJson } from '../parseJson';
import type { FileReader } from '../ports/FileReader';

/** package.json의 scripts, 이름 -> 명령 */
export const parsePackageScripts = (
  packageJson: string | undefined,
): Record<string, string> => {
  const parsed = parseJson(packageJson);
  if (!isRecord(parsed) || !isRecord(parsed.scripts)) return {};
  return Object.fromEntries(
    Object.entries(parsed.scripts).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
};

const LOCKFILES: readonly [string, string][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
];

export const packageManager = async (
  folderPath: string,
  files: Pick<FileReader, 'exists'>,
): Promise<string> => {
  const found = await Promise.all(
    LOCKFILES.map(([lockfile]) => files.exists(`${folderPath}/${lockfile}`)),
  );
  return LOCKFILES.find((_, index) => found[index])?.[1] ?? 'npm';
};

export const scriptRunCommand = (manager: string, script: string): string =>
  `${manager} run ${script}`;
