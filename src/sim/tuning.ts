import type { BossKind, Difficulty, FoeKind, PropKind, WeaponId } from './types.ts';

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
  fury: { max: 100, cost: 50, perHit: 7 },
  sardines: 3,
  /** Stand still this long and he falls asleep. Sleeping heals. He is a cat. */
  napAfter: 3.2,
  napHeals: 5,
  xpFor: (level: number): number => 30 + 16 * (level - 1),
};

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
  yarn: { hits: [11, 11, 10], reach: 5.6, arc: 0, windup: 0.07, recover: 0.24, push: 3, lunge: 0 },
  fork: { hits: [15, 15, 27], reach: 2.8, arc: 0.42, windup: 0.09, recover: 0.2, push: 6, lunge: 6 },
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
  statue: { hp: 210, r: 0.6, speed: 1.7, damage: 32, windup: 0.9, recover: 1.2, range: 2.4, xp: 26, steady: true },
};

export const BOSSES: Record<BossKind, { hp: number; r: number; speed: number; xp: number }> = {
  terry: { hp: 1500, r: 0.95, speed: 2.4, xp: 60 },
  gravy: { hp: 2500, r: 1.15, speed: 2.8, xp: 80 },
  bronton: { hp: 3900, r: 1.2, speed: 1.6, xp: 100 },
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
  lion: { foeHp: 1.25, foeDamage: 1.45, warning: 0.8, attackers: 5, sardineHeals: 35, xp: 1 },
};

/** Footprints of scenery. Zero means you can walk through it. */
export const PROP_R: Record<PropKind, number> = {
  column: 0.46, stump: 0.44, olive: 0.42, cypress: 0.36, rock: 0.5, brazier: 0.34, bust: 0.4, altar: 0.9, temple: 0,
  spike: 0.42, skulls: 0.44, mushroom: 0.3, crystal: 0.42, deadtree: 0.36, coffin: 0.5,
  goldcolumn: 0.46, harp: 0.5, cloudbush: 0.4, orb: 0.36, slipper: 0.9, bed: 0, lamp: 0.5,
};
