import type {
  ProjectCard as Project,
  ProjectMenuContext,
} from '@clutch/protocol';
import type { MouseEvent } from 'react';
import { css, cva, cx } from 'styled-system/css';

const card = cva({
  base: {
    flex: 'none',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '1',
    minW: 'cardMin',
    py: '2',
    px: '3',
    border: 'base',
    borderRadius: 'md',
    bg: 'surface',
    textAlign: 'left',
    _hover: { bg: 'surface.hover' },
  },
  variants: {
    open: { true: { borderColor: 'accent' } },
    missing: { true: { opacity: 'dim' } },
  },
});

export const ProjectCard = ({
  project,
  onOpen,
}: {
  project: Project;
  onOpen: (event: MouseEvent) => void;
}) => {
  const menu: ProjectMenuContext = {
    webviewSection: 'project',
    projectId: project.id,
    projectMissing: project.missing,
    preventDefaultContextMenuItems: true,
  };
  return (
    <button
      // card, open, missing은 smoke 선택자
      className={cx(
        'card',
        project.isOpen && 'open',
        project.missing && 'missing',
        card({ open: project.isOpen, missing: project.missing }),
      )}
      title="클릭: 열린 창으로 이동, 없으면 새 창. Ctrl/Cmd+클릭: 현재 창"
      data-vscode-context={JSON.stringify(menu)}
      onClick={onOpen}
    >
      <span className={css({ fontWeight: 'semibold' })}>{project.name}</span>
      <span className={css({ color: 'fg.muted' })}>
        {project.missing ? '폴더 사라짐' : project.category}
      </span>
    </button>
  );
};
