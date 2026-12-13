import type { PanelSectionKey } from '@clutch/core/panel/panelLayout';
import type { GearJob, GearModel } from '@clutch/core/gear/runner';
import { mcpSourceName } from '@clutch/core/mcp/mcpList';
import { moveItem } from '@clutch/core/moveItem';
import type { ClaudeLinkState, McpCard, PanelSettings } from '@clutch/protocol';
import { type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { useSortable } from '../../shared/lib/useSortable';
import { ActionButton } from '../../shared/ui/ActionButton';
import { ellipsis, rowBox, toggleChip } from '../../shared/ui/styles';
import { Toggle } from '../../shared/ui/Toggle';

const SECTION_NAMES: Record<PanelSectionKey, string> = {
  projects: '프로젝트',
  gear: '기어',
  sessions: '세션',
  deck: '덱',
  servers: '서버',
  mcp: 'MCP',
  environment: '환경',
};

type Page = 'home' | 'panel' | 'notify' | 'reverse' | 'gear' | 'claude';

const PAGE_TITLES: Record<Page, string> = {
  home: '설정',
  panel: '패널',
  notify: '알림',
  reverse: '리버스',
  gear: '기어',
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

const JOB_NAMES: Record<GearJob, string> = {
  chat: '대화',
  compare: '계획 검토',
  reverse: '리버스 요약',
  heartbeat: '소식 챙기기',
  dispatch: '맡기기',
};

const MODELS: GearModel[] = ['haiku', 'sonnet'];

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

const toggled = <T,>(items: T[], item: T): T[] =>
  items.includes(item)
    ? items.filter((value) => value !== item)
    : [...items, item];

/** 소식 챙겨 볼 수 있는 곳: 유저 MCP 서버는 이름 그대로, claude.ai 커넥터는 claude.ai 붙인 이름 */
const heartbeatSourceOf = (server: McpCard): string | undefined =>
  server.source === 'user' || server.source === 'connector'
    ? mcpSourceName(server)
    : undefined;

const chipRow = css({ display: 'flex', flexWrap: 'wrap', gap: '1' });

/** 보이는 섹션 앞 세 개, 나머지는 개수 */
const orderSummary = (settings: PanelSettings): string => {
  const shown = settings.order.filter((key) => !settings.hidden.includes(key));
  const head = shown.slice(0, 3).map((key) => SECTION_NAMES[key]);
  return shown.length > 3
    ? `${head.join(' · ')} +${shown.length - 3}`
    : head.join(' · ');
};

const dragHandle = css({
  flex: 'none',
  p: '1',
  borderWidth: 'none',
  borderRadius: 'md',
  bg: 'transparent',
  color: 'fg.muted',
  cursor: 'grab',
  touchAction: 'none',
  _hover: { color: 'accent' },
  _focusVisible: { color: 'accent' },
});

/** 손잡이를 끌어 섹션 순서 바꾸기, 스위치로 보이기 */
const PanelOrder = ({
  settings,
  onChange,
}: {
  settings: PanelSettings;
  onChange: (settings: PanelSettings) => void;
}) => {
  const { drag, itemRef, handleProps } = useSortable(
    settings.order.length,
    (from, to) =>
      onChange({ ...settings, order: moveItem(settings.order, from, to) }),
  );
  return settings.order.map((key, index) => {
    const name = SECTION_NAMES[key];
    return (
      <div
        key={key}
        ref={itemRef(index)}
        className={cx(
          row,
          css({
            '&[data-dragging=true]': { opacity: 'dim' },
            '&[data-drop=true]': { borderColor: 'accent' },
          }),
        )}
        data-dragging={drag?.from === index}
        data-drop={
          drag !== undefined && drag.over === index && drag.from !== index
        }
      >
        <button
          className={cx('codicon codicon-gripper', dragHandle)}
          aria-label={`${name} 옮기기`}
          title="끌어서 순서 바꾸기"
          {...handleProps(index)}
        />
        <span className={css({ flex: '1', fontWeight: 'semibold' })}>
          {name}
        </span>
        <Toggle
          checked={!settings.hidden.includes(key)}
          label={`${name} 보이기`}
          onChange={() =>
            onChange({
              ...settings,
              hidden: toggled(settings.hidden, key),
            })
          }
        />
      </div>
    );
  });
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
  mcp,
  onChange,
  onLinkChange,
  onLinkReset,
  onClose,
}: {
  settings: PanelSettings;
  link: ClaudeLinkState | undefined;
  /** 소식 챙겨 볼 곳 후보, 유저 MCP 서버와 claude.ai 커넥터 */
  mcp: McpCard[] | undefined;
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
          label="기어"
          summary={
            settings.gearEnabled
              ? `켬, 소식 ${
                  settings.heartbeatSources.length === 0
                    ? '끔'
                    : `하루 ${settings.heartbeatHours.length}번`
                }`
              : '끔'
          }
          onClick={() => setPage('gear')}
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
    panel: <PanelOrder settings={settings} onChange={onChange} />,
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
    gear: (
      <>
        <ToggleRow
          title="기어"
          detail="끄면 관련 결정, 리버스 요약, 대화도 꺼짐"
          checked={settings.gearEnabled}
          onChange={(gearEnabled) => onChange({ ...settings, gearEnabled })}
        />
        <ToggleRow
          title="새 계획 바로 검토"
          detail="새 계획이 지난 결정과 부딪히는지 기어가 바로 알려 줌. 끄면 계획 화면의 검토 버튼으로"
          checked={settings.gearAutoCompare}
          onChange={(gearAutoCompare) =>
            onChange({ ...settings, gearAutoCompare })
          }
        />
        <div className={cx('heartbeat-sources', row)}>
          <span className={css({ flex: 'none', fontWeight: 'semibold' })}>
            소식 챙겨 볼 곳
          </span>
          <span className={chipRow}>
            {(mcp ?? []).flatMap((server) => {
              const source = heartbeatSourceOf(server);
              return source === undefined
                ? []
                : [
                    <button
                      key={source}
                      className={toggleChip}
                      aria-pressed={settings.heartbeatSources.includes(source)}
                      onClick={() =>
                        onChange({
                          ...settings,
                          heartbeatSources: toggled(
                            settings.heartbeatSources,
                            source,
                          ),
                        })
                      }
                    >
                      {server.name}
                    </button>,
                  ];
            })}
          </span>
        </div>
        <div className={cx('heartbeat-hours', row)}>
          <span className={css({ flex: 'none', fontWeight: 'semibold' })}>
            챙겨 보는 시각
          </span>
          <span className={chipRow}>
            {/* 설정 파일에서 고른 범위 밖 시각도 칩으로 표시 */}
            {[...new Set([...HOURS, ...settings.heartbeatHours])]
              .sort((a, b) => a - b)
              .map((hour) => (
                <button
                  key={hour}
                  className={toggleChip}
                  aria-pressed={settings.heartbeatHours.includes(hour)}
                  onClick={() =>
                    onChange({
                      ...settings,
                      heartbeatHours: toggled(
                        settings.heartbeatHours,
                        hour,
                      ).sort((a, b) => a - b),
                    })
                  }
                >
                  {hour}
                </button>
              ))}
          </span>
        </div>
        <span className={css({ color: 'fg.muted' })}>
          챙겨 볼 곳을 고르면 정한 시각마다 지난 회차 이후 나에게 온 것과 최근
          작업 관련 소식 중 챙길 것만 알림, 없으면 조용히. 고른 곳의 도구는 모두
          허용
        </span>
        {(Object.keys(JOB_NAMES) as GearJob[]).map((job) => (
          <div key={job} className={cx(row, css({ flexWrap: 'wrap' }))}>
            <span
              className={css({
                flex: '1',
                fontWeight: 'semibold',
                whiteSpace: 'nowrap',
              })}
            >
              {JOB_NAMES[job]}
            </span>
            {MODELS.map((model) => (
              <button
                key={model}
                className={toggleChip}
                aria-pressed={settings.gearModels[job] === model}
                onClick={() =>
                  onChange({
                    ...settings,
                    gearModels: { ...settings.gearModels, [job]: model },
                  })
                }
              >
                {model === 'haiku' ? 'Haiku' : 'Sonnet'}
              </button>
            ))}
          </div>
        ))}
        <span className={css({ color: 'fg.muted' })}>
          인증은 내 claude와 같음, 쓴 만큼 내 요금제에서 차감
        </span>
      </>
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
