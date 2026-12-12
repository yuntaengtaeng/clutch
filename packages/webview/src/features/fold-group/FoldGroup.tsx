import { type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { updateState, vscode } from '../../shared/api/host';
import { list } from '../../shared/ui/styles';

/** 사용자가 펼치거나 접은 그룹, 웹뷰를 다시 열어도 그 상태 유지 */
const foldChoices = new Map(Object.entries(vscode.getState()?.folds ?? {}));

/** 제목만 보이는 그룹, 사용자가 고른 적이 없으면 defaultOpen */
export const FoldGroup = ({
  foldKey,
  summary,
  defaultOpen = false,
  children,
}: {
  foldKey: string;
  summary: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) => {
  const [initial] = useState(() => foldChoices.get(foldKey) ?? defaultOpen);
  return (
    <details
      open={initial}
      onToggle={(event) => {
        const { open } = event.currentTarget;
        // 처음 값을 넣을 때도 toggle이 와서 고른 적 없는 기본값은 기록 제외
        if (!foldChoices.has(foldKey) && open === initial) return;
        foldChoices.set(foldKey, open);
        updateState({ folds: Object.fromEntries(foldChoices) });
      }}
    >
      <summary
        className={css({
          py: '1',
          fontWeight: 'semibold',
          cursor: 'pointer',
        })}
      >
        {summary}
      </summary>
      <div className={cx(list, css({ mb: '2' }))}>{children}</div>
    </details>
  );
};
