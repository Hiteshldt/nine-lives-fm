import { both, capsule, ellipse, Pixels, poly } from './pixels.ts';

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
export type Fur = Record<'k' | 'w' | 's' | 'n' | 'v' | 'r' | 'b' | 'h' | 'y' | 'J', string>;
const TUNA: Fur = {
  k: '#17132c',
  w: '#fff9db',
  s: '#eab890',
  n: '#393256',
  v: '#756b94',
  r: '#fa493b',
  b: '#a12542',
  h: '#ff9973',
  y: '#ffb72f',
  J: '#b86a22',
};
const side = [
  '.....rrrrrr......',
  '...rrhhhhhrrr....',
  '..rrrrrrrrrrrr...',
  '..r.wyyyyyyyn.r..',
  '....wwyyJJyynn...',
  '....whwyyyyvhn...',
  '....wwwwyynnnn...',
  '...wwwwwwwnnnnn..',
  '..nnwwwwwwnnnnn..',
  '..nnnwwwkwwnnkn..',
  '..nnnwwwkwwnnkn..',
  '..nnnwwwywwnnyw..',
  '..nnnnwhhwwkwwwkk',
  '...nnwwwwwkwkww..',
  '.....sswwwwwws...',
  '......brrrrrb....',
  '.......bbbyb.....',
];
const front = [
  '.......rrr.......',
  '......rrhrr......',
  '......rrhrr......',
  '..w..yyyryyy..n..',
  '..wwyyyJJJyyynn..',
  '..whwyyyyyyyvhn..',
  '..whhwwyJynnhhn..',
  '..wwwwwwywnnnnn..',
  '..wwwwwwywnnnnn..',
  '..wwwkwwwwnknnn..',
  '..wwwkwwwwnknnn..',
  '..wwwywwwwnywnn..',
  '..wwhhwwkwwwhww..',
  '...wwwwkwkwwww...',
  '....sswwwwwss....',
  '.....brrrrrb.....',
  '......bbybb......',
];
const back = [
  '.......rrr.......',
  '......rhhhr......',
  '......rhhhr......',
  '..n..yyrrryy..w..',
  '..nnyyyrrryyyww..',
  '..nvyyJrrrJyywsw.'.slice(0, 17),
  '..nvnyyrrryywww..',
  '..nnnnnrrrwwwww..',
  '..nnnnnnnwwwwww..',
  '..nnnnnnnwwwwww..',
  '..nnnnnnwwwwwww..',
  '..nnnnwwwwwwwss..',
  '..nnnwwwwwwwsss..',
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
/** The same head with nothing on it. */
const bare = (rows: string[]): string[] => rows.map((row, y) => (y < 3 ? '' : y > 13 ? row : [...row].map((c, x) => ('ryhJb'.includes(c) && y < 9 ? (y === 3 ? '.' : x < 9 ? 'w' : 'n') : c)).join('')));

/** What's on his head. Tuna wears a soup bowl. The archer has a felt cap with a feather in it, and the mage has the hat. */
export type Hat = 'helmet' | 'none' | 'cap' | 'wizard';
const CAPS: Record<'cap' | 'wizard', { top: number; side: string[]; down: string[]; up: string[] }> = {
  cap: {
    top: -2,
    side: ['..ff.............', '...fff...........', '....fffggg.......', '.....gfgggggg....', '....ggggggggggg..', '...GGGGGGGGGGGGG.'],
    down: ['...........ff....', '..........ff.....', '......gggfff.....', '.....gggggfg.....', '....ggggggggg....', '...GGGGGGGGGGG...'],
    up: ['....ff...........', '.....ff..........', '.....fffggg......', '.....gfggggg.....', '....ggggggggg....', '...GGGGGGGGGGG...'],
  },
  wizard: {
    top: -5,
    side: ['...gg............', '...gggg..........', '....ggggg........', '.....ggggg.......', '.....ggygggg.....', '....gggggggg.....', '....gggggyggg....', '....yyyyyyyyy....', '..GGGGGGGGGGGGGG.'],
    down: ['..........gg.....', '........gggg.....', '.......ggggg.....', '.......ggggg.....', '......gggyggg....', '......ggggggg....', '.....ggygggggg...', '.....yyyyyyyyy...', '..GGGGGGGGGGGGG..'],
    up: ['.....gg..........', '.....gggg........', '.....ggggg.......', '.....gygggg......', '....ggggggg......', '....ggggggg......', '...gggggygggg....', '...yyyyyyyyyy....', '..GGGGGGGGGGGGG..'],
  },
};
export interface Outfit { fur: Fur; hat: Hat; cap?: Record<'g' | 'G' | 'f' | 'y', string> }

/** Only Tuna gets the helmet drawn on. Everyone else starts bareheaded. */
export function drawCat(f: Facing, o: CatPose, fur: Fur = TUNA, on: boolean | Hat = true, cap?: Outfit['cap']): Pixels {
  const wears: Hat = on === true ? 'helmet' : on === false ? 'none' : on, hat = wears !== 'none';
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
    hy = y - 15 + (o.nod ? Math.round(o.nod * 3) : 0) - (sitting ? 1 : 0);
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
    if (hat && (fast || o.leap)) p.text(['rrrrb..', '..rrrrb', '....bbb'], fur, x - 3, y - 3);
  } else {
    p.text(['..nnnnww..', '.nvnnnwww.', '.nnnnwwww.', 'nnnnnwwwws', 'nnnnnwwwws', '.nnnwwwws.'], fur, cx - 5, y - 1);
    const d = Math.round(wave(o.phase) * Math.min(o.swing, 2));
    for (const sign of [-1, 1]) p.text(['sww', 'www', 'www'], fur, cx - 1 + sign * 3, g - 3 - Math.max(0, sign * d) - (o.leap ? 1 : 0));
  }
  if (rear && hat) p.text(['.rrrrrrrr.', 'rrrrrrrrrb', 'rrrhrrrrrb', 'rrrrrhrrrb', 'rrrrrrrrbb', 'rbrrrbrrbb', 'bb.rbb.bb.'], fur, cx - 5, y - 1 + (o.swing ? i % 2 : 0));
  const head = rear ? back : profile ? side : front;
  p.text(wears === 'helmet' ? head : bare(head), fur, hx, hy);
  if (cap && (wears === 'cap' || wears === 'wizard')) p.text(CAPS[wears][f], cap, hx, hy + CAPS[wears].top + (wears === 'cap' ? 1 : 0));
  if (o.blink && !rear) {
    for (const a of profile ? [8, 13] : [5, 11]) p.rect(hx + a, hy + 9, 1, 3, a > 9 ? fur.n : fur.w).rect(hx + a - 1, hy + 11, 3, 1, fur.k);
  }
  if (rear) p.text(['...ww', '..www', '..nv.', '.nnv.', 'nnn..', 'nn...'], fur, cx - 1 + Math.sign(Math.round(o.tail)), y + 1);
  return p.outline(fur.k);
}

/** The other two, and what they wear. */
const ARCHER: Outfit = { hat: 'cap', fur: { k: '#1c1430', w: '#fff3dc', s: '#eab07c', n: '#d9743a', v: '#ffae66', r: '#4f9a4a', b: '#2c5f3c', h: '#9ad070', y: '#ffd76a', J: '#a5683a' }, cap: { g: '#5cab4e', G: '#35703f', f: '#ff5a4a', y: '#ffd76a' } };
const MAGE: Outfit = { hat: 'wizard', fur: { k: '#161430', w: '#eef4ff', s: '#a9b8d8', n: '#6f83ac', v: '#a8bfe0', r: '#8a56d8', b: '#53308f', h: '#c8a0ff', y: '#ffd76a', J: '#a5683a' }, cap: { g: '#7a4cc8', G: '#4c2f8c', f: '#ffd76a', y: '#ffd76a' } };

/** Every frame for all three, named `<cat|bow|mage>_<action>_<facing>_<n>`. */
export function catFrames(): Record<string, Pixels> {
  return { ...framesFor('cat'), ...framesFor('bow', ARCHER), ...framesFor('mage', MAGE) };
}

function framesFor(who: string, outfit?: Outfit): Record<string, Pixels> {
  const frames: Record<string, Pixels> = {};
  const loop = (name: string, count: number, pose: (t: number, i: number) => CatPose): void => {
    for (const facing of ['side', 'down', 'up'] as const) {
      for (let i = 0; i < count; i++) frames[`${who}_${name}_${facing}_${i}`] = drawCat(facing, pose(i / count, i), outfit?.fur, outfit?.hat ?? true, outfit?.cap);
    }
  };
  loop('idle', 8, (t, i) => ({ phase: 0, swing: 0, stretch: 0, bob: t > 0.25 && t < 0.75 ? 0.5 : 0, tail: wave(t) * 1.6, blink: i === 6 }));
  loop('walk', 8, (t) => ({ phase: t, swing: 2.6, stretch: 0, bob: -Math.abs(wave(t)) * 0.9, tail: wave(t, 0.1) * 1.3 }));
  loop('leap', 2, (_, i) => ({ phase: 0, swing: 0, stretch: 2.2, bob: -1, tail: i === 0 ? 2.6 : -1.6, leap: 1 }));
  loop('hurt', 1, () => ({ phase: 0, swing: 0, stretch: 0, bob: 1, tail: -1.6, blink: true }));
  for (let i = 0; i < 2; i++) frames[`${who}_nap_${i}`] = nap(i, outfit);
  return frames;
}

/** Curled up, helmet off, not to be disturbed. */
function nap(breath: number, outfit?: Outfit): Pixels {
  const p = new Pixels(CAT_SIZE.w, CAT_SIZE.h);
  const g = CAT_SIZE.ground;
  const fur = outfit?.fur ?? TUNA;
  p.paint(ellipse(18, g - 5 - breath * 0.5, 10, 5.4 + breath * 0.5), fur.w).paint(both(ellipse(20, g - 7, 8, 4.4), ellipse(18, g - 5, 10, 5.6)), fur.n);
  p.paint(ellipse(10.5, g - 5, 4.8, 4), fur.w).paint(poly([6, g - 6], [6.4, g - 12], [10, g - 8]), fur.w).paint(poly([11, g - 8], [14.6, g - 12], [15, g - 6]), fur.n);
  p.rect(7, g - 5, 3, 1, fur.k).rect(12, g - 5, 3, 1, fur.k).set(10, g - 3, fur.s);
  p.paint(capsule(26, g - 4, 14, g - 0.6, 1.7), fur.n).paint(ellipse(13, g - 0.8, 2, 1.6), fur.w);
  if (outfit) {
    const { g: felt, G: brim, f: trim } = outfit.cap!;
    p.paint(outfit.hat === 'wizard' ? poly([24, g - 1], [31, g - 14], [33, g - 1]) : ellipse(28.5, g - 2.8, 4.4, 3), felt).rect(23, g - 1, 11, 1, brim).rect(27, g - 4, 2, 2, trim);
    return p.outline(fur.k);
  }
  p.paint(ellipse(28, g - 2.6, 4, 3), fur.y).paint(ellipse(28, g - 5.8, 3, 1.6), fur.r).rect(25, g - 1, 7, 1, fur.J);
  return p.outline(fur.k);
}
