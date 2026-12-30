// Fetches the public-domain packs, trims and levels every sound, and writes public/sound. Needs ffmpeg.
// Run with: npm run sound
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EFFECTS, PACKS, TRACKS } from './sources.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const CACHE = join(root, 'node_modules/.cache/tuna-sounds');
const OUT = join(root, 'public/sound');
const RATE = 24000;
const only = process.argv[2];

function fetched(name: string): string {
  const { file } = PACKS[name]!;
  const dir = join(CACHE, name);
  const plain = join(dir, decodeURIComponent(file).replaceAll('/', '_'));
  if (!existsSync(join(dir, 'done'))) {
    mkdirSync(dir, { recursive: true });
    console.log(`fetching ${name}`);
    execFileSync('curl', ['-sfL', '--retry', '4', '-C', '-', '-o', plain, `https://opengameart.org/sites/default/files/${file}`]);
    if (file.endsWith('.zip')) execFileSync('unzip', ['-qo', plain, '-d', dir]);
    writeFileSync(join(dir, 'done'), '');
  }
  return file.endsWith('.zip') ? dir : plain;
}

function find(dir: string, name: string): string {
  const hit = readdirSync(dir, { recursive: true, encoding: 'utf8' }).find((f) => !f.includes('__MACOSX') && (f === name || f.endsWith(`/${name}`)));
  if (!hit) throw new Error(`${name} isn't in ${dir}`);
  return join(dir, hit);
}

/** One sound as plain samples: silence trimmed off both ends, and as loud as the rest. */
function samples(path: string, o: { rate?: number; from?: number; to?: number; gain?: number } = {}): Float32Array {
  const filters = [
    ...(o.from !== undefined || o.to !== undefined ? [`atrim=${o.from ?? 0}:${o.to ?? 999}`, 'asetpts=PTS-STARTPTS'] : []),
    ...(o.rate ? [`aresample=48000`, `asetrate=${Math.round(48000 * o.rate)}`] : []), `aresample=${RATE}`,
  ];
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-af', filters.join(','), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  let x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  let [a, b] = [0, x.length - 1];
  while (a < b && Math.abs(x[a]!) < peak * 0.02) a++;
  while (b > a && Math.abs(x[b]!) < peak * 0.006) b--;
  x = x.slice(Math.max(0, a - 40), b + 1);
  // Loudness over the loudest tenth of a second, capped so nothing clips.
  const win = RATE / 10;
  let best = 0;
  for (let i = 0, sum = 0; i < x.length; i++) {
    sum += x[i]! ** 2 - (i >= win ? x[i - win]! ** 2 : 0);
    best = Math.max(best, sum / win);
  }
  const gain = Math.min(0.92 / peak, 0.2 / Math.sqrt(best)) * (o.gain ?? 1);
  const fade = Math.min(x.length, RATE * 0.012);
  return x.map((v, i) => v * gain * Math.min(1, (x.length - i) / fade));
}

mkdirSync(OUT, { recursive: true });
if (!only || only === 'effects') {
  const clips: Record<string, [number, number][]> = {};
  const all: Float32Array[] = [];
  let at = 0;
  for (const [name, takes] of Object.entries(EFFECTS)) {
    clips[name] = takes.map(([pack, file, o]) => {
      const place = fetched(pack);
      const x = samples(file ? find(place, file) : place, o);
      const pad = new Float32Array(Math.ceil(RATE * 0.03));
      all.push(x, pad);
      const spot: [number, number] = [Number((at / RATE).toFixed(4)), Number((x.length / RATE).toFixed(4))];
      at += x.length + pad.length;
      return spot;
    });
  }
  const joined = Buffer.concat(all.map((x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
  // FLAC, because MP3 adds a sliver of silence and every hit would land late.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-sample_fmt', 's16', '-compression_level', '12', join(OUT, 'effects.flac')], { input: joined });
  writeFileSync(join(OUT, 'effects.json'), JSON.stringify(clips));
  console.log(`${Object.values(clips).flat().length} effects, ${(at / RATE).toFixed(0)}s, ${(statSync(join(OUT, 'effects.flac')).size / 1024).toFixed(0)} KB`);
}
if (!only || only === 'tracks') {
  for (const f of readdirSync(OUT)) if (f.endsWith('.mp3')) rmSync(join(OUT, f));
  for (const [name, t] of Object.entries(TRACKS)) {
    const file = join(OUT, `${name}.mp3`);
    const cut = t.to ? ['-t', String(t.to)] : [];
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', fetched(t.pack), ...cut, '-map', '0:a:0', '-map_metadata', '-1', '-ac', t.mono ? '1' : '2', '-ar', '44100', '-af', `loudnorm=I=${t.loud ?? -19}:TP=-2:LRA=9`, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', t.mono ? '56k' : '96k', file]);
    console.log(`${name.padEnd(12)} ${(statSync(file).size / 1024).toFixed(0)} KB`);
  }
}
const size = readdirSync(OUT).reduce((n, f) => n + readFileSync(join(OUT, f)).length, 0);
console.log(`public/sound is ${(size / 1048576).toFixed(1)} MB`);
