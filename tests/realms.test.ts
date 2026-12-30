import { describe, expect, it } from 'vitest';
import { ORDER, realmOf } from '../src/content/realms.ts';
import { blocked, Ground, groundAt, slide } from '../src/sim/terrain.ts';
import { FOES, HERO } from '../src/sim/tuning.ts';
import { createWorld, mulberry32, type World } from '../src/sim/world.ts';
import type { Vec } from '../src/sim/types.ts';
import { route } from '../tools/bot/path.ts';

const openGates = (w: World, rooms: number[]): void => {
  for (const g of w.gates) if (rooms.includes(g.room)) for (const s of g.solids) s.on = false;
};

describe.each(ORDER)('the realm "%s"', (id) => {
  const realm = realmOf(id);
  const reach = (w: World, to: Vec, near = 1.1): boolean => route(w.terrain, realm.start, to, near) !== null;

  it('has nothing standing inside something else or over the edge', () => {
    const w = createWorld(realm);
    expect(blocked(w.terrain, realm.start, HERO.r)).toBe(false);
    for (const f of realm.foes) if (!FOES[f.kind].flies) expect(blocked(w.terrain, f.at, 0.3), `${f.kind} at ${f.at.x},${f.at.y}`).toBe(false);
    for (const p of [...realm.posts, ...realm.people.map((q) => q.at), ...realm.chests.map((c) => c.at)]) expect(blocked(w.terrain, p, 0.2), `${p.x},${p.y}`).toBe(false);
  });

  it('lets you reach everything once the gates are open', () => {
    const w = createWorld(realm);
    openGates(w, [1, 3, 5]);
    for (const to of [...realm.posts, ...realm.people.map((p) => p.at), ...realm.chests.map((c) => c.at), realm.boss.at, realm.exit, ...realm.treats, ...realm.traps.map((t) => t.at)]) expect(reach(w, to), `${to.x},${to.y}`).toBe(true);
    for (const f of realm.foes) expect(reach(w, f.at, 1.4), `${f.kind} at ${f.at.x},${f.at.y}`).toBe(true);
  });

  it('keeps each gate shut until its room is clear', () => {
    const shut = createWorld(realm);
    expect(reach(shut, realm.foes.find((f) => f.room === 3)!.at)).toBe(false);
    openGates(shut, [1]);
    expect(reach(shut, realm.foes.find((f) => f.room === 3)!.at, 1.4)).toBe(true);
    expect(reach(shut, realm.foes.find((f) => f.room === 5)!.at)).toBe(false);
    openGates(shut, [3]);
    expect(reach(shut, realm.foes.find((f) => f.room === 5)!.at, 1.4)).toBe(true);
    expect(reach(shut, realm.boss.at)).toBe(false);
  });

  it('has room to fight the boss', () => {
    const { x, y } = realm.boss.arena;
    const w = createWorld(realm);
    for (let a = 0; a < 6.28; a += 0.4) for (const d of [0, 2, 4, 5.6]) expect(blocked(w.terrain, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }, 0.5)).toBe(false);
  });
});

describe('the edge of the world', () => {
  // A boss shoved over a drop once froze the whole game, so this throws things of every size at every edge.
  it('puts anything that goes over it back on solid ground, and never gets stuck doing it', () => {
    const roll = mulberry32(9);
    for (const id of ORDER) {
      const { terrain } = createWorld(realmOf(id));
      for (let i = 0; i < 20_000; i++) {
        const p = slide(terrain, { x: roll() * (terrain.width + 20) - 10, y: roll() * (terrain.height + 20) - 10 }, 0.2 + roll() * 1.4, i % 3 === 0);
        expect(groundAt(terrain, p.x, p.y)).not.toBe(Ground.none);
      }
    }
  });
});
