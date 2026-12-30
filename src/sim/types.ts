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

export type RealmId = 'ruins' | 'garden' | 'below' | 'forge' | 'above';
export type WeaponId = 'opener' | 'herring' | 'yarn' | 'pan' | 'fork';
export type RelicId = 'sandals' | 'comb' | 'cape' | 'mitt' | 'helmet' | 'bell';
export type FoeKind = 'pot' | 'snake' | 'bones' | 'shade' | 'harpy' | 'cherub' | 'statue' | 'satyr' | 'hedge' | 'ember' | 'golem';
export type BossKind = 'terry' | 'maureen' | 'gravy' | 'colin' | 'bronton';
export type Difficulty = 'house' | 'alley' | 'lion';
export type BoonId = 'claws' | 'fur' | 'zoomies' | 'grudge' | 'snack' | 'static' | 'arms' | 'finish' | 'feet';
export type { OmenKind } from '../shared/verse.ts';

export type PropKind =
  | 'column' | 'stump' | 'olive' | 'cypress' | 'rock' | 'brazier' | 'bust' | 'altar' | 'temple'
  | 'blossom' | 'topiary' | 'fountain' | 'victim' | 'rosebush' | 'lantern' | 'arch'
  | 'spike' | 'skulls' | 'mushroom' | 'crystal' | 'deadtree' | 'coffin'
  | 'anvil' | 'furnace' | 'lavarock' | 'chains' | 'cog' | 'swords'
  | 'goldcolumn' | 'harp' | 'cloudbush' | 'orb' | 'slipper' | 'bed' | 'lamp';

/** Part of the floor that goes off on a timer. It isn't fussy about who's standing on it. */
export interface Trap {
  kind: 'spikes' | 'thorn' | 'geyser' | 'bolt';
  at: Vec;
  every: number;
  phase: number;
}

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
  chests: { at: Vec; room: number; gives: { weapon: WeaponId } | { relic: RelicId } }[];
  traps: Trap[];
  /** Golden sardines, hidden about the place. */
  treats: Vec[];
  people: { id: string; at: Vec }[];
  /** A gate opens once everything in its room has been dealt with. */
  gates: { room: number; from: Vec; to: Vec }[];
  /** The rooms you have to clear, in order. The others are worth a look. */
  path: number[];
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
  | { type: 'treat'; at: Vec; count: number; of: number }
  | { type: 'clang'; at: Vec; angle: number }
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
  | { type: 'bossStun'; kind: BossKind; why: BossSlip }
  | { type: 'bossDown'; kind: BossKind; at: Vec }
  | { type: 'leave' };

/** How each boss makes a fool of itself. */
export type BossSlip = 'wall' | 'mirror' | 'argue' | 'lens' | 'yawn';
export type ShotLook = 'soul' | 'arrow' | 'fire' | 'spark' | 'yarn' | 'shard' | 'venom' | 'coal';
export type ZoneLook = 'slam' | 'bolt' | 'fire' | 'rock' | 'ring' | 'charge' | 'spikes' | 'thorn' | 'geyser' | 'gaze';
