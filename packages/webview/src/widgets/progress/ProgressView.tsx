import type { LineStat } from '@clutch/core/git/diffStat';
import type { ShiftState } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { CriteriaList } from '../../entities/plan/PlanForm';
import { Section } from '../../shared/ui/Section';
import { emptyText } from '../../shared/ui/styles';

const lines = (stat: LineStat): number => stat.added + stat.removed;

const statText = (name: string, stat: LineStat): string =>
  [name, `+${stat.added}`, stat.removed > 0 && `−${stat.removed}`]
    .filter(Boolean)
    .join(' ');

/** 도메인과 테스트 변경 줄 수를 길이로 비교하는 막대 */
const ChangeBar = ({
  progress,
}: {
  progress: NonNullable<ShiftState['progress']>;
}) => {
  const total = lines(progress.domain) + lines(progress.tests);
  if (total === 0) return <p className={emptyText}>기본 브랜치와 같음</p>;
  const domainShare = (lines(progress.domain) / total) * 100;
  return (
    <>
      <div
        className={css({
          display: 'flex',
          h: '2',
          borderRadius: 'full',
          overflow: 'hidden',
          bg: 'surface',
        })}
      >
        <span
          className={css({ bg: 'accent' })}
          style={{ width: `${domainShare}%` }}
        />
        <span
          className={css({ bg: 'accent.dim' })}
          style={{ width: `${100 - domainShare}%` }}
        />
      </div>
      <div
        className={cx(
          'change-stat',
          css({ display: 'flex', gap: '4', mt: '2', color: 'fg.muted' }),
        )}
      >
        <span>{statText('도메인', progress.domain)}</span>
        <span>{statText('테스트', progress.tests)}</span>
      </div>
    </>
  );
};

/** 2단 진행: 계획 최신 판의 완료 기준과 결정, git 변경량, 판정 표시는 제외 */
export const ProgressView = ({ state }: { state: ShiftState }) => {
  const plan = state.plans.at(-1)?.plan;
  return (
    <>
      <Section title="완료 기준 · 계획의 최신 판">
        {plan?.criteria !== undefined && plan.criteria.length > 0 ? (
          <CriteriaList criteria={plan.criteria} />
        ) : (
          <p className={emptyText}>계획에 완료 기준 없음</p>
        )}
      </Section>
      <Section title="결정 · 계획의 최신 판">
        {plan?.decisions !== undefined && plan.decisions.length > 0 ? (
          <ul className={css({ m: '0', pl: '6' })}>
            {plan.decisions.map((item, index) => (
              <li key={index}>
                <span className={css({ color: 'fg.muted' })}>
                  {item.question}
                </span>{' '}
                {item.decision}
              </li>
            ))}
          </ul>
        ) : (
          <p className={emptyText}>계획에 결정 없음</p>
        )}
      </Section>
      <Section title="변경 · 기본 브랜치에서 지금까지">
        {state.progress === undefined ? (
          <p className={emptyText}>저장소가 아니거나 git을 읽지 못함</p>
        ) : (
          <ChangeBar progress={state.progress} />
        )}
      </Section>
    </>
  );
};
