import type { ReactNode } from 'react';
import { css, cx } from 'styled-system/css';

const title = css.raw({
  m: '0',
  mb: '2',
  fontSize: 'sm',
  fontWeight: 'semibold',
  textTransform: 'uppercase',
  color: 'fg.muted',
});

/** 아이콘만 있는 작은 버튼 */
export const iconButton = css({
  p: '1',
  borderWidth: 'none',
  borderRadius: 'md',
  bg: 'transparent',
  color: 'fg.muted',
  _hover: { bg: 'surface.hover', color: 'accent' },
  _disabled: { opacity: 'disabled', cursor: 'not-allowed' },
});

export interface SectionAction {
  /** codicon 이름 */
  icon: string;
  label: string;
  onClick: () => void;
}

/** 제목과 내용, action이 있으면 제목 오른쪽에 아이콘 버튼 */
export const Section = ({
  title: text,
  action,
  children,
}: {
  title: string;
  action?: SectionAction;
  children?: ReactNode;
}) => (
  <section className={css({ mt: '3' })}>
    {action === undefined ? (
      <h2 className={css(title)}>{text}</h2>
    ) : (
      <div
        className={css({
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: '2',
        })}
      >
        <h2 className={css(title, { mb: '0' })}>{text}</h2>
        <button
          className={cx(`codicon codicon-${action.icon}`, iconButton)}
          title={action.label}
          onClick={action.onClick}
        />
      </div>
    )}
    {children}
  </section>
);
