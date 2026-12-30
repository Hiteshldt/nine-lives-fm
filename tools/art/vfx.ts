// Packs public-domain effect animations (CC0, from opengameart.org) into public/vfx. Needs ffmpeg.
// Run with: npm run vfx
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pack } from './pack.ts';
import { Pixels, toPng } from './pixels.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const CACHE = join(root, 'node_modules/.cache/tuna-vfx');
const OUT = join(root, 'public/vfx');

/** "Free Pixel Effects Pack" by CodeManu, and "Animated Explosions" by ansimuz. */
const PACKS = { manu: 'Free%20Pixel%20Effects%20Pack.zip', ansimuz: 'explosions-pack.zip' };
/** Our name, the pack, the sheet, the size of one frame, and which frames to keep: from, to, how many. */
const PICKS: [name: string, from: keyof typeof PACKS, sheet: string, w: number, h: number, frames: [number, number, number]][] = [
  ['ring', 'manu', '10_weaponhit_spritesheet.png', 100, 100, [2, 28, 8]], ['spark', 'manu', '5_magickahit_spritesheet.png', 100, 100, [2, 38, 9]],
  ['lash', 'manu', '6_flamelash_spritesheet.png', 100, 100, [3, 40, 10]], ['nova', 'manu', '16_sunburn_spritesheet.png', 100, 100, [2, 58, 12]],
  ['stars', 'manu', '17_felspell_spritesheet.png', 100, 100, [2, 88, 13]], ['ice', 'manu', '19_freezing_spritesheet.png', 100, 100, [4, 84, 12]],
  ['cross', 'manu', '14_phantom_spritesheet.png', 100, 100, [2, 58, 10]], ['ember', 'manu', '13_vortex_spritesheet.png', 100, 100, [2, 58, 10]],
  ['whirl', 'manu', '7_firespin_spritesheet.png', 100, 100, [4, 58, 10]], ['flame', 'manu', '11_fire_spritesheet.png', 100, 100, [8, 58, 12]],
  ['petal', 'manu', '12_nebula_spritesheet.png', 100, 100, [2, 58, 10]], ['wisp', 'manu', '18_midnight_spritesheet.png', 100, 100, [4, 58, 10]],
  ['blast', 'ansimuz', 'explosion-4.png', 128, 128, [0, 11, 12]], ['burst', 'ansimuz', 'explosion-3.png', 128, 80, [0, 9, 10]], ['puff', 'ansimuz', 'explosion-6.png', 48, 48, [0, 7, 8]],
];

function folder(name: keyof typeof PACKS): string {
  const dir = join(CACHE, name);
  if (!existsSync(join(dir, 'done'))) {
    mkdirSync(dir, { recursive: true });
    execFileSync('curl', ['-sfL', '--retry', '4', '-o', join(dir, 'pack.zip'), `https://opengameart.org/sites/default/files/${PACKS[name]}`]);
    execFileSync('unzip', ['-qo', join(dir, 'pack.zip'), '-d', dir]);
    writeFileSync(join(dir, 'done'), '');
  }
  return dir;
}

function read(path: string): Pixels {
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path], { encoding: 'utf8' }).trim().split(',').map(Number) as [number, number];
  const p = new Pixels(w, h);
  p.data.set(execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 28 }));
  return p;
}

const all: Record<string, Pixels> = {};
const counts: Record<string, number> = {};
for (const [name, from, file, w, h, [a, b, n]] of PICKS) {
  const dir = folder(from);
  const sheet = read(join(dir, readdirSync(dir, { recursive: true, encoding: 'utf8' }).find((f) => !f.includes('__MACOSX') && f.endsWith(file))!));
  const across = Math.floor(sheet.w / w);
  const cells = Array.from({ length: n }, (_, i) => Math.round(a + ((b - a) * i) / (n - 1)));
  // One box that fits every frame, so the animation doesn't jump about.
  let [l, t, r, d] = [w, h, 0, 0];
  const each = (visit: (i: number, x: number, y: number, at: number) => void): void => cells.forEach((c, i) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const at = ((Math.floor(c / across) * h + y) * sheet.w + (c % across) * w + x) * 4; if (sheet.data[at + 3]! > 16) visit(i, x, y, at); } });
  each((_, x, y) => { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); d = Math.max(d, y); });
  const out = cells.map(() => new Pixels(r - l + 1, d - t + 1));
  each((i, x, y, at) => out[i]!.data.set(sheet.data.subarray(at, at + 4), ((y - t) * (r - l + 1) + x - l) * 4));
  out.forEach((p, i) => { all[`fx_${name}_${i}`] = p; });
  counts[name] = n;
}
const { sheet, json } = pack(all, 1024, 'vfx.png');
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'vfx.png'), toPng(sheet));
writeFileSync(join(OUT, 'vfx.json'), json);
console.log(`${Object.keys(all).length} frames on ${sheet.w}x${sheet.h}, ${(toPng(sheet).length / 1024).toFixed(0)} KB`, JSON.stringify(counts));
