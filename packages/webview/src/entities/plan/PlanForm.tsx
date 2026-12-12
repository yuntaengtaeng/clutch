import type { ShiftPlan } from '@clutch/core/shift/forms';
import type { PlanStatus } from '@clutch/core/shift/planVersions';
import { css, cx } from 'styled-system/css';

import { Markdown } from '../../shared/ui/Markdown';
import { Section } from '../../shared/ui/Section';

export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  pending: '승인 대기',
  approved: '승인됨',
  revise: '고쳐 달라고 함',
};

const cell = css({
  py: '1',
  px: '2',
  borderBottom: 'base',
  textAlign: 'left',
  verticalAlign: 'top',
});

/** 완료 기준 번호 목록, 진행 탭과 같이 사용 */
export const CriteriaList = ({ criteria }: { criteria: string[] }) => (
  <ol className={css({ m: '0', pl: '6' })}>
    {criteria.map((item, index) => (
      <li key={index} className="criterion">
        {item}
      </li>
    ))}
  </ol>
);

/** 시프트 도구 양식, 올라온 칸만 그림 */
export const PlanForm = ({ plan }: { plan: ShiftPlan }) => {
  const files = new Set(plan.checklist?.flatMap((item) => item.files ?? []));
  return (
    <>
      <h1 className={css({ m: '0', mt: '4', fontSize: 'lg' })}>{plan.title}</h1>
      {plan.goal !== undefined && (
        <Section title="목표">
          <p className={css({ m: '0' })}>{plan.goal}</p>
        </Section>
      )}
      {plan.criteria !== undefined && plan.criteria.length > 0 && (
        <Section title="완료 기준">
          <CriteriaList criteria={plan.criteria} />
        </Section>
      )}
      {plan.decisions !== undefined && plan.decisions.length > 0 && (
        <Section title="결정 사항">
          <table className={css({ w: 'full', borderCollapse: 'collapse' })}>
            <thead>
              <tr className={css({ color: 'fg.muted' })}>
                <th className={cell}>질문</th>
                <th className={cell}>결정</th>
                <th className={cell}>출처</th>
              </tr>
            </thead>
            <tbody>
              {plan.decisions.map((item, index) => (
                <tr key={index} className="decision-row">
                  <td className={cell}>{item.question}</td>
                  <td className={cell}>{item.decision}</td>
                  <td className={cx(cell, css({ color: 'fg.muted' }))}>
                    {item.basis}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
      {plan.checklist !== undefined && plan.checklist.length > 0 && (
        <details className={css({ mt: '3' })}>
          <summary className={css({ color: 'fg.muted', cursor: 'pointer' })}>
            체크리스트 {plan.checklist.length}
            {files.size > 0 && ` · 파일 ${files.size}`}
          </summary>
          <ul className={css({ m: '0', mt: '2', pl: '6' })}>
            {plan.checklist.map((item, index) => (
              <li key={index}>
                {item.text}
                {item.files !== undefined && item.files.length > 0 && (
                  <span className={css({ color: 'fg.muted' })}>
                    {' '}
                    {item.files.join(', ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      {plan.markdown !== undefined && (
        <div className={css({ mt: '3' })}>
          <Markdown text={plan.markdown} />
        </div>
      )}
    </>
  );
};
