import { describe, expect, it } from 'vitest';

import {
  ALL_CATEGORY,
  addProject,
  filterByCategory,
  hasPath,
  isRegistered,
  parseProjects,
  removeProject,
  updateProject,
  type Project,
} from '../src/projects/project';

const app: Project = {
  id: '1',
  name: 'rn-mobile',
  path: '/work/rn',
  category: '앱',
};
const web: Project = {
  id: '2',
  name: 'site',
  path: '/work/site',
  category: '웹',
};

describe('parseProjects', () => {
  it('형식이 맞는 항목만 남김', () => {
    expect(parseProjects([app, { id: 3 }, null, 'x'])).toEqual([app]);
  });

  it('배열이 아니면 빈 목록', () => {
    expect(parseProjects(undefined)).toEqual([]);
  });
});

describe('filterByCategory', () => {
  it('카테고리가 같은 프로젝트만', () => {
    expect(filterByCategory([app, web], '웹')).toEqual([web]);
  });

  it('전체는 모두', () => {
    expect(filterByCategory([app, web], ALL_CATEGORY)).toEqual([app, web]);
  });
});

describe('isRegistered', () => {
  it('Windows 경로와 / 경로를 같은 폴더로', () => {
    const win = { ...app, path: 'c:\\Users\\me\\clutch' };
    expect(isRegistered([win], 'C:/Users/me/clutch')).toBe(true);
  });

  it('등록하지 않은 폴더는 아님', () => {
    expect(isRegistered([app, web], '/work/other')).toBe(false);
  });
});

describe('목록 변경', () => {
  it('추가, 수정, 제거', () => {
    const added = addProject([app], web);
    expect(hasPath(added, '/work/site')).toBe(true);
    expect(updateProject(added, '2', { name: 'web' })[1]?.name).toBe('web');
    expect(removeProject(added, '1')).toEqual([web]);
  });
});
