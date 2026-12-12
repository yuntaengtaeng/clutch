import type { ShiftFinding } from '@clutch/core/shift/forms';
import { css, cx } from 'styled-system/css';

import { shiftVscode } from '../../shared/api/host';
import { StatusPill } from '../../shared/ui/StatusPill';
import { codeBox, codeLine, lineNumber } from '../../shared/ui/styles';

export const FINDING_STATE_LABELS: Record<
  NonNullable<ShiftFinding['state']>,
  string
> = {
  open: '아직 남음',
  new: '새로 생김',
  resolved: '해결됨',
};

const named = css({ display: 'flex', gap: '2', mt: '2' });
const name = css({ flex: 'none', color: 'fg.muted' });

const location = (finding: ShiftFinding): string =>
  finding.line === undefined
    ? (finding.file ?? '')
    : `${finding.file}:${finding.line}`;

/** 지적 하나, 올라온 칸만 그리고 꼬리표(labels)는 받은 글자 그대로 */
export const FindingCard = ({ finding }: { finding: ShiftFinding }) => (
  <article
    className={cx(
      'finding',
      css({ mt: '3', p: '3', border: 'base', borderRadius: 'md' }),
    )}
    data-state={finding.state}
  >
    <div
      className={css({
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '2',
      })}
    >
      <StatusPill tone="plain">{finding.id}</StatusPill>
      {finding.labels?.map((label) => (
        <StatusPill key={label} className="finding-label" tone="active">
          {label}
        </StatusPill>
      ))}
      <strong>{finding.title}</strong>
      {finding.state !== undefined && (
        <span className={css({ ml: 'auto', color: 'fg.muted' })}>
          {FINDING_STATE_LABELS[finding.state]}
        </span>
      )}
    </div>
    {finding.file !== undefined && (
      <div
        className={css({
          display: 'flex',
          alignItems: 'center',
          gap: '2',
          mt: '2',
          color: 'fg.muted',
        })}
      >
        <span className={css({ fontFamily: 'mono' })}>{location(finding)}</span>
        <button
          className={cx(
            'open-file',
            css({
              p: '0',
              borderWidth: 'none',
              bg: 'transparent',
              color: 'accent',
            }),
          )}
          onClick={() =>
            shiftVscode.postMessage({
              type: 'openFile',
              path: finding.file!,
              line: finding.line,
            })
          }
        >
          에디터에서 열기
        </button>
      </div>
    )}
    {finding.snippet !== undefined && finding.snippet.length > 0 && (
      <div className={cx(codeBox, css({ mt: '2' }))}>
        {finding.snippet.map((row) => (
          <div
            key={row.line}
            className={codeLine}
            data-highlight={row.highlight === true}
          >
            <span className={lineNumber}>{row.line}</span>
            <span>{row.text}</span>
          </div>
        ))}
      </div>
    )}
    {finding.detail !== undefined && (
      <p className={css({ m: '0', mt: '2' })}>{finding.detail}</p>
    )}
    {finding.path !== undefined && (
      <div className={named}>
        <span className={name}>재현 경로</span>
        <span>{finding.path}</span>
      </div>
    )}
    {finding.guard !== undefined && (
      <div className={named}>
        <span className={name}>막는 장치</span>
        <span>{finding.guard}</span>
      </div>
    )}
    {Object.entries(finding.extra ?? {}).map(([key, value]) => (
      <div key={key} className={named}>
        <span className={name}>{key}</span>
        <span>{value}</span>
      </div>
    ))}
    {finding.history !== undefined && finding.history.length > 0 && (
      <p className={css({ m: '0', mt: '2', color: 'fg.muted' })}>
        {finding.history.join(' → ')}
      </p>
    )}
  </article>
);
