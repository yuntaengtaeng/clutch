import type { EnvGroupCard } from '@clutch/protocol';
import { css } from 'styled-system/css';

import { FoldGroup } from '../../features/fold-group/FoldGroup';
import { openFile } from '../../shared/api/host';
import { FileRow } from '../../shared/ui/FileRow';
import { Skeleton } from '../../shared/ui/Skeleton';
import { ellipsis, list } from '../../shared/ui/styles';

const summaryOf = (groups: EnvGroupCard[] | undefined): string => {
  if (groups === undefined) return '읽는 중';
  if (groups.length === 0) return '없음';
  return groups
    .map((group) =>
      group.failed
        ? `${group.title} 읽지 못함`
        : `${group.title} ${group.items.length}`,
    )
    .join(' · ');
};

/** 접힌 한 줄에 그룹별 수, 펼치면 그룹 */
export const EnvironmentFold = ({
  groups,
}: {
  groups: EnvGroupCard[] | undefined;
}) => (
  <FoldGroup
    foldKey="environment"
    summary={
      <>
        환경{' '}
        <span className={css({ color: 'fg.muted' })}>{summaryOf(groups)}</span>
      </>
    }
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
  </FoldGroup>
);
