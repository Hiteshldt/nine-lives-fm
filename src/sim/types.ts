// Shared shapes for the rules. Distances are in tiles and times are in seconds.

export interface Vec {
  x: number;
  y: number;
}

/** What the player is pressing. Everything but x, y and aim is true only on the step it was pressed. */
export interface InputFrame {
  x: number;
  y: number;
  /** Radians towards the mouse, or null when it isn't being used. */
  aim: number | null;
  attack: boolean;
  power: boolean;
  dash: boolean;
  use: boolean;
  eat: boolean;
  swap: boolean;
}

export const NO_INPUT: InputFrame = { x: 0, y: 0, aim: null, attack: false, power: false, dash: false, use: false, eat: false, swap: false };

export type RealmId = 'ruins' | 'below' | 'above';
export type WeaponId = 'opener' | 'herring' | 'yarn' | 'fork';
export type RelicId = 'sandals' | 'helmet' | 'cape' | 'bell';
export type FoeKind = 'pot' | 'snake' | 'bones' | 'shade' | 'harpy' | 'cherub' | 'statue';
export type BossKind = 'terry' | 'gravy' | 'bronton';
export type Difficulty = 'house' | 'alley' | 'lion';
export type BoonId = 'claws' | 'fur' | 'zoomies' | 'grudge' | 'snack' | 'static' | 'arms' | 'finish' | 'feet';
export type { OmenKind } from '../shared/verse.ts';

export type PropKind =
  | 'column' | 'stump' | 'olive' | 'cypress' | 'rock' | 'brazier' | 'bust' | 'altar' | 'temple'
  | 'spike' | 'skulls' | 'mushroom' | 'crystal' | 'deadtree' | 'coffin'
  | 'goldcolumn' | 'harp' | 'cloudbush' | 'orb' | 'slipper' | 'bed' | 'lamp';

export interface RealmDef {
  id: RealmId;
  chapter: number;
  width: number;
  height: number;
  /** One Ground value per tile. */
  cells: Uint8Array;
  start: Vec;
  /** Scratching posts: they heal, refill sardines and are where a new life begins. */
  posts: Vec[];
  props: { kind: PropKind; at: Vec }[];
  vases: Vec[];
  /** A second wave climbs out once the first one is down. */
  foes: { kind: FoeKind; at: Vec; room: number; elite?: boolean; wave?: 2 }[];
  chests: { at: Vec; gives: { weapon: WeaponId } | { relic: RelicId } }[];
  people: { id: string; at: Vec }[];
  /** A gate opens once everything in its room has been dealt with. */
  gates: { room: number; from: Vec; to: Vec }[];
  boss: { kind: BossKind; at: Vec; arena: { x: number; y: number; rx: number; ry: number } };
  exit: Vec;
}

export type SimEvent =
  | { type: 'swing'; weapon: WeaponId; stage: number; at: Vec; angle: number; reach: number; arc: number }
  | { type: 'special'; weapon: WeaponId; at: Vec }
  | { type: 'tooAngry' }
  | { type: 'hurtFoe'; at: Vec; amount: number; big: boolean; id: number; angle: number }
  | { type: 'foeDown'; at: Vec; kind: FoeKind | BossKind; id: number }
  | { type: 'windup'; id: number; at: Vec }
  | { type: 'hurtHero'; amount: number; at: Vec; by: string }
  | { type: 'heroDown'; by: string; livesLeft: number }
  | { type: 'saved' }
  | { type: 'dash'; at: Vec; angle: number }
  | { type: 'shot'; at: Vec; look: ShotLook }
  | { type: 'pop'; at: Vec; look: ShotLook }
  | { type: 'warn'; at: Vec; look: ZoneLook }
  | { type: 'boom'; at: Vec; look: ZoneLook; r: number }
  | { type: 'blink'; from: Vec; to: Vec }
  | { type: 'zap'; from: Vec; to: Vec }
  | { type: 'vase'; at: Vec; count: number }
  | { type: 'chest'; at: Vec; gives: RealmDef['chests'][number]['gives'] }
  | { type: 'post'; at: Vec }
  | { type: 'pick'; at: Vec; what: 'sardine' }
  | { type: 'eat'; amount: number }
  | { type: 'noFish' }
  | { type: 'level'; level: number }
  | { type: 'gate'; at: Vec }
  | { type: 'wave'; spots: Vec[] }
  | { type: 'talk'; id: string }
  | { type: 'nap' }
  | { type: 'swap'; weapon: WeaponId }
  | { type: 'bossWake'; kind: BossKind }
  | { type: 'bossPhase'; kind: BossKind }
  | { type: 'bossStun'; kind: BossKind; why: 'wall' | 'argue' | 'yawn' }
  | { type: 'bossDown'; kind: BossKind; at: Vec }
  | { type: 'leave' };

export type ShotLook = 'soul' | 'arrow' | 'fire' | 'spark' | 'yarn' | 'shard';
export type ZoneLook = 'slam' | 'bolt' | 'fire' | 'rock' | 'ring' | 'charge';
