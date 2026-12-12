import type { GearCard } from '@clutch/protocol';
import { useState } from 'react';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { Section } from '../../shared/ui/Section';
import { ellipsis } from '../../shared/ui/styles';
import { GearFace } from './GearFace';
import { countPill, GearSheet } from './GearSheet';

/** 기어 한 줄, 누르면 시트 */
export const GearSection = ({ gear }: { gear: GearCard }) => {
  const [open, setOpen] = useState(false);
  if (!gear.enabled) return null;
  const alert = gear.openCount > 0;
  const close = () => {
    setOpen(false);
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
        aria-expanded={open}
        title={gear.moodLabel}
        onClick={() => setOpen(true)}
      >
        <GearFace mood={gear.mood} size={32} busy={gear.busy} />
        <span className={css(ellipsis, { flex: '1' })}>{gear.line}</span>
        {alert && <span className={countPill}>{gear.openCount}</span>}
      </button>
      {open && <GearSheet gear={gear} onClose={close} />}
    </Section>
  );
};
