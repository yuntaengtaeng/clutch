import {
  heartbeatPrompt,
  heartbeatSince,
  heartbeatSlot,
} from '@clutch/core/gear/heartbeat';
import { planName } from '@clutch/core/gear/planCheck';
import { isQuietReply } from '@clutch/core/gear/prompts';
import { upsertRecord } from '@clutch/core/gear/records';
import { serverPermissions } from '@clutch/core/gear/toolAccess';
import { folderName } from '@clutch/core/sessions/session';

import type { GearState } from './gearState';

const DAY_MS = 24 * 60 * 60_000;
const RECENT_MS = 7 * DAY_MS;

/** 정한 시각마다 고른 곳의 소식 챙기기 */
export const createHeartbeat = ({
  deps,
  data,
  settings,
  activity,
  saveRecords,
  run,
}: GearState) => {
  /** 최근 7일 계획이 올라온 세션의 계획 이름과 폴더 */
  const recentWork = async (): Promise<string[]> => {
    const since = Date.now() - RECENT_MS;
    const snapshots = await Promise.all(
      (await deps.shift.sessions()).map((sessionId) =>
        deps.shift.load(sessionId),
      ),
    );
    const recent = snapshots.filter(
      (snapshot) => (snapshot.plans.at(-1)?.at ?? 0) >= since,
    );
    return recent.map((snapshot) => {
      const latest = snapshot.plans.at(-1)!;
      const where =
        snapshot.cwd === undefined ? '' : ` (${folderName(snapshot.cwd)})`;
      return `${planName(latest)}${where}`;
    });
  };

  /** 정한 시각마다 한 번, 여러 창 중 먼저 잡은 창만 실행 */
  const heartbeat = async (): Promise<void> => {
    const {
      gearEnabled,
      heartbeatHours,
      heartbeatSources: sources,
    } = settings();
    if (!gearEnabled || activity() !== undefined) return;
    const slot = heartbeatSlot(Date.now(), heartbeatHours);
    if (slot === undefined || sources.length === 0) return;
    const previous = await deps.store.heartbeat.read();
    if (previous === slot) return;
    await deps.store.heartbeat.write(slot);
    const now = Date.now();
    const sinceAt = heartbeatSince(now, previous);
    const work = await recentWork();
    const servers = await deps.mcpServers();
    if (servers === undefined) return;
    const permissions = serverPermissions(sources, servers);
    const since = new Date(now - RECENT_MS).toISOString();
    const decisions = (await deps.decisions.list()).filter(
      (record) => record.at >= since,
    );
    const reported = data.records
      .filter(
        (record) =>
          record.topic === 'heartbeat' && record.at >= sinceAt - DAY_MS,
      )
      .flatMap((record) => (record.detail ?? record.title).split('\n'))
      .map((line) => line.replace(/^[-*]\s*/, '').trim())
      .filter((line) => line !== '');
    const text = await run(
      'heartbeat',
      heartbeatPrompt({ since: sinceAt, work, decisions, sources, reported }),
      { permissions },
    ).catch(() => undefined);
    if (text === undefined || isQuietReply(text)) return;
    await saveRecords(
      upsertRecord(data.records, {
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

  return { heartbeat };
};
