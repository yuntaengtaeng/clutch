import type { DecisionRecord } from '../reverse/decisions';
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
  QUIET_LINE.test(text.trim().split('\n')[0]!.trim());

/** 기어 런너 지시문, 모든 일에 공통 */
export const GEAR_RULES = `너는 Clutch의 기어다. VS Code 패널 옆에서 사용자의 지난 일을 기억하고 챙기는 조력자다.
- 사용자에게만 말한다. 작업 중인 claude 세션에 대신 보내지 않는다.
- 읽기만 한다. 파일을 고치거나 명령을 실행하지 않는다.
- 주어진 기록에 근거가 없으면 짐작하지 말고 "${NO_RECORD_REPLY}"이라고 말한다.
- 짧게, 한국어 존댓말로 답한다.`;

export interface ChatTurn {
  role: 'user' | 'gear';
  text: string;
}

const section = (title: string, body: string): string =>
  body.trim() === '' ? '' : `## ${title}\n${body.trim()}\n\n`;

/** 대화, 기억과 열린 알림도 함께 사용 */
export const chatPrompt = (input: {
  memory: string;
  notices: string[];
  history: ChatTurn[];
  message: string;
}): string =>
  section('기억', input.memory) +
  section('열린 알림', input.notices.map((line) => `- ${line}`).join('\n')) +
  section(
    '지난 대화',
    input.history
      .map(
        (turn) => `${turn.role === 'user' ? '사용자' : '기어'}: ${turn.text}`,
      )
      .join('\n'),
  ) +
  `## 사용자\n${input.message}`;

const decisionLine = (record: DecisionRecord): string =>
  `- ${record.question}: ${record.decision} (${record.source}, ${record.at.slice(0, 10)}${
    record.imported === true ? `, ${record.author}` : ''
  })`;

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
