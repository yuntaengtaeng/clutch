import type { FileReader } from '../ports/FileReader';
import type { PackageInventory } from '../ports/PackageInventory';

export interface EnvItem {
  name: string;
  detail?: string;
  /** 누르면 열 파일 */
  file?: string;
}

export interface EnvGroup {
  title: string;
  items: EnvItem[];
  failed: boolean;
}

export interface EnvDeps {
  inventories: readonly PackageInventory[];
  files: Pick<FileReader, 'list' | 'exists'>;
  home: string;
}

/** ~/.claude 아래 폴더별 목록, 스킬은 SKILL.md가 있는 폴더만 */
const CLAUDE_FOLDERS: readonly {
  title: string;
  dir: string;
  skill: boolean;
}[] = [
  { title: 'Claude 스킬', dir: 'skills', skill: true },
  { title: 'Claude 커맨드', dir: 'commands', skill: false },
  { title: 'Claude 에이전트', dir: 'agents', skill: false },
  { title: 'Claude 출력 스타일', dir: 'output-styles', skill: false },
];

const MARKDOWN = /\.md$/i;

const claudeFolderItems = async (
  deps: EnvDeps,
  folder: (typeof CLAUDE_FOLDERS)[number],
): Promise<EnvItem[]> => {
  const dir = `${deps.home}/.claude/${folder.dir}`;
  const entries = await deps.files.list(dir);
  if (!folder.skill) {
    return entries
      .filter((entry) => !entry.isDirectory && MARKDOWN.test(entry.name))
      .map((entry) => ({
        name: entry.name.replace(MARKDOWN, ''),
        file: `${dir}/${entry.name}`,
      }));
  }
  const skills = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory)
      .map(async (entry) => {
        const file = `${dir}/${entry.name}/SKILL.md`;
        return (await deps.files.exists(file))
          ? [{ name: entry.name, file }]
          : [];
      }),
  );
  return skills.flat();
};

const inventoryGroup = async (
  inventory: PackageInventory,
): Promise<EnvGroup> => {
  try {
    const items = (await inventory.list()).map(({ name, version }) => ({
      name,
      detail: version,
    }));
    return { title: inventory.label, items, failed: false };
  } catch {
    return { title: inventory.label, items: [], failed: true };
  }
};

/** 설치 도구 목록은 실패해도 그룹을 남기고, Claude 폴더는 내용이 있을 때만 */
export const loadEnvironment = async (deps: EnvDeps): Promise<EnvGroup[]> => {
  const [packages, claude] = await Promise.all([
    Promise.all(deps.inventories.map(inventoryGroup)),
    Promise.all(
      CLAUDE_FOLDERS.map(async (folder): Promise<EnvGroup> => ({
        title: folder.title,
        items: await claudeFolderItems(deps, folder),
        failed: false,
      })),
    ),
  ]);
  return [...packages, ...claude.filter((group) => group.items.length > 0)];
};
