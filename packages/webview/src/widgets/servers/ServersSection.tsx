import type { ServerCard } from '@clutch/protocol';

import { ServerRow } from '../../entities/server/ServerRow';
import { vscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Section } from '../../shared/ui/Section';
import { Skeleton } from '../../shared/ui/Skeleton';
import { emptyText, list } from '../../shared/ui/styles';

/** servers가 undefined면 첫 목록을 읽는 중 */
export const ServersSection = ({
  servers,
  failed,
}: {
  servers: ServerCard[] | undefined;
  failed: boolean;
}) => (
  <Section title="서버">
    {servers === undefined ? (
      <Skeleton rows={2} />
    ) : servers.length === 0 ? (
      <p className={emptyText}>
        {failed ? '포트 목록을 읽지 못함' : '실행 중인 개발 서버 없음'}
      </p>
    ) : (
      <div className={list}>
        {servers.map((server) => (
          <ServerRow
            key={server.port}
            server={server}
            actions={
              <>
                <ActionButton
                  label="열기"
                  onClick={() =>
                    vscode.postMessage({
                      type: 'openServer',
                      port: server.port,
                    })
                  }
                />
                <ActionButton
                  label="종료"
                  onClick={() =>
                    vscode.postMessage({ type: 'killServer', server })
                  }
                />
              </>
            }
          />
        ))}
      </div>
    )}
  </Section>
);
