import type { OtherSessionCard } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import {
  placeText,
  SessionCard,
  stateLabel,
  statusColor,
} from '../../entities/session/SessionCard';
import { FoldGroup } from '../../features/fold-group/FoldGroup';
import { vscode } from '../../shared/api/host';

/** 프로젝트마다 가장 급한 상태 하나, others는 입력 대기가 먼저인 순서 */
const firstPerProject = (others: OtherSessionCard[]): OtherSessionCard[] =>
  others.filter(
    (session, index) =>
      others.findIndex((item) => item.project === session.project) === index,
  );

/** 다른 창의 세션, 접힌 한 줄에 프로젝트별 상태 점, 펼치면 카드 */
export const OtherProjects = ({ others }: { others: OtherSessionCard[] }) => (
  <FoldGroup
    foldKey="other-projects"
    summary={
      <>
        <span className={css({ color: 'fg.muted' })}>다른 프로젝트</span>
        {firstPerProject(others).map((session) => (
          <span
            key={session.project}
            className={css({
              display: 'inline-flex',
              alignItems: 'center',
              gap: '1',
              ml: '2',
            })}
          >
            <span
              aria-label={stateLabel(session)}
              className={cx(
                css({
                  display: 'inline-block',
                  w: '2',
                  h: '2',
                  borderRadius: 'full',
                }),
                statusColor({ status: session.status }),
              )}
            />
            {session.project}
          </span>
        ))}
        <span className={css({ ml: '2', color: 'fg.muted' })}>
          {others.length}
        </span>
      </>
    }
  >
    {others.map((session) => (
      <SessionCard
        key={session.sessionId}
        status={session.status}
        reason={session.reason}
        title={placeText(session.project, session.branch)}
        onClick={() =>
          vscode.postMessage({ type: 'openSessionFolder', root: session.root })
        }
      />
    ))}
  </FoldGroup>
);
