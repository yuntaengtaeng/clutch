import { loadEnvironment, type EnvDeps } from '../../../core/env/environment';
import type { PanelSection, PostMessage } from '../panelSection';
import { cachedList } from './cachedList';

export interface EnvironmentSectionDeps {
  post: PostMessage;
  env: EnvDeps;
}

export const createEnvironmentSection = (deps: EnvironmentSectionDeps) => {
  const postEnvironment = cachedList(
    () => loadEnvironment(deps.env),
    (groups) => deps.post({ type: 'environment', groups }),
  );

  return {
    handlers: { refreshEnvironment: () => postEnvironment(true) },
    onReady: () => postEnvironment(false),
  } satisfies PanelSection;
};
