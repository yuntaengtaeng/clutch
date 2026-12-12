import { isRecord } from '@clutch/core/isRecord';
import type {
  InstalledPackage,
  PackageInventory,
} from '@clutch/core/ports/PackageInventory';
import { runCommand } from '../node/runCommand';

export const parseNpmGlobal = (json: string): InstalledPackage[] => {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed) || !isRecord(parsed.dependencies)) return [];
  return Object.entries(parsed.dependencies).map(([name, info]) => ({
    name,
    version:
      isRecord(info) && typeof info.version === 'string'
        ? info.version
        : undefined,
  }));
};

/** npm: OS마다 다른 실행 방법 (Windows는 npm.cmd), 실행 파일과 앞 인자 */
export const createNpmInventory = (
  npm: readonly [string, ...string[]],
): PackageInventory => ({
  label: 'npm 글로벌',
  list: async () => {
    const [file, ...prefix] = npm;
    // 의존성 문제가 있으면 목록을 출력하고도 종료 코드 1
    const output = await runCommand(
      file,
      [...prefix, 'ls', '-g', '--depth=0', '--json'],
      { timeoutMs: 30_000, okExitCodes: [1] },
    );
    return parseNpmGlobal(output);
  },
});
