import type { GearMood } from '@clutch/core/gear/mood';
import { css } from 'styled-system/css';

import { GEAR_FACES } from './faces';

const faceStyle = css({
  flex: 'none',
  overflow: 'visible',
  '& .eyes': { transformOrigin: '40px 40px', animation: 'blink' },
  '&[data-busy=true] .ant': {
    transformOrigin: '40px 18px',
    animation: 'wiggle',
  },
});

/** 기분에 맞는 기어 얼굴, 일하는 중이면 더듬이 흔들기 */
export const GearFace = ({
  mood,
  size,
  busy = false,
}: {
  mood: GearMood;
  size: number;
  busy?: boolean;
}) => (
  <svg
    className={faceStyle}
    data-busy={busy}
    width={size}
    height={size}
    viewBox="-4 -4 88 88"
    fill="none"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: GEAR_FACES[mood] }}
  />
);
