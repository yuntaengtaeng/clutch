import type { PanelSettings } from '@clutch/protocol';
import { type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { iconButton } from '../../shared/ui/Section';
import { ellipsis, rowBox } from '../../shared/ui/styles';
import { Toggle } from '../../shared/ui/Toggle';

type PanelSectionKey = PanelSettings['order'][number];

const SECTION_NAMES: Record<PanelSectionKey, string> = {
  projects: '프로젝트',
  sessions: '세션',
  deck: '덱',
  servers: '서버',
  mcp: 'MCP',
  environment: '환경',
};

type Page = 'home' | 'panel' | 'notify';

const PAGE_TITLES: Record<Page, string> = {
  home: '설정',
  panel: '패널',
  notify: '알림',
};

const row = css(rowBox, { w: 'full' });

/** 보이는 섹션 앞 세 개, 나머지는 개수 */
const orderSummary = (settings: PanelSettings): string => {
  const shown = settings.order.filter((key) => !settings.hidden.includes(key));
  const head = shown.slice(0, 3).map((key) => SECTION_NAMES[key]);
  return shown.length > 3
    ? `${head.join(' · ')} +${shown.length - 3}`
    : head.join(' · ');
};

const move = <T,>(items: T[], from: number, to: number): T[] => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
};

const NavRow = ({
  label,
  summary,
  onClick,
}: {
  label: string;
  summary: string;
  onClick: () => void;
}) => (
  <button
    className={cx(
      'settings-row',
      css(rowBox, { w: 'full', _hover: { bg: 'surface.hover' } }),
    )}
    onClick={onClick}
  >
    <span className={css({ fontWeight: 'semibold' })}>{label}</span>
    <span className={css(ellipsis, { flex: '1', color: 'fg.muted' })}>
      {summary}
    </span>
    <span className="codicon codicon-chevron-right" aria-hidden="true" />
  </button>
);

/** 패널 안 설정 화면, 바꾸면 바로 저장 */
export const SettingsView = ({
  settings,
  onChange,
  onClose,
}: {
  settings: PanelSettings;
  onChange: (settings: PanelSettings) => void;
  onClose: () => void;
}) => {
  const [page, setPage] = useState<Page>('home');

  const pages: Record<Page, ReactNode> = {
    home: (
      <>
        <NavRow
          label="패널"
          summary={orderSummary(settings)}
          onClick={() => setPage('panel')}
        />
        <NavRow
          label="알림"
          summary={`입력 대기 ${settings.notifyWaiting ? '켬' : '끔'}`}
          onClick={() => setPage('notify')}
        />
      </>
    ),
    panel: settings.order.map((key, index) => {
      const name = SECTION_NAMES[key];
      return (
        <div key={key} className={row}>
          <span className={css({ flex: '1', fontWeight: 'semibold' })}>
            {name}
          </span>
          <button
            className={cx('codicon codicon-arrow-up', iconButton)}
            aria-label={`${name} 위로`}
            disabled={index === 0}
            onClick={() =>
              onChange({
                ...settings,
                order: move(settings.order, index, index - 1),
              })
            }
          />
          <button
            className={cx('codicon codicon-arrow-down', iconButton)}
            aria-label={`${name} 아래로`}
            disabled={index === settings.order.length - 1}
            onClick={() =>
              onChange({
                ...settings,
                order: move(settings.order, index, index + 1),
              })
            }
          />
          <Toggle
            checked={!settings.hidden.includes(key)}
            label={`${name} 보이기`}
            onChange={(shown) =>
              onChange({
                ...settings,
                hidden: shown
                  ? settings.hidden.filter((item) => item !== key)
                  : [...settings.hidden, key],
              })
            }
          />
        </div>
      );
    }),
    notify: (
      <div className={row}>
        <span
          className={css({
            display: 'flex',
            flexDirection: 'column',
            flex: '1',
          })}
        >
          <span className={css({ fontWeight: 'semibold' })}>입력 대기</span>
          <span className={css({ color: 'fg.muted' })}>
            세션이 답을 기다리면 알림
          </span>
        </span>
        <Toggle
          checked={settings.notifyWaiting}
          label="입력 대기 알림"
          onChange={(notifyWaiting) => onChange({ ...settings, notifyWaiting })}
        />
      </div>
    ),
  };

  return (
    <section className={css({ mt: '3' })}>
      <button
        className={css({
          display: 'flex',
          alignItems: 'center',
          gap: '1',
          mb: '2',
          p: '0',
          borderWidth: 'none',
          bg: 'transparent',
          fontWeight: 'semibold',
        })}
        onClick={() => (page === 'home' ? onClose() : setPage('home'))}
      >
        <span className="codicon codicon-chevron-left" aria-hidden="true" />
        {PAGE_TITLES[page]}
      </button>
      <div
        className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}
      >
        {pages[page]}
      </div>
    </section>
  );
};
