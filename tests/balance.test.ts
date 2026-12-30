import { describe, expect, it, vi } from 'vitest';
import { ORDER, realmOf } from '../src/content/realms.ts';
import type { HeroSave } from '../src/sim/hero.ts';
import type { Difficulty } from '../src/sim/types.ts';
import { createWorld, saveOf } from '../src/sim/world.ts';
import { playRealm } from '../tools/bot/bot.ts';

// Five worlds from start to finish takes a while on a slow or busy machine.
vi.setConfig({ testTimeout: 90_000 });

/** Plays the whole story once. Returns how it went, or null if the bot ran out of lives. */
function story(difficulty: Difficulty, skill: number, seed: number): { deaths: number; hits: number; hero: HeroSave } | null {
  let hero: HeroSave | undefined;
  let deaths = 0;
  let hits = 0;
  for (const id of ORDER) {
    const { world, finished } = playRealm(createWorld(realmOf(id), { difficulty, seed, ...(hero ? { hero } : {}) }), skill, seed, 1000);
    if (!finished) return null;
    deaths += world.deeds.deaths;
    hits += world.deeds.hitsTaken;
    hero = { ...saveOf(world.hero), lives: 9 };
  }
  return { deaths, hits, hero: hero! };
}

describe('a scripted player who fights, dodges and explores', () => {
  it.each([1, 2])('can finish the story as a house cat, even with slow reactions (%i)', (seed) => {
    const end = story('house', 0.35, seed)!;
    expect(end).not.toBeNull();
    expect(end.deaths).toBeLessThan(4);
    expect(end.hero.freed).toHaveLength(15);
    expect(end.hero.treats).toBe(15);
    expect(end.hero.weapons).toEqual(['opener', 'herring', 'pan', 'yarn', 'fork']);
    expect(end.hero.relics.sort()).toEqual(['bell', 'cape', 'comb', 'helmet', 'mitt', 'sandals']);
  });

  it('can finish the story as an alley cat', () => {
    expect(story('alley', 0.6, 1)).not.toBeNull();
  });

  it('finds a lion harder than a house cat', () => {
    const [easy, hard] = [story('house', 0.6, 3)!, story('lion', 0.6, 3)];
    // Hits hurt far more as a lion, so running out of lives counts as harder too.
    if (hard) expect(hard.deaths).toBeGreaterThanOrEqual(easy.deaths);
  });
});
