/** 기어 얼굴 12가지 */
export type GearMood =
  | 'idle'
  | 'hello'
  | 'looking'
  | 'thinking'
  | 'digging'
  | 'searching'
  | 'pleased'
  | 'conflict'
  | 'puzzled'
  | 'sweating'
  | 'dispatching'
  | 'sleeping';

export const MOOD_LABELS: Record<GearMood, string> = {
  idle: '멍',
  hello: '안녕',
  looking: '두리번',
  thinking: '끙',
  digging: '삽질',
  searching: '끄적',
  pleased: '헤헤',
  conflict: '헉',
  puzzled: '갸웃',
  sweating: '진땀',
  dispatching: '슝',
  sleeping: '쿨쿨',
};

/** 일하는 중이면 그 일의 얼굴 */
export type GearActivity =
  'chat' | 'compare' | 'reverse' | 'records' | 'heartbeat' | 'dispatch';

const ACTIVITY_MOODS: Record<GearActivity, GearMood> = {
  chat: 'thinking',
  compare: 'thinking',
  reverse: 'digging',
  records: 'searching',
  heartbeat: 'looking',
  dispatch: 'dispatching',
};

export interface MoodInput {
  activity?: GearActivity;
  openConflicts: number;
  /** 열린 따라잡기, 하트비트, worktree 알림 */
  openNotices: number;
  /** 막 창으로 돌아와 따라잡기를 보여 주는 중 */
  justReturned: boolean;
  lastFailed: boolean;
  lastNoRecord: boolean;
  activeSessions: number;
}

/** 할 일, 충돌, 실패 순으로 우선 */
export const moodOf = (input: MoodInput): GearMood => {
  if (input.activity !== undefined) return ACTIVITY_MOODS[input.activity];
  if (input.openConflicts > 0) return 'conflict';
  if (input.lastFailed) return 'sweating';
  if (input.justReturned) return 'hello';
  if (input.lastNoRecord) return 'puzzled';
  if (input.openNotices > 0) return 'pleased';
  return input.activeSessions === 0 ? 'sleeping' : 'idle';
};
