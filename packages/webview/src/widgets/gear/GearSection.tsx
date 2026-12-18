import type { GearCard } from '@clutch/protocol';
import { useEffect, useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { ellipsis } from '../../shared/ui/styles';
import { GearFace } from './GearFace';
import { countPill, GearSheet } from './GearSheet';

/** row: 기어 버튼을 누름, request: 확장이 대화 화면으로 엶 */
export type GearSheetOpen = false | 'row' | 'request';

/** 스크롤이 멈추고 기어를 다시 진하게 할 때까지 */
const SCROLL_REST_MS = 400;

/** 스크롤하는 동안 true, 떠 있는 버튼이 가린 내용이 비쳐 보이게 */
const useScrolling = (): boolean => {
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(timer);
      timer = setTimeout(() => setScrolling(false), SCROLL_REST_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
    };
  }, []);
  return scrolling;
};

/**
 * 아래 버튼 줄 위 오른쪽에 떠 있는 기어, 평소에는 동그라미, 열린 알림이 있으면 문장과 수를 담은 알약
 * 누르면 시트, 확장이 열면 대화 화면과 입력창 포커스부터, sheetKey가 바뀌면 시트를 새로 그림
 */
export const GearSection = ({
  gear,
  open,
  sheetKey,
  onOpenChange,
}: {
  gear: GearCard;
  open: GearSheetOpen;
  sheetKey: number;
  onOpenChange: (open: GearSheetOpen) => void;
}) => {
  const scrolling = useScrolling();
  if (!gear.enabled) return null;
  const alert = gear.openCount > 0;
  const close = () => {
    onOpenChange(false);
    vscode.postMessage({ type: 'gearSeen' });
  };
  return (
    <>
      <button
        // gear-fab은 smoke 선택자
        className={cx(
          'gear-fab',
          css({
            position: 'fixed',
            right: '4',
            bottom: '16',
            zIndex: 'float',
            display: 'flex',
            alignItems: 'center',
            gap: '2',
            maxW: 'fab',
            h: '12',
            py: '0',
            px: '2',
            border: 'base',
            borderColor: 'accent.line',
            borderRadius: 'full',
            bg: 'surface',
            boxShadow: 'float',
            fontWeight: 'semibold',
            transitionProperty: 'opacity',
            transitionDuration: 'step',
            _hover: { bg: 'surface.hover' },
            '&[data-alert=true]': { borderColor: 'accent', pr: '3' },
            '&[data-scrolling=true]': { opacity: 'dim' },
          }),
        )}
        data-alert={alert}
        data-scrolling={scrolling}
        aria-expanded={open !== false}
        aria-label="기어"
        title={alert ? gear.line : gear.moodLabel}
        onClick={() => onOpenChange('row')}
      >
        <GearFace mood={gear.mood} size={32} busy={gear.busy} />
        {alert && (
          <>
            <span className={css(ellipsis, { minW: '0' })}>{gear.line}</span>
            <span className={countPill}>{gear.openCount}</span>
          </>
        )}
      </button>
      {open !== false && (
        <GearSheet
          key={sheetKey}
          gear={gear}
          focusInput={open === 'request'}
          onClose={close}
        />
      )}
    </>
  );
};
