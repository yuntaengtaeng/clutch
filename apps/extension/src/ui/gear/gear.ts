import * as vscode from 'vscode';

import { gearModels } from '@clutch/core/gear/gearSettings';
import {
  dispatchPrompt,
  heartbeatHours,
  heartbeatPrompt,
  heartbeatServers,
  heartbeatSlot,
  isQuietReply,
  parseDispatch,
  stringList,
  type WorktreeEntry,
} from '@clutch/core/gear/heartbeat';
import { MOODS, moodOf, type GearActivity } from '@clutch/core/gear/mood';
import {
  chatPrompt,
  comparePrompt,
  reverseSummaryPrompt,
} from '@clutch/core/gear/prompts';
import {
  closeConflicts,
  sortRecords,
  upsertRecord,
  type GearRecord,
} from '@clutch/core/gear/records';
import { relatedToPlan } from '@clutch/core/gear/relatedDecisions';
import type { GearJob } from '@clutch/core/gear/runner';
import { todayUsage, usageText } from '@clutch/core/gear/usage';
import { locateGit } from '@clutch/core/git/gitLocation';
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
import { parseJson } from '@clutch/core/parseJson';
import { decisionKey } from '@clutch/core/reverse/decisions';
import { folderName, type SessionStatus } from '@clutch/core/sessions/session';
import { planText, planTitle } from '@clutch/core/shift/planVersions';
import type { GearCard } from '@clutch/protocol';

/** 기어가 보는 이 창의 세션 */
export interface GearSession {
  sessionId: string;
  title: string;
  status: SessionStatus;
}

export interface GearDeps {
  store: GearStore;
  runner: GearRunner;
  settings: Pick<SettingsStore, 'read'>;
  decisions: DecisionStore;
  shift: ShiftSource;
  files: Pick<FileReader, 'readText'>;
  sessions: () => GearSession[];
  /** ~/.claude.json이 있는 홈 폴더 */
  home: string;
  /** 이 창의 작업 폴더, worktree 정리 대상 */
  workspaceRoots: () => string[];
  mergedWorktrees: (root: string) => Promise<WorktreeEntry[]>;
  onChange: () => void;
}

/** 이만큼 창을 떠나 있다 돌아오면 따라잡기 */
const RETURN_AFTER_MS = 3 * 60_000;
const HELLO_MS = 60_000;
const FAIL_MS = 10 * 60_000;
const NO_RECORD_MS = 60_000;
const CHAT_CONTEXT = 10;
const CHAT_SHOWN = 50;
const HEARTBEAT_TICK_MS = 60_000;
const RECENT_MS = 7 * 24 * 60 * 60_000;

const ACTIVITY_LINES: Record<GearActivity, string> = {
  chat: '생각 중',
  compare: '지난 결정과 견주는 중',
  reverse: '리버스 파는 중',
  records: '기록 찾는 중',
  heartbeat: '소식 둘러보는 중',
  dispatch: '세션 맡기는 중',
};

const STATUS_TEXT: Record<SessionStatus, string> = {
  waiting: '입력 대기',
  working: '작업 중',
  done: '쉼',
};

/** 세션별 상태와 시프트 항목 수, 따라잡기 비교용 */
type Snapshot = Map<string, { title: string; status: string; shift: string }>;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** 지난 일을 기억하고 옆에서 챙기는 기어, 모델을 쓰는 일은 쓴 토큰을 기록 */
export const createGear = (deps: GearDeps) => {
  let activity: GearActivity | undefined;
  let records: GearRecord[] = [];
  let chat: ChatEntry[] = [];
  let memory: string[] = [];
  let usage = '';
  let lastFailedAt = 0;
  let lastNoRecordAt = 0;
  let returnedAt = 0;
  let away: { at: number; snapshot: Snapshot } | undefined;
  let checking = false;

  const enabled = (): boolean => deps.settings.read('gear.enabled') !== false;
  const models = () => gearModels(deps.settings.read('gear.model'));

  const refreshUsage = async (): Promise<void> => {
    usage = usageText(todayUsage(await deps.store.usage.list(), Date.now()));
  };

  const load = async (): Promise<void> => {
    [records, chat, memory] = await Promise.all([
      deps.store.records.list(),
      deps.store.chat.list(),
      deps.store.memory.read(),
    ]);
    await refreshUsage();
    deps.onChange();
  };

  const saveRecords = async (next: GearRecord[]): Promise<void> => {
    records = next;
    await deps.store.records.replace(next);
    deps.onChange();
  };

  /** 모델을 쓰는 일 하나, 실패는 진땀 얼굴로 */
  const run = async (
    job: GearJob,
    doing: GearActivity,
    prompt: string,
    tools: Pick<GearRunRequest, 'mcpServers' | 'allowedTools'> = {},
  ): Promise<string> => {
    activity = doing;
    deps.onChange();
    const model = models()[job];
    try {
      const reply = await deps.runner.run({ job, model, prompt, ...tools });
      await deps.store.usage.append({
        at: Date.now(),
        job,
        model,
        inputTokens: reply.usage.inputTokens,
        outputTokens: reply.usage.outputTokens,
      });
      await refreshUsage();
      if (reply.isError) throw new Error(reply.text || '기어 실행 실패');
      return reply.text;
    } catch (error) {
      lastFailedAt = Date.now();
      throw error;
    } finally {
      activity = undefined;
      deps.onChange();
    }
  };

  const addChat = async (entry: ChatEntry): Promise<void> => {
    chat = [...chat, entry];
    await deps.store.chat.append(entry);
    deps.onChange();
  };

  const send = async (text: string): Promise<void> => {
    if (!enabled() || activity !== undefined) return;
    const history = chat.slice(-CHAT_CONTEXT);
    await addChat({ at: Date.now(), role: 'user', text });
    let answer: string;
    try {
      answer = await run(
        'chat',
        'chat',
        chatPrompt({
          memory: memory.join('\n'),
          notices: records
            .filter(
              (record) => record.kind === 'notice' && record.state === 'open',
            )
            .map((record) => record.title),
          history,
          message: text,
        }),
      );
    } catch (error) {
      answer = `연결 실패: ${messageOf(error)}`;
    }
    await addChat({ at: Date.now(), role: 'gear', text: answer });
  };

  /** 관련 결정과 새 판을 견준 의견, 부딪힌다고 보면 알림 */
  const compare = async (sessionId: string, version: number): Promise<void> => {
    const snapshot = await deps.shift.load(sessionId);
    const plan = snapshot.plans.find((item) => item.version === version);
    const note = snapshot.notes.find((item) => item.version === version);
    if (plan === undefined || note === undefined || note.related.length === 0)
      return;
    const title = planTitle(plan) ?? '계획';
    const text = await run(
      'compare',
      'compare',
      comparePrompt({
        title,
        planText: planText(plan),
        decisions: note.related,
      }),
    );
    await deps.shift.saveNote(sessionId, {
      ...note,
      opinion: { text, model: models().compare, at: Date.now() },
    });
    if (/안 보여요/.test(text)) return;
    await saveRecords(
      upsertRecord(records, {
        id: `conflict:${sessionId}:${version}`,
        kind: 'notice',
        topic: 'conflict',
        at: Date.now(),
        title: `${title} 계획이 지난 결정과 부딪혀요`,
        detail: text,
        sessionId,
        version,
        state: 'open',
      }),
    );
  };

  /**
   * 시프트 폴더가 바뀔 때마다 새 판의 관련 결정을 코드로 찾아 판 옆에 기록 (토큰 0)
   * 새 판이 오거나 승인되면 그 전 충돌 알림을 닫고, 승인된 판에서 본 결정은 다음 판에서 제외
   */
  const checkPlans = async (): Promise<void> => {
    if (!enabled() || checking) return;
    checking = true;
    try {
      const [ids, checks, decisions] = await Promise.all([
        deps.shift.sessions(),
        deps.store.checks.read(),
        deps.decisions.list(),
      ]);
      let next = records;
      let checksChanged = false;
      const toCompare: [string, number][] = [];
      for (const sessionId of ids) {
        const snapshot = await deps.shift.load(sessionId);
        const latest = snapshot.plans.at(-1);
        if (latest === undefined) continue;
        next = closeConflicts(
          next,
          sessionId,
          latest.status === 'pending' ? latest.version - 1 : latest.version,
        );
        const check = checks[sessionId] ?? { version: 0, settled: [] };
        if (latest.status === 'approved') {
          const seen = (
            snapshot.notes.find((note) => note.version === latest.version)
              ?.related ?? []
          ).map(decisionKey);
          const settled = [...new Set([...check.settled, ...seen])];
          if (settled.length !== check.settled.length) {
            checks[sessionId] = { ...check, settled };
            checksChanged = true;
          }
        }
        if (latest.version <= check.version) continue;
        checks[sessionId] = { ...checks[sessionId]!, version: latest.version };
        checksChanged = true;
        if (latest.status !== 'pending' || snapshot.cwd === undefined) continue;
        const repo =
          (await locateGit(snapshot.cwd, deps.files))?.project ??
          folderName(snapshot.cwd);
        const related = relatedToPlan(decisions, {
          repo,
          title: planTitle(latest) ?? '계획',
          text: planText(latest),
          files: (latest.plan?.checklist ?? []).flatMap(
            (item) => item.files ?? [],
          ),
        }).filter((record) => !check.settled.includes(decisionKey(record)));
        await deps.shift.saveNote(sessionId, {
          version: latest.version,
          related,
        });
        if (related.length > 0) toCompare.push([sessionId, latest.version]);
      }
      if (checksChanged) await deps.store.checks.write(checks);
      if (next !== records) await saveRecords(next);
      if (deps.settings.read('gear.autoCompare') !== false) {
        for (const [sessionId, version] of toCompare) {
          await compare(sessionId, version).catch(() => undefined);
        }
      }
    } finally {
      checking = false;
    }
  };

  const snapshotNow = async (): Promise<Snapshot> => {
    const entries = await Promise.all(
      deps.sessions().map(async (session) => {
        const shift = await deps.shift.load(session.sessionId);
        const latest = shift.plans.at(-1);
        return [
          session.sessionId,
          {
            title: session.title,
            status: session.status,
            shift: [
              shift.plans.length,
              latest?.status,
              shift.reviews.length,
              shift.report === undefined ? 0 : 1,
            ].join(':'),
          },
        ] as const;
      }),
    );
    return new Map(entries);
  };

  /** 창을 떠날 때 상태를 적어 두고, 오래 떠났다 돌아오면 바뀐 것을 알림으로 (모델 없이) */
  const onWindowState = async (focused: boolean): Promise<void> => {
    if (!enabled()) return;
    if (!focused) {
      away = { at: Date.now(), snapshot: await snapshotNow() };
      return;
    }
    const left = away;
    away = undefined;
    if (left === undefined || Date.now() - left.at < RETURN_AFTER_MS) return;
    const now = await snapshotNow();
    const lines = [...now].flatMap(([sessionId, item]) => {
      const before = left.snapshot.get(sessionId);
      const changes: string[] = [];
      if (before?.status !== item.status)
        changes.push(
          `${item.title}: ${STATUS_TEXT[item.status as SessionStatus]}`,
        );
      if (before !== undefined && before.shift !== item.shift)
        changes.push(`${item.title}: 시프트 새 항목`);
      return changes;
    });
    if (lines.length === 0) return;
    returnedAt = Date.now();
    await saveRecords(
      upsertRecord(records, {
        id: `catchUp:${returnedAt}`,
        kind: 'notice',
        topic: 'catchUp',
        at: returnedAt,
        title: `자리 비운 사이 바뀐 것 ${lines.length}`,
        detail: lines.join('\n'),
        state: 'open',
      }),
    );
  };

  /** 리버스 근거의 한 줄 요약, 기어가 꺼져 있거나 실패하면 undefined */
  const summarizeReverse = async (
    evidence: string,
    where: string,
  ): Promise<string | undefined> => {
    if (!enabled()) return undefined;
    try {
      const text = await run(
        'reverse',
        'reverse',
        reverseSummaryPrompt(evidence),
      );
      if (/기록 없음/.test(text)) lastNoRecordAt = Date.now();
      await saveRecords(
        upsertRecord(records, {
          id: `knowledge:${where}`,
          kind: 'knowledge',
          at: Date.now(),
          title: `${where} ${text}`,
          detail: evidence,
          state: 'open',
        }),
      );
      return text;
    } catch {
      return undefined;
    }
  };

  const card = (): GearCard => {
    const now = Date.now();
    const open = records.filter(
      (record) => record.kind === 'notice' && record.state === 'open',
    );
    const conflicts = open.filter((record) => record.topic === 'conflict');
    const mood = moodOf({
      activity,
      openConflicts: conflicts.length,
      openNotices: open.length - conflicts.length,
      justReturned: now - returnedAt < HELLO_MS,
      lastFailed: now - lastFailedAt < FAIL_MS,
      lastNoRecord: now - lastNoRecordAt < NO_RECORD_MS,
      activeSessions: deps
        .sessions()
        .filter((session) => session.status !== 'done').length,
    });
    const line =
      activity !== undefined
        ? ACTIVITY_LINES[activity]
        : (conflicts[0]?.title ??
          (mood === 'sweating'
            ? '연결 실패, claude 로그인을 확인해 주세요'
            : (open[0]?.title ??
              (mood === 'sleeping' ? '조용히 지켜보는 중' : '지켜보는 중'))));
    return {
      enabled: enabled(),
      mood,
      face: MOODS[mood].face,
      moodLabel: MOODS[mood].label,
      line,
      openCount: open.length,
      busy: activity !== undefined,
      records: sortRecords(records).slice(0, CHAT_SHOWN),
      memory,
      chat: chat.slice(-CHAT_SHOWN),
      usageToday: usage,
    };
  };

  const setRecordState = (id: string, state: GearRecord['state']) =>
    saveRecords(
      records.map((record) =>
        record.id === id ? { ...record, state } : record,
      ),
    );

  const setMemory = async (lines: string[]): Promise<void> => {
    memory = lines;
    await deps.store.memory.write(lines);
    deps.onChange();
  };

  /** 최근 7일 계획이 올라온 세션의 제목과 폴더 */
  const recentWork = async (): Promise<{ lines: string[]; cwds: string[] }> => {
    const since = Date.now() - RECENT_MS;
    const snapshots = await Promise.all(
      (await deps.shift.sessions()).map((sessionId) =>
        deps.shift.load(sessionId),
      ),
    );
    const recent = snapshots.filter(
      (snapshot) => (snapshot.plans.at(-1)?.at ?? 0) >= since,
    );
    return {
      lines: [
        ...recent.map((snapshot) => {
          const latest = snapshot.plans.at(-1)!;
          const where =
            snapshot.cwd === undefined ? '' : ` (${folderName(snapshot.cwd)})`;
          return `${planTitle(latest) ?? '계획'}${where}`;
        }),
        ...deps.sessions().map((session) => session.title),
      ],
      cwds: recent.flatMap((snapshot) =>
        snapshot.cwd === undefined ? [] : [snapshot.cwd],
      ),
    };
  };

  /** 머지된 worktree 알림, 한 번 닫은 것은 다시 열기 제외 */
  const checkWorktrees = async (cwds: string[]): Promise<void> => {
    const roots = new Set<string>();
    for (const cwd of [...deps.workspaceRoots(), ...cwds]) {
      const place = await locateGit(cwd, deps.files);
      if (place !== undefined) roots.add(place.root);
    }
    let next = records;
    for (const root of roots) {
      for (const entry of await deps.mergedWorktrees(root)) {
        const id = `worktree:${entry.path}`;
        if (next.some((record) => record.id === id)) continue;
        next = upsertRecord(next, {
          id,
          kind: 'notice',
          topic: 'worktree',
          at: Date.now(),
          title: `머지된 worktree ${entry.branch ?? folderName(entry.path)}, 지워도 돼요`,
          detail: `git worktree remove ${entry.path}`,
          state: 'open',
        });
      }
    }
    if (next !== records) await saveRecords(next);
  };

  /** 정한 시각마다 한 번, 여러 창 중 먼저 잡은 창만 실행 */
  const heartbeat = async (): Promise<void> => {
    if (!enabled() || activity !== undefined) return;
    const slot = heartbeatSlot(
      Date.now(),
      heartbeatHours(deps.settings.read('gear.heartbeat.hours')),
    );
    if (slot === undefined || (await deps.store.heartbeat.read()) === slot)
      return;
    await deps.store.heartbeat.write(slot);
    const work = await recentWork();
    await checkWorktrees(work.cwds);
    const sources = stringList(deps.settings.read('gear.heartbeat.sources'));
    const servers = heartbeatServers(
      parseJson(await deps.files.readText(`${deps.home}/.claude.json`)),
      sources,
    );
    const names = Object.keys(servers);
    if (names.length === 0 || work.lines.length === 0) return;
    const since = new Date(Date.now() - RECENT_MS).toISOString();
    const decisions = (await deps.decisions.list()).filter(
      (record) => record.at >= since,
    );
    const text = await run(
      'heartbeat',
      'heartbeat',
      heartbeatPrompt({ work: work.lines, decisions, sources: names }),
      {
        mcpServers: servers,
        allowedTools: names.map((name) => `mcp__${name}`),
      },
    ).catch(() => undefined);
    if (text === undefined || isQuietReply(text)) return;
    await saveRecords(
      upsertRecord(records, {
        id: `heartbeat:${slot}`,
        kind: 'notice',
        topic: 'heartbeat',
        at: Date.now(),
        title: text.split('\n')[0]!.replace(/^[-*]\s*/, ''),
        detail: text,
        state: 'open',
      }),
    );
  };

  /** 맡길 일에 worktree 이름과 첫 입력 추천, 터미널은 사용자가 열기 */
  const dispatch = async (text: string): Promise<void> => {
    if (!enabled() || activity !== undefined) return;
    const now = Date.now();
    const reply = await run(
      'dispatch',
      'dispatch',
      dispatchPrompt({ text, memory: memory.join('\n') }),
    ).catch(() => '');
    const { name, prompt } = parseDispatch(reply, text, now);
    await saveRecords(
      upsertRecord(records, {
        id: `task:${now}`,
        kind: 'task',
        at: now,
        title: text,
        detail: prompt,
        terminalName: name,
        state: 'open',
      }),
    );
  };

  const timer = setInterval(() => void heartbeat(), HEARTBEAT_TICK_MS);

  const subscriptions = [
    deps.shift.onChange(() => void checkPlans()),
    vscode.window.onDidChangeWindowState(
      (state) => void onWindowState(state.focused),
    ),
  ];

  return {
    load,
    card,
    send,
    compare,
    checkPlans,
    summarizeReverse,
    dispatch,
    enabled,
    record: (id: string) => records.find((record) => record.id === id),
    closeRecord: (id: string) => setRecordState(id, 'closed'),
    addMemory: (text: string) => setMemory([...memory, text]),
    removeMemory: (index: number) =>
      setMemory(memory.filter((_line, at) => at !== index)),
    dispose: (): void => {
      clearInterval(timer);
      for (const subscription of subscriptions) subscription.dispose();
    },
  };
};

export type Gear = ReturnType<typeof createGear>;
