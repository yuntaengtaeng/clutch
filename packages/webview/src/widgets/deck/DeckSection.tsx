import type { DeckButtonId } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { ellipsis } from '../../shared/ui/styles';

const grid = css({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(token(sizes.deckMin), 1fr))',
  gap: '2',
});

const face = css({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '1',
  minW: '0',
  p: '2',
  border: 'base',
  borderRadius: 'md',
  bg: 'surface',
  textAlign: 'left',
  _hover: { bg: 'surface.hover' },
});

const text = css.raw(ellipsis, { maxW: 'full' });

const DeckButton = ({
  id,
  label,
  hint,
  icon,
}: {
  id: DeckButtonId;
  label: string;
  hint: string;
  icon: string;
}) => (
  // deck-button은 smoke 선택자
  <button
    className={cx('deck-button', face)}
    onClick={() => vscode.postMessage({ type: 'runDeck', button: id })}
  >
    <span
      className={cx(
        `codicon codicon-${icon}`,
        css({ fontSize: 'md', color: 'accent' }),
      )}
    />
    <span className={css(text, { fontWeight: 'semibold' })}>{label}</span>
    <span className={css(text, { color: 'fg.muted' })}>{hint}</span>
  </button>
);

/** 새 Claude 세션과 Git 모드 전환, Git 모드 중에는 코딩 배치로 돌아가는 버튼 */
export const DeckSection = ({ gitMode }: { gitMode: boolean }) => (
  <Section title="덱">
    <div className={grid}>
      <DeckButton id="claude" label="Claude" hint="새 세션" icon="sparkle" />
      {gitMode ? (
        <DeckButton
          id="gitMode"
          label="돌아가기"
          hint="코딩 배치로"
          icon="arrow-left"
        />
      ) : (
        <DeckButton
          id="gitMode"
          label="Git 모드"
          hint="변경 사항 보기"
          icon="git-branch"
        />
      )}
    </div>
  </Section>
);
