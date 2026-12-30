import { describe, expect, it } from 'vitest';
import { NIGHT_1 } from '../src/content/night1.ts';
import { planPounce } from '../src/sim/cat.ts';
import { TAU } from '../src/sim/geometry.ts';
import { blocksWalking, circleHits, gridFor } from '../src/sim/grid.ts';
import { CAT, DOG } from '../src/sim/tuning.ts';
import { NO_INPUT } from '../src/sim/types.ts';
import { createWorld, step, type World } from '../src/sim/world.ts';
import { play, type Order } from '../tools/bot/bot.ts';
import { GARDENS_HOME, GARDENS_OUT, GRAB, hurried, STREET_HOME, STREET_OUT } from '../tools/bot/routes.ts';

const MOMENTS = Array.from({ length: 45 }, (_, i) => i);
const tryFrom = (delay: number, plan: Order[]): World => {
  const w = createWorld(NIGHT_1, { seed: delay + 1 });
  play(w, [{ wait: delay }, ...plan]);
  return w;
};
const winRate = (plan: Order[]): number => MOMENTS.filter((d) => tryFrom(d, plan).phase === 'home').length / MOMENTS.length;

const quietly = [...GARDENS_OUT, ...GRAB, ...GARDENS_HOME];
const loudly = hurried(quietly);
const downTheStreet = hurried([...STREET_OUT, ...GRAB, ...STREET_HOME]);

describe('night 1', () => {
  it('can be won without ever being seen', () => {
    const w = tryFrom(0, quietly);
    expect(w.phase).toBe('home');
    expect(w.log.chases).toBe(0);
  });

  it('rewards being quiet over being loud', () => {
    const quiet = winRate(quietly);
    const loud = winRate(loudly);
    expect(quiet).toBeGreaterThan(0.65);
    expect(loud).toBeLessThan(quiet - 0.2);
  });

  it('never lets you sprint down the middle of the street and get away with it', () => {
    expect(winRate(downTheStreet)).toBe(0);
  });

  it('ends in dead air if you do nothing', () => {
    const w = tryFrom(0, [{ wait: 200 }]);
    expect(w.phase).toBe('late');
    expect(w.time).toBeCloseTo(NIGHT_1.secondsToAir, 1);
  });

  it('plays out the same way twice with the same seed and the same buttons', () => {
    const [a, b] = [tryFrom(7, loudly), tryFrom(7, loudly)];
    expect(a.log).toEqual(b.log);
    expect(a.dogs[0]!.pos).toEqual(b.dogs[0]!.pos);
  });

  it('always tells HUSHNET when the aerial comes loose', () => {
    for (const delay of [0, 9, 18, 27]) {
      const w = createWorld(NIGHT_1, { seed: delay });
      for (let i = 0; i < delay * 60; i++) step(w, NO_INPUT);
      w.cat.pos = { x: 64, y: 21.4 };
      w.dogs[0]!.pos = { x: 20, y: 12 }; // Out of earshot, so only a lamppost can report it.
      play(w, [{ paw: true }, { wait: 1.5 }]);
      expect(w.log.lampAlerts).toEqual(['L4']);
    }
  });
});

describe('Gravy', () => {
  /** A world where he is standing guard in the yard. */
  const onGuard = (): World => {
    const w = createWorld(NIGHT_1);
    for (let i = 0; i < 60; i++) step(w, NO_INPUT);
    expect(w.dogs[0]!.pos.x).toBeGreaterThan(58);
    return w;
  };

  it('can be drawn out of the yard by knocking over a pot next door', () => {
    const w = onGuard();
    w.cat.pos = { x: 48.4, y: 17.3 };
    play(w, [{ paw: true }, { go: [49.4, 20.4] }]);
    const story = play(w, [{ until: (now) => now.dogs[0]!.pos.x < 50, max: 12 }]);
    expect(w.dogs[0]!.pos.x).toBeLessThan(50);
    expect(story.some(({ event }) => event.type === 'dogCurious')).toBe(true);
  });

  it('stays by the aerial when the noise is at the other end of the street', () => {
    const w = onGuard();
    w.cat.pos = { x: 22.4, y: 18 };
    const story = play(w, [{ paw: true }, { wait: 6 }]);
    expect(story.some(({ event }) => event.type === 'dogGuard')).toBe(true);
    expect(w.dogs[0]!.pos.x).toBeGreaterThan(58);
  });

  it('walks past a cat in a box, if he did not see it get in', () => {
    const w = createWorld(NIGHT_1);
    w.cat.pos = { x: 35.4, y: 20.6 };
    play(w, [{ paw: true }]);
    expect(w.cat.hiddenIn).toBe('box-leaves');
    w.dogs[0]!.pos = { x: 33.5, y: 19.5 };
    w.addNoise('land', 'leaves', { x: 34.8, y: 20 }, 60);
    play(w, [{ wait: 12 }]);
    expect(w.phase).toBe('playing');
    expect(w.log.chases).toBe(0);
  });

  it('is not fooled by a box he watched you climb into', () => {
    const w = createWorld(NIGHT_1);
    w.cat.pos = { x: 35.4, y: 20.6 };
    const dog = w.dogs[0]!;
    dog.pos = { x: 33, y: 18.5 };
    dog.heading = 0.7;
    play(w, [{ until: (now) => now.dogs[0]!.mode === 'chase', max: 4 }, { paw: true }, { wait: 4 }]);
    expect(w.phase).toBe('caught');
    expect(w.log.caughtBecause.map((c) => c.why)).toContain('box');
  });

  it('is slower than an empty-handed sprint and faster than one with an aerial', () => {
    expect(DOG.speed.chase).toBeLessThan(CAT.sprint);
    expect(DOG.speed.chase).toBeGreaterThan(CAT.carryingSprint);
  });

  it('never ends up inside a fence, whatever he is doing', () => {
    for (const plan of [[{ wait: 100 }], loudly, downTheStreet] as Order[][]) {
      const w = createWorld(NIGHT_1, { seed: 3 });
      const grid = w.grid;
      const watch = (now: World): boolean => {
        const { pos } = now.dogs[0]!;
        expect(blocksWalking(grid.blocks[Math.floor(pos.y) * grid.width + Math.floor(pos.x)]!), `at ${pos.x}, ${pos.y}`).toBe(false);
        return false;
      };
      for (const order of plan) play(w, [order, { until: watch, max: 1.5 }]);
    }
  });
});

describe('a pounce', () => {
  const grid = gridFor(NIGHT_1);
  const standing: [number, number][] = [];
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) if (!circleHits(grid, { x: x + 0.5, y: y + 0.5 }, CAT.radius, blocksWalking)) standing.push([x + 0.5, y + 0.5]);
  }

  it('always lands somewhere a cat can stand, from anywhere, in any direction', () => {
    let tested = 0;
    for (const [x, y] of standing) {
      for (let i = 0; i < 16; i++) {
        const to = planPounce(grid, { x, y }, (i / 16) * TAU);
        tested += 1;
        expect(circleHits(grid, to, CAT.radius, blocksWalking), `from ${x},${y} towards ${i}/16`).toBe(false);
        expect(Math.hypot(to.x - x, to.y - y)).toBeLessThanOrEqual(CAT.pounce.range + CAT.pounce.stretch + 0.01);
      }
    }
    expect(tested).toBeGreaterThan(10_000);
  });

  it('clears the fences between the gardens', () => {
    for (const [from, to] of [[[12.4, 19.6], 13], [[23.4, 19], 24], [[36.4, 19.5], 37], [[49.4, 19.5], 50]] as const) {
      expect(planPounce(grid, { x: from[0], y: from[1] }, 0).x).toBeGreaterThan(to + 1);
    }
  });
});
