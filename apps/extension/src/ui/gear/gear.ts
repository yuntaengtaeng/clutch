import * as vscode from 'vscode';

import { closesWhenSeen, isOpenNotice } from '@clutch/core/gear/records';

import { createCard } from './card';
import { createCatchUp } from './catchUp';
import { createChat } from './chat';
import { createDispatch } from './dispatch';
import { currentEditorLocation, watchEditorLocation } from './editorLocation';
import { createGearState, type GearDeps } from './gearState';
import { createHeartbeat } from './heartbeat';
import { createPlanCheck } from './planCheck';
import { createReverseSummary } from './reverseSummary';

export type { GearDeps, GearSession } from './gearState';

const HEARTBEAT_TICK_MS = 60_000;

/** 지난 일을 기억하고 옆에서 챙기는 기어, 모델을 쓰는 일은 쓴 토큰을 기록 */
export const createGear = (deps: GearDeps) => {
  const state = createGearState(deps);
  const { data, saveRecords } = state;
  const chat = createChat(state);
  const planCheck = createPlanCheck(state);
  const { onWindowState } = createCatchUp(state);
  const { heartbeat } = createHeartbeat(state);

  const closeRecords = (ids: readonly string[]) =>
    saveRecords(
      data.records.map((record) =>
        ids.includes(record.id) ? { ...record, state: 'closed' } : record,
      ),
    );

  /** 시트를 열어 본 뒤 닫을 때, 본 것으로 닫는 알림 */
  const closeSeen = () =>
    closeRecords(
      data.records
        .filter((record) => isOpenNotice(record) && closesWhenSeen(record))
        .map((record) => record.id),
    );

  const timer = setInterval(() => void heartbeat(), HEARTBEAT_TICK_MS);

  data.location = currentEditorLocation();
  const editorLocation = watchEditorLocation((location) => {
    if (JSON.stringify(location) === JSON.stringify(data.location)) return;
    data.location = location;
    deps.onChange();
  });
  const subscription = vscode.Disposable.from(
    vscode.window.onDidChangeWindowState(
      (state) => void onWindowState(state.focused),
    ),
    editorLocation.disposable,
  );

  return {
    load: state.load,
    loadDecisions: state.loadDecisions,
    /** 메모리에 둔 결정 기록, 바뀔 때마다 loadDecisions로 다시 읽기 */
    decisions: () => data.decisions,
    /** 첨부 칩 위치를 커서 대신 이 위치로 */
    pinLocation: editorLocation.pin,
    card: createCard(state),
    ...chat,
    ...planCheck,
    summarizeReverse: createReverseSummary(state),
    dispatch: createDispatch(state),
    enabled: () => state.settings().gearEnabled,
    record: (id: string) => data.records.find((record) => record.id === id),
    closeRecords,
    closeSeen,
    dispose: (): void => {
      clearInterval(timer);
      subscription.dispose();
    },
  };
};

export type Gear = ReturnType<typeof createGear>;
