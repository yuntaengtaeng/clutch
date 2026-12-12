import type { ShiftState, ToShift } from '@clutch/protocol';
import { useState } from 'react';
import { css, cx } from 'styled-system/css';

import { shiftVscode, useHostMessages } from '../../shared/api/host';
import { emptyText } from '../../shared/ui/styles';
import { PlanView } from '../../widgets/plan/PlanView';
import { ProgressView } from '../../widgets/progress/ProgressView';
import {
  ShiftHeader,
  type ShiftTabInfo,
} from '../../widgets/shift-header/ShiftHeader';

type TabKey = 'plan' | 'progress';

const TABS: ShiftTabInfo<TabKey>[] = [
  { key: 'plan', label: '계획', stage: 1 },
  { key: 'progress', label: '진행', stage: 2 },
];

/** 승인된 계획이 있으면 2단, 계획만 있으면 1단 */
const reachedStage = (state: ShiftState): number =>
  state.plans.some((plan) => plan.status === 'approved') ? 2 : 1;

const sendReady = () => shiftVscode.postMessage({ type: 'shiftReady' });

/** 세션 하나의 시프트 탭, 읽기 전용 */
export const ShiftPage = () => {
  const [state, setState] = useState<ShiftState>();
  const [picked, setPicked] = useState<TabKey>();
  useHostMessages<ToShift>((message) => setState(message.state), sendReady);

  if (state === undefined) return null;
  const reached = reachedStage(state);
  const current =
    picked ?? TABS.find((tab) => tab.stage === reached)?.key ?? 'plan';
  return (
    <main className={css({ maxW: 'page', mx: 'auto', p: '4' })}>
      <ShiftHeader
        title={state.title}
        tabs={TABS}
        current={current}
        reached={reached}
        onSelect={setPicked}
      />
      {state.plans.length === 0 ? (
        <p className={cx(emptyText, css({ mt: '3' }))}>올라온 계획 없음</p>
      ) : current === 'plan' ? (
        <PlanView state={state} />
      ) : (
        <ProgressView state={state} />
      )}
    </main>
  );
};
