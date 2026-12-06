import type { Choice, ChoicePrompt } from '../ports/ChoicePrompt';
import { deckCatalog } from './catalog';
import { actionKey, type DeckButton } from './deckButton';

export interface DeckStore {
  load: () => DeckButton[];
  save: (buttons: DeckButton[]) => Promise<void>;
}

export interface AddDeckButtonDeps {
  prompt: Pick<ChoicePrompt, 'pick' | 'input'>;
  personal: DeckStore;
  /** 폴더를 열지 않았으면 undefined */
  project: { name: string; store: DeckStore } | undefined;
  scripts: Record<string, string> | undefined;
}

type AddChoice =
  | { kind: 'catalog'; button: DeckButton }
  | { kind: 'terminal' }
  | { kind: 'command' };

const CUSTOM_GROUP = '직접 입력';

const askCustom = async (
  kind: 'terminal' | 'command',
  prompt: AddDeckButtonDeps['prompt'],
): Promise<DeckButton | undefined> => {
  const label = await prompt.input(
    '버튼 이름',
    kind === 'terminal' ? '예: metro' : '예: 포맷',
  );
  if (label === undefined) return undefined;
  if (kind === 'terminal') {
    const run = await prompt.input(
      '새 터미널에서 실행할 명령',
      '예: yarn start',
    );
    return run === undefined
      ? undefined
      : { label, icon: 'terminal', type: 'terminal', run };
  }
  const command = await prompt.input(
    '실행할 VS Code 명령 ID',
    '예: editor.action.formatDocument',
  );
  return command === undefined
    ? undefined
    : { label, icon: 'run', type: 'command', command, args: [] };
};

/** 스크립트는 그 프로젝트 것이라 프로젝트 덱이 먼저 */
const askTarget = async (
  button: DeckButton,
  deps: AddDeckButtonDeps,
): Promise<DeckStore | undefined> => {
  if (deps.project === undefined) return deps.personal;
  const project = {
    label: '프로젝트 덱',
    description: `${deps.project.name}에서만`,
    value: deps.project.store,
  };
  const personal = {
    label: '개인 덱',
    description:
      button.type === 'script'
        ? '다른 프로젝트에서도 같은 이름의 스크립트 실행'
        : '모든 프로젝트',
    value: deps.personal,
  };
  return deps.prompt.pick(
    button.type === 'script' ? [project, personal] : [personal, project],
    '어디에 추가할까요?',
  );
};

/** 준비된 버튼이나 직접 입력한 버튼을 고른 덱 끝에 추가, 추가했으면 true */
export const addDeckButton = async (
  deps: AddDeckButtonDeps,
): Promise<boolean> => {
  const present = new Set(
    [...deps.personal.load(), ...(deps.project?.store.load() ?? [])].map(
      actionKey,
    ),
  );
  const choices: Choice<AddChoice>[] = [
    ...deckCatalog(Object.keys(deps.scripts ?? {}))
      .filter(({ button }) => !present.has(actionKey(button)))
      .map(({ group, button }) => ({
        label: button.label,
        description: button.hint,
        group,
        value: { kind: 'catalog' as const, button },
      })),
    {
      label: '터미널 명령 직접 입력…',
      description: '이름과 명령 입력',
      group: CUSTOM_GROUP,
      value: { kind: 'terminal' },
    },
    {
      label: 'VS Code 명령 직접 입력…',
      description: '명령 ID 입력',
      group: CUSTOM_GROUP,
      value: { kind: 'command' },
    },
  ];
  const picked = await deps.prompt.pick(choices, '덱에 추가할 버튼');
  if (picked === undefined) return false;
  const button =
    picked.kind === 'catalog'
      ? picked.button
      : await askCustom(picked.kind, deps.prompt);
  if (button === undefined) return false;
  const target = await askTarget(button, deps);
  if (target === undefined) return false;
  await target.save([...target.load(), button]);
  return true;
};
