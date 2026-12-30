// Shared shapes for the rules engine. Distances are in tiles, and one tile is one metre.

export interface Vec {
  x: number;
  y: number;
}

export type Surface = 'grass' | 'soil' | 'stone' | 'tarmac' | 'cobble' | 'planks' | 'gravel' | 'leaves';

/**
 * open:  anyone can walk here.
 * low:   blocks walking, not sight. Cats can pounce over it.
 * fence: blocks walking and sight. Cats can pounce over it, dogs have to find the gate.
 * wall:  blocks everything.
 */
export type Block = 'open' | 'low' | 'fence' | 'wall';

export type PropKind = 'pot' | 'bottles' | 'gnome';
export type NoiseKind = 'walk' | 'sprint' | 'land' | 'twang' | PropKind;

/** What the player is pressing this step. `pounce` and `paw` are true only on the step they were pressed. */
export interface InputFrame {
  x: number;
  y: number;
  sprint: boolean;
  pounce: boolean;
  paw: boolean;
}

export const NO_INPUT: InputFrame = { x: 0, y: 0, sprint: false, pounce: false, paw: false };

export interface Waypoint {
  at: Vec;
  /** Seconds to stand here. */
  wait?: number;
  /** Direction to look while waiting, in radians. 0 is east, PI / 2 is south. */
  look?: number;
}

export interface LevelDef {
  night: number;
  street: string;
  job: { part: PartId; from: string };
  /** One character per tile. The legend is in grid.ts. */
  rows: string[];
  start: Vec;
  home: { x: number; y: number; w: number; h: number };
  loot: Vec;
  lamps: { id: string; at: Vec }[];
  dogs: { id: string; name: string; route: Waypoint[] }[];
  boxes: { id: string; at: Vec }[];
  props: { id: string; kind: PropKind; at: Vec }[];
  /** Things you bump into that don't fill a tile. Lampposts are added for you. */
  furniture: { kind: FurnitureKind; at: Vec }[];
  secondsToAir: number;
}

export type PartId = 'aerial';
export type FurnitureKind = 'postbox' | 'bin' | 'cone' | 'bench' | 'noticeboard';

/** A noise that reached someone, and how loud it was when it got there. */
export interface Heard {
  kind: NoiseKind;
  surface: Surface;
  db: number;
  at: Vec;
}

/** One link in the chain of reasons a dog is after you. The lose screen and the dashboard read these back. */
export type Cause =
  | { why: 'lamp'; lamp: string; heard: Heard }
  | { why: 'ears'; heard: Heard; metres: number }
  | { why: 'eyes'; metres: number; lamp: string | null }
  | { why: 'box' };

export type SimEvent =
  | { type: 'noise'; heard: Heard; radius: number }
  | { type: 'pounce'; at: Vec }
  | { type: 'land'; at: Vec; surface: Surface }
  | { type: 'swipe'; at: Vec }
  | { type: 'hide'; box: string; at: Vec }
  | { type: 'unhide'; box: string; at: Vec }
  | { type: 'wobble'; prop: string; at: Vec }
  | { type: 'crash'; prop: string; kind: PropKind; at: Vec }
  | { type: 'grabStart'; at: Vec }
  | { type: 'grabStop' }
  | { type: 'grabbed'; at: Vec }
  | { type: 'lampListening'; lamp: string; heard: Heard }
  | { type: 'lampAlert'; lamp: string; heard: Heard; dog: string }
  | { type: 'dogMessaged'; dog: string; lamp: string }
  | { type: 'dogCurious'; dog: string; cause: Cause }
  | { type: 'dogGuard'; dog: string; lamp: string }
  | { type: 'dogChase'; dog: string; cause: Cause }
  | { type: 'dogLost'; dog: string }
  | { type: 'dogGaveUp'; dog: string; afterChase: boolean }
  | { type: 'dogSniff'; dog: string; at: Vec }
  | { type: 'overDog'; dog: string }
  | { type: 'caught'; dog: string; because: Cause[] }
  | { type: 'late' }
  | { type: 'home' };
