import type { RealmId } from '../sim/types.ts';
import { MOODS, type Mood } from './art.ts';
import type { Grade } from './lens.ts';

/** How things look at one point on the road. It gets later as he goes. */
export interface Weather {
  ambient: number;
  fog: number;
  sun: { angle: number; length: number; alpha: number };
  ray: { color: number; power: number };
  cloud: number;
  mist: { color: number; power: number };
  /** 0 is dry, 1 is a downpour. */
  rain: number;
  /** 0 is day, 1 is night. Water, cloud and wildlife all read it. */
  night: number;
  grade: Grade;
}

/** `at` is how far along the road, from 0 to 1. Anything left out stays as it is in the realm's mood. */
type Hour = { at: number } & Partial<Omit<Weather, 'grade'>> & { grade?: Partial<Grade> };

const HOURS: Record<RealmId, Hour[]> = {
  // A bright morning, a shower at lunch, and a very red evening.
  ruins: [
    { at: 0, ambient: 0xffdcb4, sun: { angle: -1.15, length: 0.85, alpha: 0.22 }, ray: { color: 0xffc46a, power: 0.2 } },
    { at: 0.22, ambient: 0xfff6e6, sun: { angle: -0.35, length: 0.42, alpha: 0.24 }, ray: { color: 0xffe8b0, power: 0.1 }, grade: { shade: [0.86, 0.94, 1.1], light: [1.04, 1.03, 0.97] } },
    { at: 0.4, ambient: 0xe4e2e0, sun: { angle: 0.3, length: 0.4, alpha: 0.14 }, ray: { color: 0xd0e0ff, power: 0.04 }, cloud: 0.5 },
    { at: 0.5, ambient: 0x9aa6c4, fog: 0x6a7290, sun: { angle: 0.5, length: 0.42, alpha: 0.05 }, ray: { color: 0xa8c4ff, power: 0.02 }, cloud: 0.62, mist: { color: 0x9ab0d0, power: 0.2 }, rain: 1, night: 0.12, grade: { shade: [0.84, 0.92, 1.16], light: [0.98, 1.02, 1.06], color: 1.02, edge: 0.55 } },
    { at: 0.62, ambient: 0xb0b2c8, sun: { angle: 0.7, length: 0.5, alpha: 0.08 }, ray: { color: 0xc8d4ff, power: 0.06 }, cloud: 0.5, mist: { color: 0xb0c0e0, power: 0.16 }, rain: 0.55, grade: { color: 1.06 } },
    { at: 0.72, ambient: 0xffd8a8, sun: { angle: 0.95, length: 0.75, alpha: 0.24 }, ray: { color: 0xffb45a, power: 0.3 }, cloud: 0.22, rain: 0, night: 0.3 },
    { at: 1, ambient: 0xf0a088, fog: 0x8a5a70, sun: { angle: 1.18, length: 1.05, alpha: 0.26 }, ray: { color: 0xff7a4a, power: 0.3 }, cloud: 0.2, night: 0.72, grade: { shade: [0.94, 0.8, 1.16], light: [1.12, 0.98, 0.9], color: 1.2 } },
  ],
  // Afternoon to midnight, with fireflies.
  garden: [
    { at: 0, ambient: 0xffeee2, sun: { angle: 0.6, length: 0.5, alpha: 0.22 }, ray: { color: 0xffd8a0, power: 0.12 } },
    { at: 0.3, ambient: 0xffdcd8, sun: { angle: 1, length: 0.72, alpha: 0.24 }, ray: { color: 0xffa890, power: 0.2 }, night: 0.15 },
    { at: 0.52, ambient: 0xf0a8b4, sun: { angle: 1.2, length: 1, alpha: 0.22 }, ray: { color: 0xff7a90, power: 0.24 }, night: 0.45, grade: { shade: [0.96, 0.8, 1.18], light: [1.1, 0.98, 0.98] } },
    { at: 0.72, ambient: 0x9080c0, fog: 0x4a4080, sun: { angle: 1.25, length: 0.9, alpha: 0.1 }, ray: { color: 0xa090ff, power: 0.1 }, mist: { color: 0x9a8ae0, power: 0.18 }, night: 0.85, grade: { shade: [0.9, 0.86, 1.18], light: [1, 1, 1.05], bloom: 0.8, edge: 0.55 } },
    { at: 1, ambient: 0x6c70b4, fog: 0x38407a, sun: { angle: -0.7, length: 0.6, alpha: 0.18 }, ray: { color: 0xb8d0ff, power: 0.2 }, mist: { color: 0x8a94e0, power: 0.2 }, night: 1, grade: { shade: [0.86, 0.9, 1.2], light: [0.98, 1.02, 1.1], bloom: 0.95, edge: 0.6 } },
  ],
  // There's no weather down here. It just gets stranger.
  below: [
    { at: 0, ambient: 0xa090b8 },
    { at: 0.3, ambient: 0x7c84c0, mist: { color: 0x3a8a9c, power: 0.4 }, ray: { color: 0x5affd8, power: 0.09 } },
    { at: 0.55, ambient: 0x9474b4, mist: { color: 0x7a3a9c, power: 0.36 }, ray: { color: 0xd07aff, power: 0.1 }, grade: { shade: [1, 0.82, 1.14] } },
    { at: 0.78, ambient: 0x6c78a8, mist: { color: 0x2a7a7c, power: 0.44 }, ray: { color: 0x7affc8, power: 0.12 }, night: 0.6 },
    { at: 1, ambient: 0xb07c94, mist: { color: 0x9c3a4a, power: 0.32 }, ray: { color: 0xff8a5a, power: 0.12 }, night: 1, grade: { shade: [1.06, 0.82, 1.06], light: [1.08, 1, 0.94] } },
  ],
  // The deeper the mine, the bluer it gets. Then somebody lights the furnace.
  forge: [
    { at: 0, ambient: 0xd09c90 },
    { at: 0.25, ambient: 0xc48c80, ray: { color: 0xffa04a, power: 0.18 } },
    { at: 0.44, ambient: 0x7c7cb0, mist: { color: 0x3a4a8c, power: 0.34 }, ray: { color: 0x6aa8ff, power: 0.12 }, night: 0.7, grade: { shade: [0.88, 0.86, 1.16], light: [1.04, 1, 1], haze: 0.3 } },
    { at: 0.62, ambient: 0xb48090, mist: { color: 0x6a3a5a, power: 0.3 }, night: 0.3 },
    { at: 1, ambient: 0xd88468, fog: 0x6a3834, ray: { color: 0xff6a1c, power: 0.24 }, mist: { color: 0xa03a1c, power: 0.34 }, grade: { shade: [1.08, 0.8, 0.92], light: [1.14, 1, 0.84], haze: 1.6, bloom: 1.05 } },
  ],
  // Dawn to bedtime. He is, after all, trying to sleep.
  above: [
    { at: 0, ambient: 0xf0ccd0, sun: { angle: -1.1, length: 0.8, alpha: 0.2 }, ray: { color: 0xffc0a0, power: 0.18 }, mist: { color: 0xffe0e0, power: 0.12 }, night: 0.2 },
    { at: 0.2, ambient: 0xdcd8f4, sun: { angle: -0.2, length: 0.42, alpha: 0.22 }, ray: { color: 0xfff0c0, power: 0.08 }, mist: { color: 0xffffff, power: 0.08 }, night: 0 },
    { at: 0.5, ambient: 0xf0d0b8, sun: { angle: 0.95, length: 0.7, alpha: 0.22 }, ray: { color: 0xffc070, power: 0.2 }, mist: { color: 0xffe8d0, power: 0.1 }, night: 0.25 },
    { at: 0.68, ambient: 0xe49cb4, sun: { angle: 1.2, length: 1, alpha: 0.18 }, ray: { color: 0xff7a9a, power: 0.2 }, night: 0.6, grade: { shade: [0.94, 0.8, 1.2], light: [1.08, 0.98, 1] } },
    { at: 0.84, ambient: 0x8080c8, fog: 0x4448a0, sun: { angle: -0.8, length: 0.6, alpha: 0.12 }, ray: { color: 0x9ad0ff, power: 0.12 }, mist: { color: 0x7a80e0, power: 0.16 }, night: 1, grade: { bloom: 0.8, edge: 0.5 } },
    { at: 1, ambient: 0x7078c4, fog: 0x3c4498, sun: { angle: -0.7, length: 0.55, alpha: 0.14 }, ray: { color: 0xa0ffe0, power: 0.13 }, mist: { color: 0x6a80e0, power: 0.16 }, night: 1, grade: { shade: [0.86, 0.9, 1.22], light: [1.02, 1.02, 1.08], bloom: 0.9, edge: 0.55 } },
  ],
};

const mixNumber = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mixColor = (a: number, b: number, t: number): number => [16, 8, 0].reduce((c, s) => c | (Math.round(mixNumber((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
const mixThree = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [mixNumber(a[0], b[0], t), mixNumber(a[1], b[1], t), mixNumber(a[2], b[2], t)];

function usual({ ambient, fog, sun, sky, grade }: Mood): Weather {
  return { ambient, fog, sun: sun ?? { angle: 0, length: 0, alpha: 0 }, ray: sky.ray, cloud: sky.cloud, mist: sky.mist, rain: 0, night: 0, grade };
}

/** The weather a given way along a realm's road. */
export function weatherAt(id: RealmId, along: number): Weather {
  const base = usual(MOODS[id]);
  const hours = HOURS[id];
  const next = Math.max(1, hours.findIndex((h) => h.at >= along) === -1 ? hours.length - 1 : hours.findIndex((h) => h.at >= along));
  const [a, b] = [hours[next - 1]!, hours[next]!].map((h): Weather => ({ ...base, ...h, grade: { ...base.grade, ...h.grade } })) as [Weather, Weather];
  const raw = Math.min(1, Math.max(0, (along - hours[next - 1]!.at) / (hours[next]!.at - hours[next - 1]!.at)));
  const t = raw * raw * (3 - 2 * raw);
  return {
    ambient: mixColor(a.ambient, b.ambient, t), fog: mixColor(a.fog, b.fog, t),
    sun: { angle: mixNumber(a.sun.angle, b.sun.angle, t), length: mixNumber(a.sun.length, b.sun.length, t), alpha: mixNumber(a.sun.alpha, b.sun.alpha, t) },
    ray: { color: mixColor(a.ray.color, b.ray.color, t), power: mixNumber(a.ray.power, b.ray.power, t) }, cloud: mixNumber(a.cloud, b.cloud, t),
    mist: { color: mixColor(a.mist.color, b.mist.color, t), power: mixNumber(a.mist.power, b.mist.power, t) }, rain: mixNumber(a.rain, b.rain, t), night: mixNumber(a.night, b.night, t),
    grade: { shade: mixThree(a.grade.shade, b.grade.shade, t), light: mixThree(a.grade.light, b.grade.light, t), color: mixNumber(a.grade.color, b.grade.color, t), edge: mixNumber(a.grade.edge, b.grade.edge, t), haze: mixNumber(a.grade.haze, b.grade.haze, t), bloom: mixNumber(a.grade.bloom, b.grade.bloom, t) },
  };
}
