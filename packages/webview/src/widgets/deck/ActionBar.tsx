import type { DeckButtonId } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';

const button = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2',
  minW: '0',
  h: '8',
  px: '3',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  fontWeight: 'semibold',
  _hover: { bg: 'surface.hover' },
  '& .codicon': { color: 'accent' },
  '&[aria-pressed=true]': {
    borderColor: 'accent',
    bg: 'accent',
    color: 'accent.fg',
    _hover: { bg: 'accent' },
    '& .codicon': { color: 'accent.fg' },
  },
});

const ActionButton = ({
  id,
  label,
  icon,
  pressed,
}: {
  id: DeckButtonId;
  label: string;
  icon: string;
  pressed?: boolean;
}) => (
  // deck-button은 smoke 선택자
  <button
    className={cx('deck-button', button)}
    aria-pressed={pressed}
    onClick={() => vscode.postMessage({ type: 'runDeck', button: id })}
  >
    <span className={`codicon codicon-${icon}`} aria-hidden="true" />
    <span className={css(ellipsis)}>{label}</span>
  </button>
);

/** 패널 아래에 붙은 새 Claude 세션과 Git 모드 버튼, Git 모드 중에는 코딩 배치로 돌아가는 버튼 */
export const ActionBar = ({ gitMode }: { gitMode: boolean }) => (
  <div
    className={css({
      position: 'fixed',
      right: '0',
      bottom: '0',
      left: '0',
      zIndex: 'float',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '2',
      py: '3',
      px: '2',
      borderTop: 'base',
      bg: 'bg',
    })}
  >
    <ActionButton id="claude" label="Claude" icon="add" />
    {gitMode ? (
      <ActionButton id="gitMode" label="돌아가기" icon="arrow-left" pressed />
    ) : (
      <ActionButton id="gitMode" label="Git 모드" icon="git-branch" />
    )}
  </div>
);
