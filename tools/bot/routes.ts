import type { Order } from './bot.ts';

// Ways through night 1. None of them react to Gravy, so they measure the street, not the player.

export const GARDENS_OUT: Order[] = [
  { go: [12.4, 19.6] }, { pounce: [15, 19.6] }, { go: [15.4, 21.2] }, { go: [20.5, 21.2] }, { go: [23.4, 19] }, { pounce: [26, 19] },
  { go: [28, 18.4] }, { go: [32.6, 18.4] }, { go: [36.4, 19.5] }, { pounce: [39, 19.5] },
  { go: [45.6, 19.5] }, { go: [49.4, 19.5] }, { pounce: [52, 19.5] },
];

export const STREET_OUT: Order[] = [{ go: [10.5, 15.5] }, { go: [13, 12.6] }, { go: [57.6, 12.6] }, { go: [58, 18] }];

export const GRAB: Order[] = [{ go: [56.4, 19.4] }, { go: [61, 19.5] }, { go: [62.5, 21.2] }, { go: [64.2, 21.3] }, { paw: true }];

export const GARDENS_HOME: Order[] = [
  { go: [62.5, 21.2], run: true }, { go: [56, 19.6], run: true }, { go: [51.6, 19.5], run: true }, { pounce: [49, 19.5] },
  { go: [38.6, 19.5], run: true }, { pounce: [36, 19.5] }, { go: [32.6, 18.4], run: true }, { go: [25.6, 18.8], run: true }, { pounce: [23, 18.8] },
  { go: [20.5, 21.2], run: true }, { go: [14.6, 20.8], run: true }, { pounce: [12, 20.6] }, { go: [10.5, 19.5] },
];

export const STREET_HOME: Order[] = [
  { go: [62, 20], run: true }, { go: [58, 18.4], run: true }, { go: [57.6, 12.6], run: true }, { go: [13, 12.6], run: true }, { go: [10.5, 15.5], run: true }, { go: [10.5, 19], run: true },
];

/** The same route, but sprinting wherever it would have walked. */
export const hurried = (orders: Order[]): Order[] => orders.map((o) => ('go' in o ? { ...o, run: true } : o));
