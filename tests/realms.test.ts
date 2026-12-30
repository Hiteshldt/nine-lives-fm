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

  /** Every spot he can walk to from the start, to the nearest third of a tile. */
  const walkable = (w: World): ((to: Vec, near: number) => boolean) => {
    const fine = 3, across = realm.width * fine;
    const seen = new Set<number>();
    const queue = [Math.round(realm.start.y * fine) * across + Math.round(realm.start.x * fine)];
    seen.add(queue[0]!);
    for (let head = 0; head < queue.length; head++) {
      for (const d of [1, -1, across, -across]) {
        const i = queue[head]! + d;
        if (seen.has(i) || blocked(w.terrain, { x: (i % across) / fine, y: Math.floor(i / across) / fine }, HERO.r)) continue;
        seen.add(i);
        queue.push(i);
      }
    }
    return (to, near) => {
      for (let y = Math.floor((to.y - near) * fine); y <= (to.y + near) * fine; y++) for (let x = Math.floor((to.x - near) * fine); x <= (to.x + near) * fine; x++) if (Math.hypot(x / fine - to.x, y / fine - to.y) <= near && seen.has(y * across + x)) return true;
      return false;
    };
  };

  const gated = realm.gates.map((g) => g.room);

  it('has nothing standing inside something else or over the edge', () => {
    const w = createWorld(realm);
    expect(blocked(w.terrain, realm.start, HERO.r)).toBe(false);
    for (const f of realm.foes) if (!FOES[f.kind].flies) expect(blocked(w.terrain, f.at, 0.3), `${f.kind} at ${f.at.x},${f.at.y}`).toBe(false);
    for (const p of [...realm.posts, ...realm.people.map((q) => q.at), ...realm.chests.map((c) => c.at)]) expect(blocked(w.terrain, p, 0.2), `${p.x},${p.y}`).toBe(false);
  });

  it('is a long road with plenty on it', () => {
    let length = 0;
    const main = realm.stops.filter((s) => !s.side).map((s) => s.at);
    main.forEach((p, i) => { if (i > 0) length += Math.hypot(p.x - main[i - 1]!.x, p.y - main[i - 1]!.y); });
    expect(length).toBeGreaterThan(400);
    expect(realm.foes.length).toBeGreaterThan(120);
    expect(realm.treats).toHaveLength(4);
    expect(realm.cages).toHaveLength(4);
  });

  it('lets you reach everything once the gates are open', () => {
    const w = createWorld(realm);
    openGates(w, gated);
    for (const c of w.cages) c.solid.on = false;
    const all = [...realm.posts, ...[...realm.people, ...realm.chests, ...realm.cages, ...realm.treats, ...realm.traps].map((q) => q.at), realm.boss.at, realm.exit];
    const canGet = walkable(w);
    for (const to of all) expect(canGet(to, 1.1), `${to.x},${to.y}`).toBe(true);
    for (const f of realm.foes) expect(canGet(f.at, 1.4), `${f.kind} at ${f.at.x},${f.at.y}`).toBe(true);
  });

  it('keeps each gate shut until its room is clear, with no way round', () => {
    const w = createWorld(realm);
    for (const room of gated) {
      const next = realm.stops.find((s) => !s.side && s.room > room)?.at ?? realm.boss.at;
      expect(reach(w, next, 2), `past room ${room}`).toBe(false);
      openGates(w, [room]);
      expect(reach(w, next, 2), `into the room after ${room}`).toBe(true);
    }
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
