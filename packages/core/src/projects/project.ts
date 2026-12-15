import { isRecord } from '../isRecord';
import { normalizePath } from '../paths';
import { stringList } from '../stringList';

export interface Project {
  id: string;
  name: string;
  path: string;
  category: string;
}

export const ALL_CATEGORY = '전체';

const isProject = (value: unknown): value is Project =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.path === 'string' &&
  typeof value.category === 'string';

export const parseProjects = (raw: unknown): Project[] =>
  Array.isArray(raw) ? raw.filter(isProject) : [];

export const parseCategories = (raw: unknown): string[] => stringList(raw);

export const filterByCategory = <T extends { category: string }>(
  projects: readonly T[],
  category: string,
): T[] =>
  category === ALL_CATEGORY
    ? [...projects]
    : projects.filter((project) => project.category === category);

export const hasPath = (projects: readonly Project[], path: string): boolean =>
  projects.some((project) => project.path === path);

/** 등록한 프로젝트 폴더와 같은 경로인지, 구분자와 대소문자 무시 */
export const isRegistered = (
  projects: readonly Project[],
  root: string,
): boolean =>
  projects.some(
    (project) => normalizePath(project.path) === normalizePath(root),
  );

export const addProject = (
  projects: readonly Project[],
  project: Project,
): Project[] => [...projects, project];

export const updateProject = (
  projects: readonly Project[],
  id: string,
  patch: Partial<Omit<Project, 'id'>>,
): Project[] =>
  projects.map((project) =>
    project.id === id ? { ...project, ...patch } : project,
  );

export const removeProject = (
  projects: readonly Project[],
  id: string,
): Project[] => projects.filter((project) => project.id !== id);
