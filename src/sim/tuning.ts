import type { BossKind, Difficulty, FoeKind, PropKind, RealmId, Role, Trap, WeaponId } from './types.ts';

// Every balance number lives here, so a balance pass means editing one file.

export const DT = 1 / 60;

export const HERO = {
  r: 0.34,
  hp: 100,
  speed: 4.7,
  accel: 44,
  swingSpeed: 0.32,
  lives: 9,
  dash: { speed: 12.5, seconds: 0.21, safe: 0.27, cooldown: 0.62 },
  mercy: 0.75,
  fury: { max: 100, cost: 50, perHit: 5 },
  sardines: 3,
  /** Stand still this long and he falls asleep. Sleeping heals. He is a cat. */
  napAfter: 3.2,
  napHeals: 5,
  xpFor: (level: number): number => 40 + 42 * (level - 1),
  /** Each golden sardine makes him this much tougher, for good. */
  treatHp: 5,
};

/** The three kinds of cat. The ones who fight from a distance are easier to knock over. */
export const ROLES: Record<Role, { weapon: WeaponId; hp: number; speed: number; rage: number }> = {
  sword: { weapon: 'opener', hp: 0, speed: 1, rage: 1 },
  bow: { weapon: 'bow', hp: -10, speed: 1.05, rage: 1 },
  mage: { weapon: 'wand', hp: -20, speed: 1, rage: 1.3 },
};
/** What a found weapon is worth to a cat who already has a favourite. */
export const SPARE_ARM = 0.12;

/** Playing together. Everything gets tougher for each extra cat, or it'd be over in no time. */
export const PARTY = {
  most: 3,
  foeHp: 0.55,
  bossHp: 1.05,
  damage: 0.28,
  /** Extra monsters in each crowd, and extra ones allowed to attack at once. */
  crowd: 0.5,
  attackers: 2,
  /** How long it takes to help somebody up, in seconds. */
  revive: 2.2,
  /** Monsters who only turn up for a party. */
  guests: { ruins: ['cherub', 'hedge'], garden: ['bones', 'ember'], below: ['harpy', 'book'], forge: ['shade', 'cherub'], above: ['ember', 'shade'] } as Record<RealmId, FoeKind[]>,
};

/** Each realm is a bit tougher than the last, because by then so is he. */
export const CHAPTER = { hp: (n: number): number => 1 + 0.3 * (n - 1), damage: (n: number): number => 1 + 0.09 * (n - 1) };

export interface WeaponStats {
  /** Damage for each hit of the three-hit combo. */
  hits: [number, number, number];
  reach: number;
  /** Half the width of the swing, in radians. */
  arc: number;
  windup: number;
  recover: number;
  push: number;
  lunge: number;
}

export const WEAPONS: Record<WeaponId, WeaponStats> = {
  opener: { hits: [12, 12, 21], reach: 1.75, arc: 1.15, windup: 0.06, recover: 0.17, push: 5, lunge: 4.6 },
  herring: { hits: [20, 20, 38], reach: 2.0, arc: 1.45, windup: 0.17, recover: 0.3, push: 11, lunge: 3.4 },
  pan: { hits: [17, 17, 32], reach: 1.95, arc: 1.3, windup: 0.11, recover: 0.22, push: 15, lunge: 4 },
  yarn: { hits: [11, 11, 10], reach: 5.6, arc: 0, windup: 0.07, recover: 0.24, push: 3, lunge: 0 },
  fork: { hits: [15, 15, 27], reach: 2.8, arc: 0.42, windup: 0.09, recover: 0.2, push: 6, lunge: 6 },
  bow: { hits: [13, 13, 12], reach: 9, arc: 0, windup: 0.09, recover: 0.2, push: 4, lunge: -2 },
  wand: { hits: [14, 14, 25], reach: 7, arc: 0, windup: 0.11, recover: 0.27, push: 5, lunge: -1 },
};

export interface FoeStats {
  hp: number;
  r: number;
  speed: number;
  damage: number;
  /** The warning before it hits. This is the player's time to react. */
  windup: number;
  recover: number;
  /** How close it gets before it tries something. */
  range: number;
  xp: number;
  flies?: boolean;
  /** Can't be knocked out of an attack. */
  steady?: boolean;
}

export const FOES: Record<FoeKind, FoeStats> = {
  pot: { hp: 46, r: 0.42, speed: 5.2, damage: 14, windup: 0.5, recover: 0.5, range: 7, xp: 8 },
  snake: { hp: 30, r: 0.3, speed: 4.1, damage: 11, windup: 0.32, recover: 0.6, range: 2, xp: 6 },
  bones: { hp: 76, r: 0.38, speed: 2.7, damage: 19, windup: 0.5, recover: 0.6, range: 2.1, xp: 12 },
  shade: { hp: 62, r: 0.38, speed: 2.4, damage: 16, windup: 0.6, recover: 0.9, range: 7.5, xp: 12, flies: true },
  harpy: { hp: 74, r: 0.42, speed: 4.4, damage: 19, windup: 0.45, recover: 0.8, range: 5.5, xp: 13, flies: true },
  cherub: { hp: 52, r: 0.34, speed: 3.2, damage: 13, windup: 0.65, recover: 1, range: 8, xp: 12, flies: true },
  satyr: { hp: 70, r: 0.4, speed: 3.4, damage: 17, windup: 0.5, recover: 0.8, range: 5, xp: 11 },
  hedge: { hp: 120, r: 0.55, speed: 1.9, damage: 20, windup: 0.6, recover: 0.9, range: 2.2, xp: 14, steady: true },
  ember: { hp: 48, r: 0.32, speed: 3.6, damage: 15, windup: 0.55, recover: 1.1, range: 7, xp: 11 },
  golem: { hp: 230, r: 0.62, speed: 1.8, damage: 26, windup: 0.8, recover: 1.5, range: 5, xp: 26, steady: true },
  crab: { hp: 60, r: 0.42, speed: 3.2, damage: 15, windup: 0.45, recover: 0.8, range: 2, xp: 9 },
  bee: { hp: 20, r: 0.26, speed: 4.6, damage: 9, windup: 0.4, recover: 0.7, range: 3.4, xp: 4, flies: true },
  bat: { hp: 24, r: 0.28, speed: 4.4, damage: 11, windup: 0.42, recover: 0.8, range: 3.6, xp: 5, flies: true },
  book: { hp: 84, r: 0.42, speed: 2.8, damage: 16, windup: 0.6, recover: 1, range: 7, xp: 14, flies: true },
  statue: { hp: 210, r: 0.6, speed: 1.7, damage: 32, windup: 0.9, recover: 1.2, range: 2.4, xp: 26, steady: true },
};

export const BOSSES: Record<BossKind, { hp: number; r: number; speed: number; xp: number }> = {
  terry: { hp: 2100, r: 0.95, speed: 2.4, xp: 60 },
  maureen: { hp: 4200, r: 0.9, speed: 2, xp: 70 },
  gravy: { hp: 6000, r: 1.15, speed: 2.8, xp: 80 },
  colin: { hp: 7600, r: 1.25, speed: 1.7, xp: 90 },
  duchess: { hp: 1400, r: 0.5, speed: 4.2, xp: 45 },
  bronton: { hp: 9200, r: 1.2, speed: 1.6, xp: 100 },
};

export interface DifficultyStats {
  foeHp: number;
  foeDamage: number;
  /** Stretches or shrinks every warning. */
  warning: number;
  /** How many small foes may attack at the same moment. The rest wait their turn. */
  attackers: number;
  sardineHeals: number;
  xp: number;
}

export const DIFFICULTY: Record<Difficulty, DifficultyStats> = {
  house: { foeHp: 0.7, foeDamage: 0.55, warning: 1.3, attackers: 2, sardineHeals: 60, xp: 1.15 },
  alley: { foeHp: 1, foeDamage: 1, warning: 1, attackers: 3, sardineHeals: 45, xp: 1 },
  lion: { foeHp: 1.25, foeDamage: 1.35, warning: 0.82, attackers: 5, sardineHeals: 35, xp: 1 },
};

export const TRAPS: Record<Trap['kind'], { r: number; warn: number; live: number; damage: number; by: string }> = {
  spikes: { r: 0.95, warn: 0.7, live: 0.45, damage: 15, by: 'the floor' },
  thorn: { r: 1.15, warn: 0.75, live: 0.4, damage: 15, by: 'a rose' },
  geyser: { r: 1.2, warn: 0.9, live: 0.7, damage: 18, by: 'the plumbing' },
  bolt: { r: 1.15, warn: 0.85, live: 0.14, damage: 18, by: 'the weather' },
};

/** Half the width of things too wide for one circle. They get a row of them. */
export const WIDE: Partial<Record<PropKind, number>> = { temple: 5.7, bed: 5, house: 2.3, stall: 1.6, boat: 1.8, bookcase: 1.5 };

/** What makes a champion: bigger, slower to anger, much harder to move. */
export const CHAMPION = { hp: 5.5, damage: 1.45, r: 1.7, xp: 5 };

/** Footprints of scenery. Zero means you can walk through it. */
export const PROP_R: Record<PropKind, number> = {
  column: 0.46, stump: 0.44, olive: 0.42, cypress: 0.36, rock: 0.5, brazier: 0.34, bust: 0.4, altar: 0.9, temple: 0,
  blossom: 0.42, topiary: 0.5, fountain: 1.25, victim: 0.42, rosebush: 0.45, lantern: 0.3, arch: 0,
  anvil: 0.55, furnace: 1.2, lavarock: 0.55, chains: 0.3, cog: 0.7, swords: 0.5,
  house: 0, stall: 0, well: 0.8, boat: 0, wall: 0.56, gazebo: 0, bench: 0.6, hive: 0.4, hedgewall: 0.56, tomb: 0.7, bonewall: 0.56, cart: 0.7, pipes: 0.6, crane: 0.5, bookcase: 0, globe: 0.6, cloudwall: 0.56,
  spike: 0.42, skulls: 0.44, mushroom: 0.3, crystal: 0.42, deadtree: 0.36, coffin: 0.5,
  goldcolumn: 0.46, harp: 0.5, cloudbush: 0.4, orb: 0.36, slipper: 0.9, bed: 0, lamp: 0.5,
};
