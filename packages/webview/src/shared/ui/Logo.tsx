import { css } from 'styled-system/css';

/** 네 귀퉁이 괄호와 번개, apps/extension/media/clutch.svg와 같은 모양 */
export const Logo = () => (
  <svg
    className={css({ w: '4', h: '4', color: 'accent', flex: 'none' })}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 8V5h3" />
    <path d="M16 5h3v3" />
    <path d="M19 16v3h-3" />
    <path d="M8 19H5v-3" />
    <path
      d="M14.5 2.5 7.5 13h4.3l-2 8.5 7-10.5h-4.3z"
      fill="currentColor"
      strokeWidth="1"
    />
  </svg>
);
