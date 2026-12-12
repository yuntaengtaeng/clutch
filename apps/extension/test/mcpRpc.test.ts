import { describe, expect, it } from 'vitest';

import { handleRpc } from '../src/mcp/rpc';

const noTool = async () => ({ text: 'x' });

describe('handleRpc', () => {
  it('initialize는 받은 프로토콜 버전과 도구 기능', async () => {
    expect(
      await handleRpc(
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: { protocolVersion: '2025-03-26' },
        },
        noTool,
      ),
    ).toMatchObject({
      id: 1,
      result: { protocolVersion: '2025-03-26', capabilities: { tools: {} } },
    });
  });

  it('알림은 응답 없음, 모르는 메서드는 오류', async () => {
    expect(
      await handleRpc(
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        noTool,
      ),
    ).toBeUndefined();
    expect(
      await handleRpc({ jsonrpc: '2.0', id: 2, method: 'x' }, noTool),
    ).toMatchObject({ id: 2, error: { code: -32601 } });
  });

  it('도구 목록은 세 도구, 호출은 도구 결과를 글로', async () => {
    const list = await handleRpc(
      { jsonrpc: '2.0', id: 3, method: 'tools/list' },
      noTool,
    );
    expect(
      (list?.result as { tools: { name: string }[] }).tools.map((t) => t.name),
    ).toEqual(['shift_plan', 'shift_review', 'shift_report']);
    const calls: unknown[] = [];
    const result = await handleRpc(
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'shift_plan', arguments: { title: 'A' } },
      },
      async (name, input) => {
        calls.push([name, input]);
        return { text: 'ok' };
      },
    );
    expect(calls).toEqual([['shift_plan', { title: 'A' }]]);
    expect(result).toMatchObject({
      result: { content: [{ type: 'text', text: 'ok' }], isError: false },
    });
  });
});
