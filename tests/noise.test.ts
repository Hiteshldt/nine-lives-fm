import { describe, expect, it } from 'vitest';
import { NIGHT_1 } from '../src/content/night1.ts';
import { TAU } from '../src/sim/geometry.ts';
import { gridFor, parseGrid } from '../src/sim/grid.ts';
import { audibleRadius, levelAt, muffle, soundOutline, spreadLoss, sumDb } from '../src/sim/noise.ts';
import { LAMP, loudness, SOUND } from '../src/sim/tuning.ts';

const open = parseGrid(Array.from({ length: 9 }, () => '.'.repeat(40)));

describe('distance', () => {
  it('takes 6 dB off every time it doubles', () => {
    expect(spreadLoss(1)).toBe(0);
    for (const metres of [1, 2, 4, 8, 16]) expect(spreadLoss(metres * 2) - spreadLoss(metres)).toBeCloseTo(6.02, 2);
  });

  it('never makes a sound louder than it was at one metre', () => {
    expect(spreadLoss(0)).toBe(0);
    expect(spreadLoss(0.2)).toBe(0);
  });

  it('gives the radius where a noise drops to the threshold', () => {
    for (const db of [45, 58, 69]) {
      const radius = audibleRadius(db, 42);
      expect(db - spreadLoss(radius)).toBeCloseTo(42, 6);
    }
    expect(audibleRadius(41.9, 42)).toBe(0);
  });
});

describe('adding sounds together', () => {
  it('makes two equal sounds 3 dB louder, not twice as loud', () => {
    expect(sumDb([50, 50])).toBeCloseTo(53.01, 2);
  });

  it('lets a loud sound drown a quiet one', () => {
    expect(sumDb([60, 30])).toBeCloseTo(60, 1);
  });

  it('is silent with nothing in it', () => {
    expect(sumDb([])).toBe(0);
  });
});

describe('things in the way', () => {
  const street = parseGrid([
    '..........................',
    '......####....F...........',
    '..........................',
  ]);

  it('takes a fixed amount off per building, however long it is', () => {
    expect(muffle(street, { x: 2.5, y: 1.5 }, { x: 12.5, y: 1.5 })).toBe(SOUND.wallDb);
  });

  it('adds fences and buildings up', () => {
    expect(muffle(street, { x: 2.5, y: 1.5 }, { x: 20.5, y: 1.5 })).toBe(SOUND.wallDb + SOUND.fenceDb);
  });

  it('ignores anything beside the line', () => {
    expect(muffle(street, { x: 2.5, y: 0.5 }, { x: 20.5, y: 0.5 })).toBe(0);
  });

  it('works the same in both directions', () => {
    const a = { x: 2.3, y: 2.6 };
    const b = { x: 17.8, y: 0.4 };
    expect(muffle(street, a, b)).toBe(muffle(street, b, a));
  });
});

describe('the ring on screen', () => {
  it('is a plain circle in the open', () => {
    const outline = soundOutline(open, { x: 20.5, y: 4.5 }, 52, 42, 16);
    for (const reach of outline) expect(reach).toBeCloseTo(audibleRadius(52, 42), 6);
  });

  it('is nothing at all for a noise under the threshold', () => {
    expect(soundOutline(open, { x: 20.5, y: 4.5 }, 30, 42, 8)).toEqual(new Array(8).fill(0));
  });

  it('agrees with what a lamppost hears, everywhere on the real map', () => {
    const grid = gridFor(NIGHT_1);
    const threshold = LAMP.ear.threshold;
    const rays = 180;
    let checked = 0;
    for (const at of [{ x: 12.5, y: 12.2 }, { x: 28.3, y: 18.6 }, { x: 40.2, y: 19.4 }, { x: 62.4, y: 20.7 }, { x: 11.6, y: 6.6 }]) {
      for (const db of [50, 58, 69]) {
        const outline = soundOutline(grid, at, db, threshold, rays);
        for (let i = 0; i < rays; i += 3) {
          const angle = (i / rays) * TAU;
          for (const share of [0.3, 0.6, 0.97, 1.03, 1.5]) {
            const d = outline[i]! * share;
            if (d < 1) continue;
            const level = levelAt(grid, { at, db }, { x: at.x + Math.cos(angle) * d, y: at.y + Math.sin(angle) * d });
            checked += 1;
            if (share < 1) expect(level, `inside the ring at ${share}`).toBeGreaterThanOrEqual(threshold - 0.01);
            else expect(level, `outside the ring at ${share}`).toBeLessThan(threshold + 0.01);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(3000);
  });
});

describe('how loud a cat is', () => {
  it('is quieter walking than sprinting, on everything', () => {
    for (const s of ['grass', 'soil', 'stone', 'tarmac', 'cobble', 'planks', 'gravel', 'leaves'] as const) {
      expect(loudness('walk', s)).toBeLessThan(loudness('sprint', s) - 8);
    }
  });

  it('can walk on grass and paving without any lamppost noticing, even right next to it', () => {
    for (const s of ['grass', 'soil', 'stone', 'tarmac', 'cobble'] as const) expect(loudness('walk', s)).toBeLessThan(LAMP.ear.threshold);
  });

  it('cannot walk on leaves or gravel unheard', () => {
    for (const s of ['gravel', 'leaves'] as const) expect(loudness('walk', s)).toBeGreaterThan(LAMP.ear.threshold);
  });
});
