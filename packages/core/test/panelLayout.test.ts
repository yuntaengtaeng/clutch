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
    expect(panelOrder(['deck', 'old', 'projects', 'deck'])).toEqual([
      'deck',
      'projects',
      'gear',
      'sessions',
      'servers',
      'mcp',
      'environment',
    ]);
  });
});

describe('hiddenSections', () => {
  it('아는 섹션만', () => {
    expect(hiddenSections(['mcp', 'x', 'mcp'])).toEqual(['mcp']);
    expect(hiddenSections('mcp')).toEqual([]);
  });
});
