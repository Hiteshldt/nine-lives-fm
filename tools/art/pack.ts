import { Pixels } from './pixels.ts';

type Frame = { x: number; y: number; w: number; h: number };

/** Tallest first, left to right, one row at a time. Two clear pixels around each sprite stop neighbours bleeding in. */
export function pack(all: Record<string, Pixels>, width: number, image: string): { sheet: Pixels; frames: Record<string, Frame>; json: string } {
  const frames: Record<string, Frame> = {};
  let [x, y, row] = [2, 2, 0];
  for (const [name, art] of Object.entries(all).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w || (a[0] < b[0] ? -1 : 1))) {
    if (x + art.w + 2 > width) {
      x = 2;
      y += row + 2;
      row = 0;
    }
    frames[name] = { x, y, w: art.w, h: art.h };
    x += art.w + 2;
    row = Math.max(row, art.h);
  }
  const sheet = new Pixels(width, y + row + 2);
  for (const [name, art] of Object.entries(all)) sheet.blit(art, frames[name]!.x, frames[name]!.y);
  const json = JSON.stringify({
    frames: Object.fromEntries(Object.entries(frames).map(([name, f]) => [name, { frame: f, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: f.w, h: f.h } }])),
    meta: { image, size: { w: sheet.w, h: sheet.h }, scale: '1' },
  });
  return { sheet, frames, json };
}
