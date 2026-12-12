import { isRecord } from '../isRecord';
import { parseJson } from '../parseJson';

/** worktree 이름 최대 길이 */
const NAME_MAX = 32;

/** 맡길 일에서 worktree 이름, 영문 소문자, 숫자, 하이픈만 */
export const worktreeName = (text: string, now: number): string => {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, NAME_MAX)
    .replace(/-+$/, '');
  return slug === '' ? `task-${now.toString(36).slice(-6)}` : slug;
};

/** 맡길 일에 맞는 worktree 이름과 첫 입력을 JSON 한 줄로 */
export const dispatchPrompt = (input: {
  text: string;
  memory: string;
}): string =>
  `사용자가 새 claude 세션에 맡길 일이다. 새 git worktree 이름(영문 소문자와 하이픈, ${NAME_MAX}자 안)과 그 세션에 처음 보낼 입력(사용자 말투, 한국어, 3문장 안)을 추천해 줘. 다른 말 없이 JSON 한 줄로만: {"name": "...", "prompt": "..."}

${input.memory.trim() === '' ? '' : `## 기억\n${input.memory.trim()}\n\n`}## 맡길 일
${input.text}`;

/** 모델 답에서 추천을 꺼냄, 읽지 못하면 맡길 일 그대로 사용 */
export const parseDispatch = (
  reply: string,
  text: string,
  now: number,
): { name: string; prompt: string } => {
  const value = parseJson(/\{[\s\S]*\}/.exec(reply)?.[0]);
  const name =
    isRecord(value) && typeof value.name === 'string' ? value.name : text;
  const prompt =
    isRecord(value) &&
    typeof value.prompt === 'string' &&
    value.prompt.trim() !== ''
      ? value.prompt.trim()
      : text;
  return { name: worktreeName(name, now), prompt };
};
