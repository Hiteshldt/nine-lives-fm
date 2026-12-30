// Draws every sprite in the game and packs them into public/art. Run with: npm run art
import { mkdirSync, writeFileSync } from 'node:fs';
import { boat, gangplank, streetBuildings, windowSprites } from './buildings.ts';
import { catFrames } from './cat.ts';
import { dogFrames } from './dog.ts';
import { warden, studio } from './intermission.ts';
import { rainwashed, lantern, reflection } from './lantern.ts';
import { lineup } from './lineup.ts';
import { logo } from './logo.ts';
import { Pixels, toPng } from './pixels.ts';
import { propSprites, rooflines } from './props.ts';
import { groundTiles, TILE } from './tiles.ts';
import { skyline } from './skyline.ts';
import { rooftop, cable } from './roof.ts';
import { portrait, body, ribbon, tail } from './tuna.ts';
const OUT = new URL('../../public/art/', import.meta.url);
const ATLAS_WIDTH = 1024;

const tug = boat();
const buildings = streetBuildings();
const roofs = rooflines();
const sprites: Record<string, Pixels> = {
  lantern: lantern(),
  reflection: reflection(),
  ...catFrames(),
  ...dogFrames(),
  ...propSprites(),
  ...windowSprites(),
  boat: tug.art,
  gangplank: gangplank(),
};
for (const [name, building] of Object.entries(buildings)) sprites[`house_${name}`] = building.art;
for (const [name, roof] of Object.entries(roofs)) sprites[name] = roof.art;

/** Tallest first, left to right, one row at a time. Two clear pixels around each sprite stop neighbours bleeding in. */
function pack(all: Record<string, Pixels>): { sheet: Pixels; frames: Record<string, { x: number; y: number; w: number; h: number }> } {
  const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};
  let x = 2;
  let y = 2;
  let row = 0;
  for (const [name, art] of Object.entries(all).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w || (a[0] < b[0] ? -1 : 1))) {
    if (x + art.w + 2 > ATLAS_WIDTH) {
      x = 2;
      y += row + 2;
      row = 0;
    }
    frames[name] = { x, y, w: art.w, h: art.h };
    x += art.w + 2;
    row = Math.max(row, art.h);
  }
  const sheet = new Pixels(ATLAS_WIDTH, y + row + 2);
  for (const [name, art] of Object.entries(all)) sheet.blit(art, frames[name]!.x, frames[name]!.y);
  return { sheet, frames };
}

const { sheet, frames } = pack(sprites);
const ground = groundTiles();
const columns = 16;
const groundSheet = new Pixels(columns * TILE, Math.ceil(ground.tiles.length / columns) * TILE);
ground.tiles.forEach((t, i) => groundSheet.blit(t, (i % columns) * TILE, Math.floor(i / columns) * TILE));

const icon = new Pixels(36, 36)
  .rect(1, 0, 34, 36, '#e8483f')
  .rect(0, 1, 36, 34, '#e8483f')
  .rect(1, 1, 34, 2, '#ff8a78')
  .blit(sprites['cat_idle_down_0']!, 0, 3);

mkdirSync(OUT, { recursive: true });
const atlas = {
  frames: Object.fromEntries(
    Object.entries(frames).map(([name, f]) => [
      name,
      {
        frame: f,
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h },
        sourceSize: { w: f.w, h: f.h },
      },
    ]),
  ),
  meta: { image: 'atlas.png', size: { w: sheet.w, h: sheet.h }, scale: '1' },
};
const lit = [...Object.entries(buildings).map(([name, b]) => [`house_${name}`, b] as const), ['boat', tug] as const];
const layout = {
  ground: ground.index,
  windows: Object.fromEntries(lit.map(([name, b]) => [name, b.windows])),
  glows: Object.fromEntries([...lit, ...Object.entries(roofs)].map(([name, b]) => [name, b.glows])),
  bulbs: tug.bulbs,
};
const files: Record<string, string | Buffer> = {
  'atlas.png': toPng(sheet),
  'atlas.json': JSON.stringify(atlas),
  'ground.png': toPng(groundSheet),
  'logo.png': toPng(logo()),
  'layout.json': JSON.stringify(layout),
};
files['../icon.png'] = toPng(icon);
for (const [name, body] of Object.entries(files)) {
  writeFileSync(new URL(name, OUT), body);
  console.log(`${name.padEnd(12)} ${(body.length / 1024).toFixed(1)} KB`);
}
console.log(`${Object.keys(sprites).length} sprites on a ${sheet.w}x${sheet.h} sheet, ${ground.tiles.length} ground tiles`);

// Horizontal sprite strips keep the moving pieces separate from the painted background.
function strip(size: number, frame: (phase: number) => Pixels): Pixels {
  const first = frame(0);
  const out = new Pixels(first.w * size, first.h);
  for (let i = 0; i < size; i++) out.blit(frame((i / size) * 2 * Math.PI), i * first.w, 0);
  return out;
}
const opening = {
  gravy: warden(),
  sleeping: studio(false),
  broadcast: studio(true),
  street: rainwashed(),
  skyline: skyline(),
  roof: rooftop(),
  wire: cable(),
  body: body(),
  face: strip(2, (t) => portrait(t !== 0)),
  tail: strip(16, tail),
  scarf: strip(16, ribbon),
};
for (const [name, art] of Object.entries(opening)) writeFileSync(new URL(name + '.png', OUT), toPng(art));

// A clean 16:9 still for the project page, made from the same layers as the title.
function cover(): Pixels {
  const poster = new Pixels(544, 306);
  const dx = -319;
  poster.blit(opening.skyline, dx, 0).blit(opening.roof, dx, 0);
  poster.blit(tail(0), 756 + dx, 161).blit(ribbon(-0.25), 737 + dx, 126);
  poster
    .blit(opening.body, 647 + dx, 153)
    .blit(portrait(false), 647 + dx, 80)
    .blit(opening.wire, 651 + dx, 162);
  for (let y = 0; y < poster.h; y++) {
    for (let x = 0; x < poster.w; x++) {
      const shade = Math.max(0, Math.min(1, (285 - x) / 90)) * Math.max(0, Math.min(0.65, (y - 53) / 225));
      const i = (y * poster.w + x) * 4;
      if (y >= 304) poster.set(x, y, '#0a0b23');
      for (let k = 0; k < 3; k++) poster.data[i + k] = Math.round(poster.data[i + k]! * (1 - shade));
    }
  }
  poster.blit(logo(), 33, 73);
  const out = new Pixels(1920, 1080);
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++) {
      const from = (Math.floor((y * poster.h) / out.h) * poster.w + Math.floor((x * poster.w) / out.w)) * 4;
      out.data.set(poster.data.subarray(from, from + 4), (y * out.w + x) * 4);
    }
  return out;
}
writeFileSync(new URL('../../docs/cover.png', import.meta.url), toPng(cover()));
writeFileSync(new URL('../../docs/cast.png', import.meta.url), toPng(lineup(sprites)));
