import type { DeckButton } from './deckButton';

export interface CatalogEntry {
  group: string;
  button: DeckButton;
}

const entries = (group: string, buttons: DeckButton[]): CatalogEntry[] =>
  buttons.map((button) => ({ group, button }));

export type ScriptButton = Extract<DeckButton, { type: 'script' }>;

/** 열린 프로젝트 package.json의 스크립트를 실행하는 버튼 */
export const scriptButton = (name: string): ScriptButton => ({
  label: name,
  hint: 'package.json 스크립트',
  icon: 'play',
  type: 'script',
  script: name,
});

/** Clutch가 준비한 버튼, 스크립트 버튼은 받은 이름으로 */
export const deckCatalog = (scriptNames: readonly string[]): CatalogEntry[] => [
  ...entries('Agent', [
    {
      label: 'Claude',
      hint: '새 세션',
      icon: 'sparkle',
      type: 'terminal',
      run: 'claude',
    },
    {
      label: 'Claude 이어서',
      hint: '마지막 세션 이어 하기',
      icon: 'history',
      type: 'terminal',
      run: 'claude --continue',
    },
  ]),
  ...entries('Git', [
    {
      label: 'Git 모드',
      hint: '변경 사항 보기',
      icon: 'git-branch',
      type: 'command',
      command: 'clutch.toggleGitMode',
      args: [],
    },
    {
      label: 'Pull',
      hint: '원격 변경 가져오기',
      icon: 'repo-pull',
      type: 'command',
      command: 'git.pull',
      args: [],
    },
    {
      label: '브랜치 전환',
      hint: '브랜치 고르기',
      icon: 'source-control',
      type: 'command',
      command: 'git.checkout',
      args: [],
    },
  ]),
  ...entries('스크립트 · package.json', scriptNames.map(scriptButton)),
  ...entries('디바이스', [
    {
      label: 'iOS 실행',
      hint: '시뮬레이터 선택',
      icon: 'device-mobile',
      type: 'device',
      platform: 'ios',
    },
    {
      label: 'Android 실행',
      hint: '에뮬레이터 선택',
      icon: 'device-mobile',
      type: 'device',
      platform: 'android',
    },
  ]),
  ...entries('파일', [
    {
      label: 'CLAUDE.md',
      hint: '프로젝트 지침',
      icon: 'book',
      type: 'openFile',
      path: 'CLAUDE.md',
    },
    {
      label: '.mcp.json',
      hint: 'MCP 설정',
      icon: 'plug',
      type: 'openFile',
      path: '.mcp.json',
    },
  ]),
];
