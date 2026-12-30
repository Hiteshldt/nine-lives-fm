import { deflateSync } from 'node:zlib';

/** A colour is '#rrggbb' or '#rrggbbaa'. */
export type Color = string;
export type Point = [number, number];
type Mask = (x: number, y: number) => boolean;

const cache = new Map<Color, [number, number, number, number]>();

export function rgba(color: Color): [number, number, number, number] {
  let hit = cache.get(color);
  if (!hit) {
    const n = Number.parseInt(color.slice(1).padEnd(8, 'f'), 16);
    hit = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    cache.set(color, hit);
  }
  return hit;
}

/** A small canvas with hard edges. No smoothing anywhere, because every pixel ends up four screens wide. */
export class Pixels {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }

  set(x: number, y: number, color: Color): this {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data.set(rgba(color), (y * this.w + x) * 4);
    return this;
  }

  filled(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.data[(y * this.w + x) * 4 + 3]! > 0;
  }

  /** Paints every pixel whose centre is inside the shape. */
  paint(inside: Mask, color: Color): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (inside(x + 0.5, y + 0.5)) this.set(x, y, color);
    return this;
  }

  rect(x: number, y: number, w: number, h: number, color: Color): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: Color): this {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color);
    return this;
  }

  blit(src: Pixels, dx: number, dy: number, flipX = false): this {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const from = (y * src.w + (flipX ? src.w - 1 - x : x)) * 4;
        if (src.data[from + 3] === 0) continue;
        const tx = dx + x;
        const ty = dy + y;
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
        this.data.set(src.data.subarray(from, from + 4), (ty * this.w + tx) * 4);
      }
    }
    return this;
  }

  /** Draws from text, one character per pixel. A space or a dot is see-through. */
  text(rows: string[], key: Record<string, Color>, x = 0, y = 0): this {
    rows.forEach((row, j) => [...row].forEach((char, i) => {
      const color = key[char];
      if (color) this.set(x + i, y + j, color);
    }));
    return this;
  }

  /** Adds a one-pixel line around everything drawn so far. */
  outline(color: Color): this {
    const edge: Point[] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.filled(x, y)) continue;
        if (this.filled(x - 1, y) || this.filled(x + 1, y) || this.filled(x, y - 1) || this.filled(x, y + 1)) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, color);
    return this;
  }

  /** Leans the picture sideways, keeping its foot in place. Used for things about to fall over. */
  lean(pixels: number): Pixels {
    const out = new Pixels(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      const shift = Math.round(((this.h - 1 - y) / this.h) * pixels);
      for (let x = 0; x < this.w; x++) {
        const from = (y * this.w + x) * 4;
        const tx = x + shift;
        if (this.data[from + 3] !== 0 && tx >= 0 && tx < this.w) out.data.set(this.data.subarray(from, from + 4), (y * this.w + tx) * 4);
      }
    }
    return out;
  }
}

export const ellipse = (cx: number, cy: number, rx: number, ry: number): Mask => (x, y) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** A line with round ends. Good for legs, tails and bodies. */
export const capsule = (x0: number, y0: number, x1: number, y1: number, r0: number, r1 = r0): Mask => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length2 = dx * dx + dy * dy || 1;
  return (x, y) => {
    const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / length2));
    return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= r0 + (r1 - r0) * t;
  };
};

export const poly = (...points: Point[]): Mask => (x, y) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!;
    const [xj, yj] = points[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

export const any = (...masks: Mask[]): Mask => (x, y) => masks.some((m) => m(x, y));
export const both = (a: Mask, b: Mask): Mask => (x, y) => a(x, y) && b(x, y);
export const shift = (m: Mask, dx: number, dy: number): Mask => (x, y) => m(x - dx, y - dy);

/** Fills a shape as if lit from above: shadow underneath, then the main colour, then a thin highlight. */
export function solid(p: Pixels, shape: Mask, main: Color, shadow: Color, light?: Color, depth = 1.6): void {
  p.paint(shape, shadow);
  p.paint(both(shape, shift(shape, 0, -depth)), main);
  if (light) p.paint((x, y) => shape(x, y) && !shape(x, y - 1), light);
}

/** Small repeatable random generator, so running the art script twice gives identical files. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return ((a ^ (a >>> 13)) >>> 0) / 4294967296;
  };
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type: string, body: Uint8Array): Buffer {
  const name = Buffer.from(type, 'latin1');
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  name.copy(out, 4);
  out.set(body, 8);
  let crc = 0xffffffff;
  for (const byte of out.subarray(4, 8 + body.length)) crc = CRC[(crc ^ byte) & 255]! ^ (crc >>> 8);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + body.length);
  return out;
}

export function toPng(p: Pixels): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(p.w, 0);
  head.writeUInt32BE(p.h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((p.w * 4 + 1) * p.h);
  for (let y = 0; y < p.h; y++) raw.set(p.data.subarray(y * p.w * 4, (y + 1) * p.w * 4), y * (p.w * 4 + 1) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array()),
  ]);
}

/**
 * The same picture with at most 255 colours, one byte a dot. For the big ones, where it halves the download. Starts with
 * the commonest colours and skips any that's nearly the same as one it has, so rare bright things keep theirs.
 */
export function toSmallPng(p: Pixels): Buffer {
  const dots = new Uint32Array(p.data.buffer, p.data.byteOffset, p.w * p.h);
  const seen = new Map<number, number>();
  for (const c of dots) seen.set(c, (seen.get(c) ?? 0) + 1);
  const all = [...seen].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const [r, g, b, a] = [(c: number) => c & 255, (c: number) => (c >> 8) & 255, (c: number) => (c >> 16) & 255, (c: number) => c >>> 24];
  const apart = (x: number, y: number): number => (a(x) !== a(y) ? 1e6 : 0) + 3 * (r(x) - r(y)) ** 2 + 5 * (g(x) - g(y)) ** 2 + 2 * (b(x) - b(y)) ** 2;
  let palette: number[] = [];
  for (let gap = 0; ; gap = gap * 1.35 + 4) {
    palette = [];
    for (const c of all) { if (palette.every((q) => apart(q, c) > gap)) palette.push(c); if (palette.length > 255) break; }
    if (palette.length <= 255) break;
  }
  const nearest = new Map(all.map((c) => [c, palette.reduce((best, q, i) => (apart(q, c) < apart(palette[best]!, c) ? i : best), 0)]));
  const head = Buffer.alloc(13);
  head.writeUInt32BE(p.w, 0);
  head.writeUInt32BE(p.h, 4);
  head.set([8, 3, 0, 0, 0], 8);
  const raw = Buffer.alloc((p.w + 1) * p.h);
  for (let y = 0, i = 0; y < p.h; y++) for (let x = 0; x < p.w; x++, i++) raw[y * (p.w + 1) + 1 + x] = nearest.get(dots[i]!)!;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('PLTE', Uint8Array.from(palette.flatMap((c) => [r(c), g(c), b(c)]))), chunk('tRNS', Uint8Array.from(palette.map(a))), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array()),
  ]);
}
