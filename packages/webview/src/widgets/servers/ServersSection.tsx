import type { ServerCard } from '@clutch/protocol';

import { cx } from 'styled-system/css';

import { ServerRow } from '../../entities/server/ServerRow';
import { vscode } from '../../shared/api/host';
import { iconButton, Section } from '../../shared/ui/Section';
import { Skeleton } from '../../shared/ui/Skeleton';
import { emptyText } from '../../shared/ui/styles';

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
      <div>
        {servers.map((server) => (
          <ServerRow
            key={server.port}
            server={server}
            actions={
              <>
                <button
                  className={cx('codicon codicon-link-external', iconButton)}
                  aria-label="열기"
                  title="브라우저로 열기"
                  onClick={() =>
                    vscode.postMessage({
                      type: 'openServer',
                      port: server.port,
                    })
                  }
                />
                <button
                  className={cx('codicon codicon-close', iconButton)}
                  aria-label="종료"
                  title="종료"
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
