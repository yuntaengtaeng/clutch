import type { SessionRecord } from '../sessions/session';
import type { Subscription } from './TerminalGateway';

/** hook 스크립트가 남긴 세션 상태 기록 */
export interface SessionSource {
  list: () => Promise<SessionRecord[]>;
  onChange: (listener: () => void) => Subscription;
}
