import {
  opinionLine,
  planCheckEvent,
  QUIET_OPINION,
} from '@clutch/core/gear/chatEvents';
import { nextCheck, planName } from '@clutch/core/gear/planCheck';
import { comparePrompt, isQuietReply } from '@clutch/core/gear/prompts';
import { closeConflicts, upsertRecord } from '@clutch/core/gear/records';
import { relatedToPlan } from '@clutch/core/gear/relatedDecisions';
import { projectNameOf } from '@clutch/core/git/gitLocation';
import { decisionKey } from '@clutch/core/reverse/decisions';
import { planText } from '@clutch/core/shift/planVersions';

import type { GearState } from './gearState';

/** 새 판의 관련 결정 찾기와 견주기 */
export const createPlanCheck = ({
  deps,
  data,
  settings,
  saveRecords,
  run,
  addChat,
  addEvent,
}: GearState) => {
  let checking = false;
  let recheck = false;

  /** 관련 결정과 새 판을 견준 의견, 부딪힌다고 보면 알림 */
  const compare = async (sessionId: string, version: number): Promise<void> => {
    const snapshot = await deps.shift.load(sessionId);
    const plan = snapshot.plans.find((item) => item.version === version);
    const note = snapshot.notes.find((item) => item.version === version);
    if (plan === undefined || note === undefined || note.related.length === 0)
      return;
    const title = planName(plan);
    const text = await run(
      'compare',
      comparePrompt({
        title,
        planText: planText(plan),
        decisions: note.related,
      }),
    );
    const quiet = isQuietReply(text);
    await deps.shift.saveNote(sessionId, {
      ...note,
      opinion: {
        text: quiet ? QUIET_OPINION : text,
        model: settings().gearModels.compare,
        at: Date.now(),
      },
    });
    if (await addEvent(planCheckEvent(sessionId, title, version), true)) {
      await addChat({
        at: Date.now(),
        role: 'gear',
        text: quiet ? QUIET_OPINION : opinionLine(text),
      });
    }
    if (quiet) return;
    await saveRecords(
      upsertRecord(data.records, {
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
    if (!settings().gearEnabled) return;
    if (checking) {
      recheck = true;
      return;
    }
    checking = true;
    try {
      const [ids, checks, decisions] = await Promise.all([
        deps.shift.sessions(),
        deps.store.checks.read(),
        deps.decisions.list(),
      ]);
      let next = data.records;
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
        const previous = checks[sessionId] ?? { version: 0, settled: [] };
        const seen = (
          snapshot.notes.find((note) => note.version === latest.version)
            ?.related ?? []
        ).map(decisionKey);
        const check = nextCheck(previous, latest, seen);
        if (check !== previous) {
          checks[sessionId] = check;
          checksChanged = true;
        }
        if (latest.version <= previous.version) continue;
        if (latest.status !== 'pending' || snapshot.cwd === undefined) continue;
        const related = relatedToPlan(decisions, {
          repo: await projectNameOf(snapshot.cwd, deps.files),
          title: planName(latest),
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
      if (next !== data.records) await saveRecords(next);
      if (settings().gearAutoCompare) {
        for (const [sessionId, version] of toCompare) {
          await compare(sessionId, version).catch(() => undefined);
        }
      }
    } finally {
      checking = false;
    }
    if (recheck) {
      recheck = false;
      await checkPlans();
    }
  };

  return { compare, checkPlans };
};
