import { isRecord } from '../isRecord';
import type { FileReader } from '../ports/FileReader';
import type { McpStatus, McpStatusSource } from '../ports/McpStatusSource';

export type McpSource = 'user' | 'local' | 'project' | 'connector' | 'plugin';

export interface McpRow {
  name: string;
  source: McpSource | undefined;
  /** 그 서버가 정의된 설정 파일, 커넥터와 플러그인은 undefined */
  file?: string;
  /** claude mcp list를 읽지 못하면 undefined */
  status?: McpStatus;
}

export interface McpDeps {
  files: Pick<FileReader, 'readText'>;
  home: string;
  cli: McpStatusSource;
}

const CONNECTOR_PREFIX = 'claude.ai ';

/** ~/.claude.json의 projects 키는 같은 폴더가 \\와 / 두 형식으로 섞여 있어 맞춰서 비교 */
const samePath = (a: string, b: string): boolean => {
  const normalize = (path: string): string =>
    path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
  return normalize(a) === normalize(b);
};

const serverNames = (raw: unknown): string[] =>
  isRecord(raw) && isRecord(raw.mcpServers) ? Object.keys(raw.mcpServers) : [];

const stringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];

export interface McpInputs {
  claudeJson: unknown;
  mcpJson: unknown;
  /** 프로젝트 서버 승인 기록이 있을 수 있는 설정들 (settings.json 등) */
  approvals: unknown[];
  projectPath: string | undefined;
}

/** 유저, 로컬 서버 전부와 승인된 프로젝트(.mcp.json) 서버 */
export const activeMcpServers = (
  inputs: McpInputs,
): { name: string; source: McpSource }[] => {
  const { claudeJson, projectPath } = inputs;
  const projectEntries =
    projectPath !== undefined &&
    isRecord(claudeJson) &&
    isRecord(claudeJson.projects)
      ? Object.entries(claudeJson.projects)
          .filter(([key]) => samePath(key, projectPath))
          .map(([, entry]) => entry)
      : [];
  const approvals = [...projectEntries, ...inputs.approvals].filter(isRecord);
  const approveAll = approvals.some(
    (item) => item.enableAllProjectMcpServers === true,
  );
  const enabled = approvals.flatMap((item) =>
    stringList(item.enabledMcpjsonServers),
  );
  const disabled = approvals.flatMap((item) =>
    stringList(item.disabledMcpjsonServers),
  );
  return [
    ...serverNames(claudeJson).map((name) => ({
      name,
      source: 'user' as const,
    })),
    ...[...new Set(projectEntries.flatMap(serverNames))].map((name) => ({
      name,
      source: 'local' as const,
    })),
    ...serverNames(inputs.mcpJson)
      .filter(
        (name) =>
          !disabled.includes(name) && (approveAll || enabled.includes(name)),
      )
      .map((name) => ({ name, source: 'project' as const })),
  ];
};

const parseJson = (text: string | undefined): unknown => {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return undefined;
  }
};

const loadConfigRows = async (
  deps: McpDeps,
  projectPath: string | undefined,
): Promise<McpRow[]> => {
  const read = async (path: string): Promise<unknown> =>
    parseJson(await deps.files.readText(path));
  const claudeJsonPath = `${deps.home}/.claude.json`;
  const mcpJsonPath = `${projectPath}/.mcp.json`;
  const [claudeJson, mcpJson, ...approvals] = await Promise.all([
    read(claudeJsonPath),
    projectPath === undefined ? undefined : read(mcpJsonPath),
    read(`${deps.home}/.claude/settings.json`),
    ...(projectPath === undefined
      ? []
      : [
          read(`${projectPath}/.claude/settings.json`),
          read(`${projectPath}/.claude/settings.local.json`),
        ]),
  ]);
  return activeMcpServers({ claudeJson, mcpJson, approvals, projectPath }).map(
    (server) => ({
      ...server,
      file: server.source === 'project' ? mcpJsonPath : claudeJsonPath,
    }),
  );
};

/** CLI 목록 기준으로 설정 파일의 출처와 파일을 붙임, CLI 실패 시 설정 파일 목록만 */
export const mergeMcpRows = (
  configRows: readonly McpRow[],
  cli: readonly { name: string; status: McpStatus }[] | undefined,
): McpRow[] =>
  cli === undefined
    ? [...configRows]
    : cli.map(({ name, status }) => {
        const known = configRows.find((row) => row.name === name);
        if (known !== undefined) return { ...known, status };
        if (name.startsWith(CONNECTOR_PREFIX)) {
          return {
            name: name.slice(CONNECTOR_PREFIX.length),
            source: 'connector',
            status,
          };
        }
        return {
          name,
          source: name.startsWith('plugin:') ? 'plugin' : undefined,
          status,
        };
      });

export const loadMcpRows = async (
  deps: McpDeps,
  projectPath: string | undefined,
): Promise<McpRow[]> => {
  const [configRows, cli] = await Promise.all([
    loadConfigRows(deps, projectPath),
    deps.cli.list(projectPath).catch(() => undefined),
  ]);
  return mergeMcpRows(configRows, cli);
};
