import type { EnvGroupCard } from '../../panel/messages';
import { el, fileRow, foldGroup, refreshableSection, skeleton } from '../dom';
import { vscode } from '../vscodeApi';

const renderEnvItem = (item: EnvGroupCard['items'][number]): HTMLElement =>
  fileRow(
    item.file,
    el('span', 'list-title', item.name),
    el('span', 'list-detail', item.detail ?? ''),
  );

const renderEnvGroup = (group: EnvGroupCard): HTMLElement =>
  foldGroup(
    `env:${group.title}`,
    group.failed
      ? `${group.title} (읽지 못함)`
      : `${group.title} ${group.items.length}`,
    group.items.map(renderEnvItem),
  );

export const renderEnvironment = (
  groups: EnvGroupCard[] | undefined,
): HTMLElement =>
  refreshableSection(
    '환경',
    () => vscode.postMessage({ type: 'refreshEnvironment' }),
    groups === undefined
      ? skeleton(3)
      : el('div', 'list', ...groups.map(renderEnvGroup)),
  );
