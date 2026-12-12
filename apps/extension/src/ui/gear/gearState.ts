import { mergeRecords, type GearRecord } from '@clutch/core/gear/records';
import type { GearActivity } from '@clutch/core/gear/mood';
import type { GearJob } from '@clutch/core/gear/runner';
import type { UsageEntry } from '@clutch/core/gear/usage';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type {
  ChatEntry,
  GearRunner,
  GearRunRequest,
  GearStore,
} from '@clutch/core/ports/GearStore';
import type { DecisionStore } from '@clutch/core/ports/ReverseSource';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import type { ShiftSource } from '@clutch/core/ports/ShiftSource';
import type { SessionView } from '@clutch/core/sessions/session';

import { readPanelSettings } from '../panel/sections/settings';

/** 기어가 보는 이 창의 세션 */
export type GearSession = Pick<SessionView, 'sessionId' | 'title' | 'status'>;

export interface GearDeps {
  store: GearStore;
  runner: GearRunner;
  settings: SettingsStore;
  decisions: DecisionStore;
  shift: ShiftSource;
  files: Pick<FileReader, 'readText'>;
  sessions: () => readonly GearSession[];
  /** 내 MCP 서버와 커넥터 이름(커넥터는 claude.ai 붙인 이름), 고르지 않은 곳 차단에 사용, 목록을 못 얻으면 undefined */
  mcpServers: () => Promise<string[] | undefined>;
  onChange: () => void;
}

/** 기어 일들이 나눠 쓰는 값 */
export interface GearData {
  /** 실행 중인 일 목록, 같은 일 중복 가능 */
  running: GearActivity[];
  records: GearRecord[];
  chat: ChatEntry[];
  memory: string[];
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
    usage: [],
    lastFailedAt: 0,
    lastNoRecordAt: 0,
    returnedAt: 0,
  };

  const settings = () => readPanelSettings(deps.settings);
  const activity = (): GearActivity | undefined => data.running.at(-1);

  const load = async (): Promise<void> => {
    let entries: UsageEntry[];
    [data.records, data.chat, data.memory, entries] = await Promise.all([
      deps.store.records.list(),
      deps.store.chat.list(),
      deps.store.memory.read(),
      deps.store.usage.list(),
    ]);
    const today = new Date().toDateString();
    data.usage = entries.filter(
      (entry) => new Date(entry.at).toDateString() === today,
    );
    deps.onChange();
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
  const run = async (
    job: GearJob,
    prompt: string,
    tools: Pick<GearRunRequest, 'permissions'> = {},
  ): Promise<string> => {
    data.running.push(job);
    deps.onChange();
    const model = settings().gearModels[job];
    try {
      const reply = await deps.runner.run({ job, model, prompt, ...tools });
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
      return reply.text;
    } catch (error) {
      data.lastFailedAt = Date.now();
      throw error;
    } finally {
      data.running.splice(data.running.indexOf(job), 1);
      deps.onChange();
    }
  };

  return { deps, data, settings, activity, load, saveRecords, run };
};

export type GearState = ReturnType<typeof createGearState>;
