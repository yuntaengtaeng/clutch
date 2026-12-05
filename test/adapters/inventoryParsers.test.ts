import { describe, expect, it } from 'vitest';

import { parseBrewList } from '../../src/adapters/macos/BrewInventory';
import { parseNpmGlobal } from '../../src/adapters/npm/NpmInventory';
import { parseWingetList } from '../../src/adapters/windows/WingetInventory';

describe('parseWingetList', () => {
  it('구분선 아래 행을 공백 두 칸 이상으로 나눔, 한글 이름 포함', () => {
    const output = [
      '\r   - \r',
      '이름                     장치 ID              버전        사용 가능',
      '-------------------------------------------------------------------',
      'Git                      Git.Git              2.52.0      2.56.1',
      'HEIF 이미지 확장       Microsoft.HEIF       1.2.65.0',
      '',
    ].join('\r\n');
    expect(parseWingetList(output)).toEqual([
      { name: 'Git', version: '2.52.0' },
      { name: 'HEIF 이미지 확장', version: '1.2.65.0' },
    ]);
  });
});

describe('parseNpmGlobal', () => {
  it('최상위 의존성 이름과 버전', () => {
    expect(
      parseNpmGlobal(
        JSON.stringify({ dependencies: { pnpm: { version: '10.23.0' } } }),
      ),
    ).toEqual([{ name: 'pnpm', version: '10.23.0' }]);
  });
});

describe('parseBrewList', () => {
  it('버전이 있거나 없는 줄', () => {
    expect(parseBrewList('git\nvisual-studio-code 1.99\n')).toEqual([
      { name: 'git', version: undefined },
      { name: 'visual-studio-code', version: '1.99' },
    ]);
  });
});
