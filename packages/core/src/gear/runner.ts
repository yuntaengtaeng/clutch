import { isRecord } from '../isRecord';

export type GearModel = 'haiku' | 'sonnet';

/** 기어가 하는 일, 모델은 일마다 따로 설정 */
export type GearJob = 'chat' | 'compare' | 'reverse' | 'heartbeat' | 'dispatch';

export interface GearRunOptions {
  model: GearModel;
  systemPromptFile: string;
  /** MCP 설정 JSON 파일, 없으면 MCP 없이 */
  mcpConfigFile?: string;
  /** 허용할 MCP 도구, 기본 도구는 모두 제외 */
  allowedTools?: string[];
}

/**
 * 내 claude 환경에서 격리한 claude -p 인자, 프롬프트는 stdin
 * 세션을 저장하지 않아 /resume 목록에 섞이지 않고, 내 MCP 서버와 기본 도구는 제외
 */
export const gearArgs = (options: GearRunOptions): string[] => [
  '-p',
  '--model',
  options.model,
  '--no-session-persistence',
  '--output-format',
  'json',
  '--system-prompt-file',
  options.systemPromptFile,
  '--strict-mcp-config',
  ...(options.mcpConfigFile === undefined
    ? []
    : ['--mcp-config', options.mcpConfigFile]),
  '--tools',
  '',
  ...(options.allowedTools === undefined || options.allowedTools.length === 0
    ? []
    : ['--allowedTools', options.allowedTools.join(',')]),
];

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
