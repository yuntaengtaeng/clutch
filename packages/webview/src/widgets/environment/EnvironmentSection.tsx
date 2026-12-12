import type { EnvGroupCard } from '@clutch/protocol';
import { css } from 'styled-system/css';

import { FoldGroup } from '../../features/fold-group/FoldGroup';
import { vscode } from '../../shared/api/host';
import { FileRow } from '../../shared/ui/FileRow';
import { Section } from '../../shared/ui/Section';
import { Skeleton } from '../../shared/ui/Skeleton';
import { ellipsis, list } from '../../shared/ui/styles';

const openFile = (path: string) =>
  vscode.postMessage({ type: 'openFile', path });

export const EnvironmentSection = ({
  groups,
}: {
  groups: EnvGroupCard[] | undefined;
}) => (
  <Section
    title="환경"
    action={{
      icon: 'refresh',
      label: '새로고침',
      onClick: () => vscode.postMessage({ type: 'refreshEnvironment' }),
    }}
  >
    {groups === undefined ? (
      <Skeleton rows={3} />
    ) : (
      <div className={list}>
        {groups.map((group) => (
          <FoldGroup
            key={group.title}
            foldKey={`env:${group.title}`}
            summary={
              group.failed
                ? `${group.title} (읽지 못함)`
                : `${group.title} ${group.items.length}`
            }
          >
            {group.items.map((item) => (
              <FileRow key={item.name} file={item.file} onOpen={openFile}>
                <span
                  className={css(ellipsis, {
                    flex: '1',
                    fontWeight: 'semibold',
                  })}
                >
                  {item.name}
                </span>
                <span className={css({ flex: 'none', color: 'fg.muted' })}>
                  {item.detail ?? ''}
                </span>
              </FileRow>
            ))}
          </FoldGroup>
        ))}
      </div>
    )}
  </Section>
);
