import { fillTemplate } from '../deck/fillTemplate';
import { isRecord } from '../isRecord';

export interface NameRule {
  match: RegExp;
  name: string;
}

const CLAUDE_COMMAND = /^\s*claude(\s|$)/;

const toRule = (raw: unknown): NameRule[] => {
  if (!isRecord(raw)) return [];
  if (typeof raw.match !== 'string' || typeof raw.name !== 'string') return [];
  try {
    return [{ match: new RegExp(raw.match), name: raw.name }];
  } catch {
    return [];
  }
};

/** 형식이 맞지 않거나 정규식이 잘못된 규칙은 제외 */
export const parseNameRules = (raw: unknown): NameRule[] =>
  Array.isArray(raw) ? raw.flatMap(toRule) : [];

/** Claude Code가 세션 제목을 붙이므로 claude 명령은 규칙 대상 밖 */
export const autoNameFor = (
  commandLine: string,
  rules: readonly NameRule[],
  vars: Record<string, string>,
): string | undefined => {
  if (CLAUDE_COMMAND.test(commandLine)) return undefined;
  const rule = rules.find(({ match }) => match.test(commandLine));
  return rule && fillTemplate(rule.name, vars);
};
