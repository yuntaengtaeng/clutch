import type { PanelSectionKey } from '@clutch/core/panel/panelLayout';
import type { ClaudeLinkState, PanelSettings } from '@clutch/protocol';
import { type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { ActionButton } from '../../shared/ui/ActionButton';
import { iconButton } from '../../shared/ui/Section';
import { ellipsis, rowBox } from '../../shared/ui/styles';
import { Toggle } from '../../shared/ui/Toggle';

const SECTION_NAMES: Record<PanelSectionKey, string> = {
  projects: '프로젝트',
  sessions: '세션',
  deck: '덱',
  servers: '서버',
  mcp: 'MCP',
  environment: '환경',
};

type Page = 'home' | 'panel' | 'notify' | 'reverse' | 'claude';

const PAGE_TITLES: Record<Page, string> = {
  home: '설정',
  panel: '패널',
  notify: '알림',
  reverse: '리버스',
  claude: 'Claude 연결',
};

const LINK_ROWS: {
  part: keyof ClaudeLinkState;
  title: string;
  detail: string;
}[] = [
  { part: 'hooks', title: '훅', detail: '세션 상태, 계획 읽기' },
  {
    part: 'mcp',
    title: '시프트 도구 (MCP)',
    detail: '계획, 리뷰, 리포트 올리기',
  },
  {
    part: 'allowTools',
    title: '시프트 도구 권한 묻지 않기',
    detail: '켜면 settings.json에 한 줄 추가',
  },
];

const linkSummary = (link: ClaudeLinkState | undefined): string => {
  if (link === undefined) return '';
  const on = [link.hooks && '훅', link.mcp && '시프트 도구'].filter(Boolean);
  return on.length === 0 ? '연결 안 됨' : `${on.join(', ')} 연결됨`;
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

/** 제목과 설명, 오른쪽 끝 켬/끔 스위치 */
const ToggleRow = ({
  title,
  detail,
  checked,
  label = title,
  onChange,
}: {
  title: string;
  detail: string;
  checked: boolean;
  label?: string;
  onChange: (checked: boolean) => void;
}) => (
  <div className={row}>
    <span
      className={css({
        display: 'flex',
        flexDirection: 'column',
        flex: '1',
        minW: '0',
      })}
    >
      <span className={css({ fontWeight: 'semibold' })}>{title}</span>
      <span className={css({ color: 'fg.muted' })}>{detail}</span>
    </span>
    <Toggle checked={checked} label={label} onChange={onChange} />
  </div>
);

/** 패널 안 설정 화면, 바꾸면 바로 저장 */
export const SettingsView = ({
  settings,
  link,
  onChange,
  onLinkChange,
  onLinkReset,
  onClose,
}: {
  settings: PanelSettings;
  link: ClaudeLinkState | undefined;
  onChange: (settings: PanelSettings) => void;
  onLinkChange: (part: keyof ClaudeLinkState, on: boolean) => void;
  onLinkReset: () => void;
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
        <NavRow
          label="리버스"
          summary={`CodeLens ${settings.reverseCodeLens ? '켬' : '끔'}`}
          onClick={() => setPage('reverse')}
        />
        <NavRow
          label="Claude 연결"
          summary={linkSummary(link)}
          onClick={() => setPage('claude')}
        />
      </>
    ),
    claude: (
      <>
        {LINK_ROWS.map((item) => (
          <ToggleRow
            key={item.part}
            title={item.title}
            detail={item.detail}
            checked={link?.[item.part] ?? false}
            onChange={(on) => onLinkChange(item.part, on)}
          />
        ))}
        <span className={css({ mt: '2' })}>
          <ActionButton label="모두 되돌리기" onClick={onLinkReset} />
        </span>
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
    reverse: (
      <ToggleRow
        title="CodeLens"
        detail="결정 기록이 있는 파일과 심볼 위에 R 리버스 표시"
        label="리버스 CodeLens"
        checked={settings.reverseCodeLens}
        onChange={(reverseCodeLens) =>
          onChange({ ...settings, reverseCodeLens })
        }
      />
    ),
    notify: (
      <ToggleRow
        title="입력 대기"
        detail="세션이 답을 기다리면 알림"
        label="입력 대기 알림"
        checked={settings.notifyWaiting}
        onChange={(notifyWaiting) => onChange({ ...settings, notifyWaiting })}
      />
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
