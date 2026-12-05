import type {
  McpStatus,
  McpStatusSource,
} from '../../core/ports/McpStatusSource';
import { runCommand } from '../node/runCommand';

const STATUS_MARKS: Record<string, McpStatus> = {
  '✔': 'connected',
  '✓': 'connected',
  '!': 'needsAuth',
  '✘': 'failed',
  '✗': 'failed',
};

/**
 * claude mcp list 출력 파싱, 한 줄이 "이름: 주소나 명령 - 표시 상태 설명"
 * 플러그인 서버 이름(plugin:a:b)에도 콜론이 있어 첫 ": "까지를 이름으로 사용
 */
export const parseMcpList = (
  output: string,
): { name: string; status: McpStatus }[] =>
  output.split(/\r?\n/).flatMap((line) => {
    const match = /^(.+?): .* - (\S+) /.exec(line);
    const status = match && STATUS_MARKS[match[2] ?? ''];
    return match?.[1] && status ? [{ name: match[1], status }] : [];
  });

/** claude 실행 방법이 OS마다 달라 (npm 설치는 Windows에서 claude.cmd) 실행 파일과 앞 인자 */
export const createClaudeMcpList = (
  claude: readonly [string, ...string[]],
): McpStatusSource => ({
  list: async (cwd) => {
    const [file, ...prefix] = claude;
    // 서버마다 실제로 접속해 보므로 수 초 이상 소요
    const output = await runCommand(file, [...prefix, 'mcp', 'list'], {
      timeoutMs: 60_000,
      cwd,
    });
    return parseMcpList(output);
  },
});
