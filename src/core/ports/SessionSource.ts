import type { SessionRecord } from '../sessions/session';
import type { Subscription } from './TerminalGateway';

/** hook 스크립트가 남긴 세션 상태 기록 */
export interface SessionSource {
  /** 읽기만 함, 오래된 기록 정리는 pruneStale */
  list: () => Promise<SessionRecord[]>;
  /** SessionEnd 없이 끝난 세션의 오래된 기록 삭제 */
  pruneStale: () => Promise<void>;
  onChange: (listener: () => void) => Subscription;
}
