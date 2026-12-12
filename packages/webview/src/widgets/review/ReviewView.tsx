import type { ShiftFinding } from '@clutch/core/shift/forms';
import type { ShiftState } from '@clutch/protocol';
import { useState } from 'react';
import { css, cx } from 'styled-system/css';

import { FindingCard } from '../../entities/review/FindingCard';
import { Section } from '../../shared/ui/Section';
import { toggleChip } from '../../shared/ui/styles';

const COUNT_LABELS: [NonNullable<ShiftFinding['state']>, string][] = [
  ['open', '남음'],
  ['new', '새로'],
  ['resolved', '해결'],
];

/** group이 있으면 그 이름별로 묶고, 처음 나온 순서 유지 */
const groupsOf = (findings: ShiftFinding[]): [string, ShiftFinding[]][] => {
  const groups = new Map<string, ShiftFinding[]>();
  for (const finding of findings) {
    const key = finding.group ?? '';
    groups.set(key, [...(groups.get(key) ?? []), finding]);
  }
  return [...groups];
};

/** 3단 리뷰: 차수 칩, 상태별 수, 리뷰한 곳, 지적 목록. 읽기 전용 */
export const ReviewView = ({ state }: { state: ShiftState }) => {
  const { reviews } = state;
  const [picked, setPicked] = useState<number>();
  const review =
    reviews.find((item) => item.round === picked) ?? reviews.at(-1);
  if (review === undefined) return null;
  const counts = COUNT_LABELS.map(
    ([key, label]) =>
      [
        label,
        review.findings.filter((finding) => finding.state === key).length,
      ] as const,
  ).filter(([, count]) => count > 0);
  return (
    <>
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
        {reviews.length > 1 &&
          reviews.map((item) => (
            <button
              key={item.round}
              className={cx('review-round', toggleChip)}
              aria-pressed={item.round === review.round}
              onClick={() => setPicked(item.round)}
            >
              {item.round}차
            </button>
          ))}
        {counts.length > 0 && (
          <span className="review-counts">
            {counts.map(([label, count]) => `${count} ${label}`).join(' · ')}
          </span>
        )}
        {review.reviewer !== undefined && (
          <span className={css({ ml: 'auto' })}>
            리뷰한 곳 · {review.reviewer}
          </span>
        )}
      </div>
      {groupsOf(review.findings).map(([group, findings]) =>
        group === '' ? (
          findings.map((finding) => (
            <FindingCard key={finding.id} finding={finding} />
          ))
        ) : (
          <Section key={group} title={group}>
            {findings.map((finding) => (
              <FindingCard key={finding.id} finding={finding} />
            ))}
          </Section>
        ),
      )}
    </>
  );
};
