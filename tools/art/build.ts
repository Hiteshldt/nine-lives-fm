// Draws every picture in the game into public/art. Run with: npm run art
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { ORDER, realmOf } from '../../src/content/realms.ts';
import { castFrames } from './cast.ts';
import { catFrames } from './cat.ts';
import { foeFrames } from './foes.ts';
import { paintGround } from './ground.ts';
import { peopleFrames } from './people.ts';
import { mountain } from './mountain.ts';
import { pack } from './pack.ts';
import { Pixels, toPng, toSmallPng } from './pixels.ts';
import { scenerySprites } from './scenery.ts';
import { cliff, cover, lettering, vista } from './title.ts';
import { body, chorus, dye, hero, ribbon, tail } from './tuna.ts';

const OUT = new URL('../../public/art/', import.meta.url);
const DOCS = new URL('../../docs/', import.meta.url);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let total = 0;
const save = (name: string, body: Pixels | string, base = OUT, write = toPng): void => {
  const data = typeof body === 'string' ? Buffer.from(body) : write(body);
  writeFileSync(new URL(name, base), data);
  if (base === OUT) total += data.length;
  console.log(`${name.padEnd(18)} ${(data.length / 1024).toFixed(1)} KB`);
};

const foes = foeFrames();
const people = { ...peopleFrames(), ...castFrames() };
const scenery = scenerySprites();
const cat = catFrames();
const { sheet, json, frames } = pack({ ...cat, ...foes, ...people, ...scenery }, 2048, 'atlas.png');
save('atlas.png', sheet);
save('atlas.json', json);
const KINDS: Record<string, number> = { olive: 2, blossom: 2, victim: 3, house: 2 };
for (const id of ORDER) {
  const realm = realmOf(id);
  const ground = paintGround(realm);
  save(`${id}.png`, ground, undefined, toSmallPng);
  // A small copy with everything standing on it, for the water to reflect.
  const whole = new Pixels(ground.w, ground.h);
  whole.blit(ground, 0, 0);
  [...realm.props.entries()].sort((a, b) => a[1].at.y - b[1].at.y).forEach(([i, { kind, at }]) => {
    const n = i % (KINDS[kind] ?? 1), art = scenery[n > 0 ? `${kind}_${n}` : kind]!;
    whole.blit(art, Math.round(at.x * 16 - art.w / 2), Math.round(at.y * 16 + 4 - art.h));
  });
  const small = new Pixels(Math.ceil(whole.w / 4), Math.ceil(whole.h / 4));
  for (let y = 0; y < small.h; y++) for (let x = 0; x < small.w; x++) { const f = ((y * 4 + 2) * whole.w + x * 4 + 2) * 4; if (whole.data[f + 3]! > 0) small.data.set(whole.data.subarray(f, f + 4), (y * small.w + x) * 4); }
  if (id === 'ruins' || id === 'garden') save(`${id}_mirror.png`, small, undefined, toSmallPng);
}
save('map.png', mountain());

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
for (const [role, who] of [['sword', 'cat'], ['bow', 'bow'], ['mage', 'mage']] as const) {
  save(`body_${role}.png`, dye(body(), role));
  save(`face_${role}.png`, strip([hero(false, role), hero(true, role)]));
  save(`tail_${role}.png`, loop(12, (t) => dye(tail(t), role)));
  save(`scarf_${role}.png`, loop(12, (t) => dye(ribbon(t), role)));
  save(`walk_${role}.png`, strip(Array.from({ length: 8 }, (_, i) => cat[`${who}_walk_side_${i}`]!)));
  save(`idle_${role}.png`, strip(Array.from({ length: 8 }, (_, i) => cat[`${who}_idle_down_${i}`]!)));
}
save('crumb.png', people['crumb_idle_0']!);
save('ship.png', scenery['far_ship']!);
for (const coat of ['ginger', 'black', 'grey', 'cream', 'brown']) save(`kit_${coat}.png`, people[`kit_${coat}_sit_0`]!);
save('talk_chorus.png', chorus());
for (const name of ['phyllis', 'sharon', 'doorman']) save(`talk_${name}.png`, people[`${name}_0`]!);
for (const name of ['terry', 'maureen', 'gravy', 'colin', 'bronton', 'duchess']) save(`talk_${name}.png`, (foes[`${name}_move_0`] ?? people[`${name}_move_0`])!);
for (const name of ['w_opener', 'w_herring', 'w_pan', 'w_yarn', 'w_fork', 'w_bow', 'w_wand', 'r_sandals', 'r_comb', 'r_cape', 'r_mitt', 'r_helmet', 'r_bell', 'sardine', 'treat', 'heart', 'vase_0']) save(`${name}.png`, scenery[name]!);

save('../icon.png', new Pixels(40, 40).rect(1, 0, 38, 40, '#e8483f').rect(0, 1, 40, 38, '#e8483f').rect(1, 1, 38, 2, '#ff9a78').blit(cat['cat_idle_down_0']!, 2, 5));
const poster = cover();
const big = new Pixels(1920, 1080);
for (let y = 0; y < 1080; y++) for (let x = 0; x < 1920; x++) big.data.set(poster.data.subarray((Math.floor(y / 3) * 640 + Math.floor(x / 3)) * 4, (Math.floor(y / 3) * 640 + Math.floor(x / 3)) * 4 + 4), (y * 1920 + x) * 4);
save('cover.png', big, DOCS);
console.log(`${Object.keys(frames).length} sprites on a ${sheet.w}x${sheet.h} sheet. ${(total / 1024).toFixed(0)} KB in all.`);
