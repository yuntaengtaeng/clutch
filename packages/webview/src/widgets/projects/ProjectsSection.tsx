import { ALL_CATEGORY, filterByCategory } from '@clutch/core/projects/project';
import type { PanelState } from '@clutch/protocol';
import { useState } from 'react';
import { css, cva } from 'styled-system/css';

import { ProjectCard } from '../../entities/project/ProjectCard';
import { updateState, vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { emptyText } from '../../shared/ui/styles';

const EMPTY_GUIDE = '프로젝트 없음. 오른쪽 위 + 버튼으로 폴더를 골라 추가';

const chip = cva({
  base: {
    py: '1',
    px: '3',
    border: 'base',
    borderRadius: 'full',
    bg: 'transparent',
    color: 'fg.muted',
    _hover: { color: 'fg' },
  },
  variants: {
    selected: {
      true: {
        borderColor: 'accent',
        bg: 'accent',
        color: 'accent.fg',
        fontWeight: 'semibold',
        _hover: { color: 'accent.fg' },
      },
    },
  },
});

export const ProjectsSection = ({ state }: { state: PanelState }) => {
  const [chosen, setChosen] = useState(
    () => vscode.getState()?.category ?? ALL_CATEGORY,
  );
  const categories = [...state.categories, ALL_CATEGORY];
  // 고른 분류가 사라졌으면 전체
  const selected = categories.includes(chosen) ? chosen : ALL_CATEGORY;
  const visible = filterByCategory(state.projects, selected);
  const select = (category: string) => {
    setChosen(category);
    updateState({ category });
  };
  return (
    <Section
      title="프로젝트"
      action={{
        icon: 'add',
        label: '프로젝트 추가',
        onClick: () => vscode.postMessage({ type: 'addProject' }),
      }}
    >
      <div
        className={css({
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1',
          mb: '2',
        })}
      >
        {categories.map((name) => (
          <button
            key={name}
            className={chip({ selected: name === selected })}
            onClick={() => select(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className={emptyText}>{EMPTY_GUIDE}</p>
      ) : (
        <div
          className={css({
            display: 'flex',
            gap: '2',
            overflowX: 'auto',
            pb: '1',
          })}
        >
          {visible.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpen={(event) =>
                vscode.postMessage({
                  type: 'openProject',
                  id: project.id,
                  newWindow: !(event.ctrlKey || event.metaKey),
                })
              }
            />
          ))}
        </div>
      )}
    </Section>
  );
};
