import type {
  EnvGroupCard,
  McpCard,
  OtherSessionCard,
  PanelState,
  ServerCard,
  SessionCard,
  ToWebview,
} from '@clutch/protocol';
import { useState } from 'react';

import { useHostMessages, vscode } from '../../shared/api/host';
import { DeckSection } from '../../widgets/deck/DeckSection';
import { EnvironmentSection } from '../../widgets/environment/EnvironmentSection';
import { McpSection } from '../../widgets/mcp/McpSection';
import { PanelHeader } from '../../widgets/panel-header/PanelHeader';
import { ProjectsSection } from '../../widgets/projects/ProjectsSection';
import { ServersSection } from '../../widgets/servers/ServersSection';
import { SessionsSection } from '../../widgets/sessions/SessionsSection';
import { WaitingBanner } from '../../widgets/waiting-banner/WaitingBanner';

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
      default: {
        // 메시지 종류를 추가하고 처리를 빠뜨리면 컴파일 오류
        const unhandled: never = message;
        return unhandled;
      }
    }
  }, sendReady);

  return (
    <>
      <PanelHeader />
      {sessions !== undefined && (
        <WaitingBanner
          waiting={sessions.list.filter((session) => session.needsAnswer)}
        />
      )}
      {state !== undefined && <ProjectsSection state={state} />}
      {sessions !== undefined && (
        <SessionsSection
          sessions={sessions.list}
          others={sessions.others}
          hooksInstalled={sessions.hooksInstalled}
        />
      )}
      {state !== undefined && <DeckSection state={state} />}
      <ServersSection servers={servers.list} failed={servers.failed} />
      <McpSection servers={mcp} />
      <EnvironmentSection groups={environment} />
    </>
  );
};
