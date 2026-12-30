import { describe, expect, it } from 'vitest';
import { parseGrid } from '../src/sim/grid.ts';
import { lightAt, newLamp, stepLamps, type Lamp } from '../src/sim/lamps.ts';
import type { Noise } from '../src/sim/noise.ts';
import { CAT, DT, LAMP, loudness, NOISE_SECONDS } from '../src/sim/tuning.ts';
import type { NoiseKind, SimEvent, Surface } from '../src/sim/types.ts';

const grid = parseGrid(Array.from({ length: 9 }, () => ':'.repeat(60)));
const lampAt = { x: 30.5, y: 4.5 };

interface Script {
  seconds: number;
  /** Where the noise is at a given time, or null for silence. */
  noise: (t: number) => { kind: NoiseKind; surface: Surface; x: number } | null;
  every: number;
}

function run({ seconds, noise, every }: Script, lamp: Lamp = newLamp('L1', lampAt, false)): { lamp: Lamp; events: SimEvent[]; alertsAt: number[]; peak: number } {
  const events: SimEvent[] = [];
  const alertsAt: number[] = [];
  let noises: Noise[] = [];
  let next = 0;
  let peak = 0;
  for (let tick = 1; tick * DT <= seconds; tick++) {
    const t = tick * DT;
    if (t >= next) {
      next += every;
      const made = noise(t);
      if (made) noises.push({ at: { x: made.x, y: 4.5 }, kind: made.kind, surface: made.surface, db: loudness(made.kind, made.surface), secondsLeft: NOISE_SECONDS[made.kind] });
    }
    if (stepLamps([lamp], grid, noises, t, tick, events).length > 0) alertsAt.push(t);
    peak = Math.max(peak, lamp.ear.suspicion);
    for (const n of noises) n.secondsLeft -= DT;
    noises = noises.filter((n) => n.secondsLeft > 0);
  }
  return { lamp, events, alertsAt, peak };
}

const sprintSteps = CAT.stride.sprint / CAT.sprint;
const walkSteps = CAT.stride.walk / CAT.walk;

describe('a lamppost', () => {
  it('stays quiet all night if nothing happens', () => {
    const { alertsAt, events } = run({ seconds: 150, every: 1, noise: () => null });
    expect(alertsAt).toEqual([]);
    expect(events).toEqual([]);
  });

  it('never notices a cat walking past on cobbles', () => {
    const { peak } = run({ seconds: 20, every: walkSteps, noise: (t) => ({ kind: 'walk', surface: 'cobble', x: 5 + t * CAT.walk }) });
    expect(peak).toBe(0);
  });

  it('reports a cat sprinting past, once', () => {
    const { alertsAt } = run({ seconds: 8, every: sprintSteps, noise: (t) => ({ kind: 'sprint', surface: 'cobble', x: 8 + t * CAT.sprint }) });
    expect(alertsAt).toHaveLength(1);
  });

  it('forgives a short burst, and settles down afterwards', () => {
    const { alertsAt, lamp, events } = run({ seconds: 5, every: sprintSteps, noise: (t) => (t < 0.45 ? { kind: 'sprint', surface: 'cobble', x: 27 } : null) });
    expect(events.some((e) => e.type === 'lampListening')).toBe(true);
    expect(alertsAt).toEqual([]);
    expect(lamp.state).toBe('quiet');
  });

  it('gets there faster the closer you are', () => {
    const timeFrom = (x: number): number => run({ seconds: 5, every: sprintSteps, noise: () => ({ kind: 'sprint', surface: 'cobble', x }) }).alertsAt[0] ?? Infinity;
    expect(timeFrom(29)).toBeLessThan(timeFrom(26));
    expect(timeFrom(26)).toBeLessThan(timeFrom(24.5));
    expect(timeFrom(20)).toBe(Infinity);
  });

  it('hears nothing once it is broken', () => {
    const { alertsAt, lamp } = run({ seconds: 5, every: sprintSteps, noise: () => ({ kind: 'sprint', surface: 'cobble', x: 30 }) }, newLamp('L1', lampAt, true));
    expect(alertsAt).toEqual([]);
    expect(lamp.state).toBe('broken');
  });

  it('remembers what it heard and where, for the message to Gravy', () => {
    const { lamp } = run({ seconds: 1.5, every: sprintSteps, noise: () => ({ kind: 'sprint', surface: 'cobble', x: 28 }) });
    expect(lamp.state).toBe('alert');
    expect(lamp.ear.heard).toMatchObject({ kind: 'sprint', surface: 'cobble', at: { x: 28, y: 4.5 } });
  });

  it('keeps a steady number of readings for the dashboard', () => {
    const { lamp } = run({ seconds: 12, every: 1, noise: () => null });
    expect(lamp.history).toHaveLength(LAMP.historyLength);
  });
});

describe('lamplight', () => {
  it('is brightest underneath and gone at the edge', () => {
    const lamps = [newLamp('L1', lampAt, false)];
    expect(lightAt(lamps, lampAt)).toEqual({ light: 1, lamp: 'L1' });
    expect(lightAt(lamps, { x: lampAt.x + LAMP.lightRadius, y: lampAt.y }).light).toBeCloseTo(0, 9);
  });

  it('is off when the lamp is broken', () => {
    expect(lightAt([newLamp('L1', lampAt, true)], lampAt)).toEqual({ light: 0, lamp: null });
  });
});
