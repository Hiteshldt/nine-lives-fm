import { angleTo, dist } from '../../src/sim/geometry.ts';
import { DT } from '../../src/sim/tuning.ts';
import { NO_INPUT, type InputFrame, type SimEvent } from '../../src/sim/types.ts';
import { step, type World } from '../../src/sim/world.ts';

/** One instruction for a scripted player. It can only press what a person can press. */
export type Order =
  | { go: [number, number]; run?: boolean }
  | { pounce: [number, number]; run?: boolean }
  | { paw: true }
  | { wait: number }
  | { until: (w: World) => boolean; max: number };

export interface Moment {
  time: number;
  event: SimEvent;
}

const towards = (w: World, x: number, y: number, extra: Partial<InputFrame>): InputFrame => {
  const angle = angleTo(w.cat.pos, { x, y });
  return { ...NO_INPUT, x: Math.cos(angle), y: Math.sin(angle), ...extra };
};

/** Plays a list of orders and returns everything that happened. Stops early if the night ends. */
export function play(w: World, orders: Order[]): Moment[] {
  const story: Moment[] = [];
  const press = (input: InputFrame): boolean => {
    step(w, input);
    for (const event of w.events) story.push({ time: w.time, event });
    return w.phase === 'playing';
  };

  for (const order of orders) {
    let spent = 0;
    if ('go' in order) {
      const [x, y] = order.go;
      while (dist(w.cat.pos, { x, y }) > 0.14) {
        if (!press(towards(w, x, y, { sprint: order.run ?? false }))) return story;
        spent += DT;
        if (spent > 15) throw new Error(`Stuck on the way to ${x},${y} at ${w.cat.pos.x.toFixed(1)},${w.cat.pos.y.toFixed(1)}`);
      }
    } else if ('pounce' in order) {
      const [x, y] = order.pounce;
      while (w.cat.cooldown > 0) if (!press(NO_INPUT)) return story;
      if (!press(towards(w, x, y, { pounce: true }))) return story;
      while (w.cat.pounce) if (!press(NO_INPUT)) return story;
    } else if ('paw' in order) {
      if (!press({ ...NO_INPUT, paw: true })) return story;
      while (w.cat.grab !== null) if (!press(NO_INPUT)) return story;
    } else if ('wait' in order) {
      for (; spent < order.wait; spent += DT) if (!press(NO_INPUT)) return story;
    } else {
      for (; !order.until(w) && spent < order.max; spent += DT) if (!press(NO_INPUT)) return story;
    }
  }
  return story;
}
