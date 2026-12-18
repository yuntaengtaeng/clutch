import type { EnvGroupCard, McpCard } from '@clutch/protocol';

import { vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { EnvironmentFold } from '../environment/EnvironmentSection';
import { McpFold } from '../mcp/McpSection';

/** MCP와 환경을 한 줄씩, 새로고침은 둘 다 */
export const ConnectionsSection = ({
  mcp,
  environment,
}: {
  mcp: McpCard[] | undefined;
  environment: EnvGroupCard[] | undefined;
}) => (
  <Section
    title="연결"
    action={{
      icon: 'refresh',
      label: '새로고침',
      onClick: () => {
        vscode.postMessage({ type: 'refreshMcp' });
        vscode.postMessage({ type: 'refreshEnvironment' });
      },
    }}
  >
    <McpFold servers={mcp} />
    <EnvironmentFold groups={environment} />
  </Section>
);
