import { describe, expect, it } from 'vitest';
import { NIGHT_1 } from '../src/content/night1.ts';
import { DEPTH, PX } from '../src/game/art.ts';
import { findPrompt, planPounce, stepCat } from '../src/sim/cat.ts';
import { blocksWalking, circleHits, gridFor, tvBase } from '../src/sim/grid.ts';
import { clearRun, findPath } from '../src/sim/path.ts';
import { CAT, DOG } from '../src/sim/tuning.ts';
import { NO_INPUT, type InputFrame, type Vec } from '../src/sim/types.ts';
import { createWorld, step, type World } from '../src/sim/world.ts';

const sign = NIGHT_1.furniture.find((f) => f.kind === 'noticeboard')!.at;
function move(w: World, input: Partial<InputFrame>, ticks = 1) {
  for (let i = 0; i < ticks; i++) stepCat(w, { ...NO_INPUT, ...input });
}
const blocked = (w: World, at: Vec) => circleHits(w.grid, at, CAT.radius, blocksWalking);

describe('Lantern Street obstacles', () => {
  for (const dy of [-1, 1]) {
    it('stops walks, sprints and jumps across the full board from the ' + (dy < 0 ? 'dock' : 'road'), () => {
      for (const dx of [-0.82, 0, 0.82]) {
        for (const sprint of [true, false]) {
          const w = createWorld(NIGHT_1);
          w.cat.pos = { x: sign.x + dx, y: sign.y - 1.9 * dy };
          const target = planPounce(w.grid, w.cat.pos, (dy * Math.PI) / 2);
          expect((sign.y - target.y) * dy).toBeGreaterThan(CAT.radius);
          move(w, { y: dy, sprint }, 95);
          const edge = { ...w.cat.pos };
          expect((sign.y - edge.y) * dy).toBeGreaterThan(CAT.radius);
          expect(blocked(w, edge)).toBe(false);
          move(w, { y: dy, pounce: true });
          expect(w.cat.pounce).toBeNull();
          expect(w.cat.pos).toEqual(edge);
          const inFront = DEPTH.cast(edge.y * PX) > DEPTH.standing(Math.round(sign.y * PX));
          expect(inFront).toBe(dy < 0);
        }
      }
    });
  }

  it('leaves an unobstructed lane north of the starting plank', () => {
    const w = createWorld(NIGHT_1);
    move(w, { y: -1 }, 150);
    expect(w.cat.pos.x).toBeCloseTo(NIGHT_1.start.x);
    expect(w.cat.pos.y).toBeLessThan(12.2);
  });

  it('sends Gravy around the ends of the sign', () => {
    const g = gridFor(NIGHT_1);
    let at = { x: sign.x, y: sign.y - 2 };
    const goal = { x: sign.x, y: sign.y + 2 };
    const path = findPath(g, at, goal, DOG.radius);
    expect(path.length).toBeGreaterThan(1);
    for (const next of path) {
      expect(clearRun(g, at, next, DOG.radius)).toBe(true);
      at = next;
    }
    expect(at).toEqual(goal);
  });

  it('blocks the seat between the legs of each bench', () => {
    const w = createWorld(NIGHT_1);
    for (const { at } of NIGHT_1.furniture.filter((f) => f.kind === 'bench')) {
      for (const dx of [-0.8, 0, 0.8]) expect(blocked(w, { x: at.x + dx, y: at.y })).toBe(true);
    }
  });

  it('only allows the theft from the open side of the TV stack', () => {
    const w = createWorld(NIGHT_1);
    const tv = tvBase(w.level.loot);
    expect(blocked(w, tv)).toBe(true);
    w.cat.pos = { x: tv.x, y: tv.y - 2.5 };
    expect(findPrompt(w)).toBeNull();
    move(w, { y: 1, sprint: true }, 30);
    expect(w.cat.pos.y).toBeLessThan(tv.y - 2);
    w.cat.pos = { ...w.level.loot };
    expect(blocked(w, w.cat.pos)).toBe(false);
    expect(findPrompt(w)?.do).toBe('grab');
  });

  it('returns to the same safe spot after leaving a box, with no residual motion', () => {
    const w = createWorld(NIGHT_1);
    const box = w.level.boxes[0]!;
    const start = { x: box.at.x, y: box.at.y - 0.7 };
    w.cat.pos = { ...start };
    move(w, { paw: true });
    expect(w.cat.hiddenIn).toBe(box.id);
    move(w, { paw: true });
    expect(w.cat.hiddenIn).toBeNull();
    expect(blocked(w, w.cat.pos)).toBe(false);
    move(w, {}, 60);
    expect(w.cat.pos).toEqual(start);
    move(w, { y: -1 }, 15);
    expect(w.cat.pos.y).toBeLessThan(start.y);
  });

  it('clears the footprint only after the gnome actually falls', () => {
    const w = createWorld(NIGHT_1);
    const { at } = w.props.find((p) => p.kind === 'gnome')!;
    w.cat.pos = { x: at.x, y: at.y + 0.8 };
    step(w, { ...NO_INPUT, paw: true });
    expect(blocked(w, at)).toBe(true);
    for (let i = 0; i < 120; i++) step(w, NO_INPUT);
    expect(blocked(w, at)).toBe(false);
  });

  it('lands on the preview and stays there if the stick was released', () => {
    const w = createWorld(NIGHT_1);
    w.cat.pos = { x: 12.4, y: 19.6 };
    const landing = planPounce(w.grid, w.cat.pos, 0);
    move(w, { pounce: true, x: 1 });
    expect(w.cat.pounce).toBeTruthy();
    move(w, {}, 90);
    expect(w.cat.pos).toEqual(landing);
  });

  it('does not turn a collision correction into a sprint', () => {
    const w = createWorld(NIGHT_1);
    w.cat.pos = { ...w.level.boxes[0]!.at };
    move(w, {});
    const edge = { ...w.cat.pos };
    expect(blocked(w, edge)).toBe(false);
    move(w, {}, 30);
    expect(w.cat.pos).toEqual(edge);
    expect(w.cat.gait).toBe('still');
  });
});
