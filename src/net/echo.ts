import { as } from '../sim/combat.ts';
import { angleTo, dist, lerp } from '../sim/geometry.ts';
import { aimed, standing, stepHero } from '../sim/hero.ts';
import { hitsSolid } from '../sim/terrain.ts';
import { DT } from '../sim/tuning.ts';
import type { InputFrame, SimEvent } from '../sim/types.ts';
import { findPrompt, type World } from '../sim/world.ts';
import { packInput, unpack, type Aims, type Press, type Snap } from './wire.ts';

/**
 * A guest's copy of the world. The host's is the real one. Waiting for the host to say you've moved would feel like
 * walking through soup, so your own cat moves at once, by the same rules, and everything else is what the host last
 * said, smoothed over. When word comes back, your cat is put where the host has it and everything you've pressed since
 * is played again on top.
 */
export class Echo {
  readonly w: World;
  private readonly aims: Aims = new Map();
  private pending: { n: number; frame: InputFrame }[] = [];
  private n = 0;
  /** The host's step in the last picture that arrived. */
  newest = -1;
  private arrows = 0;

  constructor(w: World) {
    this.w = w;
    w.foes = [];
    w.events.length = 0;
  }

  /** The last few presses, so one lost message doesn't matter. */
  get recent(): Press[] {
    return this.pending.slice(-9).map((p) => packInput(p.n, p.frame));
  }

  step(raw: InputFrame): void {
    const { w } = this;
    const { hero } = w;
    w.events.length = 0;
    w.tick += 1;
    w.time += DT;
    // Settled here, so his shot goes where he saw it going.
    const frame = (raw.attack || raw.power) && raw.aim === null ? { ...raw, aim: aimed(w, raw, Math.hypot(raw.x, raw.y) > 0.2) } : raw;
    this.n += 1;
    this.pending.push({ n: this.n, frame });
    if (this.pending.length > 120) this.pending.shift();
    if (standing(hero) && w.phase === 'playing') {
      const before = w.shots.length;
      w.echo = 'live';
      as(w, hero, () => stepHero(w, frame));
      w.echo = null;
      for (const s of w.shots.slice(before)) s.id = -(this.arrows += 1);
    } else hero.prev = { ...hero.at };
    hero.prompt = standing(hero) ? findPrompt(w, hero) : null;
    this.glide();
  }

  /** Everything that isn't him, on its way to where it was last seen. */
  private glide(): void {
    const { w } = this;
    for (const thing of [...w.foes, ...w.heroes.filter((h) => h !== w.hero), ...(w.friend ? [w.friend] : [])]) {
      thing.prev = { ...thing.at };
      const aim = this.aims.get(thing);
      if (aim) thing.at = { x: lerp(thing.at.x, aim.x, 0.3), y: lerp(thing.at.y, aim.y, 0.3) };
    }
    for (const s of w.shots) {
      s.prev = { ...s.at };
      s.left -= DT;
      const own = s.id < 0;
      if (own && s.look === 'yarn') {
        if (!s.returning && s.left <= 0) { s.returning = true; s.left = 2; }
        if (s.returning) { s.angle = angleTo(s.at, w.hero.at); if (dist(s.at, w.hero.at) < 0.6) s.left = 0; }
      }
      s.at = { x: s.at.x + Math.cos(s.angle) * s.speed * DT, y: s.at.y + Math.sin(s.angle) * s.speed * DT };
      if (!own || s.look === 'yarn' || s.pierce) continue;
      if (hitsSolid(w.terrain, s.at, s.r * 0.6) || w.foes.some((f) => f.hp > 0 && dist(f.at, s.at) < f.r + s.r)) s.left = 0;
    }
    w.shots = w.shots.filter((s) => s.left > 0);
    for (const z of w.zones) if (z.warn > 0) z.warn -= DT; else z.live += DT;
    w.zones = w.zones.filter((z) => z.warn > 0 || z.live < z.liveFor);
  }

  /** Word from the host. Old news is thrown away. */
  accept(s: Snap): void {
    if (s.n <= this.newest) return;
    this.newest = s.n;
    const { w } = this;
    const { hero } = w;
    const [at, prev, prompt] = [hero.at, hero.prev, hero.prompt];
    unpack(w, s, this.aims);
    Object.assign(hero, s.me, { prompt });
    this.pending = this.pending.filter((p) => p.n > s.ack);
    if (standing(hero) && w.phase === 'playing') {
      const said = w.events.length;
      w.echo = 'replay';
      for (const p of this.pending) stepHero(w, p.frame);
      w.echo = null;
      w.events.length = said;
    }
    // A small difference is walked off. A big one means he really was moved.
    if (dist(at, hero.at) > 1.6) hero.prev = { ...hero.at };
    else {
      const to = { x: lerp(at.x, hero.at.x, 0.25), y: lerp(at.y, hero.at.y, 0.25) };
      hero.prev = { x: prev.x + to.x - at.x, y: prev.y + to.y - at.y };
      hero.at = to;
    }
  }

  /** While the host is telling a story, nobody goes anywhere. */
  rest(): void {
    this.pending = [];
    for (const h of this.w.heroes) h.prev = { ...h.at };
  }
}

/** Things a guest has already seen himself do. The host's word on them comes too late to be news. */
const FELT: SimEvent['type'][] = ['swing', 'dash', 'swap', 'tooAngry', 'noFish', 'nap', 'eat', 'special'];
export const isNews = (e: SimEvent, me: number): boolean => !(e.who === me && (FELT.includes(e.type) || (e.type === 'shot' && ['yarn', 'quill', 'magic'].includes(e.look))));
