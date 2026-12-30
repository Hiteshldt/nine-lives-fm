import { Ink } from './ink.ts';
import { dice } from './pixels.ts';

// Ground detail is separate from the walkable surface and its noise value.
export function rainwashed(): Ink {
  const p = new Ink(1152, 360),
    rand = dice(470);
  const dark = '#161739',
    cool = '#abcaf2';
  const crossings = [184, 526, 881];
  for (let x = 20; x < 1090; x += 33) {
    if (crossings.some((cx) => Math.abs(cx - x) < 36)) continue;
    p.rect(x, 191, 17, 2, '#ffc57995');
    for (let j = 0; j < 7; j++) p.set(x + rand() * 17, 191 + rand() * 2, '#51496577');
  }
  for (const x of crossings) {
    for (let i = 0; i < 7; i++) {
      p.rect(x - 16, 165 + i * 8, 32, 4, '#eff9ff95');
      for (let j = 0; j < 9; j++) p.rect(x - 16 + rand() * 31, 165 + i * 8 + rand() * 4, 2, 1, '#5e608c98');
    }
    p.rect(x - 25, 163, 2, 29, '#fff4cd99').rect(x + 23, 192, 2, 29, '#fff4cd99');
  }
  for (let x = 10; x < 1090; x += 96) {
    const y = rand() > 0.5 ? 161 : 217;
    p.rect(x, y, 16, 6, '#44476c').rect(x, y + 5, 16, 1, cool);
    for (let i = 0; i < 7; i++) p.rect(x + 1 + i * 2, y + 1, 1, 4, dark);
  }
  for (const x of [84, 368, 609, 768, 995]) {
    const cy = 181 + Math.floor(rand() * 32);
    p.oval(x, cy, 11, 6, dark)
      .oval(x, cy - 1, 10, 5, '#8c88ad')
      .oval(x, cy, 9, 5, '#424064');
    for (let i = 0; i < 3; i++) p.rect(x - 6, cy - 2 + i * 2, 13, 1, '#77789c');
  }
  // Pools divided into horizontal glints. The taller ones mirror a lit window.
  for (let i = 0; i < 23; i++) {
    const x = Math.floor(rand() * 1060) + 18,
      y = 161 + Math.floor(rand() * 62);
    if (crossings.some((n) => Math.abs(x - n) < 27)) continue;
    const r = Math.round(5 + rand() * 19);
    p.oval(x, y, r, 2 + rand() * 4, '#30366385');
    p.oval(x + Math.floor(r * 0.35), y - 2, r * 0.5, 3, '#393c7485');
    p.rect(x - r, y, 0.68 * r, 1, '#9eaff4a2').rect(x + Math.floor(r * 0.3), y + 2, r * 0.5, 1, '#8da3f991');
    for (let j = 0; j < 6; j++) p.rect(x + (rand() - 0.5) * r * 1.6, y - 3 + rand() * 6, 2 + rand() * 5, 1, '#a1e5ff86');
  }
  for (let i = 0; i < 230; i++) {
    const x = Math.floor(rand() * 1070),
      y = rand() > 0.5 ? 152 + rand() * 13 : 220 + rand() * 17;
    if (Math.sin(x / 18) + Math.sin(x / 7) < 0.14) continue;
    p.rect(x, y, 2, 1, rand() > 0.55 ? '#ff9595' : '#fdc267').set(x + 1, y + 1, '#bf4374');
  }
  // Painted access paths at the four gates.
  for (const [x, bottom] of [
    [296, 272],
    [520, 268],
    [680, 267],
    [928, 284],
  ] as const) {
    for (let y = 238; y < bottom; y += 8) {
      const left = x + (y % 16 === 6 ? -1 : 1);
      p.oval(left, y + 1, 7, 4, '#302b51')
        .oval(left, y - 1, 7, 3.4, '#9595a0')
        .rect(left - 4, y - 3, 7, 1, '#e5cdac');
    }
  }
  // Scattered cherry petals and wildflowers along the parking bay.
  for (let i = 0; i < 100; i++) {
    const x = Math.floor(14 + rand() * 205),
      y = Math.floor(241 + rand() * 107);
    if (x < 145 || x > 193 || y > 332) {
      const s = 2 + rand() * 5;
      p.line(x, y, x - 3, y - s, '#1e6c69').line(x, y, x + 3, y - s + 1, '#32966f');
      if (rand() < 0.36) p.rect(x - 3, y - s - 1, 3, 2, rand() < 0.5 ? '#ff9097' : '#fff095');
    } else if (rand() > 0.45) p.rect(x, y, 2, 1, '#f6859d');
  }
  for (const [x, y, rx, ry] of [
    [132, 228, 22, 4],
    [359, 274, 9, 4],
    [359, 349, 22, 6],
    [497, 333, 29, 9],
    [682, 345, 41, 8],
    [850, 300, 24, 6],
    [994, 300, 19, 6],
    [1032, 304, 16, 5],
    [1070, 300, 19, 6],
  ] as const) {
    p.oval(x, y, rx, ry, '#120a3366').oval(x, y, rx * 0.8, ry * 0.7, '#120c3388');
  }
  // Contact shadows around hedges and fencing.
  for (const [x, y, w, h] of [
    [13, 15, 5, 1],
    [19, 15, 5, 1],
    [13, 15, 1, 7],
    [24, 15, 1, 7],
    [37, 15, 1, 7],
    [50, 15, 1, 7],
    [24, 15, 8, 1],
    [33, 15, 9, 1],
    [43, 15, 14, 1],
    [59, 15, 9, 1],
    [1, 17, 8, 5],
  ] as const) {
    p.rect(x * 16 + 3, y * 16 + 3, w * 16, h * 16, '#110c3a70').rect(x * 16 + 6, y * 16 + 6, w * 16, h * 16, '#110c3a55');
  }
  // Clumps of flowers grow along the edges, leaving the middle free to read.
  for (let i = 0; i < 330; i++) {
    const x = Math.floor(225 + rand() * 544),
      y = rand() > 0.5 ? Math.floor(258 + rand() * 10) : Math.floor(342 + rand() * 10);
    if (Math.cos(x * 0.12) < -0.1) continue;
    const h = Math.floor(2 + rand() * 6);
    p.line(x, y, x - 2, y - h, '#378c83').line(x, y, x + 2, y - h + 2, '#7ed581');
    if (rand() > 0.46) p.rect(x - 3, y - h - 1, 3, 2, rand() > 0.53 ? '#ff91ad' : '#ffe98b').set(x - 2, y - h - 1, '#ffffff');
  }
  return p;
}

export function reflection(): Ink {
  const p = new Ink(72, 84),
    rand = dice(681);
  for (let i = 0; i < 46; i++) {
    const y = Math.floor(rand() * 83);
    const x = Math.floor(36 + (rand() + rand() - 1) * 30);
    const width = Math.round(1 + rand() ** 2 * 14);
    const a = Math.abs(x - 36);
    p.rect(x - width * 0.5, y, width, 1, a > 12 ? '#ffffff24' : a > 6 ? '#ffffff55' : '#ffffff99');
  }
  return p;
}

export function lantern(): Ink {
  const p = new Ink(14, 22);
  p.rect(5, 1, 4, 19, '#392243').rect(4, 3, 6, 15, '#80324d').oval(6.5, 10, 5.8, 7, '#a32540');
  p.oval(6.5, 9, 5.2, 6.4, '#ff5a32').oval(6.5, 10, 4, 6.4, '#ff9a44').oval(6.5, 9, 2.7, 5.7, '#ffe879');
  for (const y of [6, 10, 14]) p.rect(2, y, 10, 1, '#fa7938');
  p.rect(4, 2, 6, 2, '#532148').rect(4, 16, 6, 2, '#6e2140').rect(6, 18, 2, 4, '#e43d46');
  return p;
}
