import type { ShiftReport } from '@clutch/core/shift/forms';
import { css, cx } from 'styled-system/css';

import { shiftVscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Section } from '../../shared/ui/Section';
import { StatusPill } from '../../shared/ui/StatusPill';

type Flow = NonNullable<ShiftReport['flow']>;

const PLAN_STATUS: Record<
  NonNullable<ShiftReport['planVsActual']>[number]['status'],
  string
> = {
  same: '같음',
  different: '다름',
  unknown: '확인 못 함',
};

const cell = css({
  py: '1',
  px: '2',
  borderBottom: 'base',
  textAlign: 'left',
  verticalAlign: 'top',
});

const statsText = (stats: NonNullable<ShiftReport['stats']>): string =>
  [
    stats.commits !== undefined && `커밋 ${stats.commits}`,
    stats.files !== undefined && `${stats.files} 파일`,
    stats.added !== undefined && `+${stats.added}`,
    stats.removed !== undefined && `−${stats.removed}`,
    stats.tests !== undefined && `테스트 ${stats.tests}`,
  ]
    .filter(Boolean)
    .join(' · ');

const nodeTone = (change: Flow['nodes'][number]['change']) =>
  change === 'new' ? 'alert' : change === 'changed' ? 'active' : 'plain';

/** 흐름: 단계(열)마다 한 줄, 노드 칩과 이어지는 노드 */
const FlowRows = ({ flow }: { flow: Flow }) => (
  <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
    {flow.columns.map((column, index) => (
      <div
        key={column}
        className={cx(
          'flow-row',
          css({ display: 'flex', alignItems: 'center', gap: '2' }),
        )}
      >
        <span className={css({ flex: 'none', w: 'status', color: 'fg.muted' })}>
          {column}
        </span>
        {flow.nodes
          .filter((node) => node.column === index)
          .map((node) => {
            const next = flow.edges
              .filter(([from]) => from === node.id)
              .map(([, to]) => to);
            return (
              <span
                key={node.id}
                className={css({ display: 'flex', gap: '1' })}
              >
                <StatusPill tone={nodeTone(node.change)}>{node.id}</StatusPill>
                {node.pins?.map((pin) => (
                  <StatusPill key={pin} tone="plain">
                    {pin}
                  </StatusPill>
                ))}
                {next.length > 0 && (
                  <span className={css({ color: 'fg.muted' })}>
                    → {next.join(', ')}
                  </span>
                )}
              </span>
            );
          })}
      </div>
    ))}
  </div>
);

/** 4단 리포트: 에이전트가 채운 칸만 */
export const ReportView = ({ report }: { report: ShiftReport }) => (
  <>
    {report.stats !== undefined && (
      <p
        className={cx(
          'report-stats',
          css({ m: '0', mt: '3', color: 'fg.muted' }),
        )}
      >
        {statsText(report.stats)}
      </p>
    )}
    <h1 className={css({ m: '0', mt: '3', fontSize: 'lg' })}>{report.title}</h1>
    {report.built !== undefined && report.built.length > 0 && (
      <Section title="30초 요약">
        <ul className={css({ m: '0', pl: '6' })}>
          {report.built.map((item, index) => (
            <li key={index}>
              {item.title}
              {item.detail !== undefined && (
                <span className={css({ color: 'fg.muted' })}>
                  {' '}
                  {item.detail}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Section>
    )}
    {report.flow !== undefined && (
      <Section title="흐름">
        <FlowRows flow={report.flow} />
      </Section>
    )}
    {report.planVsActual !== undefined && report.planVsActual.length > 0 && (
      <Section title="계획과 실제">
        <table className={css({ w: 'full', borderCollapse: 'collapse' })}>
          <tbody>
            {report.planVsActual.map((row, index) => (
              <tr key={index} className="plan-actual">
                <td className={cell}>{row.plan}</td>
                <td className={cell}>{row.actual}</td>
                <td
                  className={cx(
                    cell,
                    css({
                      color: row.status === 'same' ? 'fg.muted' : 'accent',
                    }),
                  )}
                >
                  {PLAN_STATUS[row.status]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    )}
    {report.checks !== undefined && report.checks.length > 0 && (
      <Section title="확인해 주세요">
        {report.checks.map((check) => (
          <div
            key={check.id}
            className={cx(
              'report-check',
              css({ display: 'flex', gap: '2', mt: '1' }),
            )}
          >
            <StatusPill tone="alert">{check.id}</StatusPill>
            <span>
              {check.title}
              {check.detail !== undefined && (
                <span className={css({ color: 'fg.muted' })}>
                  {' '}
                  {check.detail}
                </span>
              )}
            </span>
          </div>
        ))}
      </Section>
    )}
    {report.tests !== undefined && report.tests.length > 0 && (
      <Section title="테스트">
        {report.tests.map((test, index) => (
          <div key={index} className={css({ mt: '1' })}>
            <strong>{test.name}</strong>
            {test.file !== undefined && (
              <span className={css({ color: 'fg.muted' })}> {test.file}</span>
            )}
            <ul className={css({ m: '0', pl: '6' })}>
              {test.cases.map((item, caseIndex) => (
                <li key={caseIndex}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </Section>
    )}
    {report.todos !== undefined && report.todos.length > 0 && (
      <Section title="남은 TODO">
        <ul className={css({ m: '0', pl: '6' })}>
          {report.todos.map((todo, index) => (
            <li key={index}>
              <span className={css({ color: 'fg.muted', fontFamily: 'mono' })}>
                {todo.where}
              </span>{' '}
              {todo.text}
            </li>
          ))}
        </ul>
      </Section>
    )}
    {report.reportPath !== undefined && (
      <div className={cx('report-link', css({ mt: '4' }))}>
        <ActionButton
          label="프로젝트 리포트 열기"
          onClick={() =>
            shiftVscode.postMessage({
              type: 'openFile',
              path: report.reportPath!,
            })
          }
        />
      </div>
    )}
  </>
);
