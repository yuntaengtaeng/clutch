import type { ShiftReport, ShiftReview } from '../shift/forms';
import type { PlanVersion } from '../shift/planVersions';
import type { PlanNote } from './GearStore';
import type { Subscription } from './TerminalGateway';

/** 한 세션의 시프트 폴더 내용 */
export interface ShiftSnapshot {
  /** 세션이 일한 폴더, 세션이 끝나도 남는 기록 */
  cwd?: string;
  plans: PlanVersion[];
  reviews: (ShiftReview & { round: number })[];
  report?: ShiftReport;
  notes: PlanNote[];
}

export interface ShiftSource {
  load: (sessionId: string) => Promise<ShiftSnapshot>;
  /** 올라온 계획, 리뷰, 리포트가 하나라도 있는지 여부 */
  has: (sessionId: string) => Promise<boolean>;
  onChange: (listener: () => void) => Subscription;
  /** 시프트 폴더가 있는 세션 */
  sessions: () => Promise<string[]>;
  saveNote: (sessionId: string, note: PlanNote) => Promise<void>;
}
