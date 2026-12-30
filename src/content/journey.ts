import { dist } from '../sim/geometry.ts';
import { Ground } from '../sim/terrain.ts';
import { PROP_R, WIDE } from '../sim/tuning.ts';
import type { BossKind, Coat, FarKind, FoeKind, PropKind, RealmDef, RealmId, RelicId, Trap, Vec, WeaponId } from '../sim/types.ts';
import { mulberry32 } from '../sim/world.ts';

export type Spot = [x: number, y: number];
/** Who turns up, and how many. `champion` is one very big one. `elite` is one in gold. */
export type Pack = Partial<Record<FoeKind, number>> & { elite?: FoeKind; champion?: FoeKind };
type Litter = PropKind | 'vase';

/** How the land between places is laid: a wide verge with a path down the middle, or just planks. */
export interface Way {
  verge?: [width: number, ground: number];
  path: [width: number, ground: number];
}

/** One place on the road. Everything inside it is measured from its middle. */
export interface Place {
  /** Where it is, from the middle of the place before. */
  step: Spot;
  size: Spot;
  ground?: number;
  /** An oval of nicer floor in the middle. */
  floor?: [rx: number, ry: number, ground: number];
  /** Off to one side. The road goes on without it. */
  side?: boolean;
  way?: Way;
  /** One pack after another. */
  fight?: Pack[];
  /** Nobody leaves until the fight is over. */
  shut?: boolean;
  props?: [PropKind, ...Spot[]][];
  litter?: [Litter[], number];
  traps?: [Trap['kind'], beat: number, ...Spot[]][];
  chest?: [Spot, { weapon: WeaponId } | { relic: RelicId }];
  treat?: Spot;
  cage?: [Spot, Coat];
  post?: Spot;
  person?: [string, Spot];
  scene?: [string, Spot?, number?];
  duel?: Spot;
  ride?: boolean;
  /** Walls everywhere, and at least one way through. */
  maze?: [PropKind, across: number, down: number];
}

export interface Journey {
  id: RealmId;
  chapter: number;
  seed: number;
  way: Way;
  ground: number;
  /** What grows beside the road. */
  verge: Litter[];
  places: Place[];
  boss: { kind: BossKind; step: Spot; size: Spot; ground: number; props: [PropKind, ...Spot[]][]; litter: [Litter[], number]; way?: Way };
  far: [FarKind, ...Spot[]][];
}

const MARGIN = 11;

/** Turns a list of places into a world you can walk through. */
export function lay(j: Journey): RealmDef {
  const roll = mulberry32(j.seed);
  // First, where everything goes. The map is made just big enough to hold it.
  const middles: Vec[] = [];
  const from: number[] = [];
  let last = 0;
  j.places.forEach((p, i) => {
    const base = i === 0 ? { x: 0, y: 0 } : middles[last]!;
    middles.push({ x: base.x + p.step[0], y: base.y + p.step[1] });
    from.push(i === 0 ? -1 : last);
    if (!p.side) last = i;
  });
  const end = { x: middles[last]!.x + j.boss.step[0], y: middles[last]!.y + j.boss.step[1] };
  const sized = [...middles.map((m, i) => ({ m, size: j.places[i]!.size })), { m: end, size: j.boss.size }];
  const [left, top] = [Math.min(...sized.map((s) => s.m.x - s.size[0])) - MARGIN, Math.min(...sized.map((s) => s.m.y - s.size[1])) - MARGIN];
  const W = Math.ceil(Math.max(...sized.map((s) => s.m.x + s.size[0])) + MARGIN - left);
  const H = Math.ceil(Math.max(...sized.map((s) => s.m.y + s.size[1])) + MARGIN + 3 - top);
  for (const m of [...middles, end]) { m.x = Math.round(m.x - left); m.y = Math.round(m.y - top); }

  const cells = new Uint8Array(W * H);
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? 0 : cells[Math.floor(y) * W + Math.floor(x)]!);
  const put = (x: number, y: number, g: number): void => { if (x >= 2 && y >= 3 && x < W - 2 && y < H - 4) cells[Math.floor(y) * W + Math.floor(x)] = g; };
  /** `rough` makes the edge wander, so land looks eroded rather than stamped. */
  const oval = (m: Vec, rx: number, ry: number, g: number, rough = 0): void => {
    const w = [roll() * 6, roll() * 6, roll() * 6];
    for (let y = Math.floor(m.y - ry - 3); y <= m.y + ry + 3; y++) {
      for (let x = Math.floor(m.x - rx - 3); x <= m.x + rx + 3; x++) {
        const a = Math.atan2(y + 0.5 - m.y, x + 0.5 - m.x);
        const edge = 1 + rough * (Math.sin(a * 3 + w[0]!) + Math.sin(a * 5 + w[1]!) * 0.7 + Math.sin(a * 9 + w[2]!) * 0.4);
        if (((x + 0.5 - m.x) / rx) ** 2 + ((y + 0.5 - m.y) / ry) ** 2 <= edge) put(x, y, g);
      }
    }
  };
  /** A road that wanders a little on its way. Only covers the drop when `bare` is set. */
  const road = (a: Vec, b: Vec, width: number, g: number, bend: number, bare: boolean): void => {
    const length = dist(a, b);
    const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
    for (let k = 0; k <= length * 3; k++) {
      const t = k / (length * 3), off = Math.sin(t * Math.PI * 2) * bend;
      const [x, y] = [a.x + (b.x - a.x) * t + nx * off, a.y + (b.y - a.y) * t + ny * off];
      for (let dy = -width / 2; dy <= width / 2; dy += 0.5) for (let dx = -width / 2; dx <= width / 2; dx += 0.5) if (Math.hypot(dx, dy) <= width / 2 && (!bare || at(x + dx, y + dy) === Ground.none)) put(x + dx, y + dy, g);
    }
  };

  // Land first: verges, then places on top, then paths across everything.
  const legs = [...j.places.map((p, i) => ({ a: from[i]!, to: middles[i]!, side: p.side ?? false, way: p.way ?? j.way })).filter((l) => l.a >= 0), { a: last, to: end, side: false, way: j.boss.way ?? j.way }].map((l) => ({ ...l, bend: l.way.verge ? (roll() - 0.5) * 3 : 0 }));
  for (const l of legs) if (l.way.verge) road(middles[l.a]!, l.to, l.way.verge[0], l.way.verge[1], l.bend, false);
  j.places.forEach((p, i) => oval(middles[i]!, p.size[0], p.size[1], p.ground ?? j.ground, p.maze || p.ride ? 0 : 0.06));
  oval(end, j.boss.size[0], j.boss.size[1], j.boss.ground, 0.03);
  for (const l of legs) road(middles[l.a]!, l.to, l.way.path[0], l.way.path[1], l.bend, l.way.path[1] === Ground.bridge);
  j.places.forEach((p, i) => { if (p.floor) oval(middles[i]!, p.floor[0], p.floor[1], p.floor[2]); });
  oval(end, j.boss.size[0] * 0.64, j.boss.size[1] * 0.64, Ground.mosaic);

  const keep: { at: Vec; r: number }[] = [];
  const free = (p: Vec, r: number): boolean => keep.every((k) => dist(k.at, p) >= k.r + r) && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => at(p.x + Math.cos((k * Math.PI) / 4) * r, p.y + Math.sin((k * Math.PI) / 4) * r) !== Ground.none);
  const hold = (p: Vec, r: number): void => { keep.push({ at: p, r }); };
  const spot = (i: number, [x, y]: Spot): Vec => ({ x: middles[i]!.x + x, y: middles[i]!.y + y });
  const out: RealmDef = {
    id: j.id, chapter: j.chapter, width: W, height: H, cells, start: { x: 0, y: 0 }, posts: [], props: [], far: [], vases: [], foes: [], chests: [], traps: [], treats: [], cages: [], people: [], scenes: [], gates: [], stops: [], rides: [], duel: null,
    boss: { kind: j.boss.kind, at: { x: end.x, y: end.y - 1.6 }, arena: { x: end.x, y: end.y, rx: j.boss.size[0], ry: j.boss.size[1] } }, exit: { x: end.x, y: end.y - j.boss.size[1] + 3.2 },
  };
  const stand = (kind: PropKind, p: Vec): void => { out.props.push({ kind, at: p }); hold(p, Math.max(1.1, PROP_R[kind] + 0.6, (WIDE[kind] ?? 0) + 0.6)); };

  // Gates go across the road just outside the place they belong to.
  j.places.forEach((p, i) => {
    if (!p.shut) return;
    const leg = legs.find((l) => l.a === i && !l.side)!;
    const [ax, ay] = [middles[i]!.x, middles[i]!.y];
    const length = dist(middles[i]!, leg.to);
    const [ux, uy] = [(leg.to.x - ax) / length, (leg.to.y - ay) / length];
    const rim = 1 / Math.hypot(ux / p.size[0], uy / p.size[1]);
    const d = rim + 1.8, half = (leg.way.verge?.[0] ?? leg.way.path[0]) / 2 + 1.7;
    const t = d / length, off = Math.sin(t * Math.PI * 2) * leg.bend;
    const [gx, gy] = [ax + ux * d - uy * off, ay + uy * d + ux * off];
    out.gates.push({ room: i + 1, from: { x: gx - uy * half, y: gy + ux * half }, to: { x: gx + uy * half, y: gy - ux * half } });
    hold({ x: gx, y: gy }, half + 0.6);
  });

  // Things with a fixed spot, then walls, then monsters, then whatever grows in the gaps.
  j.places.forEach((p, i) => {
    const room = i + 1;
    out.stops.push({ room, at: middles[i]!, side: p.side ?? false });
    if (i === 0) { out.start = { ...middles[0]! }; hold(out.start, 2.6); }
    for (const [kind, ...spots] of p.props ?? []) for (const s of spots) stand(kind, spot(i, s));
    for (const [kind, beat, ...spots] of p.traps ?? []) spots.forEach((s, n) => { out.traps.push({ kind, at: spot(i, s), every: beat, phase: (n * beat) / spots.length }); hold(spot(i, s), 1.2); });
    if (p.chest) { out.chests.push({ at: spot(i, p.chest[0]), room, gives: p.chest[1] }); hold(spot(i, p.chest[0]), 1.6); }
    if (p.treat) { out.treats.push({ at: spot(i, p.treat), room }); hold(spot(i, p.treat), 1.2); }
    if (p.cage) { out.cages.push({ at: spot(i, p.cage[0]), room, coat: p.cage[1] }); hold(spot(i, p.cage[0]), 1.7); }
    if (p.post) { out.posts.push(spot(i, p.post)); hold(spot(i, p.post), 1.6); }
    if (p.person) { out.people.push({ id: p.person[0], at: spot(i, p.person[1]) }); hold(spot(i, p.person[1]), 1.6); }
    if (p.scene) out.scenes.push({ id: p.scene[0], at: spot(i, p.scene[1] ?? [0, 0]), r: p.scene[2] ?? 6, room });
    if (p.duel) { out.duel = { room, at: spot(i, p.duel) }; hold(spot(i, p.duel), 3); }
    if (p.ride) out.rides.push({ room, at: middles[i]! });
    if (p.maze) for (const w of maze(p.maze[1], p.maze[2], p.size, roll)) { const q = { x: middles[i]!.x + w[0], y: middles[i]!.y + w[1] }; if (at(q.x, q.y) !== Ground.none && !keep.some((k) => dist(k.at, q) < k.r * 0.8)) out.props.push({ kind: p.maze[0], at: q }); }
  });
  for (const w of out.props) if (['wall', 'hedgewall', 'bonewall', 'cloudwall'].includes(w.kind)) hold(w.at, 0.6);
  for (const [kind, ...spots] of j.boss.props) for (const [x, y] of spots) stand(kind, { x: end.x + x, y: end.y + y });
  hold({ x: end.x, y: end.y }, Math.min(...j.boss.size) * 0.88);
  hold(out.exit, 2);

  j.places.forEach((p, i) => {
    const m = middles[i]!;
    const entry = from[i]! >= 0 ? middles[from[i]!]! : null;
    (p.fight ?? []).forEach((pack, wave) => {
      const { elite, champion, ...rest } = pack;
      const crowd: { kind: FoeKind; elite?: boolean; champion?: boolean }[] = [...(Object.entries(rest) as [FoeKind, number][]).flatMap(([kind, n]) => Array.from({ length: n }, () => ({ kind }))), ...(elite ? [{ kind: elite, elite: true }] : []), ...(champion ? [{ kind: champion, champion: true }] : [])];
      const taken: Vec[] = [];
      for (const f of crowd) {
        for (let tries = 0; tries < 400; tries++) {
          const a = roll() * Math.PI * 2, d = f.champion ? roll() * 0.2 : 0.12 + roll() * (tries < 200 ? 0.62 : 0.8);
          const q = { x: m.x + Math.cos(a) * p.size[0] * d, y: m.y + Math.sin(a) * p.size[1] * d };
          // Not on top of each other, and not breathing down his neck as he walks in.
          if (!free(q, f.champion ? 1.2 : 0.55) || taken.some((t) => dist(t, q) < (tries < 200 ? 1.7 : 1))) continue;
          if (entry && tries < 200 && dist(q, { x: m.x + ((entry.x - m.x) / dist(entry, m)) * p.size[0], y: m.y + ((entry.y - m.y) / dist(entry, m)) * p.size[1] }) < 5) continue;
          // Nor waiting beside the post he might wake up at.
          if (p.post && tries < 200 && dist(q, spot(i, p.post)) < 5.5) continue;
          taken.push(q);
          out.foes.push({ ...f, at: q, room: i + 1, wave: wave + 1 });
          break;
        }
      }
    });
  });
  for (const f of out.foes) hold(f.at, 1);

  // Nothing grows where people walk, or a bridge can end up with a bush for a door.
  const lanes = legs.flatMap((l) => { const a = middles[l.a]!, n = Math.ceil(dist(a, l.to)); return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, off = Math.sin(t * Math.PI * 2) * l.bend; return { x: a.x + (l.to.x - a.x) * t - ((l.to.y - a.y) / n) * off, y: a.y + (l.to.y - a.y) * t + ((l.to.x - a.x) / n) * off }; }); });
  const drop = (kinds: Litter[], count: number, where: () => Vec, gap: number): void => {
    for (let tries = 0, made = 0; made < count && tries < count * 30; tries++) {
      const p = where();
      const q = { x: Math.round(p.x * 4) / 4, y: Math.round(p.y * 4) / 4 };
      // A maze has few enough doors without bushes in them.
      if (j.places.some((m, i) => m.maze && Math.abs(q.x - middles[i]!.x) < m.maze[1] * 2 + 1 && Math.abs(q.y - middles[i]!.y) < m.maze[2] * 2 + 1)) continue;
      const g = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(q.x + dx!, q.y + dy!));
      if (g.some((k) => k === Ground.none || k === Ground.path || k === Ground.bridge) || !free(q, gap)) continue;
      const kind = kinds[made % kinds.length]!;
      if (lanes.some((l) => dist(l, q) < 1.5 + (kind === 'vase' ? 0 : Math.max(PROP_R[kind], WIDE[kind] ?? 0)))) continue;
      if (kind === 'vase') { out.vases.push(q); hold(q, 0.9); } else stand(kind, q);
      made += 1;
    }
  };
  j.places.forEach((p, i) => {
    if (!p.litter) return;
    drop(p.litter[0], p.litter[1], () => { const a = roll() * Math.PI * 2, d = 0.52 + roll() * 0.45; return { x: middles[i]!.x + Math.cos(a) * p.size[0] * d, y: middles[i]!.y + Math.sin(a) * p.size[1] * d }; }, 0.7);
  });
  drop(j.boss.litter[0], j.boss.litter[1], () => { const a = roll() * Math.PI * 2; return { x: end.x + Math.cos(a) * j.boss.size[0] * 0.92, y: end.y + Math.sin(a) * j.boss.size[1] * 0.92 }; }, 0.5);
  for (const l of legs) {
    if (!l.way.verge) continue;
    const a = middles[l.a]!, length = dist(a, l.to);
    drop(j.verge, Math.round(length / 2.4), () => { const t = roll(), s = (roll() - 0.5) * l.way.verge![0] * 0.94; return { x: a.x + (l.to.x - a.x) * t - ((l.to.y - a.y) / length) * s, y: a.y + (l.to.y - a.y) * t + ((l.to.x - a.x) / length) * s }; }, 0.6);
  }
  // Out at sea, well away from any land.
  for (const [kind, ...spots] of j.far) {
    for (const [fx, fy] of spots) {
      const p = { x: fx * W, y: fy * H };
      let best: Vec | null = null;
      for (let d = 0; d < 40 && !best; d += 2) for (let k = 0; k < 12 && !best; k++) { const q = { x: p.x + Math.cos(k * 0.52) * d, y: p.y + Math.sin(k * 0.52) * d }; if (q.x > 5 && q.y > 8 && q.x < W - 5 && q.y < H - 4 && !nearLand(cells, W, H, q, 5) && out.far.every((o) => dist(o.at, q) > 12)) best = q; }
      if (best) out.far.push({ kind, at: best });
    }
  }
  return out;
}

function nearLand(cells: Uint8Array, W: number, H: number, p: Vec, r: number): boolean {
  for (let y = Math.floor(p.y - r - 3); y <= p.y + r; y++) for (let x = Math.floor(p.x - r); x <= p.x + r; x++) if (x >= 0 && y >= 0 && x < W && y < H && cells[y * W + x]) return true;
  return false;
}

/**
 * Wall spots for a maze, from its middle. Paths are three tiles wide, and a third of the dead ends are knocked through.
 * Squares cut off by the shoreline don't count, or the only way through could be a crack at the edge.
 */
function maze(across: number, down: number, size: Spot, roll: () => number): Spot[] {
  const cell = 4;
  const whole = ([x, y]: Spot): boolean => x >= 0 && y >= 0 && x < across && y < down && Math.hypot(((x + 0.5 - across / 2) * cell) / size[0], ((y + 0.5 - down / 2) * cell) / size[1]) < 0.93;
  const open = new Set<string>();
  const middle: Spot = [Math.floor(across / 2), Math.floor(down / 2)];
  const seen = new Set<string>([middle.join(',')]);
  const stack: Spot[] = [middle];
  const link = (a: Spot, b: Spot): string => [a, b].map((p) => p.join(',')).sort().join('|');
  while (stack.length > 0) {
    const here = stack.at(-1)!;
    const next = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as Spot[]).map(([dx, dy]): Spot => [here[0] + dx, here[1] + dy]).filter((s) => whole(s) && !seen.has(s.join(',')));
    if (next.length === 0) { stack.pop(); continue; }
    const to = next[Math.floor(roll() * next.length)]!;
    open.add(link(here, to));
    seen.add(to.join(','));
    stack.push(to);
  }
  const spots: Spot[] = [];
  const [w, h] = [across * cell, down * cell];
  const wall = (a: Spot, b: Spot): boolean => whole(a) && whole(b) && !open.has(link(a, b)) && roll() > 0.3;
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      if (x + 1 < across && wall([x, y], [x + 1, y])) for (let k = 0; k <= cell; k++) spots.push([(x + 1) * cell - w / 2, y * cell + k - h / 2]);
      if (y + 1 < down && wall([x, y], [x, y + 1])) for (let k = 0; k <= cell; k++) spots.push([x * cell + k - w / 2, (y + 1) * cell - h / 2]);
    }
  }
  return spots.filter((s, i) => spots.findIndex((q) => q[0] === s[0] && q[1] === s[1]) === i);
}
