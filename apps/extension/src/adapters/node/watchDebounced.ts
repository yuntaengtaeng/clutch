import { watch } from 'node:fs';

import type { Subscription } from '@clutch/core/ports/TerminalGateway';

/** 폴더가 바뀌면 잠잠해진 뒤 한 번 알림 */
export const watchDebounced = (
  dir: string,
  options: { delayMs: number; recursive?: boolean },
  listener: () => void,
): Subscription => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const watcher = watch(dir, { recursive: options.recursive }, () => {
    clearTimeout(timer);
    timer = setTimeout(listener, options.delayMs);
  });
  return {
    dispose: () => {
      clearTimeout(timer);
      watcher.close();
    },
  };
};
