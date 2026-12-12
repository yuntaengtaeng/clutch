import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

import { rowBox } from './styles';

const style = css(rowBox, { _hover: { bg: 'surface.hover' } });

/** onOpen이 있으면 누르면 여는 행, 없으면 표시만 */
export const FileRow = ({
  file,
  onOpen,
  children,
}: {
  file: string | undefined;
  onOpen: (file: string) => void;
  children: ReactNode;
}) =>
  file === undefined ? (
    <div className={style}>{children}</div>
  ) : (
    <button className={style} title={file} onClick={() => onOpen(file)}>
      {children}
    </button>
  );
