import { isRecord } from '../isRecord';
import type { ChatEntry } from '../ports/GearStore';
import type { DecisionRecord } from '../reverse/decisions';

/** 기어에게 말할 때 함께 보내는 에디터 위치 */
export interface GearLocation {
  /** 작업 영역 기준 경로 */
  file: string;
  symbol?: string;
  /** 1부터 */
  line: number;
}

/** knowledge: 코드에 대한 사실(결정 기록), memory: 기어가 사용자를 대하는 방식 */
export interface GearProposal {
  kind: 'knowledge' | 'memory';
  /** 짧은 명사구, 예: 재시도 간격 */
  title: string;
  /** 결정과 이유 한 줄 */
  text: string;
}

export interface ChatReply {
  reply: string;
  proposal?: GearProposal;
}

/** claude -p --json-schema로 받는 기어 대화 답의 모양 */
export const CHAT_REPLY_SCHEMA = JSON.stringify({
  type: 'object',
  properties: {
    reply: { type: 'string' },
    proposal: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['knowledge', 'memory'] },
        title: { type: 'string' },
        text: { type: 'string' },
      },
      required: ['kind', 'title', 'text'],
      additionalProperties: false,
    },
  },
  required: ['reply'],
  additionalProperties: false,
});

const isProposal = (value: unknown): value is GearProposal =>
  isRecord(value) &&
  (value.kind === 'knowledge' || value.kind === 'memory') &&
  typeof value.title === 'string' &&
  value.title.trim() !== '' &&
  typeof value.text === 'string' &&
  value.text.trim() !== '';

/** 구조화된 답 해석, 모양이 다르면 undefined, 위치 없는 지식 제안은 제외 */
export const parseChatReply = (
  value: unknown,
  hasLocation: boolean,
): ChatReply | undefined => {
  if (!isRecord(value) || typeof value.reply !== 'string') return undefined;
  const proposal =
    isProposal(value.proposal) &&
    (value.proposal.kind === 'memory' || hasLocation)
      ? {
          kind: value.proposal.kind,
          title: value.proposal.title.trim(),
          text: value.proposal.text.trim(),
        }
      : undefined;
  return {
    reply: value.reply.trim(),
    ...(proposal !== undefined && { proposal }),
  };
};

export const fileNameOf = (file: string): string =>
  file.split(/[\\/]/).at(-1) ?? file;

/** 첨부 칩 글자, 예: payment.ts › retryPay, 심볼이 없으면 payment.ts 12행 */
export const locationLabel = (location: GearLocation): string =>
  location.symbol === undefined
    ? `${fileNameOf(location.file)} ${location.line}행`
    : `${fileNameOf(location.file)} › ${location.symbol}`;

/** 보낸 말풍선 아래 첨부 표시, 심볼이 없으면 파일 이름 */
export const locationName = (location: GearLocation): string =>
  location.symbol ?? fileNameOf(location.file);

/** 커서 줄(1부터) 앞뒤 radius줄, 줄 번호와 커서 줄 표시(>) 포함 */
export const codeAround = (text: string, line: number, radius = 6): string => {
  const lines = text.split(/\r?\n/);
  const start = Math.max(1, line - radius);
  const end = Math.min(lines.length, line + radius);
  return lines
    .slice(start - 1, end)
    .map((code, index) => {
      const at = start + index;
      return `${at}${at === line ? '>' : ' '} ${code}`;
    })
    .join('\n');
};

export type ProposalState = 'pending' | 'saved' | 'declined';

/** 제안 말(at)의 상태, 그 제안에 답한 말이 없으면 pending */
export const proposalState = (
  chat: readonly ChatEntry[],
  at: number,
): ProposalState => {
  const settles = chat.find((entry) => entry.settles?.at === at)?.settles;
  if (settles === undefined) return 'pending';
  return settles.accepted ? 'saved' : 'declined';
};

/** 제안을 받거나 거절한 뒤 기어의 정해진 말, 모델 호출 대신 사용 */
export const settledLine = (
  proposal: GearProposal,
  location: GearLocation | undefined,
  accepted: boolean,
): string => {
  if (!accepted) return '알겠어요. 고쳐서 다시 말해 주시면 다시 정리할게요';
  if (proposal.kind === 'memory') return '앞으로 그렇게 할게요';
  const name = location === undefined ? '이 코드' : locationName(location);
  return `${name} 쪽을 건드리는 계획이 오면 이 기록과 견줘 볼게요`;
};

/** 기어에게 부탁해 남긴 결정 기록의 출처 */
export const MY_RECORD_SOURCE = '내 기록';

/** 받은 지식 제안을 결정 기록으로 */
export const decisionFromProposal = (
  proposal: GearProposal,
  location: GearLocation,
  meta: { at: string; author: string; repo: string },
): DecisionRecord => ({
  ...meta,
  files: [location.file],
  ...(location.symbol !== undefined && { symbols: [location.symbol] }),
  question: proposal.title,
  decision: proposal.text,
  source: MY_RECORD_SOURCE,
});

/** 지식 탭의 출처 배지 */
export const decisionOrigin = (
  record: DecisionRecord,
): '내 기록' | '계획 결정' | '가져온 기록' => {
  if (record.imported === true) return '가져온 기록';
  return record.source === MY_RECORD_SOURCE ? '내 기록' : '계획 결정';
};
