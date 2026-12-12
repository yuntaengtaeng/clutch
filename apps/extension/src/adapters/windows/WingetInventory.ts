import type {
  InstalledPackage,
  PackageInventory,
} from '@clutch/core/ports/PackageInventory';
import { runCommand } from '../node/runCommand';

/**
 * winget list 표 출력 파싱. 한글은 화면에서 두 칸이라 글자 위치 대신
 * 공백 두 칸 이상을 열 구분으로 사용 (이름, ID, 버전, 사용 가능 버전 순서)
 */
export const parseWingetList = (output: string): InstalledPackage[] => {
  const lines = output.split(/\r?\n/);
  const divider = lines.findIndex((line) => /^-{10,}\s*$/.test(line));
  if (divider === -1) return [];
  return lines.slice(divider + 1).flatMap((line) => {
    const [name, , version] = line.trim().split(/\s{2,}/);
    return name ? [{ name, version }] : [];
  });
};

export const createWingetInventory = (): PackageInventory => ({
  label: 'winget',
  list: async () => {
    const output = await runCommand(
      'winget',
      [
        'list',
        '--source',
        'winget',
        '--accept-source-agreements',
        '--disable-interactivity',
      ],
      { timeoutMs: 30_000 },
    );
    const packages = parseWingetList(output);
    // 같은 패키지가 설치 범위별로 두 번 나오는 경우가 있어 이름과 버전으로 중복 제거
    return packages.filter(
      (item, index) =>
        packages.findIndex(
          (other) => other.name === item.name && other.version === item.version,
        ) === index,
    );
  },
});
