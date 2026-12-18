import { PANEL_SECTIONS } from '@clutch/core/panel/panelLayout';
import type {
  ClaudeLinkState,
  EnvGroupCard,
  GearCard,
  McpCard,
  OtherSessionCard,
  PanelSettings,
  PanelState,
  ServerCard,
  SessionCard,
  ToWebview,
} from '@clutch/protocol';
import { Fragment, type ReactNode, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { useHostMessages, vscode } from '../../shared/api/host';
import { iconButton } from '../../shared/ui/Section';
import { ActionBar } from '../../widgets/deck/ActionBar';
import { EnvironmentSection } from '../../widgets/environment/EnvironmentSection';
import {
  GearSection,
  type GearSheetOpen,
} from '../../widgets/gear/GearSection';
import { McpSection } from '../../widgets/mcp/McpSection';
import { PanelHeader } from '../../widgets/panel-header/PanelHeader';
import { ProjectWidget } from '../../widgets/projects/ProjectWidget';
import { ServersSection } from '../../widgets/servers/ServersSection';
import { SessionsSection } from '../../widgets/sessions/SessionsSection';
import { SettingsView } from '../../widgets/settings/SettingsView';

const sendReady = () => vscode.postMessage({ type: 'ready' });

/** 사이드바 패널, 확장이 보낸 메시지 종류마다 해당 영역만 갱신 */
export const PanelPage = () => {
  const [state, setState] = useState<PanelState>();
  const [servers, setServers] = useState<{
    list: ServerCard[] | undefined;
    failed: boolean;
  }>({ list: undefined, failed: false });
  const [sessions, setSessions] = useState<{
    list: SessionCard[];
    others: OtherSessionCard[];
    hooksInstalled: boolean;
  }>();
  const [mcp, setMcp] = useState<McpCard[]>();
  const [environment, setEnvironment] = useState<EnvGroupCard[]>();
  const [settings, setSettings] = useState<PanelSettings>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [link, setLink] = useState<ClaudeLinkState>();
  const [gear, setGear] = useState<GearCard>();
  const [gearSheet, setGearSheet] = useState<GearSheetOpen>(false);
  const [gearSheetKey, setGearSheetKey] = useState(0);

  useHostMessages<ToWebview>((message) => {
    switch (message.type) {
      case 'state':
        setState(message.state);
        return;
      case 'servers':
        setServers({ list: message.servers, failed: message.failed });
        return;
      case 'sessions':
        setSessions({
          list: message.sessions,
          others: message.others,
          hooksInstalled: message.hooksInstalled,
        });
        return;
      case 'mcp':
        setMcp(message.servers);
        return;
      case 'environment':
        setEnvironment(message.groups);
        return;
      case 'settings':
        setSettings(message.settings);
        return;
      case 'claudeLink':
        setLink(message.link);
        return;
      case 'gear':
        setGear(message.gear);
        return;
      case 'gearOpenChat':
        setSettingsOpen(false);
        setGearSheet('request');
        setGearSheetKey((key) => key + 1);
        return;
      default: {
        // 메시지 종류를 추가하고 처리를 빠뜨리면 컴파일 오류
        const unhandled: never = message;
        return unhandled;
      }
    }
  }, sendReady);

  const changeSettings = (next: PanelSettings): void => {
    setSettings(next);
    vscode.postMessage({ type: 'updateSettings', settings: next });
  };

  const sections: Record<PanelSettings['order'][number], ReactNode> = {
    sessions: sessions !== undefined && (
      <SessionsSection
        sessions={sessions.list}
        others={sessions.others}
        hooksInstalled={sessions.hooksInstalled}
      />
    ),
    servers: <ServersSection servers={servers.list} failed={servers.failed} />,
    mcp: <McpSection servers={mcp} />,
    environment: <EnvironmentSection groups={environment} />,
  };

  return (
    <>
      <PanelHeader
        project={
          state !== undefined && (
            <ProjectWidget state={state} others={sessions?.others ?? []} />
          )
        }
        action={
          settings !== undefined && (
            <button
              // settings-button은 smoke 선택자
              className={cx('settings-button codicon codicon-gear', iconButton)}
              aria-label="설정"
              title="설정"
              onClick={() => setSettingsOpen(!settingsOpen)}
            />
          )
        }
      />
      {settingsOpen && settings !== undefined ? (
        <SettingsView
          settings={settings}
          link={link}
          mcp={mcp}
          onChange={changeSettings}
          onLinkChange={(part, on) =>
            vscode.postMessage({ type: 'setClaudeLink', part, on })
          }
          onLinkReset={() => vscode.postMessage({ type: 'resetClaudeLink' })}
          onClose={() => setSettingsOpen(false)}
        />
      ) : (
        (settings?.order ?? PANEL_SECTIONS)
          .filter((key) => !settings?.hidden.includes(key))
          .map((key) => <Fragment key={key}>{sections[key]}</Fragment>)
      )}
      {/* 아래 버튼 줄과 떠 있는 기어에 가려지지 않게 마지막 내용 아래 여백 */}
      <div className={css({ h: '16' })} />
      {gear?.enabled === true && <div className={css({ h: '16' })} />}
      {state !== undefined && <ActionBar gitMode={state.gitMode} />}
      {gear !== undefined && (
        <GearSection
          gear={gear}
          open={gearSheet}
          sheetKey={gearSheetKey}
          onOpenChange={setGearSheet}
        />
      )}
    </>
  );
};
