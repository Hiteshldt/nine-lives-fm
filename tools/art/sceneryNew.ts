import { hedge } from './foesNew.ts';
import { Ink, mix } from './ink.ts';
import { dice, Pixels } from './pixels.ts';

// Maureen's garden, Colin's forge, and things that belong everywhere: grass, traps and treasure.

const K = '#1a1230';

function blossom(seed: number): Ink {
  const roll = dice(seed), p = new Ink(92, 96);
  for (const [c, r] of [['#4a2a3c', 6], ['#7a4a58', 4]] as const) p.curve(c, r, [46, 92], [38, 76], [54, 66], [44, 50]).curve(c, r * 0.6, [46, 70], [60, 60], [66, 52], [70, 42]).curve(c, r * 0.6, [45, 64], [32, 58], [26, 50], [22, 42]);
  p.curve('#a87080', 1, [44, 90], [37, 76], [52, 66], [43, 52]);
  const puffs = [[24, 38, 17], [68, 36, 17], [46, 22, 20], [14, 48, 10], [80, 47, 10], [46, 42, 18], [32, 26, 13], [62, 24, 13]] as const;
  for (const [a, b, r] of puffs) p.oval(a, b + 4, r, r * 0.8, '#b85a94');
  for (const [a, b, r] of puffs) p.oval(a, b, r - 1, r * 0.74, '#ee92bc');
  for (const [a, b, r] of puffs) p.oval(a - 3, b - r * 0.32, r * 0.6, r * 0.36, '#ffc8dc');
  for (let k = 0; k < 230; k++) {
    const [a, b, r] = puffs[k % 8]!, q = roll() * 6.28, t = Math.sqrt(roll());
    const [x, y] = [a + Math.cos(q) * r * t * 0.94, b + Math.sin(q) * r * 0.74 * t];
    const c = roll() > 0.55 ? '#ffe6ef' : roll() > 0.5 ? '#ffb0cc' : '#d870a4';
    p.set(x, y, c).set(x + 1, y, c);
    if (k % 6 === 0) p.set(x, y - 1, '#ffffff').set(x + 1, y + 1, '#e884b0');
  }
  return p.outline(K) as Ink;
}

function fountain(i: number): Ink {
  const p = new Ink(98, 92), [lo, mid, hi] = ['#a89a9c', '#d6cbc8', '#f8f0ea'];
  p.oval(48, 72, 45, 17, lo).oval(48, 69, 45, 16, mid).oval(48, 68, 41, 13.4, hi).oval(48, 69, 38, 11.6, '#2a7c9c').oval(48, 71, 36, 9, '#3fa6bc');
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + i * 0.5, r = 14 + ((k * 7 + i * 5) % 20); p.rect(48 + Math.cos(a) * r - 3, 70 + Math.sin(a) * r * 0.3, 6, 1, '#a8f0ea'); }
  p.shape(lo, [42, 66], [54, 66], [52, 40], [44, 40]).shape(hi, [42, 66], [46, 66], [47, 40], [44, 40]).oval(48, 41, 19, 6, lo).oval(48, 39, 19, 5.6, mid).oval(48, 38, 16, 4, '#3fa6bc').rect(45, 24, 6, 14, mid).rect(45, 24, 2, 14, hi);
  // A stone fish, spitting.
  p.oval(48, 20, 8, 6, mid).oval(46, 18, 5, 3, hi).shape(mid, [55, 20], [62, 14], [60, 20], [62, 26]).rect(43, 18, 2, 2, K);
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const t = k / 15, x = 48 + s * (6 + t * 26), y = 18 - Math.sin(t * Math.PI * 0.62) * 13 + t * 50; if ((k + i) % 4 !== 0) p.rect(x, y, 2, 3, k % 2 ? '#e8fffa' : '#8fe4e8'); }
  for (let k = 0; k < 6; k++) p.oval(18 + k * 12, 81 + Math.sin(k * 1.4) * 2, 3, 2, k % 2 ? '#6fae52' : '#9ccc62');
  return p.outline(K) as Ink;
}

/** People who looked. Each one was in the middle of something. */
function victim(n: number): Ink {
  const p = new Ink(42, 64), [lo, mid, hi] = ['#7d7a8c', '#aaa6b6', '#d8d4de'];
  p.rect(8, 56, 26, 6, lo).rect(8, 56, 26, 2, mid);
  p.shape(lo, [14, 42], [20, 42], [19, 56], [13, 56]).shape(mid, [21, 42], [28, 42], [29, 56], [23, 56]).shape(mid, [12, 24], [29, 24], [27, 44], [14, 44]).shape(hi, [12, 24], [18, 24], [17, 43], [14, 43]).shape(lo, [13, 38], [28, 38], [31, 47], [11, 47]).shape(mid, [13, 38], [20, 38], [19, 47], [12, 47]);
  p.oval(20, 16, 7.4, 7.6, mid).oval(18, 14, 5, 5, hi).shape(lo, [12, 16], [13, 8], [21, 5], [28, 9], [28, 14], [20, 11]).rect(19, 15, 2, 2, K).rect(24, 15, 2, 2, K);
  if (n === 0) p.oval(23, 21, 2.4, 2.4, K).curve(mid, 2.6, [28, 26], [35, 24], [36, 16], [33, 9]).curve(lo, 2.6, [13, 26], [6, 26], [6, 16], [9, 9]).oval(33, 8, 2.6, 2.6, hi).oval(9, 8, 2.6, 2.6, mid);
  else if (n === 1) p.rect(20, 21, 6, 1, K).curve(mid, 2.6, [28, 26], [36, 28], [38, 20], [34, 14]).rect(31, 5, 6, 10, lo).rect(32, 6, 4, 7, hi).curve(lo, 2.4, [13, 27], [7, 32], [8, 38], [13, 39]);
  else p.curve(K, 0.6, [20, 21], [22, 23], [25, 23], [27, 20]).curve(mid, 2.6, [28, 27], [34, 32], [30, 36], [24, 33]).oval(23, 32, 4, 3, '#c9c4d0').curve(lo, 2.4, [13, 27], [8, 32], [12, 36], [19, 34]);
  p.oval(14, 55, 4, 2, '#6fae52').oval(28, 30, 3, 2, '#5f9a4a').oval(12, 44, 2, 3, '#6fae52');
  return p.outline(K) as Ink;
}

const things = {
  rosebush(): Ink {
    const p = new Ink(40, 34), roll = dice(8);
    p.oval(20, 21, 17, 11, '#2c5a3a').oval(20, 18, 16, 10, '#4a8a48').oval(15, 13, 8, 5, '#7ab552');
    for (let k = 0; k < 40; k++) p.set(5 + roll() * 30, 10 + roll() * 18, roll() > 0.5 ? '#8fc75f' : '#33683e');
    for (const [x, y, c] of [[9, 15, 0], [19, 10, 1], [29, 14, 0], [14, 22, 1], [25, 22, 0], [33, 22, 1]] as const) p.oval(x, y, 3.8, 3.4, c ? '#c02a5a' : '#d84a4a').oval(x - 0.6, y - 0.6, 2.4, 2, c ? '#ff7aa8' : '#ff8a7a').set(x, y, '#ffe0e8');
    return p.outline(K) as Ink;
  },
  lantern(): Ink {
    const p = new Ink(26, 58);
    p.rect(11, 22, 4, 33, '#5a3a4a').rect(11, 22, 1, 33, '#8a6070').rect(6, 53, 14, 3, '#5a3a4a').shape('#d84a86', [5, 10], [13, 3], [21, 10]).shape('#ffd88a', [6, 10], [20, 10], [18, 24], [8, 24]).shape('#fff6d8', [9, 12], [14, 12], [13, 22], [10, 22]).rect(6, 23, 14, 2, '#a8386a').rect(12, 1, 2, 3, '#a8386a').line(13, 10, 13, 24, '#e8a85a');
    return p.outline(K) as Ink;
  },
  arch(): Ink {
    const p = new Ink(104, 86), roll = dice(4);
    for (const x of [10, 90]) p.rect(x, 26, 5, 56, '#8a5a4a').rect(x, 26, 2, 56, '#b8806a');
    p.curve('#8a5a4a', 3, [12, 30], [18, -4], [84, -4], [92, 30]).curve('#b8806a', 1, [11, 29], [18, -5], [84, -5], [91, 29]);
    for (let k = 0; k < 62; k++) {
      const t = k / 61, side = t < 0.24 || t > 0.76;
      const x = side ? (t < 0.5 ? 12 : 92) + roll() * 8 - 4 : 12 + ((t - 0.24) / 0.52) * 80, y = side ? 80 - (t < 0.5 ? t / 0.24 : (1 - t) / 0.24) * 52 : 28 - Math.sin(((t - 0.24) / 0.52) * Math.PI) * 22 + roll() * 6 - 3;
      p.oval(x, y, 5, 4, k % 2 ? '#33683e' : '#4a8a48').oval(x - 1, y - 1, 3, 2, '#7ab552');
      if (k % 3 === 0) p.oval(x + 1, y, 3.6, 3.2, k % 2 ? '#d84a86' : '#f0607a').oval(x, y - 1, 2, 1.6, '#ffc0d4');
    }
    return p.outline(K) as Ink;
  },
  topiary: (): Ink => hedge({ i: 0, act: 'sleep' }),
  anvil(): Ink {
    const p = new Ink(50, 40);
    p.rect(14, 24, 22, 13, '#6b432f').rect(14, 24, 22, 3, '#8f6040').rect(28, 24, 8, 13, '#50323a').shape('#4c4f66', [4, 8], [44, 8], [44, 14], [32, 17], [30, 24], [18, 24], [16, 17], [10, 15]).shape('#8d91ac', [4, 8], [44, 8], [44, 10], [6, 10]).rect(16, 5, 14, 3, '#ff8a3c').rect(17, 4, 11, 2, '#ffe07a');
    return p.outline(K) as Ink;
  },
  furnace(): Ink {
    const p = new Ink(98, 110), [lo, mid, hi] = ['#4a3040', '#7a4c50', '#a8706a'];
    p.rect(66, 2, 18, 44, lo).rect(66, 2, 6, 44, mid).rect(63, 0, 24, 5, hi).shape(mid, [8, 106], [6, 52], [22, 32], [76, 32], [92, 52], [90, 106]).shape(lo, [62, 32], [76, 32], [92, 52], [90, 106], [70, 106]).shape(hi, [9, 60], [22, 34], [30, 34], [18, 62]);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) if ((r * 5 + k * 3) % 4 === 0 && k > 0 && k < 7) p.rect(12 + k * 10 + (r % 2) * 5, 42 + r * 8, 8, 1, lo).rect(12 + k * 10 + (r % 2) * 5, 36 + r * 8, 7, 5, mix(mid, hi, 0.35));
    p.oval(49, 78, 25, 25, lo).rect(24, 78, 50, 28, lo).oval(49, 80, 21, 21, '#c02a24').rect(28, 80, 42, 26, '#c02a24').oval(49, 86, 17, 17, '#ff7a2c').rect(32, 88, 34, 18, '#ff7a2c').oval(49, 94, 12, 13, '#ffd04a').oval(49, 100, 7, 8, '#fff6c8').rect(24, 104, 50, 3, '#50323a');
    for (const x of [32, 40, 49, 58, 66]) p.rect(x - 1, 60, 2, 46, '#3a2430');
    p.oval(24, 48, 5, 5, '#c8843c').oval(24, 48, 3.4, 3.4, '#fff0d0').line(24, 48, 26, 45, '#c02a24');
    return p.outline(K) as Ink;
  },
  lavarock(): Ink {
    const p = new Ink(42, 34);
    p.shape('#33202e', [3, 31], [2, 20], [9, 8], [19, 3], [31, 7], [39, 19], [38, 31]).shape('#573647', [5, 22], [11, 9], [19, 5], [23, 13], [14, 19], [8, 27]).shape('#7d5260', [9, 13], [18, 6], [20, 9], [13, 15]);
    p.curve('#ff6a2c', 1.4, [12, 30], [14, 22], [22, 22], [21, 12]).curve('#ffd04a', 0.6, [12, 30], [14, 22], [22, 22], [21, 12]).curve('#ff6a2c', 1, [22, 21], [28, 20], [30, 26], [35, 27]).curve('#ffd04a', 0.4, [22, 21], [28, 20], [30, 26], [35, 27]);
    return p.outline(K) as Ink;
  },
  chains(): Ink {
    const p = new Ink(26, 88);
    p.rect(3, 1, 20, 5, '#4c4f66').rect(3, 1, 20, 2, '#8d91ac');
    for (let y = 6; y < 62; y += 8) p.oval(13, y + 4, 4, 5, '#8d91ac').oval(13, y + 4, 2, 3, '#00000000').rect(12, y + 7, 3, 4, '#5f6380');
    for (let y = 6; y < 62; y += 8) for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) p.data[((y + 4 + j) * 26 + 13 + i) * 4 + 3] = 0;
    p.curve('#c8843c', 2.4, [13, 62], [13, 80], [24, 82], [21, 70]).curve('#f4c468', 0.8, [12, 62], [12, 79], [22, 82], [21, 71]);
    return p.outline(K) as Ink;
  },
  cog(): Ink {
    const p = new Ink(56, 56);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + 0.2; p.oval(28 + Math.cos(a) * 22, 30 + Math.sin(a) * 20, 5, 5, '#8a5228').oval(28 + Math.cos(a) * 21, 29 + Math.sin(a) * 19, 4, 4, '#c8843c'); }
    p.oval(28, 30, 20, 18, '#8a5228').oval(27, 28, 19, 17, '#c8843c').oval(23, 22, 9, 6, '#f4c468').oval(28, 29, 9, 8, '#5a3420').oval(28, 30, 6.4, 5.6, '#33202e');
    for (let k = 0; k < 5; k++) { const a = k * 1.256; p.oval(28 + Math.cos(a) * 14, 29 + Math.sin(a) * 12.4, 1.6, 1.6, '#5a3420'); }
    return p.outline(K) as Ink;
  },
  swords(): Ink {
    const p = new Ink(48, 50);
    p.rect(4, 40, 40, 7, '#6b432f').rect(4, 40, 40, 2, '#8f6040').rect(6, 20, 36, 3, '#6b432f').rect(6, 20, 3, 22, '#8f6040').rect(39, 20, 3, 22, '#50323a');
    for (const [x, h, c] of [[13, 4, '#cdd6ea'], [21, 1, '#f4c468'], [29, 5, '#cdd6ea'], [36, 2, '#a8b0cc']] as const) p.rect(x, h + 8, 3, 32 - h, c).rect(x, h + 8, 1, 32 - h, '#ffffff').rect(x - 2, h + 7, 7, 2, '#c8843c').rect(x, h, 3, 7, '#5a3420').set(x + 1, h - 1, '#ff8a3c');
    return p.outline(K) as Ink;
  },
};

/** What each trap looks like while it's thinking about it, and when it goes off. */
function traps(): Record<string, Ink> {
  const plate = (rim: string, face: string, dot: string): Ink => {
    const p = new Ink(36, 26).oval(18, 13, 16, 11, rim).oval(18, 12, 15, 10, face);
    for (let k = 0; k < 7; k++) { const a = (k / 6) * 6.283, r = k === 6 ? 0 : 1; p.oval(18 + Math.cos(a) * 9 * r, 12 + Math.sin(a) * 5.6 * r, 1.8, 1.4, dot); }
    return p;
  };
  const spikes = new Ink(36, 40);
  for (const [x, y, h] of [[8, 25, 15], [28, 25, 15], [18, 22, 18], [12, 32, 18], [24, 32, 18], [18, 36, 20]] as const) spikes.shape('#7f8aa8', [x - 3, y], [x, y - h], [x + 3, y]).shape('#eef4ff', [x - 2, y], [x, y - h], [x, y]);
  const thorn = new Ink(48, 46), roll = dice(5);
  for (let k = 0; k < 7; k++) { const x = 6 + k * 6, h = 20 + roll() * 16, b = roll() * 10 - 5; thorn.curve('#2c5a3a', 2.4, [x, 42], [x - b, 42 - h * 0.4], [x + b, 42 - h * 0.7], [x + b * 1.4, 42 - h]).curve('#6aa84a', 0.9, [x - 1, 42], [x - b - 1, 42 - h * 0.4], [x + b - 1, 42 - h * 0.7], [x + b * 1.4, 42 - h]); for (let j = 0; j < 3; j++) thorn.shape('#fff0d0', [x + b * 0.4 * j, 36 - j * 8], [x + 5 + b * 0.4 * j, 33 - j * 8], [x + b * 0.4 * j, 33 - j * 8]); if (k % 3 === 0) thorn.oval(x + b * 1.4, 42 - h, 3.6, 3.4, '#d84a86').oval(x + b * 1.4 - 1, 41 - h, 2, 1.8, '#ffb0cc'); }
  return {
    trap_spikes: plate('#5a4a44', '#8f7c6c', '#2a1f26'), trap_thorn: plate('#2c4a34', '#4a7044', '#a83a6a'), trap_geyser: plate('#2a1a28', '#50323a', '#ff7a2c'), trap_bolt: plate('#b8862c', '#f2d88a', '#5b7fd6'),
    trap_spikes_up: spikes.outline(K) as Ink, trap_thorn_up: thorn.outline(K) as Ink,
  };
}

/** Grass and what passes for it. White-rooted at the bottom so it can sway from there. */
function tufts(): Record<string, Ink> {
  const out: Record<string, Ink> = {};
  const kinds: Record<string, { blades: string[]; tips?: string[]; h: number }> = {
    ruins: { blades: ['#5a7a38', '#7f9a48', '#b4c862'], tips: ['#f4e3c4', '#f2c14e', '#e8794e'], h: 11 },
    garden: { blades: ['#2f7a4c', '#4fa85c', '#93d873'], tips: ['#ff8ab8', '#ffffff', '#c88af0'], h: 12 },
    below: { blades: ['#3a2a66', '#5c479a', '#8f74d8'], tips: ['#4fe0c4', '#9affea', '#e08adf'], h: 12 },
    forge: { blades: ['#40242c', '#6a3a38', '#9a5a44'], tips: ['#ff7a2c', '#ffd04a', '#ff5a3c'], h: 9 },
    above: { blades: ['#5fa898', '#8fd0b8', '#d4f6e4'], tips: ['#ffffff', '#ffe08a', '#ffc0e0'], h: 11 },
  };
  for (const [id, { blades, tips, h }] of Object.entries(kinds)) {
    for (let n = 0; n < 4; n++) {
      const roll = dice(n * 31 + 7), p = new Ink(16, 16);
      for (let k = 0; k < 6; k++) { const x = 4 + k * 1.6, tall = h * (0.55 + roll() * 0.45), bend = roll() * 6 - 3; p.curve(blades[k % 3]!, 0, [x, 15], [x, 15 - tall * 0.5], [x + bend * 0.5, 15 - tall * 0.8], [x + bend, 15 - tall]); }
      if (n > 1) for (let k = 0; k < n; k++) { const x = 4 + roll() * 9, y = 3 + roll() * 5; p.line(8, 15, x, y, blades[1]!).rect(x - 1, y, 3, 1, tips![k % 3]!).rect(x, y - 1, 1, 3, tips![k % 3]!).set(x, y, '#fff6d0'); }
      // Five ways to lean, so it sways in whole pixels.
      for (let lean = -2; lean <= 2; lean++) {
        const q = new Ink(24, 16);
        q.blit(p, 4, 0);
        const bent = new Ink(24, 16);
        for (let y = 0; y < 16; y++) { const shift = Math.round(((15 - y) / 15) ** 1.5 * lean * 2); for (let x = 0; x < 24; x++) { const f = (y * 24 + x) * 4; if (q.data[f + 3]! > 0 && x + shift >= 0 && x + shift < 24) bent.data.set(q.data.subarray(f, f + 4), (y * 24 + x + shift) * 4); } }
        out[`tuft_${id}_${n}_${lean + 2}`] = bent;
      }
    }
  }
  return out;
}

/** A very large hand, for taking things that aren't yours. */
function hand(shut: boolean): Ink {
  const p = new Ink(120, 150), [lo, mid, hi] = ['#c98468', '#f2b48c', '#ffd8b4'];
  p.shape('#3c479c', [30, 0], [92, 0], [88, 40], [34, 40]).shape('#5566c8', [30, 0], [74, 0], [72, 40], [34, 40]).shape('#8898ee', [32, 0], [42, 0], [44, 40], [36, 40]).rect(30, 36, 62, 9, '#f0bb45').rect(30, 36, 62, 3, '#ffe08a').rect(30, 44, 62, 2, '#b07830');
  for (const [x, y] of [[46, 12], [66, 22], [56, 30], [80, 10]] as const) p.rect(x, y, 5, 1, '#ffe45c').rect(x + 2, y - 2, 1, 5, '#ffe45c');
  p.oval(61, 72, 30, 28, lo).oval(59, 69, 29, 27, mid).oval(52, 60, 16, 12, hi);
  const spread = shut ? 0.35 : 1;
  for (const [x, dx, l] of [[38, -22, 40], [52, -8, 48], [68, 7, 48], [82, 20, 40]] as const) {
    const [tx, ty] = [x + dx * spread, 84 + l * (shut ? 0.72 : 1)];
    p.curve(lo, 8.4, [x, 82], [x + dx * 0.5, 96], [tx + (shut ? -dx * 0.3 : 0), ty - 14], [tx, ty]).curve(mid, 7.2, [x - 1, 81], [x + dx * 0.5 - 1, 95], [tx - 1 + (shut ? -dx * 0.3 : 0), ty - 15], [tx - 1, ty - 1]).oval(tx - 1, ty + 2, 4.4, 4, '#ffe6d4');
  }
  p.curve(lo, 8.6, [88, 66], [106, 72], [108, 88], [shut ? 84 : 102, shut ? 106 : 100]).curve(mid, 7.4, [87, 65], [105, 71], [106, 87], [shut ? 83 : 100, shut ? 104 : 98]);
  return p.outline(K).outline(K) as Ink;
}

export function newScenery(): Record<string, Pixels> {
  const pan = new Ink(42, 19).oval(29, 9, 11, 8, '#3a3d52').oval(29, 8, 9.4, 6.4, '#6d7088').oval(27, 6, 5, 2.8, '#a9adc6').rect(1, 7, 18, 4, '#6b432f').rect(1, 7, 18, 1, '#a5733a').rect(16, 7, 4, 4, '#c8843c').outline(K) as Ink;
  const small = (draw: (p: Ink) => void, w = 22, h = 22): Ink => { const p = new Ink(w, h); draw(p); return p.outline(K) as Ink; };
  const venom = (i: number): Ink => new Ink(16, 16).oval(8, 8, 6 - i * 0.6, 6 - i * 0.6, '#2f8a3b').oval(8, 8, 4.4, 4.4, '#8fe04a').oval(7, 7, 2, 2, '#f4ffc0');
  const coal = (i: number): Ink => new Ink(16, 16).oval(8, 8, 6, 6, '#8a1f1f').oval(8, 8, 4.6, 4.4, '#ff7a2c').oval(8 - i, 7, 2.4, 2.4, '#ffe88a');
  const heart = (i: number): Ink => new Ink(13, 12).shape('#ff4a6a', [1, 4], [3, 1], [6, 3], [9, 1], [12, 4], [6.5, 11]).rect(3 + i, 3, 2, 2, '#ffd0d8').outline(K) as Ink;
  return {
    blossom: blossom(3), blossom_1: blossom(11), ...Object.fromEntries([0, 1, 2, 3].map((i) => [`fountain_${i}`, fountain(i)])), fountain: fountain(0), victim: victim(0), victim_1: victim(1), victim_2: victim(2),
    ...Object.fromEntries(Object.entries(things).map(([name, draw]) => [name, draw()])), ...traps(), ...tufts(), hand_open: hand(false), hand_shut: hand(true),
    w_pan: pan,
    r_comb: small((p) => { p.rect(2, 5, 18, 5, '#d84a86').rect(2, 5, 18, 2, '#ff9ac0'); for (let x = 2; x < 20; x += 3) p.rect(x, 10, 2, 8, '#d84a86').rect(x, 10, 1, 8, '#ff9ac0'); }),
    r_mitt: small((p) => p.shape('#d8483c', [5, 20], [4, 9], [8, 3], [14, 4], [16, 9], [15, 20]).shape('#ff8a6a', [6, 18], [6, 9], [9, 5], [11, 5], [9, 18]).curve('#d8483c', 2.4, [14, 13], [19, 13], [20, 9], [19, 7]).rect(4, 17, 12, 4, '#ffe6c4').rect(8, 9, 1, 5, '#ffd0a0').rect(6, 11, 5, 1, '#ffd0a0')),
    treat: small((p) => p.oval(15, 7, 10, 5, '#d99a2c').oval(15, 6, 9, 3.4, '#ffd24a').oval(13, 5, 5, 1.4, '#fff6c0').shape('#d99a2c', [6, 7], [1, 2], [2, 7], [1, 12]).shape('#ffd24a', [6, 7], [2, 4], [3, 7]).rect(20, 5, 2, 2, K), 28, 15),
    venom_0: venom(0), venom_1: venom(1), coal_0: coal(0), coal_1: coal(1), heart: heart(0),
    bolt_mark: new Ink(12, 18).shape('#ffe45c', [7, 0], [1, 10], [5, 10], [3, 18], [11, 7], [7, 7], [10, 0]).outline(K) as Ink,
  };
}
