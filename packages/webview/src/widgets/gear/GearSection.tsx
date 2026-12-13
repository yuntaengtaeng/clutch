import type { GearCard } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { ellipsis } from '../../shared/ui/styles';
import { GearFace } from './GearFace';
import { countPill, GearSheet } from './GearSheet';

/** row: 기어 줄을 누름, request: 확장이 대화 화면으로 엶 */
export type GearSheetOpen = false | 'row' | 'request';

/** 기어 한 줄, 누르면 시트. 확장이 열면 대화 화면과 입력창 포커스부터, sheetKey가 바뀌면 시트를 새로 그림 */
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
  if (!gear.enabled) return null;
  const alert = gear.openCount > 0;
  const close = () => {
    onOpenChange(false);
    vscode.postMessage({ type: 'gearSeen' });
  };
  return (
    <Section title="기어">
      <button
        className={cx(
          'gear-row',
          css({
            display: 'flex',
            alignItems: 'center',
            gap: '2',
            w: 'full',
            py: '1',
            px: '2',
            border: 'base',
            borderRadius: 'lg',
            bg: 'surface',
            color: 'fg.muted',
            textAlign: 'left',
            cursor: 'pointer',
            _hover: { bg: 'surface.hover' },
            '&[data-alert=true]': { borderColor: 'accent.line', color: 'fg' },
          }),
        )}
        data-alert={alert}
        aria-expanded={open !== false}
        title={gear.moodLabel}
        onClick={() => onOpenChange('row')}
      >
        <GearFace mood={gear.mood} size={32} busy={gear.busy} />
        <span className={css(ellipsis, { flex: '1' })}>{gear.line}</span>
        {alert && <span className={countPill}>{gear.openCount}</span>}
      </button>
      {open !== false && (
        <GearSheet
          key={sheetKey}
          gear={gear}
          focusInput={open === 'request'}
          onClose={close}
        />
      )}
    </Section>
  );
};
