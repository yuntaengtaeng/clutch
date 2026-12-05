import { isRecord } from '../isRecord';
import type { FileReader } from '../ports/FileReader';

export type McpSource = 'user' | 'local' | 'project';

export interface McpRow {
  name: string;
  source: McpSource;
  /** 그 서버가 정의된 설정 파일 */
  file: string;
}

export interface McpDeps {
  files: Pick<FileReader, 'readText'>;
  home: string;
}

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

export const loadMcpRows = async (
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
