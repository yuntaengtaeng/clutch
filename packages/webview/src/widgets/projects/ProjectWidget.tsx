import type {
  OtherSessionCard,
  PanelState,
  ProjectCard,
  ProjectMenuContext,
} from '@clutch/protocol';
import { normalizePath } from '@clutch/core/paths';
import { useEffect, useRef, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { statusColor } from '../../entities/session/SessionCard';
import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';

/** 프로젝트 이름 첫 글자, 머리글자 칸 */
const Initial = ({ name, current }: { name: string; current: boolean }) => (
  <span
    aria-hidden="true"
    className={css({
      flex: 'none',
      display: 'grid',
      placeItems: 'center',
      w: '6',
      h: '6',
      borderRadius: 'sm',
      bg: current ? 'accent' : 'surface.hover',
      color: current ? 'accent.fg' : 'fg',
      fontWeight: 'semibold',
    })}
  >
    {name.slice(0, 1).toUpperCase()}
  </span>
);

const waitDot = cx(
  css({ display: 'inline-block', w: '2', h: '2', borderRadius: 'full' }),
  statusColor({ status: 'waiting' }),
);

const ProjectRow = ({
  project,
  waiting = 0,
  onPick,
}: {
  project: ProjectCard;
  waiting?: number;
  onPick: () => void;
}) => {
  const menu: ProjectMenuContext = {
    webviewSection: 'project',
    projectId: project.id,
    projectMissing: project.missing,
    preventDefaultContextMenuItems: true,
  };
  return (
    <button
      // project-row, open, missing은 smoke 선택자
      className={cx(
        'project-row',
        project.isOpen && 'open',
        project.missing && 'missing',
        css({
          display: 'flex',
          alignItems: 'center',
          gap: '2',
          w: 'full',
          p: '2',
          borderWidth: 'none',
          borderRadius: 'md',
          bg: 'transparent',
          textAlign: 'left',
          _hover: { bg: 'surface.hover' },
          '&.open': { color: 'accent', fontWeight: 'semibold' },
          '&.missing': { opacity: 'dim' },
        }),
      )}
      title="클릭: 열린 창으로 이동, 없으면 새 창. Ctrl/Cmd+클릭: 현재 창"
      data-vscode-context={JSON.stringify(menu)}
      onClick={(event) => {
        vscode.postMessage({
          type: 'openProject',
          id: project.id,
          newWindow: !(event.ctrlKey || event.metaKey),
        });
        onPick();
      }}
    >
      <Initial name={project.name} current={project.isOpen} />
      <span className={css(ellipsis, { flex: '1' })}>{project.name}</span>
      <span
        className={css({
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '1',
          color: 'fg.muted',
        })}
      >
        {project.missing ? (
          '폴더 사라짐'
        ) : project.isOpen ? (
          <span className="codicon codicon-check" aria-label="이 창" />
        ) : (
          waiting > 0 && (
            <>
              <span className={waitDot} />
              대기 {waiting}
            </>
          )
        )}
      </span>
    </button>
  );
};

const groupTitle = css({ py: '1', px: '2', color: 'fg.muted' });

/** 머리줄의 지금 프로젝트, 누르면 이 창과 다른 프로젝트 목록. 다른 창 세션이 답을 기다리면 라임 점 표시 */
export const ProjectWidget = ({
  state,
  others,
}: {
  state: PanelState;
  others: OtherSessionCard[];
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const current = state.projects.find((project) => project.isOpen);
  const rest = state.projects.filter((project) => !project.isOpen);
  const waitingRoots = others
    .filter((session) => session.status === 'waiting')
    .map((session) => normalizePath(session.root));
  const waitingOf = (project: ProjectCard): number => {
    const path = normalizePath(project.path);
    return waitingRoots.filter((root) => root === path).length;
  };
  const anyWaiting = rest.some((project) => waitingOf(project) > 0);

  return (
    <div ref={ref} className={css({ minW: '0' })}>
      <button
        // project-widget은 smoke 선택자
        className={cx(
          'project-widget',
          css({
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: '2',
            maxW: 'full',
            h: '8',
            py: '0',
            pl: '1',
            pr: '2',
            border: 'base',
            borderRadius: 'md',
            bg: 'surface',
            fontWeight: 'semibold',
            _hover: { bg: 'surface.hover' },
          }),
        )}
        aria-expanded={open}
        title="프로젝트 바꾸기"
        onClick={() => setOpen(!open)}
      >
        {current === undefined ? (
          <span className={css({ pl: '1' })}>프로젝트</span>
        ) : (
          <>
            <Initial name={current.name} current />
            <span className={css(ellipsis)}>{current.name}</span>
          </>
        )}
        <span
          className={cx(
            'codicon codicon-chevron-down',
            css({ flex: 'none', color: 'fg.muted' }),
          )}
          aria-hidden="true"
        />
        {anyWaiting && (
          <span
            aria-label="다른 프로젝트가 답을 기다림"
            className={cx(
              waitDot,
              css({ position: 'absolute', top: '-1', right: '-1' }),
            )}
          />
        )}
      </button>
      {open && (
        <div
          // project-list는 smoke 선택자
          className={cx(
            'project-list',
            css({
              position: 'absolute',
              top: '12',
              left: '2',
              right: '2',
              zIndex: 'float',
              p: '2',
              border: 'base',
              borderRadius: 'lg',
              bg: 'sheet',
              boxShadow: 'float',
            }),
          )}
        >
          {current !== undefined && (
            <>
              <div className={groupTitle}>이 창</div>
              <ProjectRow project={current} onPick={close} />
            </>
          )}
          {rest.length > 0 && <div className={groupTitle}>다른 프로젝트</div>}
          {rest.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              waiting={waitingOf(project)}
              onPick={close}
            />
          ))}
          <button
            className={css({
              display: 'flex',
              alignItems: 'center',
              gap: '2',
              w: 'full',
              mt: '1',
              p: '2',
              borderWidth: 'none',
              borderRadius: 'md',
              bg: 'transparent',
              color: 'fg.muted',
              textAlign: 'left',
              _hover: { bg: 'surface.hover', color: 'fg' },
            })}
            onClick={() => {
              vscode.postMessage({ type: 'addProject' });
              close();
            }}
          >
            <span className="codicon codicon-add" aria-hidden="true" />
            프로젝트 추가
          </button>
        </div>
      )}
    </div>
  );
};
