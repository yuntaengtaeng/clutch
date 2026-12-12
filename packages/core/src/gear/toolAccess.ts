import { mcpRule } from '../claude/claudeLink';

/**
 * 고른 서버는 서버 단위로 모두 허용, 나머지 서버는 서버 단위로 차단
 * 차단한 서버의 도구 설명은 모델에 실리지 않아 토큰 절약
 */
export const serverPermissions = (
  sources: readonly string[],
  servers: readonly string[],
): { allow: string[]; deny: string[] } => {
  return {
    allow: sources.map(mcpRule),
    deny: servers.filter((server) => !sources.includes(server)).map(mcpRule),
  };
};
