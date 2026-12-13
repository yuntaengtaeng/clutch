import type { DecisionRecord } from '../reverse/decisions';
import type { GearLocation } from './chatReply';
import type { ShiftPlan } from '../shift/forms';

/** 찾을 것이 없을 때의 답 */
export const QUIET_REPLY = '없음';
/** 근거가 없을 때의 답 */
export const NO_RECORD_REPLY = '기록 없음';

const QUIET_LINE = new RegExp(
  `^["']?(${QUIET_REPLY}|${NO_RECORD_REPLY})["']?\\.?$`,
);

/** 조용히 넘어갈 답인지 여부, 첫 줄만 사용 (뒤에 찾아본 곳 설명이 붙는 경우) */
export const isQuietReply = (text: string): boolean =>
  QUIET_LINE.test(text.trim().split('\n')[0]!.replace(/[*_]/g, '').trim());

/** 기어 런너 지시문, 모든 일에 공통 */
export const GEAR_RULES = `너는 Clutch의 기어다. VS Code 패널 옆에서 사용자의 지난 일을 기억하고 챙기는 조력자다.
- 사용자에게만 말한다. 작업 중인 claude 세션에 대신 보내지 않는다.
- 읽기만 한다. 파일을 고치거나 명령을 실행하지 않는다.
- 주어진 기록에 근거가 없으면 짐작하지 말고 "${NO_RECORD_REPLY}"이라고 말한다.
- 짧게, 한국어 존댓말로 답한다.`;

/** event: 리버스, 맡긴 일처럼 대화 사이에 남는 Clutch 사건 */
export interface ChatTurn {
  role: 'user' | 'gear' | 'event';
  text: string;
}

const TURN_PREFIX: Record<ChatTurn['role'], string> = {
  user: '사용자: ',
  gear: '기어: ',
  event: '[활동] ',
};

/** 지난 대화 한 줄 */
const turnLine = (turn: ChatTurn): string =>
  `${TURN_PREFIX[turn.role]}${turn.text}`;

const section = (title: string, body: string): string =>
  body.trim() === '' ? '' : `## ${title}\n${body.trim()}\n\n`;

const decisionLine = (record: DecisionRecord): string =>
  `- ${record.question}: ${record.decision} (${record.source}, ${record.at.slice(0, 10)}${
    record.imported === true ? `, ${record.author}` : ''
  })`;

/** 대화 답의 reply와 proposal 채우는 법 */
const CHAT_RULES = `답은 reply에 쓴다. proposal은 사용자가 남겨 달라, 잊지 말라, 기억해 달라는 뜻일 때만 채우고, 묻기만 하면 비운다.
- knowledge: 코드에 대한 사실(이 코드가 왜 이런가, 설계 의도, 감안한 위험). 첨부 위치가 있을 때만 채운다. 첨부 위치의 코드에 대한 말이면 그 코드가 기어 자신의 규칙이어도 knowledge다. 첨부 위치가 없으면 proposal 없이 "그 코드 줄에 커서를 두고 다시 말해 주세요"라고 답한다.
- memory: 앞으로 기어가 사용자에게 답하고 일하는 방식에 대한 선호만(예: 커밋 메시지는 한국어로).
- title은 짧은 명사구(예: 재시도 간격), text는 결정과 이유 한 줄(예: 1500ms, 서버가 초당 한 번만 받음). 사용자가 말한 것만 정리하고 덧붙이지 않는다.
- proposal은 사용자가 카드에서 확인해야 저장되므로 reply에 저장했다고 쓰지 않는다(예: 이렇게 정리했어요).
- 첨부 위치에 대한 말이면 그 이름(심볼, 없으면 파일 이름)을 불러 답한다.`;

/** 사용자가 대화에 첨부한 에디터 위치와 그 주변 */
export interface ChatAttachment {
  location: GearLocation;
  /** 커서 주변 코드, 파일을 못 읽으면 undefined */
  code?: string;
  /** 그 파일이나 심볼에 걸린 결정 */
  decisions: DecisionRecord[];
}

const attachmentSection = (attachment: ChatAttachment): string =>
  section(
    '첨부 위치',
    [
      `파일: ${attachment.location.file}`,
      attachment.location.symbol !== undefined &&
        `심볼: ${attachment.location.symbol}`,
      `줄: ${attachment.location.line}`,
    ]
      .filter(Boolean)
      .join('\n'),
  ) +
  section('커서 주변 코드 (> 커서 줄)', attachment.code ?? '') +
  section(
    '이 위치에 걸린 결정',
    attachment.decisions.map(decisionLine).join('\n'),
  );

/** 대화, 기억과 열린 알림, 첨부 위치도 함께 사용 */
export const chatPrompt = (input: {
  memory: string;
  notices: string[];
  history: ChatTurn[];
  message: string;
  attachment?: ChatAttachment;
}): string =>
  `${CHAT_RULES}\n\n` +
  section('기억', input.memory) +
  section('열린 알림', input.notices.map((line) => `- ${line}`).join('\n')) +
  section('지난 대화', input.history.map(turnLine).join('\n')) +
  (input.attachment === undefined ? '' : attachmentSection(input.attachment)) +
  `## 사용자\n${input.message}`;

/** 새 계획과 관련 결정을 견줘 의견 한 단락, 판정이 아니라 의견 */
export const comparePrompt = (input: {
  title: string;
  planText: string;
  decisions: DecisionRecord[];
}): string =>
  `새 계획이 지난 결정과 부딪힐 수 있는지 의견을 한 단락으로 말해 줘. 부딪히면 어느 문장이 어떤 결정과 왜 부딪히는지, 아니면 "${QUIET_REPLY}"이라고만. 판정이 아니라 의견이다.

` +
  section(`새 계획: ${input.title}`, input.planText) +
  section('지난 결정', input.decisions.map(decisionLine).join('\n'));

/** 리버스가 찾은 근거를 한 줄로, 근거 밖의 이유는 제외 */
export const reverseSummaryPrompt = (evidence: string): string =>
  `아래는 코드 한 줄에 대해 git blame, PR, 이슈, 결정 기록에서 찾은 근거다. 이 줄이 왜 이렇게 됐는지 근거만으로 한 줄(60자 안)로 요약해 줘. 근거가 부족하면 "${NO_RECORD_REPLY}"이라고만.

${evidence}`;

export const planSummaryText = (plan: ShiftPlan): string =>
  [plan.goal, ...(plan.criteria ?? []), plan.markdown]
    .filter((part) => part !== undefined)
    .join('\n');
