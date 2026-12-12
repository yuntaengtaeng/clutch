import type { ClaudeLink } from '../../claude/claudeLink';
import type { PanelSection, PostMessage } from '../panelSection';

/** 설정 > Claude 연결, 바꾼 뒤 상태를 다시 읽어 전송 */
export const createClaudeLinkSection = (deps: {
  post: PostMessage;
  link: ClaudeLink;
  /** 훅이 바뀌면 세션 안내도 갱신 */
  onChange: () => Promise<void>;
}) => {
  const postLink = async () =>
    deps.post({ type: 'claudeLink', link: await deps.link.state() });
  const after = async () => {
    await postLink();
    await deps.onChange();
  };
  const section = {
    handlers: {
      setClaudeLink: async ({ part, on }) => {
        try {
          await deps.link.set(part, on);
        } finally {
          await after();
        }
      },
      resetClaudeLink: async () => {
        try {
          await deps.link.reset();
        } finally {
          await after();
        }
      },
    },
    onReady: postLink,
  } satisfies PanelSection;
  return { ...section, postLink };
};
