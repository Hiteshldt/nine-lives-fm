import { Ink, mix } from './ink.ts';
import { dice } from './pixels.ts';
import { townScenery } from './sceneryTown.ts';
import { newScenery } from './sceneryNew.ts';

/** The whole journey in one picture: home by the sea, down under the mountain, and out of the top of it. */
export function mountain(): Ink {
  const [W, H] = [480, 270];
  const p = new Ink(W, H), roll = dice(6);
  const sky = ['#1f1a4a', '#3a2a6c', '#6a3f8c', '#b0588f', '#ec8a7c', '#ffc07a', '#ffe0a0'];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 176; y++) for (let x = 0; x < W; x++) p.set(x, y, sky[Math.max(0, Math.min(6, Math.floor((y / 176) * 6.6 + (BAYER[(y % 4) * 4 + (x % 4)]! / 16 - 0.5) * 0.9)))]!);
  for (let k = 0; k < 70; k++) p.set(roll() * W, roll() * 60, roll() > 0.5 ? '#ffffff' : '#c8b8ff');
  p.oval(84, 150, 26, 26, '#fff0c0').oval(84, 150, 21, 21, '#fffbe6');
  for (let k = 0; k < 9; k++) p.oval(roll() * W, 60 + roll() * 70, 26 + roll() * 34, 2 + roll() * 3, k % 2 ? '#f0a0a0' : '#c878a8');
  for (let y = 172; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, mix('#2a6a8c', '#123048', (y - 172) / 98 + (BAYER[(y % 4) * 4 + (x % 4)]! / 16 - 0.5) * 0.1));
  for (let k = 0; k < 150; k++) { const y = 174 + roll() * 60; p.rect(84 + (roll() - 0.5) * (30 + (y - 170) * 2), y, 4 + roll() * 10, 1, roll() > 0.4 ? '#ffd89a' : '#7ac0c8'); }
  // The mountain, with a slice taken out of it so you can see who lives inside.
  const rock = ['#3a2a5a', '#54407a', '#75589a', '#9a7ab8', '#c8a4cc'];
  const ridge = (x: number): number => { const t = Math.abs(x - 318) / 170; return 30 + t ** 0.86 * 176 + Math.sin(x * 0.21) * 4 + Math.sin(x * 0.07 + 2) * 7; };
  // Its foot runs down into the sea, so the slope never ends in a straight cut.
  for (let x = 96; x < W; x++) for (let y = Math.floor(ridge(x) + Math.max(0, 176 - x) * 0.95); y < H; y++) { const lit = (318 - x) / 190 + 0.55 + Math.sin(x * 0.16 + y * 0.09) * 0.16 - (y - 40) / 420; p.set(x, y, rock[Math.max(0, Math.min(4, Math.floor(lit * 4 + (BAYER[(y % 4) * 4 + (x % 4)]! / 16 - 0.5) * 0.8)))]!); }
  for (let x = 262; x < 376; x++) { const y = ridge(x); if (y < 92) for (let k = 0; k < 24 - (y - 30) * 0.28 + Math.sin(x * 0.5) * 5; k++) p.set(x, y + k, x < 318 ? '#ffffff' : '#c8c0f0'); }
  const cave = (cx: number, cy: number, rx: number, ry: number, c: string, glow: string): void => { p.oval(cx, cy, rx + 3, ry + 3, '#241a3c').oval(cx, cy, rx, ry, c); for (let y = cy - ry; y < cy + ry; y++) for (let x = cx - rx; x < cx + rx; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 0.95 && (BAYER[((y & 3) * 4 + (x & 3))]! / 16) > d * 0.9) p.set(x, y, glow); } };
  cave(300, 232, 66, 27, '#1c1238', '#2f2464');
  p.curve('#3fd8c0', 2, [240, 246], [280, 238], [320, 252], [360, 242]).curve('#a5fff0', 0.6, [240, 245], [280, 237], [320, 251], [360, 241]);
  cave(368, 160, 50, 30, '#4a1a20', '#7a2a20');
  p.curve('#ff7a2c', 3, [326, 178], [350, 172], [380, 186], [412, 172]).curve('#ffe07a', 1, [326, 177], [350, 171], [380, 185], [412, 171]);
  // Home, and a garden on the way.
  p.oval(74, 226, 62, 17, '#6d4d3c').oval(74, 221, 62, 14, '#8fa553').oval(66, 219, 44, 8, '#b4c862').oval(196, 200, 56, 15, '#4a3a4e').oval(196, 195, 56, 13, '#429158').oval(190, 193, 40, 7, '#74c072');
  const town = townScenery() as Record<string, Ink>, plants = newScenery() as Record<string, Ink>;
  const small = (art: Ink, x: number, y: number, k: number): void => { for (let j = 0; j < Math.floor(art.h / k); j++) for (let i = 0; i < Math.floor(art.w / k); i++) { const f = (Math.floor(j * k + k / 2) * art.w + Math.floor(i * k + k / 2)) * 4; if (art.data[f + 3]! > 0) p.data.set(art.data.subarray(f, f + 4), ((y - Math.floor(art.h / k) + j) * W + x + i) * 4); } };
  small(town['far_colossus']!, 118, 226, 3); small(town['house']!, 34, 224, 3); small(town['house_1']!, 78, 228, 3); small(town['stall']!, 62, 230, 3); small(town['far_ship']!, 8, 200, 3.4); small(town['far_whale']!, 142, 250, 3.6);
  small(plants['blossom']!, 154, 198, 2.6); small(plants['blossom_1']!, 218, 200, 2.6); small(plants['fountain']!, 186, 202, 3); small(plants['topiary']!, 176, 206, 2.6);
  small(town['tomb']!, 262, 240, 2.4); small(town['tomb']!, 326, 238, 2.4); small(town['far_giantskull']!, 278, 236, 3.4); small(plants['furnace']!, 352, 176, 3.2); small(plants['cog']!, 386, 172, 2.6); small(town['far_moonboat']!, 408, 46, 3);
  // The palace, on weather.
  for (const [x, y, r] of [[276, 42, 22], [306, 46, 28], [342, 44, 26], [366, 48, 16], [252, 50, 14]] as const) p.oval(x, y + 5, r, r * 0.36, '#c0b0e8').oval(x, y, r, r * 0.34, '#ffffff').oval(x - 4, y - 3, r * 0.6, r * 0.18, '#fff0d8');
  p.rect(290, 14, 56, 28, '#e6e2fa').shape('#f0bb45', [284, 16], [318, 2], [352, 16]).shape('#ffe08a', [290, 14], [318, 3], [322, 5], [300, 14]);
  for (let k = 0; k < 6; k++) p.rect(293 + k * 9, 17, 5, 25, '#ffffff').rect(297 + k * 9, 17, 1, 25, '#b0a6de');
  p.rect(286, 41, 64, 3, '#f0bb45');
  return p;
}
