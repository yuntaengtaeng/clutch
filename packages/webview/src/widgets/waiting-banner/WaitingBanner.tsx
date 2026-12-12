import type { SessionCard } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';

/** 입력 대기 세션이 있을 때만 표시, 스크롤해도 패널 위에 고정 */
export const WaitingBanner = ({ waiting }: { waiting: SessionCard[] }) => {
  const first = waiting[0];
  if (first === undefined) return null;
  const text =
    waiting.length === 1
      ? `${first.title} 답변 필요`
      : `답변 필요 ${waiting.length}건`;
  return (
    <div
      className={css({
        position: 'sticky',
        top: '0',
        zIndex: 'sticky',
        pt: '3',
        bg: 'bg',
      })}
    >
      <button
        // banner는 smoke 선택자
        className={cx(
          'banner',
          css({
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '2',
            w: 'full',
            py: '2',
            px: '4',
            borderWidth: 'none',
            borderRadius: 'full',
            bg: 'accent',
            color: 'accent.fg',
            fontWeight: 'semibold',
          }),
        )}
        onClick={() => vscode.postMessage({ type: 'nextWaitingSession' })}
      >
        <span className={css(ellipsis)}>{text}</span>
        <span className={css({ flex: 'none', textDecoration: 'underline' })}>
          이동
        </span>
      </button>
    </div>
  );
};
