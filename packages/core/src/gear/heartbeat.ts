import { isRecord } from '../isRecord';
import type { DecisionRecord } from '../reverse/decisions';

export const DEFAULT_HEARTBEAT_HOURS = [9, 11, 14, 16, 18];

const pad = (value: number): string => String(value).padStart(2, '0');

/** 지금이 하트비트 시각이면 그 칸 이름(로컬 날짜와 시), 아니면 undefined */
export const heartbeatSlot = (
  now: number,
  hours: readonly number[],
): string | undefined => {
  const date = new Date(now);
  if (!hours.includes(date.getHours())) return undefined;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}`;
};

/** clutch.gear.heartbeat.hours, 0~23 정수만 */
export const heartbeatHours = (value: unknown): number[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (hour): hour is number =>
              Number.isInteger(hour) && hour >= 0 && hour <= 23,
          ),
        ),
      ].sort((a, b) => a - b)
    : DEFAULT_HEARTBEAT_HOURS;

export const stringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];

/** ~/.claude.json 유저 서버 중 고른 것만 --mcp-config 모양으로, 없어진 서버는 제외 */
export const heartbeatServers = (
  claudeJson: unknown,
  sources: readonly string[],
): Record<string, unknown> => {
  const servers =
    isRecord(claudeJson) && isRecord(claudeJson.mcpServers)
      ? claudeJson.mcpServers
      : {};
  return Object.fromEntries(
    sources.flatMap((name) =>
      servers[name] === undefined ? [] : [[name, servers[name]]],
    ),
  );
};

/** 최근 작업과 관련된 새 소식만, 없으면 "없음" 한 마디 */
export const heartbeatPrompt = (input: {
  work: string[];
  decisions: DecisionRecord[];
  sources: string[];
}): string =>
  `아래는 사용자의 최근 7일 작업이다. ${input.sources.join(', ')}에서 이 작업과 직접 관련된 새 소식(지난 하루)만 찾아 한 줄씩, 출처와 함께 알려 줘. 관련 없는 소식은 빼고, 하나도 없으면 "없음"이라고만 답해. 읽기만 하고 아무것도 쓰거나 보내지 않는다.

## 최근 작업
${input.work.map((line) => `- ${line}`).join('\n')}
${
  input.decisions.length === 0
    ? ''
    : `
## 최근 결정
${input.decisions.map((record) => `- ${record.question}: ${record.decision}`).join('\n')}`
}`;

/** 하트비트 답이 조용히 넘어갈 답인지 여부 */
export const isQuietReply = (text: string): boolean =>
  /^["']?(없음|기록 없음)["']?\.?$/.test(text.trim());

/** 맡길 일에서 worktree 이름, 영문 소문자, 숫자, 하이픈만 */
export const worktreeName = (text: string, now: number): string => {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/, '');
  return slug === '' ? `task-${now.toString(36).slice(-6)}` : slug;
};

/** 맡길 일에 맞는 worktree 이름과 첫 입력을 JSON 한 줄로 */
export const dispatchPrompt = (input: {
  text: string;
  memory: string;
}): string =>
  `사용자가 새 claude 세션에 맡길 일이다. 새 git worktree 이름(영문 소문자와 하이픈, 32자 안)과 그 세션에 처음 보낼 입력(사용자 말투, 한국어, 3문장 안)을 추천해 줘. 다른 말 없이 JSON 한 줄로만: {"name": "...", "prompt": "..."}

${input.memory.trim() === '' ? '' : `## 기억\n${input.memory.trim()}\n\n`}## 맡길 일
${input.text}`;

/** 모델 답에서 추천을 꺼냄, 읽지 못하면 맡길 일 그대로 사용 */
export const parseDispatch = (
  reply: string,
  text: string,
  now: number,
): { name: string; prompt: string } => {
  const json = /\{[\s\S]*\}/.exec(reply)?.[0];
  let value: unknown;
  try {
    value = json === undefined ? undefined : JSON.parse(json);
  } catch {
    value = undefined;
  }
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

export interface WorktreeEntry {
  path: string;
  /** 분리된 HEAD면 undefined */
  branch?: string;
}

/** git worktree list --porcelain, 첫 항목은 원래 저장소 */
export const parseWorktreeList = (porcelain: string): WorktreeEntry[] =>
  porcelain
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const path = /^worktree (.+)$/m.exec(block)?.[1];
      const branch = /^branch refs\/heads\/(.+)$/m.exec(block)?.[1];
      return path === undefined
        ? undefined
        : {
            path: path.trim(),
            ...(branch !== undefined && { branch: branch.trim() }),
          };
    })
    .filter((entry): entry is WorktreeEntry => entry !== undefined);
