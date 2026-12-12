import { css, cx } from 'styled-system/css';

export interface ShiftTabInfo<Key extends string> {
  key: Key;
  label: string;
  /** H 패턴 기어의 단, 변경 탭은 undefined */
  stage?: number;
}

const STAGES = [1, 2, 3, 4];

const stageBox = css({
  display: 'grid',
  placeItems: 'center',
  w: '4',
  h: '4',
  border: 'base',
  borderRadius: 'md',
  fontSize: 'sm',
  color: 'fg.muted',
  '&[data-reached=true]': { borderColor: 'accent', color: 'accent' },
  '&[data-current=true]': { bg: 'accent', color: 'accent.fg' },
});

const tabButton = css({
  py: '2',
  px: '3',
  borderWidth: 'none',
  borderBottom: 'base',
  borderColor: 'transparent',
  bg: 'transparent',
  color: 'fg.muted',
  _hover: { color: 'fg' },
  '&[aria-selected=true]': { borderColor: 'accent', color: 'fg' },
});

/** 단 표시와 "N단 이름, 제목" 머리, 올라온 단계만 탭 */
export const ShiftHeader = <Key extends string>({
  title,
  tabs,
  current,
  reached,
  onSelect,
}: {
  title: string;
  tabs: ShiftTabInfo<Key>[];
  current: Key;
  /** 올라온 가장 높은 단 */
  reached: number;
  onSelect: (key: Key) => void;
}) => {
  const tab = tabs.find((item) => item.key === current);
  return (
    <header className={css({ borderBottom: 'base' })}>
      <div className={css({ display: 'flex', alignItems: 'center', gap: '2' })}>
        <span className={css({ display: 'flex', gap: '1' })}>
          {STAGES.map((stage) => (
            <span
              key={stage}
              className={stageBox}
              data-reached={stage <= reached}
              data-current={stage === tab?.stage}
            >
              {stage}
            </span>
          ))}
        </span>
        <h1
          className={cx(
            'shift-title',
            css({ m: '0', fontSize: 'md', fontWeight: 'semibold' }),
          )}
        >
          {tab?.stage !== undefined && `${tab.stage}단 ${tab.label} · `}
          {title}
        </h1>
      </div>
      <nav role="tablist" className={css({ display: 'flex', mt: '2' })}>
        {tabs.map((item) => (
          <button
            key={item.key}
            role="tab"
            className={cx('shift-tab', tabButton)}
            aria-selected={item.key === current}
            onClick={() => onSelect(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
};
