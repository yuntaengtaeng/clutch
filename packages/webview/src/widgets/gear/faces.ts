import type { GearMood } from '@clutch/core/gear/mood';

const LIME = '#a9ff3c';

const ANTENNA = `<g class="ant"><path d="M40 18q2-7 9-10" stroke="${LIME}" stroke-width="2.6" stroke-linecap="round"/><path d="M53.5 1 47 10h3.8l-1.8 6.3 6.6-9.4h-3.8z" fill="${LIME}" transform="rotate(18 51 9)"/></g>`;
const FEET = `<ellipse cx="31" cy="71" rx="6" ry="3.4" fill="${LIME}"/><ellipse cx="50" cy="71" rx="6" ry="3.4" fill="${LIME}"/>`;
/** 몸통과 두 볼 */
const BODY = `<path d="M13 45C13 25 25 17 40 17s27 8 27 28-10 25-27 25S13 64 13 45z" fill="${LIME}"/><ellipse cx="22" cy="52" rx="4" ry="2.4" fill="#7fd41f"/><ellipse cx="59" cy="50" rx="3.4" ry="2.2" fill="#7fd41f"/>`;

const LEFT_ARM_DOWN = `<ellipse cx="12" cy="52" rx="4" ry="7" transform="rotate(25 12 52)" fill="${LIME}"/>`;
const RIGHT_ARM_DOWN = `<ellipse cx="68" cy="52" rx="4" ry="7" transform="rotate(-25 68 52)" fill="${LIME}"/>`;
const RIGHT_ARM_FORWARD = `<ellipse cx="66" cy="50" rx="4" ry="6.5" transform="rotate(-60 66 50)" fill="${LIME}"/>`;
const ARMS_UP = `<ellipse cx="10" cy="34" rx="4" ry="8" transform="rotate(-30 10 34)" fill="${LIME}"/><ellipse cx="70" cy="34" rx="4" ry="8" transform="rotate(30 70 34)" fill="${LIME}"/>`;
const EYE_WHITES =
  '<circle cx="29" cy="40" r="9" fill="#fff"/><circle cx="52" cy="38" r="6.5" fill="#fff"/>';

/** 갸웃과 멍이 같이 쓰는 웃는 눈과 입 */
const SMILE = `${EYE_WHITES}<circle cx="31.5" cy="42" r="4" fill="#000"/><circle cx="49.5" cy="39.5" r="3" fill="#000"/><circle cx="32.8" cy="40.6" r="1.1" fill="#fff"/><path d="M35 54q5 6 10 0z" fill="#000"/><rect x="38.4" y="54" width="3" height="2.6" rx=".6" fill="#fff"/>`;
/** 안녕과 슝이 같이 쓰는 활짝 웃는 눈과 입 */
const GRIN = `${EYE_WHITES}<circle cx="31.5" cy="41" r="4" fill="#000"/><circle cx="50" cy="38.5" r="3" fill="#000"/><path d="M31 51q9 12 18 0z" fill="#000"/><rect x="38.4" y="51" width="3" height="2.6" rx=".6" fill="#fff"/>`;

interface FaceParts {
  arms: string;
  /** .eyes 안의 눈과 입 */
  eyes: string;
  /** 몸 뒤에 깔리는 그림 */
  behind?: string;
  /** 몸 밖 소품 */
  extra?: string;
  transform?: string;
  opacity?: string;
}

/** 공통 더듬이, 발, 몸통에 얼굴마다 다른 팔, 눈, 소품을 조합 */
const face = ({
  arms,
  eyes,
  behind = '',
  extra = '',
  transform = '',
  opacity = '1',
}: FaceParts): string =>
  `${behind}<g transform="${transform}" opacity="${opacity}">${ANTENNA}${FEET}${arms}${BODY}<g class="eyes">${eyes}</g></g>${extra}`;

/** 기어 얼굴 11가지 SVG 내용 (viewBox -4 -4 88 88), .ant는 더듬이, .eyes는 눈 */
export const GEAR_FACES: Record<GearMood, string> = {
  idle: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_DOWN}`,
    eyes: SMILE,
  }),
  hello: face({
    arms: `${LEFT_ARM_DOWN}<ellipse cx="70" cy="30" rx="4" ry="8" transform="rotate(30 70 30)" fill="${LIME}"/><path d="M76 18q3 4 0 8M79 15q5 7 0 14" stroke="${LIME}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>`,
    eyes: GRIN,
  }),
  looking: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_FORWARD}`,
    eyes: `${EYE_WHITES}<circle cx="25" cy="41" r="4" fill="#000"/><circle cx="48" cy="39" r="3" fill="#000"/><path d="M36 55h8" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>`,
    extra:
      '<circle cx="71" cy="40" r="6" stroke="#fff" stroke-width="2.4" fill="#ffffff22"/><path d="M67 45l-4 5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
  }),
  thinking: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_DOWN}`,
    eyes: `${EYE_WHITES}<circle cx="31" cy="35.5" r="4" fill="#000"/><circle cx="53" cy="34" r="3" fill="#000"/><path d="M34 56q3-3 6 0t6 0" stroke="#000" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    extra: `<circle cx="66" cy="22" r="2.2" fill="${LIME}"/><circle cx="71" cy="15" r="1.7" fill="${LIME}" opacity=".7"/><circle cx="75" cy="9" r="1.2" fill="${LIME}" opacity=".45"/>`,
  }),
  digging: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_FORWARD}`,
    eyes: `${EYE_WHITES}<circle cx="31" cy="44.5" r="4" fill="#000"/><circle cx="53" cy="41.5" r="3" fill="#000"/><path d="M35 55q5 3 10 0" stroke="#000" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    extra:
      '<path d="M70 52l8-22" stroke="#8a8a8a" stroke-width="2.4" stroke-linecap="round"/><path d="M74 58l6 2 3-8-6-2z" fill="#ddd"/><path d="M60 74q6-5 12-1" stroke="#8a8a8a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="64" cy="76" r="1.4" fill="#8a8a8a"/><circle cx="70" cy="77" r="1" fill="#8a8a8a"/>',
  }),
  pleased: face({
    arms: ARMS_UP,
    eyes: '<path d="M21 42q8-9 16 0M46 40q6-7 12 0" stroke="#000" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M31 51q9 12 18 0z" fill="#000"/><path d="M36 56q4 3 8 0" fill="#7fd41f"/>',
    behind: `<circle cx="52" cy="9" r="10" fill="${LIME}" opacity=".2"/>`,
    extra: `<path d="M72 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${LIME}"/>`,
  }),
  conflict: face({
    arms: ARMS_UP,
    eyes: '<circle cx="29" cy="40" r="10" fill="#fff"/><circle cx="52" cy="38" r="8" fill="#fff"/><circle cx="29" cy="40" r="2.2" fill="#000"/><circle cx="52" cy="38" r="2" fill="#000"/><ellipse cx="40" cy="56" rx="3.6" ry="4.4" fill="#000"/>',
    extra: `<text x="66" y="22" font-size="16" font-weight="800" fill="${LIME}" font-family="sans-serif">!</text>`,
  }),
  puzzled: face({
    arms: `<ellipse cx="14" cy="30" rx="4" ry="8" transform="rotate(-10 14 30)" fill="${LIME}"/>${RIGHT_ARM_DOWN}`,
    eyes: SMILE,
    extra: `<text x="64" y="22" font-size="16" font-weight="800" fill="${LIME}" font-family="sans-serif">?</text>`,
    transform: 'rotate(-10 40 45)',
  }),
  sweating: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_DOWN}`,
    eyes: '<path d="M23 35l9 6-9 6M57 34l-8 5 8 5" stroke="#000" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 57q6-5 12 0" stroke="#000" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    extra: '<path d="M62 22q4 6 0 8q-4-2 0-8z" fill="#cfe9ff"/>',
  }),
  dispatching: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_DOWN}`,
    eyes: GRIN,
    extra: `<path d="M2 36h8M0 44h10M3 52h7" stroke="${LIME}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
    transform: 'rotate(8 40 45)',
  }),
  sleeping: face({
    arms: `${LEFT_ARM_DOWN}${RIGHT_ARM_DOWN}`,
    eyes: '<path d="M21 42h15M45 40h12" stroke="#000" stroke-width="3" stroke-linecap="round"/><path d="M37 55h6" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>',
    extra: `<text x="60" y="22" font-size="11" font-weight="700" fill="${LIME}" font-family="sans-serif">z</text><text x="67" y="14" font-size="8" font-weight="700" fill="${LIME}" font-family="sans-serif">z</text>`,
    opacity: '0.6',
  }),
};
