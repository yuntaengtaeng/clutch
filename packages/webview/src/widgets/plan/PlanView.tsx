import { planText, type PlanVersion } from '@clutch/core/shift/planVersions';
import { changeCount, wordDiff } from '@clutch/core/shift/wordDiff';
import type { PlanNote } from '@clutch/core/ports/GearStore';
import type { ShiftState } from '@clutch/protocol';
import { useMemo, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { PLAN_STATUS_LABELS, PlanForm } from '../../entities/plan/PlanForm';
import { shiftVscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Markdown } from '../../shared/ui/Markdown';
import { StatusPill } from '../../shared/ui/StatusPill';
import { toggleChip } from '../../shared/ui/styles';

const timeText = (at: number): string =>
  new Date(at).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

/** 앞 판과 단어 단위 비교, 처음엔 펼친 상태 */
const VersionDiff = ({
  before,
  after,
}: {
  before: PlanVersion;
  after: PlanVersion;
}) => {
  // 탭을 다시 그릴 때마다 판 객체가 새로 와서 글 자체로 비교
  const beforeText = planText(before);
  const afterText = planText(after);
  const parts = useMemo(
    () => wordDiff(beforeText, afterText),
    [beforeText, afterText],
  );
  return (
    <details open className={cx('plan-diff', css({ mt: '3' }))}>
      <summary className={css({ color: 'fg.muted', cursor: 'pointer' })}>
        v{before.version}에서 달라진 것 {changeCount(parts)}
      </summary>
      <p
        className={css({
          m: '0',
          mt: '2',
          p: '3',
          border: 'base',
          borderRadius: 'md',
          bg: 'surface',
          whiteSpace: 'pre-wrap',
        })}
      >
        {parts.map((part, index) =>
          part.kind === 'added' ? (
            <ins
              key={index}
              className={css({ color: 'accent', textDecoration: 'none' })}
            >
              {part.text}
            </ins>
          ) : part.kind === 'removed' ? (
            <del key={index} className={css({ color: 'fg.muted' })}>
              {part.text}
            </del>
          ) : (
            <span key={index}>{part.text}</span>
          ),
        )}
      </p>
    </details>
  );
};

/** 이 판과 관련 있어 보이는 지난 결정, 기어 의견이 없으면 검토 버튼 */
const RelatedDecisions = ({ note }: { note: PlanNote }) => (
  <section
    className={cx(
      'plan-related',
      css({
        mt: '4',
        p: '3',
        border: 'base',
        borderRadius: 'md',
        bg: 'surface',
      }),
    )}
  >
    <h3 className={css({ m: '0', mb: '2', fontSize: 'sm', color: 'fg.muted' })}>
      관련 있어 보이는 지난 결정 {note.related.length}
    </h3>
    <ul className={css({ m: '0', pl: '4' })}>
      {note.related.map((record) => (
        <li key={`${record.at}:${record.question}`}>
          {record.question}: <strong>{record.decision}</strong>{' '}
          <span className={css({ color: 'fg.muted' })}>
            ({record.source}
            {record.imported === true && `, ${record.author}`})
          </span>
        </li>
      ))}
    </ul>
    {note.opinion === undefined ? (
      <span className={css({ display: 'block', mt: '2' })}>
        <ActionButton
          label="기어에게 검토 받기"
          onClick={() =>
            shiftVscode.postMessage({
              type: 'compareDecisions',
              version: note.version,
            })
          }
        />
      </span>
    ) : (
      <p
        className={cx(
          'plan-opinion',
          css({ m: '0', mt: '2', whiteSpace: 'pre-wrap' }),
        )}
      >
        <span className={css({ color: 'accent', fontFamily: 'mono' })}>
          기어 ({note.opinion.model === 'haiku' ? 'Haiku' : 'Sonnet'}){' '}
        </span>
        {note.opinion.text}
      </p>
    )}
  </section>
);

/** 1단 계획: 판 고르기, 머리, 앞 판과 비교, 양식과 본문 */
export const PlanView = ({ state }: { state: ShiftState }) => {
  const { plans } = state;
  const [picked, setPicked] = useState<number>();
  const index =
    picked === undefined
      ? plans.length - 1
      : plans.findIndex((plan) => plan.version === picked);
  const version = plans[index];
  if (version === undefined) return null;
  const before = plans[index - 1];
  const place = state.branch ?? state.project;
  const note = state.gearEnabled
    ? state.notes.find(
        (item) => item.version === version.version && item.related.length > 0,
      )
    : undefined;
  return (
    <>
      {plans.length > 1 && (
        <div className={css({ display: 'flex', gap: '1', mt: '3' })}>
          {plans.map((plan) => (
            <button
              key={plan.version}
              className={cx('plan-version', toggleChip)}
              aria-pressed={plan.version === version.version}
              onClick={() => setPicked(plan.version)}
            >
              v{plan.version}
            </button>
          ))}
        </div>
      )}
      <div
        className={css({
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '2',
          mt: '3',
          color: 'fg.muted',
        })}
      >
        {place !== undefined && <span>{place}</span>}
        <span>
          v{version.version} · {timeText(version.at)}
        </span>
        <StatusPill
          className="plan-status"
          tone={version.status === 'pending' ? 'active' : 'plain'}
        >
          {PLAN_STATUS_LABELS[version.status]}
        </StatusPill>
        {state.canFocus && (
          <span className={cx('focus-session', css({ ml: 'auto' }))}>
            <ActionButton
              label={`${state.title}로 이동`}
              onClick={() => shiftVscode.postMessage({ type: 'focusSession' })}
            />
          </span>
        )}
      </div>
      {before !== undefined && <VersionDiff before={before} after={version} />}
      {note !== undefined && <RelatedDecisions note={note} />}
      {version.plan !== undefined && <PlanForm plan={version.plan} />}
      {version.markdown !== undefined && (
        <div className={cx('plan-markdown', css({ mt: '4' }))}>
          <Markdown text={version.markdown} />
        </div>
      )}
    </>
  );
};
