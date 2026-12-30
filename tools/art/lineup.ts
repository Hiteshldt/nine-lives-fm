import { Ink, mix } from './ink.ts';
import { dice, Pixels } from './pixels.ts';

/** A strip of the playable sprites for the README, at a constant integer scale. */
export function lineup(sprites: Record<string, Pixels>): Pixels {
  const p = new Ink(348, 81),
    r = dice(3264);
  const stamp = (name: string, x: number, ground: number, flip = false) => {
    const sprite = sprites[name]!;
    p.blit(sprite, x - Math.floor(sprite.w / 2), ground - sprite.h, flip);
  };
  for (let y = 0; y < 59; y++) p.rect(0, y, p.w, 1, mix('#111533', '#59508c', y / 75));
  for (let x = 0; x < 350; x += 10) {
    const y = Math.floor(24 + r() * 25);
    p.rect(x, y, 10, 60 - y, '#232047');
    for (let j = y + 4; j < 55; j += 4) if (r() > 0.5) p.rect(x + 3, j, 2, 2, '#8b5673');
  }
  for (let i = 0; i < 55; i++) p.set(r() * 348, r() * 32, '#cdbce5');
  p.rect(0, 56, 348, 25, '#343363').rect(0, 56, 348, 1, '#686496');
  for (let i = 0; i < 98; i++) p.rect(r() * 348, 59 + r() * 22, r() * 8, 1, i % 2 ? '#494779' : '#232850');
  for (let x = 0; x < 355; x += 16) stamp('hedge_' + (x % 3), x, 59);
  p.glow(82, 35, 62, '#e24168', 0.52).glow(275, 38, 52, '#ff5834', 0.66);
  stamp('tree_big', -9, 62);
  stamp('tree_small', 333, 70);
  const actor = (key: string, x: number, y: number, width: number, flip = false) => {
    p.oval(x, y, width, 4, '#181739');
    stamp(key, x, y + 3, flip);
  };
  actor('box_cat_0', 44, 68, 13);
  actor('cat_walk_side_2', 103, 70, 12);
  actor('dog_walk_side_5', 184, 69, 16, true);
  stamp('bubble_what', 186, 35);
  actor('loot_tv_1', 263, 68, 19);
  stamp('aerial', 263, 47);
  stamp('bush', 320, 75);
  stamp('bush', 5, 76);
  const out = new Pixels(p.w * 4, p.h * 4);
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++) {
      const i = (Math.floor(x / 4) + Math.floor(y / 4) * p.w) * 4;
      out.data.set(p.data.subarray(i, i + 4), (y * out.w + x) * 4);
    }
  return out;
}
