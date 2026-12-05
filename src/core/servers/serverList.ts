import type { PortListener, PortScanner } from '../ports/PortScanner';
import type { ProcessControl } from '../ports/ProcessControl';
import type { Project } from '../projects/project';

export interface ServerRow {
  port: number;
  pid: number;
  processName: string;
  projectName?: string;
}

/** 개발 서버로 보는 런타임, 실행 폴더가 등록한 프로젝트 안이면 런타임과 관계없이 표시 */
const DEV_RUNTIMES = new Set([
  ...['node', 'bun', 'deno', 'python', 'python3', 'java', 'ruby'],
  ...['php', 'dotnet', 'go', 'esbuild', 'vite', 'next-server'],
]);
const MIN_PORT = 1024;
/** OS가 임시로 나눠 주는 포트 구간의 시작 (IANA) */
const EPHEMERAL_PORT_START = 49152;

export const parseIgnoredPorts = (raw: unknown): number[] =>
  Array.isArray(raw)
    ? raw.filter((item): item is number => Number.isInteger(item))
    : [];

/** Windows와 macOS 경로를 같은 형식으로 비교 (구분자, 끝 슬래시, 대소문자) */
export const normalizePath = (path: string): string =>
  path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();

export const projectOfCwd = (
  cwd: string | undefined,
  projects: readonly Project[],
): Project | undefined => {
  if (cwd === undefined) return undefined;
  const target = normalizePath(cwd);
  return projects.find((project) => {
    const root = normalizePath(project.path);
    return target === root || target.startsWith(`${root}/`);
  });
};

export const candidateListeners = (
  listeners: readonly PortListener[],
  ignoredPorts: readonly number[],
): PortListener[] => {
  const byPort = new Map<number, PortListener>();
  for (const listener of listeners) {
    const { port } = listener;
    const inRange = port >= MIN_PORT && port < EPHEMERAL_PORT_START;
    if (inRange && !ignoredPorts.includes(port) && !byPort.has(port)) {
      byPort.set(port, listener);
    }
  }
  return [...byPort.values()].sort((a, b) => a.port - b.port);
};

export const toServerRows = (
  listeners: readonly PortListener[],
  cwds: readonly (string | undefined)[],
  projects: readonly Project[],
): ServerRow[] =>
  listeners.flatMap((listener, index) => {
    const project = projectOfCwd(cwds[index], projects);
    const isDevRuntime = DEV_RUNTIMES.has(listener.processName.toLowerCase());
    if (project === undefined && !isDevRuntime) return [];
    return [{ ...listener, projectName: project?.name }];
  });

export interface ServerListDeps {
  scanner: PortScanner;
  processes: ProcessControl;
}

export const loadServerRows = async (
  deps: ServerListDeps,
  projects: readonly Project[],
  ignoredPorts: readonly number[],
): Promise<ServerRow[]> => {
  const listeners = candidateListeners(await deps.scanner.scan(), ignoredPorts);
  const cwds = await Promise.all(
    listeners.map((listener) => deps.processes.cwdOf(listener.pid)),
  );
  return toServerRows(listeners, cwds, projects);
};
