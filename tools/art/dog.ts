import { Pixels } from './pixels.ts';
import type { Facing } from './cat.ts';

import { DOG_SIZE } from '../../src/shared/spriteSize.ts';

interface DogPose {
  phase: number;
  swing: number;
  bob: number;
  wag: number;
  /** 0 looks ahead, 1 has his nose on the ground. */
  sniff: number;
  bark?: boolean;
}

const wave = (phase: number, offset = 0): number => Math.sin((phase + offset) * Math.PI * 2);

const coat = {
  k: '#191429',
  d: '#613044',
  b: '#ac4b36',
  t: '#ec873c',
  h: '#ffb859',
  w: '#ffe7ac',
  r: '#e33933',
  y: '#ffce40',
  u: '#fff9dd',
  n: '#2b2752',
  v: '#565289',
  l: '#8784aa',
};
// Gravy's brow stays under the brim. The snout drops to the ground
// during the search animation, while the collar and boots stay put.
const side = [
  '......kkkkkkkkk......',
  '....kvvllllvvvnk.....',
  '...kvvvvvvvvnyynk....',
  '..knnnnnnnnnyuynk....',
  '..knnnnnnnnnyynnk....',
  '...kyyyyyyyyyyyyk....',
  '...kknnkkkkkkkkkkkkk.',
  '...bbdddttthhhhhkk...',
  '..dbbbddtttkhhhhht...',
  '..dbbbddtthkhhhwwwkk.',
  '..dbbddttthkhhwwwwkkk',
  '..dddddtthhhhhwwwwwkk',
  '...dddttthwwwwwwwwkw.',
  '....dtttthwwwwwwkkw..',
  '.....bbttttwwwwwww...',
  '......kbbttttttbb....',
  '.......krrrrrrrk.....',
];
const front = [
  '.....kkkkkkkkk.....',
  '...kvvlllvvvvvnk...',
  '..kvvvvvnyynvvvnk..',
  '..knnnnnyuynnnnnk..',
  '..knnnnnyyynnnnnk..',
  '...kyyyyyyyyyyyk...',
  '...knkkkkkkkkknk...',
  '..dbbthhhhhhhhtbd..',
  '.dbbbthkhhhhkhtbbd.',
  'dbbbdtwkhhhhkhtbbbd',
  'dbbbdtwkhhwhkhtbbbd',
  'dbbddtwwwkkkwwtddbd',
  'dddddtwwwkkkwwtdddd',
  '.dddttwwwwkwwwttdd.',
  '..ddbtwwkkwkkwtbd..',
  '.....bbttwwwtbb....',
  '......krrrrrrk.....',
];
const back = [
  '.....kkkkkkkkk.....',
  '...kvvlllvvvvvnk...',
  '..kvvvvvvvvvvvvnk..',
  '..knnnnnnnnnnnnnk..',
  '..knnnnnnnnnnnnnk..',
  '...knnnkkkkknnnk...',
  '...kyyyytttyyyyk...',
  '..dbbttttttttttbd..',
  '.dbbbtttthhttttbbd.',
  'dbbbdtttttttttdbbbd',
  'dbbbdtttttttttdbbbd',
  'dbbddbbtttttbbdddbd',
  'dddddbbbbbbbbbddddd',
  '.dddbkrrrrrrrkbbdd.',
  '..ddkyyyyyyyyykdd..',
];
function drawDog(f: Facing, o: DogPose): Pixels {
  const p = new Pixels(DOG_SIZE.w, DOG_SIZE.h),
    x = DOG_SIZE.w / 2,
    g = DOG_SIZE.ground;
  const sideOn = f === 'side',
    y = g - 11 + Math.round(o.bob);
  const shift = Math.round(wave(o.phase) * Math.min(4, o.swing * 0.7)),
    lift = Math.round(wave(o.phase, 0.25) * Math.min(3, o.swing * 0.5));
  if (sideOn) {
    const wag = Math.round(o.wag);
    p.text(['.uw...', 'www...', 'htt...', '.ttt..', '..tttt', '...bbt'], coat, x - 15, y - 1 + wag);
    p.text(['..tttt.', '.tttttt', 'ttttttb', 'bbtttbb'], coat, x - 11, y + 3);
    for (const i of [-1, 1]) {
      const a = x + 5 * i;
      p.text(['bbbt', 'bbbt', 'bwww'], coat, a - i * shift - 2, g - 5 - Math.max(0, -lift * i));
      const dx = a + i * shift - 2,
        dy = g - 3 - Math.max(0, lift * i);
      for (let j = 0; j < 4; j++) p.line(a - 2 + j, y + 6, dx + j, dy, coat.t);
      p.text(['tttt', 'twww', 'wwww'], coat, dx, dy);
    }
    p.text(
      [
        '..kkkyyyyyyykk...',
        '.kkyyuuyyyyyyykk.',
        'ktyyyuuyyyyyyyytk',
        'btyyyuuyyyynnnnnb',
        'btyyyuuyyyynuyynb',
        'btyyyuuyyyynnnnnb',
        'bbuuuuuuuuuuuuutt',
        '..bbyyyyyyyyyttb.',
        '...bbbbttttbbbb..',
      ],
      coat,
      x - 10,
      y,
    );
  } else {
    for (const i of [-1, 1]) p.text(['bttt', 'bttt', 'bttt', 'twww', 'wwww'], coat, x + 4 * i - 2, g - 5 - Math.max(0, i * shift * 0.55));
    p.text(
      [
        '.kyyyyyyyyk.',
        'kyuuyyyyuuyk',
        'kyuuyyyyuuyk',
        'kyuuyyyyuuyk',
        'kyuuyyyyuuyk',
        'kuuuuuuuuuuk',
        'kyyyyyyyyyyk',
        '.bttttttttb.',
        '..bbbbbbbb..',
      ],
      coat,
      x - 6,
      y + 1,
    );
  }
  const hx = x - (sideOn ? 3 : 9),
    hy = y - 14 + Math.round(o.sniff * 7);
  p.text(sideOn ? side : f === 'up' ? back : front, coat, hx, hy);
  if (o.bark && f !== 'up') p.text(['kkkkk', 'krrrk', '.rrr.'], coat, hx + (sideOn ? 14 : 8), hy + 14);
  if (f === 'up') p.text(['..wu', '..ww', '.ttt', '.tt.', 'btb.'], coat, x - 1 + Math.round(o.wag), y + 3);
  return p.outline(coat.k);
}

export function dogFrames(): Record<string, Pixels> {
  const frames: Record<string, Pixels> = {};
  const loop = (name: string, count: number, pose: (t: number, i: number) => DogPose): void => {
    for (const facing of ['side', 'down', 'up'] as const satisfies Facing[]) {
      for (let i = 0; i < count; i++) {
        frames[`dog_${name}_${facing}_${i}`] = drawDog(facing, pose(i / count, i));
      }
    }
  };
  loop('idle', 6, (t) => ({ phase: 0, swing: 0, bob: t > 0.3 && t < 0.8 ? 0.6 : 0, wag: wave(t) * 2, sniff: 0 }));
  loop('walk', 8, (t) => ({ phase: t, swing: 3.6, bob: -Math.abs(wave(t)) * 0.9, wag: wave(t, 0.2) * 1.6, sniff: 0 }));
  loop('run', 6, (t) => ({ phase: t, swing: 7, bob: -Math.abs(wave(t)) * 2.4, wag: 1, sniff: 0.1 }));
  loop('sniff', 4, (t) => ({ phase: 0, swing: 0, bob: 0, wag: wave(t) * 2.4, sniff: 0.9 + wave(t) * 0.1 }));
  loop('bark', 2, (_, i) => ({ phase: 0, swing: 0, bob: i === 0 ? -1.4 : 0, wag: 0, sniff: 0, bark: i === 0 }));
  return frames;
}
