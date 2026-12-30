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
export type WeaponId = 'opener' | 'herring' | 'yarn' | 'pan' | 'fork' | 'bow' | 'wand';
/** What kind of cat you are. */
export type Role = 'sword' | 'bow' | 'mage';
export type RelicId = 'sandals' | 'comb' | 'cape' | 'mitt' | 'helmet' | 'bell';
export type FoeKind = 'pot' | 'snake' | 'bones' | 'shade' | 'harpy' | 'cherub' | 'statue' | 'satyr' | 'hedge' | 'ember' | 'golem' | 'crab' | 'bee' | 'bat' | 'book';
export type BossKind = 'terry' | 'maureen' | 'gravy' | 'colin' | 'bronton' | 'duchess';
/** The colours a kitten can be. */
export type Coat = 'ginger' | 'black' | 'grey' | 'cream' | 'brown';
export type Difficulty = 'house' | 'alley' | 'lion';
export type BoonId = 'claws' | 'fur' | 'zoomies' | 'grudge' | 'snack' | 'static' | 'arms' | 'finish' | 'feet';
export type { OmenKind } from '../shared/verse.ts';

export type PropKind =
  | 'house' | 'stall' | 'well' | 'boat' | 'wall' | 'gazebo' | 'bench' | 'hive' | 'hedgewall' | 'tomb' | 'bonewall' | 'cart' | 'pipes' | 'crane' | 'bookcase' | 'globe' | 'cloudwall'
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

/** Things out at sea, or whatever the sea is here. Nobody can reach them. They're for looking at. */
export type FarKind = 'ship' | 'colossus' | 'whale' | 'islet' | 'giantskull' | 'chimney' | 'moonboat';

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
  far: { kind: FarKind; at: Vec }[];
  vases: Vec[];
  /** Later waves turn up once the one before is down. A champion is very large and has something to prove. */
  foes: { kind: FoeKind; at: Vec; room: number; wave: number; elite?: boolean; champion?: boolean }[];
  chests: { at: Vec; room: number; gives: { weapon: WeaponId } | { relic: RelicId } }[];
  traps: Trap[];
  /** Golden sardines, hidden about the place. */
  treats: { at: Vec; room: number }[];
  /** Kittens the gods have tidied away. */
  cages: { at: Vec; room: number; coat: Coat }[];
  people: { id: string; at: Vec }[];
  /** Spots where something happens the first time he gets there. Nobody in the room picks a fight until it has. */
  scenes: { id: string; at: Vec; r: number; room: number }[];
  /** A gate opens once everything in its room has been dealt with. */
  gates: { room: number; from: Vec; to: Vec }[];
  /** Every place in walking order. The ones off to the side are worth a look. */
  stops: { room: number; at: Vec; side: boolean }[];
  /** Places that move while you fight on them. */
  rides: { room: number; at: Vec }[];
  duel: { room: number; at: Vec } | null;
  boss: { kind: BossKind; at: Vec; arena: { x: number; y: number; rx: number; ry: number } };
  exit: Vec;
}

type Happening =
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
  | { type: 'lit'; at: Vec }
  | { type: 'pick'; at: Vec; what: 'sardine' }
  | { type: 'treat'; at: Vec; count: number; of: number }
  | { type: 'clang'; at: Vec; angle: number }
  | { type: 'eat'; amount: number }
  | { type: 'noFish' }
  | { type: 'level'; level: number }
  | { type: 'gate'; at: Vec }
  | { type: 'wave'; spots: Vec[] }
  | { type: 'talk'; id: string }
  | { type: 'scene'; id: string }
  | { type: 'freed'; at: Vec; coat: Coat; count: number; of: number }
  | { type: 'clash'; at: Vec }
  | { type: 'duelWon'; at: Vec }
  | { type: 'nap' }
  | { type: 'swap'; weapon: WeaponId }
  | { type: 'bossWake'; kind: BossKind }
  | { type: 'bossPhase'; kind: BossKind }
  | { type: 'bossStun'; kind: BossKind; why: BossSlip }
  | { type: 'bossDown'; kind: BossKind; at: Vec }
  | { type: 'leave' }
  | { type: 'floored'; at: Vec; by: string }
  | { type: 'revived'; at: Vec }
  | { type: 'heal'; at: Vec; amount: number };

/** `who` is the player it happened to, or because of, when there is one. */
export type SimEvent = Happening & { who?: number };

/** How each boss makes a fool of itself. */
export type BossSlip = 'wall' | 'mirror' | 'argue' | 'lens' | 'yawn' | 'preen';
export type ShotLook = 'soul' | 'arrow' | 'fire' | 'spark' | 'yarn' | 'shard' | 'venom' | 'coal' | 'letter' | 'quill' | 'magic';
export type ZoneLook = 'slam' | 'bolt' | 'fire' | 'rock' | 'ring' | 'charge' | 'spikes' | 'thorn' | 'geyser' | 'gaze' | 'quills' | 'magic';
