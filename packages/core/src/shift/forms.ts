/** 시프트 도구 3개의 입력 양식, 주석은 화면의 표시 위치만 기록 */

import { isRecord } from '../isRecord';

export interface ShiftPlan {
  /** 탭 제목 */
  title: string;
  /** "목표" 칸 */
  goal?: string;
  /** "완료 기준" 칸, 번호 목록 */
  criteria?: string[];
  /** "결정 사항" 표 */
  decisions?: { question: string; decision: string; basis?: string }[];
  /** "체크리스트", 처음엔 접힌 상태 */
  checklist?: { text: string; files?: string[] }[];
  /** 본문, 마크다운으로 그림 */
  markdown?: string;
}

export interface ShiftFinding {
  id: string;
  title: string;
  /** 제목 옆 칩, 받은 글자 그대로 */
  labels?: string[];
  detail?: string;
  file?: string;
  line?: number;
  /** 코드 상자 */
  snippet?: { line: number; text: string; highlight?: boolean }[];
  /** 지적 아래 이름 붙은 칸 */
  path?: string;
  guard?: string;
  group?: string;
  state?: 'open' | 'new' | 'resolved';
  history?: string[];
  /** 이름: 값 줄로 그림 */
  extra?: Record<string, string>;
}

export interface ShiftReview {
  title: string;
  /** 머리의 차수 칩 */
  round?: number;
  /** 머리의 "리뷰한 곳" */
  reviewer?: string;
  findings: ShiftFinding[];
}

export interface ShiftReport {
  title: string;
  stats?: {
    commits?: number;
    files?: number;
    added?: number;
    removed?: number;
    tests?: number;
  };
  built?: { title: string; detail?: string }[];
  flow?: {
    columns: string[];
    nodes: {
      id: string;
      column: number;
      change?: 'new' | 'changed' | 'same';
      pins?: string[];
    }[];
    edges: [string, string][];
  };
  planVsActual?: {
    plan: string;
    actual: string;
    status: 'same' | 'different' | 'unknown';
  }[];
  checks?: { id: string; title: string; detail?: string }[];
  tests?: { name: string; file?: string; cases: string[] }[];
  todos?: { where: string; text: string }[];
  /** "프로젝트 리포트 열기" 링크 */
  reportPath?: string;
}

const hasTitle = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) && typeof value.title === 'string';

/** 필수 칸(제목, 리뷰는 지적 목록)만 확인, 나머지 칸은 받은 그대로 */
export const isShiftPlan = (value: unknown): value is ShiftPlan =>
  hasTitle(value);

export const isShiftReview = (value: unknown): value is ShiftReview =>
  hasTitle(value) &&
  Array.isArray(value.findings) &&
  value.findings.every(
    (item) =>
      isRecord(item) &&
      typeof item.id === 'string' &&
      typeof item.title === 'string',
  );

export const isShiftReport = (value: unknown): value is ShiftReport =>
  hasTitle(value);
