import { clamp, dist } from './geometry.ts';
import { listen, newEar, type Ear } from './ear.ts';
import type { Grid } from './grid.ts';
import type { Noise } from './noise.ts';
import { DT, LAMP, SOUND } from './tuning.ts';
import type { SimEvent, Vec } from './types.ts';

export type LampState = 'quiet' | 'listening' | 'alert' | 'broken';

export interface Lamp {
  id: string;
  at: Vec;
  state: LampState;
  ear: Ear;
  alertLeft: number;
  /** Recent readings for the dashboard, oldest first. */
  history: number[];
}

export function newLamp(id: string, at: Vec, broken: boolean): Lamp {
  return {
    id,
    at,
    state: broken ? 'broken' : 'quiet',
    ear: newEar(SOUND.ambient),
    alertLeft: 0,
    history: new Array<number>(LAMP.historyLength).fill(broken ? 0 : SOUND.ambient),
  };
}

/** Night air is never quite still. This keeps the meters alive without affecting play. */
function breeze(time: number, index: number): number {
  return SOUND.ambient + 1.3 * Math.sin(time * 1.7 + index * 2.1) + 0.7 * Math.sin(time * 5.3 + index);
}

/** Updates every lamp and returns the ones that just became sure they heard something. */
export function stepLamps(lamps: Lamp[], g: Grid, noises: Noise[], time: number, tick: number, events: SimEvent[]): Lamp[] {
  const alerted: Lamp[] = [];
  const record = tick % Math.round(1 / DT / LAMP.historyHz) === 0;

  lamps.forEach((lamp, index) => {
    if (lamp.state === 'broken') return;
    const sure = listen(lamp.ear, LAMP.ear, g, lamp.at, noises, breeze(time, index));

    if (lamp.state === 'alert') {
      lamp.alertLeft -= DT;
      if (lamp.alertLeft <= 0) {
        lamp.state = 'quiet';
        lamp.ear.suspicion = 0;
        lamp.ear.heard = null;
      }
    } else if (sure && lamp.ear.heard) {
      lamp.state = 'alert';
      lamp.alertLeft = LAMP.alertSeconds;
      alerted.push(lamp);
    } else if (lamp.ear.suspicion > 0.12) {
      if (lamp.state === 'quiet' && lamp.ear.heard) events.push({ type: 'lampListening', lamp: lamp.id, heard: lamp.ear.heard });
      lamp.state = 'listening';
    } else if (lamp.ear.suspicion === 0) {
      lamp.state = 'quiet';
    }

    if (record) {
      lamp.history.push(lamp.ear.level);
      lamp.history.shift();
    }
  });
  return alerted;
}

/** 0 in the dark, 1 right under a lamp. A broken lamp gives no light. */
export function lightAt(lamps: Lamp[], at: Vec): { light: number; lamp: string | null } {
  let best = { light: 0, lamp: null as string | null };
  for (const lamp of lamps) {
    if (lamp.state === 'broken') continue;
    const light = clamp((1 - dist(lamp.at, at) / LAMP.lightRadius) * 1.8, 0, 1);
    if (light > best.light) best = { light, lamp: lamp.id };
  }
  return best;
}
