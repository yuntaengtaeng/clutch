import type { FileReader } from '../ports/FileReader';
import { toPosixPath } from '../paths';

export interface GitLocation {
  /** 저장소 폴더 이름, worktree면 원래 저장소의 이름 */
  project: string;
  /** project의 폴더 경로 (/ 구분) */
  root: string;
  /** 분리된 HEAD면 커밋 앞 7자리 */
  branch?: string;
}

const baseName = (path: string): string =>
  path.split('/').filter(Boolean).pop() ?? path;

const branchOf = (head: string | undefined): string | undefined => {
  if (head === undefined) return undefined;
  const ref = /^ref:\s*refs\/heads\/(.+)$/m.exec(head);
  return ref ? ref[1]!.trim() : head.trim().slice(0, 7) || undefined;
};

const isAbsolute = (path: string): boolean => /^(\/|[A-Za-z]:\/)/.test(path);

/** cwd에서 위로 올라가며 .git 조회, worktree는 .git 파일의 gitdir 경로 사용 */
export const locateGit = async (
  cwd: string,
  files: Pick<FileReader, 'readText'>,
): Promise<GitLocation | undefined> => {
  let dir = toPosixPath(cwd).replace(/\/+$/, '');
  while (dir !== '') {
    const head = await files.readText(`${dir}/.git/HEAD`);
    if (head !== undefined) {
      return { project: baseName(dir), root: dir, branch: branchOf(head) };
    }
    const link = /^gitdir:\s*(.+)$/m.exec(
      (await files.readText(`${dir}/.git`)) ?? '',
    );
    if (link) {
      const target = toPosixPath(link[1]!.trim());
      const gitDir = isAbsolute(target) ? target : `${dir}/${target}`;
      const main = /^(.*)\/\.git\/worktrees\/[^/]+$/.exec(gitDir);
      const root = main ? main[1]! : dir;
      return {
        project: baseName(root),
        root,
        branch: branchOf(await files.readText(`${gitDir}/HEAD`)),
      };
    }
    const slash = dir.lastIndexOf('/');
    dir = slash <= 0 ? '' : dir.slice(0, slash);
  }
  return undefined;
};
