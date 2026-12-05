import type {
  McpStatus,
  McpStatusSource,
} from '../../core/ports/McpStatusSource';
import { runCommand } from '../node/runCommand';

/** 상태 앞의 체크, 엑스 기호는 콘솔 코드 페이지에 따라 깨져서 영문 문구로 판별 */
const STATUS_TEXTS: readonly [string, McpStatus][] = [
  ['Connected', 'connected'],
  ['Needs authentication', 'needsAuth'],
  ['Failed', 'failed'],
];

/** 깨진 기호는 길이와 공백 여부가 일정하지 않아 " - " 뒤 몇 글자 안에서 상태 문구 탐색 */
const STATUS_LINE = new RegExp(
  `^(.+?): .* - .{0,8}?(${STATUS_TEXTS.map(([text]) => text).join('|')})`,
);

/** claude mcp list 출력 파싱, 한 줄이 "이름: 주소나 명령 - 기호 상태 설명", 플러그인 이름(plugin:a:b)에도 콜론이 있어 첫 ": "까지를 이름으로 사용 */
export const parseMcpList = (
  output: string,
): { name: string; status: McpStatus }[] =>
  output.split(/\r?\n/).flatMap((line) => {
    const match = STATUS_LINE.exec(line);
    const status = STATUS_TEXTS.find(([text]) => text === match?.[2])?.[1];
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
