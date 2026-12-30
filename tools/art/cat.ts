import { Pixels } from './pixels.ts';

import { CAT_SIZE } from '../../src/shared/spriteSize.ts';
export type Facing = 'side' | 'down' | 'up';

export interface CatPose {
  /** 0 to 1 through the stride. */
  phase: number;
  /** How far the legs swing. 0 stands still. */
  swing: number;
  /** Extra body length at a run or in the air. */
  stretch: number;
  /** Moves the body up (negative) or down. */
  bob: number;
  tail: number;
  blink?: boolean;
  /** Front and back paws thrown out in a leap. */
  leap?: number;
  /** Looks down, for gnawing and pawing at things. */
  nod?: number;
  sit?: boolean;
  peek?: boolean;
}

const wave = (phase: number, offset = 0): number => Math.sin((phase + offset) * Math.PI * 2);

// One character per pixel. The two ears and the streak down the nose stay
// aligned as the head bobs. The scarf and paws move independently.
const fur = {
  k: '#17132c',
  w: '#fff9db',
  s: '#eab890',
  n: '#393256',
  v: '#756b94',
  r: '#fa493b',
  b: '#a12542',
  h: '#ff9973',
  y: '#ffb72f',
};
const side = [
  '...w.........n...',
  '...ww..rrr..nn...',
  '...whwwwwwvvhn...',
  '...whhwwwnnnnn...',
  '...wwwwwwwnnnnn..',
  '..rrrwwwwwnnnnn..',
  '.rhbrbwwkwwnnkn..',
  '.rbyrbwwkwwnnkn..',
  '.rbbbrwwywwnnyw..',
  '..bbrnwhhwwkwwwkk',
  '...nnwwwwwkwkww..',
  '.....sswwwwwws...',
  '......brrrrrb....',
  '.......bbbyb.....',
];
const front = [
  '..w...........n..',
  '..ww..rrrrr..nn..',
  '..whwwwwwwvvvhn..',
  '..whhwwwwnnnhhn..',
  '..wwwwwwwwnnnnn..',
  '.rrwwwwwwwnnnnrr.',
  'hrbwwkwwwwnknnbrh',
  'rrbwwkwwwwnknnbrr',
  'rbbwwywwwwnywnbbr',
  '.bbwhhwwkwwwhwbb.',
  '...wwwwkwkwwww...',
  '....sswwwwwss....',
  '.....brrrrrb.....',
  '......bbybb......',
];
const back = [
  '..n...........w..',
  '..nn.........ww..',
  '..nvnnvvvvwwwsw..',
  '..nvvvrrrrrvwww..',
  '..nvrrbbbbbrrww..',
  '.rrrbnnnnnwwbrrr.',
  'hrbnnnnnnnwwwwbrh',
  'rrbnnnnnnwwwwwbrr',
  'rbbnnnnwwwwwwwbbr',
  '.bbnnnwwwwwwssbb.',
  '...nnwwwwwwsss...',
  '....nsswsssss....',
  '.....brrrrrb.....',
  '......bbbbb......',
];
const tails = [
  ['.ww....', 'wwww...', 'nss....', 'nnn....', '.vnn...', '..vnn..', '...nnnn'],
  ['..ww...', '.www...', '.nnn...', '.nvn...', '.nvn...', '..vnn..', '...nnnn'],
  ['...ww..', '..www..', '..nnn..', '..nvn..', '..nvn..', '..nvn..', '...nnnn'],
];
const walk = [
  ['.ww....www.', '.ww....www.', 'www....www.'],
  ['..ww...www.', '..ww..wwww.', '..www.www..'],
  ['...ww.ww...', '...ww.ww...', '......www..'],
  ['..ww...ww..', '..ww...ww..', '.www...www.'],
  ['.ww.....ww.', '.ww.....ww.', 'www.....www'],
  ['.ww.....ww.', '.ww....ww..', 'www....www.'],
  ['.ww....ww..', '.www...ww..', '.......www.'],
  ['.ww....www.', '.ww....www.', '.www...www.'],
];
export function drawCat(f: Facing, o: CatPose): Pixels {
  const p = new Pixels(CAT_SIZE.w, CAT_SIZE.h),
    cx = CAT_SIZE.w / 2,
    g = CAT_SIZE.ground;
  const rear = f === 'up',
    profile = f === 'side',
    sitting = !!o.sit;
  const i = Math.floor(o.phase * 8) % 8,
    fast = o.swing > 4;
  const y = g - 7 + Math.round(o.bob),
    x = cx - 6;
  const hx = cx - 8 + (profile ? (sitting ? 1 : 5) : 0),
    hy = y - 12 + (o.nod ? Math.round(o.nod * 3) : 0) - (sitting ? 1 : 0);
  if (!rear && !o.peek) {
    const t = o.tail < -0.5 ? 0 : o.tail > 0.5 ? 2 : 1;
    if (fast || o.leap) p.text(['wwnnn....', 'wwwvnnnn.', '..nnvvnnn', '.....nnnn'], fur, x - 9, y);
    else p.text(tails[t]!, fur, x - (profile ? 6 : 7), y - 4);
  }
  if (profile && !sitting) {
    if (o.leap) p.text(['...ss.........ss', '..www..........ww', 'www.............ww'], fur, x - 3, y + 3);
    else {
      const legs = walk[o.swing ? i : 0]!;
      p.text(walk[(i + 4) % 8]!, { w: fur.s }, x + 2, g - 5);
      p.text(legs, fur, x, g - 3);
    }
    p.text(['..nnnnwwwww..', '.nvnnnnwwwww.', 'nvnnnnwwwwwww', 'wwnnwwwwwwwww', 'wwwwwwwwwwwww', 'wssssssssssw.'], fur, x, y - 1);
    if (fast || o.leap) p.text(['rrrrb..', '..rrrrb', '....bbb'], fur, x - 3, y - 3);
  } else {
    p.text(['..nnnnww..', '.nvnnnwww.', '.nnnnwwww.', 'nnnnnwwwws', 'nnnnnwwwws', '.nnnwwwws.'], fur, cx - 5, y - 1);
    const d = Math.round(wave(o.phase) * Math.min(o.swing, 2));
    for (const sign of [-1, 1]) p.text(['sww', 'www', 'www'], fur, cx - 1 + sign * 3, g - 3 - Math.max(0, sign * d) - (o.leap ? 1 : 0));
  }
  p.text(rear ? back : profile ? side : front, fur, hx, hy);
  if (o.blink && !rear) {
    for (const a of profile ? [8, 13] : [5, 11]) p.rect(hx + a, hy + 6, 1, 3, a > 9 ? fur.n : fur.w).rect(hx + a - 1, hy + 8, 3, 1, fur.k);
  }
  if (rear) p.text(['...ww', '..www', '..nv.', '.nnv.', 'nnn..', 'nn...'], fur, cx - 1 + Math.sign(Math.round(o.tail)), y + 1);
  return p.outline(fur.k);
}

/** Every cat frame, named `cat_<action>_<facing>_<n>`. */
export function catFrames(): Record<string, Pixels> {
  const frames: Record<string, Pixels> = {};
  const loop = (name: string, count: number, pose: (t: number, i: number) => CatPose): void => {
    for (const facing of ['side', 'down', 'up'] as const) {
      for (let i = 0; i < count; i++) frames[`cat_${name}_${facing}_${i}`] = drawCat(facing, pose(i / count, i));
    }
  };
  loop('idle', 8, (t, i) => ({ phase: 0, swing: 0, stretch: 0, bob: t > 0.25 && t < 0.75 ? 0.5 : 0, tail: wave(t) * 1.6, blink: i === 6 }));
  loop('walk', 8, (t) => ({ phase: t, swing: 2.6, stretch: 0, bob: -Math.abs(wave(t)) * 0.7, tail: wave(t, 0.1) * 1.3 }));
  loop('sprint', 6, (t) => ({ phase: t, swing: 5, stretch: 1.4 + wave(t) * 1.2, bob: -Math.abs(wave(t)) * 1.7, tail: 2.2 + wave(t) }));
  loop('leap', 2, (_, i) => ({ phase: 0, swing: 0, stretch: 2.2, bob: -1, tail: i === 0 ? 2.6 : -1.6, leap: i === 0 ? 1 : 0.55 }));
  loop('gnaw', 4, (t) => ({ phase: 0, swing: 0, stretch: 0, bob: 0.6, tail: wave(t) * 2.2, nod: 0.7 + wave(t) * 0.45 }));
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    frames[`cat_sit_side_${i}`] = drawCat('side', {
      phase: 0,
      swing: 0,
      stretch: 0,
      bob: 0,
      tail: wave(t) * 1.8,
      sit: true,
      blink: i === 3 || i === 4,
      nod: 0,
    });
  }
  return frames;
}
