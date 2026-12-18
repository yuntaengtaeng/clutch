import {
  planApprovedEvents,
  repeatsLastEvent,
  type ChatEventLine,
} from '@clutch/core/gear/chatEvents';
import type { GearLocation } from '@clutch/core/gear/chatReply';
import { mergeRecords, type GearRecord } from '@clutch/core/gear/records';
import type { GearActivity } from '@clutch/core/gear/mood';
import type { GearJob, GearReply } from '@clutch/core/gear/runner';
import type { UsageEntry } from '@clutch/core/gear/usage';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type {
  ChatEntry,
  GearRunner,
  GearRunRequest,
  GearStore,
} from '@clutch/core/ports/GearStore';
import type {
  DecisionStore,
  ReverseCache,
} from '@clutch/core/ports/ReverseSource';
import type { DecisionRecord } from '@clutch/core/reverse/decisions';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import type { SessionView } from '@clutch/core/sessions/session';

import { readPanelSettings } from '../panel/sections/settings';

/** 기어가 보는 이 창의 세션 */
export type GearSession = Pick<
  SessionView,
  'sessionId' | 'title' | 'status' | 'reason'
>;

export interface GearDeps {
  store: GearStore;
  runner: GearRunner;
  settings: SettingsStore;
  decisions: DecisionStore;
  /** 리버스 근거 키마다 기어 요약 답, 기록 없음 답 포함 */
  reverseSummaries: ReverseCache<string>;
  shift: ShiftSource;
  files: Pick<FileReader, 'readText'>;
  sessions: () => readonly GearSession[];
  /** 내 MCP 서버와 커넥터 이름(커넥터는 claude.ai 붙인 이름), 고르지 않은 곳 차단에 사용, 목록을 못 얻으면 undefined */
  mcpServers: () => Promise<string[] | undefined>;
  /** 작업 영역 기준 경로의 절대 경로, 열린 폴더에 없으면 undefined */
  resolveFile: (file: string) => Promise<string | undefined>;
  onChange: () => void;
  /** 결정 기록을 더한 뒤, CodeLens 다시 그리기 */
  onDecisionsChange: () => void;
}

/** 기어 일들이 나눠 쓰는 값 */
export interface GearData {
  /** 실행 중인 일 목록, 같은 일 중복 가능 */
  running: GearActivity[];
  records: GearRecord[];
  chat: ChatEntry[];
  memory: string[];
  /** 지식 탭의 결정 기록 */
  decisions: DecisionRecord[];
  /** 마지막으로 입력이 바뀐 에디터의 위치 */
  location?: GearLocation;
  /** 오늘 쓴 토큰 기록 */
  usage: UsageEntry[];
  lastFailedAt: number;
  lastNoRecordAt: number;
  returnedAt: number;
}

/** 기어 일들이 함께 쓰는 저장소, 기록 저장과 모델 실행 포함 */
export const createGearState = (deps: GearDeps) => {
  const data: GearData = {
    running: [],
    records: [],
    chat: [],
    memory: [],
    decisions: [],
    usage: [],
    lastFailedAt: 0,
    lastNoRecordAt: 0,
    returnedAt: 0,
  };

  const settings = () => readPanelSettings(deps.settings);
  const activity = (): GearActivity | undefined => data.running.at(-1);
  /** 처음 읽기 완료 여부, 처음 읽은 결정 기록은 사건에서 제외 */
  let decisionsRead = false;

  const load = async (): Promise<void> => {
    let entries: UsageEntry[];
    [data.records, data.chat, data.memory, data.decisions, entries] =
      await Promise.all([
        deps.store.records.list(),
        deps.store.chat.list(),
        deps.store.memory.read(),
        deps.decisions.list(),
        deps.store.usage.list(),
      ]);
    const today = new Date().toDateString();
    data.usage = entries.filter(
      (entry) => new Date(entry.at).toDateString() === today,
    );
    decisionsRead = true;
    deps.onChange();
  };

  const addChat = async (entry: ChatEntry): Promise<void> => {
    data.chat = [...data.chat, entry];
    await deps.store.chat.append(entry);
    deps.onChange();
  };

  /**
   * 대화에 활동 줄 하나, 기어가 꺼져 있거나 직전 활동과 같은 사건이면 생략
   * shared는 여러 창이 함께 보는 사건, 파일을 다시 읽어 같은 사건이 있으면 생략
   */
  const addEvent = async (
    line: ChatEventLine,
    shared = false,
  ): Promise<boolean> => {
    if (!settings().gearEnabled) return false;
    if (shared) {
      data.chat = await deps.store.chat.list();
      if (data.chat.some((entry) => entry.event?.key === line.event.key)) {
        deps.onChange();
        return false;
      }
    }
    if (repeatsLastEvent(data.chat, line.event.key)) return false;
    await addChat({ at: Date.now(), role: 'event', ...line });
    return true;
  };

  /** 리버스 가져오기나 승인된 계획처럼 다른 곳에서 결정 기록이 바뀐 경우 */
  const loadDecisions = async (): Promise<void> => {
    const next = await deps.decisions.list();
    const before = data.decisions;
    data.decisions = next;
    deps.onChange();
    if (!decisionsRead) return;
    for (const line of planApprovedEvents(before, next)) {
      await addEvent(line, true);
    }
  };

  /** 다른 창이 그 사이 쓴 기록과 병합해 저장 */
  const saveRecords = async (next: GearRecord[]): Promise<void> => {
    data.records = mergeRecords(
      next,
      await deps.store.records.list(),
      Date.now(),
    );
    await deps.store.records.replace(data.records);
    deps.onChange();
  };

  /** 모델을 쓰는 일 하나, 실패는 진땀 얼굴로 */
  const runReply = async (
    job: GearJob,
    prompt: string,
    options: Pick<GearRunRequest, 'permissions' | 'jsonSchema'> = {},
  ): Promise<GearReply> => {
    data.running.push(job);
    deps.onChange();
    const model = settings().gearModels[job];
    try {
      const reply = await deps.runner.run({ job, model, prompt, ...options });
      const entry: UsageEntry = {
        at: Date.now(),
        job,
        model,
        inputTokens: reply.usage.inputTokens,
        outputTokens: reply.usage.outputTokens,
      };
      data.usage = [...data.usage, entry];
      await deps.store.usage.append(entry);
      if (reply.isError) throw new Error(reply.text || '기어 실행 실패');
      return reply;
    } catch (error) {
      data.lastFailedAt = Date.now();
      throw error;
    } finally {
      data.running.splice(data.running.indexOf(job), 1);
      deps.onChange();
    }
  };

  const run = async (
    job: GearJob,
    prompt: string,
    tools: Pick<GearRunRequest, 'permissions'> = {},
  ): Promise<string> => (await runReply(job, prompt, tools)).text;

  return {
    deps,
    data,
    settings,
    activity,
    load,
    loadDecisions,
    addChat,
    addEvent,
    saveRecords,
    run,
    runReply,
  };
};

export type GearState = ReturnType<typeof createGearState>;
