// Draws every picture in the game into public/art. Run with: npm run art
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { ORDER, realmOf } from '../../src/content/realms.ts';
import { catFrames } from './cat.ts';
import { foeFrames } from './foes.ts';
import { paintDeep, paintFoam, paintGround } from './ground.ts';
import { peopleFrames } from './people.ts';
import { Pixels, toPng } from './pixels.ts';
import { scenerySprites } from './scenery.ts';
import { cliff, cover, lettering, vista } from './title.ts';
import { body, chorus, hero, ribbon, tail } from './tuna.ts';

const OUT = new URL('../../public/art/', import.meta.url);
const DOCS = new URL('../../docs/', import.meta.url);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let total = 0;
const save = (name: string, body: Pixels | string, base = OUT): void => {
  const data = typeof body === 'string' ? Buffer.from(body) : toPng(body);
  writeFileSync(new URL(name, base), data);
  if (base === OUT) total += data.length;
  console.log(`${name.padEnd(18)} ${(data.length / 1024).toFixed(1)} KB`);
};

/** Tallest first, left to right, one row at a time. Two clear pixels around each sprite stop neighbours bleeding in. */
function pack(all: Record<string, Pixels>, width: number): { sheet: Pixels; frames: Record<string, { x: number; y: number; w: number; h: number }> } {
  const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};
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
  return { sheet, frames };
}

const foes = foeFrames();
const people = peopleFrames();
const scenery = scenerySprites();
const cat = catFrames();
const { sheet, frames } = pack({ ...cat, ...foes, ...people, ...scenery }, 1024);
save('atlas.png', sheet);
save('atlas.json', JSON.stringify({
  frames: Object.fromEntries(Object.entries(frames).map(([name, f]) => [name, { frame: f, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: f.w, h: f.h } }])),
  meta: { image: 'atlas.png', size: { w: sheet.w, h: sheet.h }, scale: '1' },
}));
for (const id of ORDER) {
  save(`${id}.png`, paintGround(realmOf(id)));
  save(`${id}_deep.png`, paintDeep(id));
  save(`${id}_foam.png`, paintFoam(id));
}

/** Puts frames side by side, for things the web page animates. */
function strip(all: Pixels[]): Pixels {
  const out = new Pixels(all[0]!.w * all.length, all[0]!.h);
  all.forEach((f, i) => out.blit(f, i * f.w, 0));
  return out;
}
const loop = (n: number, draw: (t: number) => Pixels): Pixels => strip(Array.from({ length: n }, (_, i) => draw((i / n) * 2 * Math.PI)));
save('vista.png', vista());
save('cliff.png', cliff());
save('letters.png', lettering());
save('body.png', body());
save('face.png', strip([hero(false), hero(true)]));
save('tail.png', loop(12, tail));
save('scarf.png', loop(12, ribbon));
save('talk_chorus.png', chorus());
for (const name of ['phyllis', 'sharon', 'doorman']) save(`talk_${name}.png`, people[`${name}_0`]!);
for (const name of ['terry', 'gravy', 'bronton']) save(`talk_${name}.png`, foes[`${name}_move_0`]!);
for (const name of ['w_opener', 'w_herring', 'w_yarn', 'w_fork', 'r_sandals', 'r_helmet', 'r_cape', 'r_bell', 'sardine']) save(`${name}.png`, scenery[name]!);

save('../icon.png', new Pixels(40, 40).rect(1, 0, 38, 40, '#e8483f').rect(0, 1, 40, 38, '#e8483f').rect(1, 1, 38, 2, '#ff9a78').blit(cat['cat_idle_down_0']!, 2, 5));
const poster = cover();
const big = new Pixels(1920, 1080);
for (let y = 0; y < 1080; y++) for (let x = 0; x < 1920; x++) big.data.set(poster.data.subarray((Math.floor(y / 3) * 640 + Math.floor(x / 3)) * 4, (Math.floor(y / 3) * 640 + Math.floor(x / 3)) * 4 + 4), (y * 1920 + x) * 4);
save('cover.png', big, DOCS);
console.log(`${Object.keys(frames).length} sprites on a ${sheet.w}x${sheet.h} sheet. ${(total / 1024).toFixed(0)} KB in all.`);
