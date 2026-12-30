import { Pixels, poly, rgba, type Point } from './pixels.ts';

export function mix(a: string, b: string, amount: number): string {
  const t = Math.min(1, Math.max(0, amount));
  const rgb = rgba(a)
    .slice(0, 3)
    .map((v, i) => Math.round(v * (1 - t) + rgba(b)[i]! * t));
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Integer-edged shapes for the larger illustrations. Keep drawing work inside each shape's bounds. */
export class Ink extends Pixels {
  oval(x: number, y: number, w: number, h: number, c: string): this {
    for (let j = Math.ceil(y - h); j <= y + h; j++) {
      const r = w * Math.sqrt(1 - ((j - y) / h) ** 2);
      this.rect(Math.ceil(x - r), j, Math.floor(x + r) - Math.ceil(x - r) + 1, 1, c);
    }
    return this;
  }

  shape(c: string, ...points: Point[]): this {
    const mask = poly(...points);
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const right = Math.max(...xs),
      bottom = Math.max(...ys);
    for (let j = Math.floor(Math.min(...ys)); j < bottom; j++) {
      for (let i = Math.floor(Math.min(...xs)); i < right; i++) if (mask(i + 0.5, j + 0.5)) this.set(i, j, c);
    }
    return this;
  }

  curve(color: string, r: number, a: Point, b: Point, c: Point, d: Point): this {
    for (let k = 0; k <= 160; k++) {
      const t = k / 160,
        u = 1 - t;
      const pos = (i: 0 | 1) => Math.round(u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i]);
      if (r) this.oval(pos(0), pos(1), r, r, color);
      else this.set(pos(0), pos(1), color);
    }
    return this;
  }

  glow(x: number, y: number, r: number, color: string, power: number): this {
    for (let j = Math.max(0, y - r); j <= Math.min(this.h - 1, y + r); j++) {
      for (let i = Math.max(0, x - r); i <= Math.min(this.w - 1, x + r); i++) {
        const weight = power * Math.max(0, 1 - Math.hypot(x - i, y - j) / r) ** 2;
        const index = (j * this.w + i) * 4;
        for (let k = 0; k < 3; k++) {
          this.data[index + k] = Math.min(255, this.data[index + k]! + Math.round(weight * rgba(color)[k]!));
        }
      }
    }
    return this;
  }
}
