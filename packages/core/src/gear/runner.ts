import { isRecord } from '../isRecord';

export type GearModel = 'haiku' | 'sonnet';

/** 기어가 하는 일, 모델은 일마다 따로 설정 */
export type GearJob = 'chat' | 'compare' | 'reverse' | 'heartbeat' | 'dispatch';

export interface GearRunOptions {
  model: GearModel;
  systemPromptFile: string;
  /** 권한 설정 파일, 있으면 내 MCP 서버와 claude.ai 커넥터를 불러 이 파일의 allow와 deny로 제한 */
  settingsFile?: string;
  /** stream-json은 도구 목록 조회용 */
  outputFormat?: 'json' | 'stream-json';
}

/**
 * 내 claude 환경에서 격리한 claude -p 인자, 프롬프트는 stdin
 * 세션을 저장하지 않아 /resume 목록에 섞이지 않고 기본 도구는 제외
 * 권한 설정 파일이 없으면 MCP 서버도 모두 제외
 */
export const gearArgs = (options: GearRunOptions): string[] => [
  '-p',
  '--model',
  options.model,
  '--no-session-persistence',
  '--output-format',
  options.outputFormat ?? 'json',
  ...(options.outputFormat === 'stream-json' ? ['--verbose'] : []),
  '--system-prompt-file',
  options.systemPromptFile,
  ...(options.settingsFile === undefined
    ? ['--strict-mcp-config']
    : ['--settings', options.settingsFile]),
  '--tools',
  '',
];

/** stream-json 첫 init 이벤트의 도구 이름, 아직 없으면 undefined */
export const initTools = (line: string): string[] | undefined => {
  try {
    const value: unknown = JSON.parse(line);
    return isRecord(value) &&
      value.type === 'system' &&
      value.subtype === 'init' &&
      Array.isArray(value.tools)
      ? value.tools.filter((tool): tool is string => typeof tool === 'string')
      : undefined;
  } catch {
    return undefined;
  }
};

export interface GearUsage {
  inputTokens: number;
  outputTokens: number;
  costUsd?: number;
}

export interface GearReply {
  text: string;
  usage: GearUsage;
  isError: boolean;
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

/** --output-format json 결과, 캐시 읽기와 쓰기도 입력 토큰에 포함 */
export const parseGearOutput = (stdout: string): GearReply => {
  let value: unknown;
  try {
    value = JSON.parse(stdout);
  } catch {
    return {
      text: stdout.trim(),
      usage: { inputTokens: 0, outputTokens: 0 },
      isError: true,
    };
  }
  const result = isRecord(value) ? value : {};
  const usage = isRecord(result.usage) ? result.usage : {};
  return {
    text: typeof result.result === 'string' ? result.result.trim() : '',
    usage: {
      inputTokens:
        count(usage.input_tokens) +
        count(usage.cache_read_input_tokens) +
        count(usage.cache_creation_input_tokens),
      outputTokens: count(usage.output_tokens),
      ...(typeof result.total_cost_usd === 'number' && {
        costUsd: result.total_cost_usd,
      }),
    },
    isError: result.is_error === true || result.subtype !== 'success',
  };
};
