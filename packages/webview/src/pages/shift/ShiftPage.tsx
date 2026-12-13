import type {
  ShiftChanges,
  ShiftState,
  ShiftTabKey,
  ToShift,
} from '@clutch/protocol';
import { useState } from 'react';
import { css, cx } from 'styled-system/css';

import { shiftVscode, useHostMessages } from '../../shared/api/host';
import { emptyText } from '../../shared/ui/styles';
import { ChangesView } from '../../widgets/changes/ChangesView';
import { PlanView } from '../../widgets/plan/PlanView';
import { ProgressView } from '../../widgets/progress/ProgressView';
import { ReportView } from '../../widgets/report/ReportView';
import { ReviewView } from '../../widgets/review/ReviewView';
import {
  ShiftHeader,
  type ShiftTabInfo,
} from '../../widgets/shift-header/ShiftHeader';

const ALL_TABS: ShiftTabInfo<ShiftTabKey>[] = [
  { key: 'plan', label: '계획', stage: 1 },
  { key: 'progress', label: '진행', stage: 2 },
  { key: 'review', label: '리뷰', stage: 3 },
  { key: 'report', label: '리포트', stage: 4 },
  { key: 'changes', label: '변경' },
];

/** 올라온 단계만 탭, 변경은 저장소일 때만 */
const visibleTabs = (state: ShiftState): ShiftTabInfo<ShiftTabKey>[] =>
  ALL_TABS.filter(({ key }) => {
    switch (key) {
      case 'plan':
      case 'progress':
        return state.plans.length > 0;
      case 'review':
        return state.reviews.length > 0;
      case 'report':
        return state.report !== undefined;
      case 'changes':
        return state.progress !== undefined;
    }
  });

/** 리포트 4단, 리뷰 3단, 승인된 계획 2단, 계획 1단 */
const reachedStage = (state: ShiftState): number => {
  if (state.report !== undefined) return 4;
  if (state.reviews.length > 0) return 3;
  return state.plans.some((plan) => plan.status === 'approved') ? 2 : 1;
};

const sendReady = () => shiftVscode.postMessage({ type: 'shiftReady' });

/** 세션 하나의 시프트 탭, 읽기 전용 */
export const ShiftPage = () => {
  const [state, setState] = useState<ShiftState>();
  const [picked, setPicked] = useState<ShiftTabKey>();
  // null은 읽는 중, 변경 탭을 처음 열 때 요청
  const [changes, setChanges] = useState<ShiftChanges | undefined | null>(null);
  const [changesRequested, setChangesRequested] = useState(false);
  const select = (key: ShiftTabKey) => {
    setPicked(key);
    if (key === 'changes' && !changesRequested) {
      setChangesRequested(true);
      shiftVscode.postMessage({ type: 'loadChanges' });
    }
  };
  useHostMessages<ToShift>((message) => {
    if (message.type === 'shiftState') setState(message.state);
    else if (message.type === 'shiftShowTab') select(message.tab);
    else setChanges(message.changes);
  }, sendReady);

  if (state === undefined) return null;
  const tabs = visibleTabs(state);
  const reached = reachedStage(state);
  const current =
    tabs.find((tab) => tab.key === picked)?.key ??
    tabs.find((tab) => tab.stage === reached)?.key ??
    tabs[0]?.key;

  const body = () => {
    switch (current) {
      case 'plan':
        return <PlanView state={state} />;
      case 'progress':
        return <ProgressView state={state} />;
      case 'review':
        return <ReviewView state={state} />;
      case 'report':
        return state.report && <ReportView report={state.report} />;
      case 'changes':
        return <ChangesView changes={changes} />;
      case undefined:
        return (
          <p className={cx(emptyText, css({ mt: '3' }))}>올라온 항목 없음</p>
        );
    }
  };

  return (
    <main className={css({ maxW: 'page', mx: 'auto', p: '4' })}>
      {current !== undefined && (
        <ShiftHeader
          title={state.title}
          tabs={tabs}
          current={current}
          reached={reached}
          onSelect={select}
        />
      )}
      {body()}
    </main>
  );
};
