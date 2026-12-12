import { isRecord } from '@clutch/core/isRecord';
import { SHIFT_TOOLS, type ShiftToolName } from './shiftTools';

/** 도구 실행 결과로 돌려줄 글, 실패면 isError */
export interface ToolOutcome {
  text: string;
  isError?: boolean;
}

export type CallTool = (
  name: ShiftToolName,
  input: unknown,
) => Promise<ToolOutcome>;

const SERVER_INFO = { name: 'clutch', version: '1' };
/** 클라이언트가 버전을 보내지 않을 때 */
const DEFAULT_PROTOCOL = '2025-06-18';

const isToolName = (name: unknown): name is ShiftToolName =>
  SHIFT_TOOLS.some((tool) => tool.name === name);

/** MCP JSON-RPC 요청 하나에 대한 응답, 알림(id 없음)은 undefined */
export const handleRpc = async (
  message: unknown,
  callTool: CallTool,
): Promise<Record<string, unknown> | undefined> => {
  if (!isRecord(message) || message.id === undefined) return undefined;
  const reply = (result: unknown) => ({
    jsonrpc: '2.0',
    id: message.id,
    result,
  });
  const params = isRecord(message.params) ? message.params : {};
  switch (message.method) {
    case 'initialize':
      return reply({
        protocolVersion:
          typeof params.protocolVersion === 'string'
            ? params.protocolVersion
            : DEFAULT_PROTOCOL,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: SHIFT_TOOLS });
    case 'tools/call': {
      if (!isToolName(params.name)) {
        return reply({
          content: [
            { type: 'text', text: `없는 도구: ${String(params.name)}` },
          ],
          isError: true,
        });
      }
      const outcome = await callTool(params.name, params.arguments);
      return reply({
        content: [{ type: 'text', text: outcome.text }],
        isError: outcome.isError === true,
      });
    }
    default:
      return {
        jsonrpc: '2.0',
        id: message.id,
        error: {
          code: -32601,
          message: `없는 메서드: ${String(message.method)}`,
        },
      };
  }
};
