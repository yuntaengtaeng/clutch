import { describe, expect, it } from 'vitest';

import {
  hiddenSections,
  PANEL_SECTIONS,
  panelOrder,
} from '../src/panel/panelLayout';

describe('panelOrder', () => {
  it('저장 값이 없으면 기본 순서', () => {
    expect(panelOrder(undefined)).toEqual([...PANEL_SECTIONS]);
  });

  it('저장 순서를 따르고 모르는 값과 중복은 빼고 빠진 섹션은 뒤에', () => {
    expect(panelOrder(['servers', 'old', 'servers'])).toEqual([
      'servers',
      'sessions',
      'connections',
    ]);
  });

  it('옛 MCP, 환경 자리는 연결로', () => {
    expect(panelOrder(['mcp', 'servers', 'environment'])).toEqual([
      'connections',
      'servers',
      'sessions',
    ]);
  });
});

describe('hiddenSections', () => {
  it('아는 섹션만', () => {
    expect(hiddenSections(['servers', 'x', 'servers'])).toEqual(['servers']);
    expect(hiddenSections('servers')).toEqual([]);
    expect(hiddenSections(['mcp', 'environment', 'toString'])).toEqual([
      'connections',
    ]);
  });
});
