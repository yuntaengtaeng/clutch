import type { ChatEvent } from '../gear/chatEvents';
import type { GearLocation, GearProposal } from '../gear/chatReply';
import type { ChatTurn } from '../gear/prompts';
import type { GearRecord } from '../gear/records';
import type { GearJob, GearModel, GearReply } from '../gear/runner';
import type { UsageEntry } from '../gear/usage';
import type { DecisionRecord } from '../reverse/decisions';

export interface ChatEntry extends ChatTurn {
  /** ms */
  at: number;
  /** 사용자 말에 첨부한 위치, 기어의 지식 제안이면 그 제안의 위치 */
  location?: GearLocation;
  /** 기어가 기록이나 기억을 제안한 말 */
  proposal?: GearProposal;
  /** 제안에 답한 뒤의 기어 말이면 그 제안 말의 at */
  settles?: { at: number; accepted: boolean };
  /** 활동 줄(role event)의 사건 */
  event?: ChatEvent;
}

/** 기어가 판마다 남기는 것: 관련 결정과 견준 의견 (shift/<세션>/gear.vN.json) */
export interface PlanNote {
  version: number;
  related: DecisionRecord[];
  opinion?: { text: string; model: GearModel; at: number };
}

/** globalStorage/gear 폴더 */
export interface GearStore {
  chat: {
    list: () => Promise<ChatEntry[]>;
    append: (entry: ChatEntry) => Promise<void>;
  };
  records: {
    list: () => Promise<GearRecord[]>;
    replace: (records: GearRecord[]) => Promise<void>;
  };
  /** 한 줄에 하나, 사람이 직접 고치는 파일 사용 */
  memory: {
    read: () => Promise<string[]>;
    write: (lines: string[]) => Promise<void>;
  };
  usage: {
    list: () => Promise<UsageEntry[]>;
    append: (entry: UsageEntry) => Promise<void>;
  };
  /** 세션별로 마지막으로 살펴본 판과 승인 뒤 다시 꺼내지 않을 결정 */
  checks: {
    read: () => Promise<Record<string, PlanCheck>>;
    write: (checks: Record<string, PlanCheck>) => Promise<void>;
  };
  /** 마지막 하트비트 칸, 여러 창이 같은 칸을 두 번 돌리지 않게 사용 */
  heartbeat: {
    read: () => Promise<string | undefined>;
    write: (slot: string) => Promise<void>;
  };
}

export interface PlanCheck {
  version: number;
  /** 승인된 판에서 이미 본 결정 (decisionKey) */
  settled: string[];
}

export interface GearRunRequest {
  job: GearJob;
  model: GearModel;
  prompt: string;
  /** 있으면 내 MCP 서버와 커넥터를 불러 이 allow와 deny로 제한, 없으면 MCP 없이 */
  permissions?: { allow: string[]; deny: string[] };
  /** 있으면 이 JSON Schema 모양의 답을 GearReply.structured로 */
  jsonSchema?: string;
}

/** 내 claude 인증 그대로, 격리한 claude -p 한 번 */
export interface GearRunner {
  run: (request: GearRunRequest) => Promise<GearReply>;
}
