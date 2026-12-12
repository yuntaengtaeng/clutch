import { describe, expect, it } from 'vitest';

import type {
  ShiftFinding,
  ShiftPlan,
  ShiftReport,
  ShiftReview,
} from '@clutch/core/shift/forms';
import { SHIFT_TOOLS } from '../src/mcp/shiftTools';

/** Required 타입의 객체라 양식 타입에 칸이 늘거나 줄면 컴파일 오류 */
const plan: Required<ShiftPlan> = {
  title: '',
  goal: '',
  criteria: [],
  decisions: [],
  checklist: [],
  markdown: '',
};
const review: Required<ShiftReview> = {
  title: '',
  round: 1,
  reviewer: '',
  findings: [],
};
const finding: Required<ShiftFinding> = {
  id: '',
  title: '',
  labels: [],
  detail: '',
  file: '',
  line: 1,
  snippet: [],
  path: '',
  guard: '',
  group: '',
  state: 'open',
  history: [],
  extra: {},
};
const report: Required<ShiftReport> = {
  title: '',
  stats: {},
  built: [],
  flow: { columns: [], nodes: [], edges: [] },
  planVsActual: [],
  checks: [],
  tests: [],
  todos: [],
  reportPath: '',
};

const keys = (value: object): string[] => Object.keys(value).sort();
const [planTool, reviewTool, reportTool] = SHIFT_TOOLS;

describe('SHIFT_TOOLS', () => {
  it('도구 스키마의 칸은 core 양식 타입의 칸과 같음', () => {
    expect(keys(planTool.inputSchema.properties)).toEqual(keys(plan));
    expect(keys(reviewTool.inputSchema.properties)).toEqual(keys(review));
    expect(
      keys(reviewTool.inputSchema.properties.findings.items.properties),
    ).toEqual(keys(finding));
    expect(keys(reportTool.inputSchema.properties)).toEqual(keys(report));
  });
});
