import type { InputFrame, SimEvent } from '../sim/types.ts';
import type { World } from '../sim/world.ts';
import { pack, readPress, type Snap } from './wire.ts';

/** Snapshots go out every few steps: twenty a second. */
const EVERY = 3;
/** With this many presses waiting, a guest gets two steps at once until he's caught up. */
const BACKLOG = 7;

interface Seat {
  queue: { n: number; frame: InputFrame }[];
  /** The last press dealt with, and the last one heard. */
  ack: number;
  heard: number;
  gone: boolean;
}

/** The host's side of the table: takes in everybody's buttons, and hands out what happened. Knows nothing about how it travels. */
export class Desk {
  private readonly seats = new Map<number, Seat>();
  private news: SimEvent[] = [];
  private since = 0;

  constructor(guests: number[]) {
    for (const id of guests) this.seats.set(id, { queue: [], ack: 0, heard: 0, gone: false });
  }

  hear(id: number, raw: unknown): void {
    const seat = this.seats.get(id);
    if (!seat || !Array.isArray(raw)) return;
    for (const item of raw.slice(0, 20)) {
      const press = readPress(item);
      if (!press || press.n <= seat.heard) continue;
      seat.heard = press.n;
      if (seat.queue.length < 90) seat.queue.push(press);
    }
  }

  leave(id: number): void {
    const seat = this.seats.get(id);
    if (seat) seat.gone = true;
  }

  /** Everyone's frames for one step, the host's own first. */
  deal(mine: InputFrame): InputFrame[][] {
    const out: InputFrame[][] = [[mine]];
    for (const [id, seat] of this.seats) {
      const now = seat.queue.splice(0, seat.queue.length > BACKLOG ? 2 : 1);
      if (now.length > 0) seat.ack = now.at(-1)!.n;
      out[id] = now.map((p) => p.frame);
    }
    return out;
  }

  /** Call after each step. Returns what to send: news for everyone, and a picture for each guest when one's due. */
  after(w: World, goal: () => { x: number; y: number }): { news: SimEvent[]; snaps: [number, Snap][] } {
    this.news.push(...w.events);
    this.since += 1;
    const urgent = this.news.some((e) => ['scene', 'bossWake', 'bossDown', 'duelWon', 'leave', 'level'].includes(e.type));
    if (this.since < EVERY && !urgent) return { news: [], snaps: [] };
    this.since = 0;
    const { news } = this;
    this.news = [];
    return { news, snaps: this.pictures(w, goal()) };
  }

  pictures(w: World, goal: { x: number; y: number }): [number, Snap][] {
    return [...this.seats].filter(([, s]) => !s.gone).map(([id, s]) => [id, pack(w, id, s.ack, goal)]);
  }

  /** Forget anything pressed while the world was standing still. */
  clear(): void {
    for (const seat of this.seats.values()) { seat.queue = []; seat.ack = seat.heard; }
  }
}
