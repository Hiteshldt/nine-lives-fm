import { dist } from '../sim/geometry.ts';
import { Ground } from '../sim/terrain.ts';
import type { FoeKind, PropKind, RealmDef, RealmId, Vec } from '../sim/types.ts';
import { mulberry32 } from '../sim/world.ts';

/**
 * The three realms, drawn with a few brushes: ovals for places, roads between them, then things scattered about.
 * Everything that isn't painted is a long way down. The art script paints its pictures from the same data.
 */
class Brush {
  readonly cells: Uint8Array;
  readonly props: RealmDef['props'] = [];
  readonly vases: Vec[] = [];
  readonly foes: RealmDef['foes'] = [];
  private readonly keep: { at: Vec; r: number }[] = [];
  private readonly roll: () => number;
  readonly w: number;
  readonly h: number;

  constructor(w: number, h: number, seed: number) {
    this.w = w;
    this.h = h;
    this.cells = new Uint8Array(w * h);
    this.roll = mulberry32(seed);
  }

  private put(x: number, y: number, g: number, over = true): void {
    if (x < 2 || y < 3 || x >= this.w - 2 || y >= this.h - 4) return;
    const i = Math.floor(y) * this.w + Math.floor(x);
    if (over || this.cells[i] === Ground.none) this.cells[i] = g;
  }

  /** `rough` makes the edge wander, so islands look eroded rather than stamped. */
  oval(cx: number, cy: number, rx: number, ry: number, g: number, rough = 0): this {
    const wave = [this.roll() * 6, this.roll() * 6, this.roll() * 6];
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) {
      for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
        const edge = 1 + rough * (Math.sin(a * 3 + wave[0]!) + Math.sin(a * 5 + wave[1]!) * 0.7 + Math.sin(a * 9 + wave[2]!) * 0.4);
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= edge) this.put(x, y, g);
      }
    }
    return this;
  }

  road(points: [number, number][], width: number, g: number, over = true): this {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1]!;
      const [bx, by] = points[i]!;
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const y = ay + ((by - ay) * k) / n;
        for (let dy = -width / 2; dy < width / 2; dy += 0.5) for (let dx = -width / 2; dx < width / 2; dx += 0.5) this.put(x + dx, y + dy, g, over);
      }
    }
    return this;
  }

  /** Cuts the ground away on both sides of a gate, so the only way past is through it. */
  gate(ax: number, ay: number, bx: number, by: number, far = 7): this {
    const n = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / n, (by - ay) / n];
    for (let d = 0.9; d < far; d += 0.25) {
      for (const [x, y] of [[ax - ux * d, ay - uy * d], [bx + ux * d, by + uy * d]] as const) {
        for (let dy = -1; dy <= 1; dy += 0.5) for (let dx = -1; dx <= 1; dx += 0.5) this.put(x + dx, y + dy, Ground.none);
      }
    }
    return this;
  }

  /** Keeps scattered things out of the way of something that matters. */
  clear(x: number, y: number, r: number): this {
    this.keep.push({ at: { x, y }, r });
    return this;
  }

  prop(kind: PropKind, ...at: [number, number][]): this {
    for (const [x, y] of at) {
      this.props.push({ kind, at: { x, y } });
      this.keep.push({ at: { x, y }, r: 1.3 });
    }
    return this;
  }

  vase(...at: [number, number][]): this {
    for (const [x, y] of at) {
      this.vases.push({ x, y });
      this.keep.push({ at: { x, y }, r: 0.9 });
    }
    return this;
  }

  foe(room: number, kind: FoeKind, ...at: [number, number, 'elite'?][]): this {
    for (const [x, y, elite] of at) {
      this.foes.push({ kind, at: { x, y }, room, ...(elite ? { elite: true } : {}) });
      this.keep.push({ at: { x, y }, r: 1.1 });
    }
    return this;
  }

  /** The ones who turn up when you thought it was over. */
  later(room: number, kind: FoeKind, ...at: [number, number][]): this {
    for (const [x, y] of at) this.foes.push({ kind, at: { x, y }, room, wave: 2 });
    return this;
  }

  /** Drops things around an oval, near its rim, on solid ground, never on a road. */
  scatter(kinds: (PropKind | 'vase')[], count: number, cx: number, cy: number, rx: number, ry: number, rim = 0.6): this {
    for (let tries = 0, made = 0; made < count && tries < count * 40; tries++) {
      const a = this.roll() * Math.PI * 2;
      const d = rim + this.roll() * (0.95 - rim);
      const at = { x: Math.round((cx + Math.cos(a) * rx * d) * 4) / 4, y: Math.round((cy + Math.sin(a) * ry * d) * 4) / 4 };
      const open = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => {
        const g = this.cells[Math.floor(at.y + dy!) * this.w + Math.floor(at.x + dx!)];
        return g !== Ground.none && g !== Ground.path && g !== Ground.bridge;
      });
      if (!open || this.keep.some((k) => dist(k.at, at) < k.r + 0.7)) continue;
      const kind = kinds[made % kinds.length]!;
      if (kind === 'vase') this.vase([at.x, at.y]);
      else this.prop(kind, [at.x, at.y]);
      made += 1;
    }
    return this;
  }
}

const { grass, stone, path, mosaic, bridge } = Ground;

function ruins(): RealmDef {
  const b = new Brush(92, 54, 7);
  b.oval(13, 38, 9.5, 7.5, grass, 0.09).oval(13, 37, 6, 4.4, stone);
  b.oval(34, 36, 10.5, 8, grass, 0.1).oval(32, 19, 7, 5.4, grass, 0.08).oval(32, 18.6, 3.4, 2.6, mosaic);
  b.oval(56, 32, 11, 7, grass, 0.08).road([[46, 32], [66, 32]], 7, stone).oval(57, 44.5, 6.5, 4.4, grass, 0.07);
  b.oval(77, 19, 11, 9.6, stone, 0.03).oval(77, 19, 7.4, 6.2, mosaic);
  b.road([[17, 37.5], [27, 36]], 3, path).road([[33, 30], [32, 23]], 3, path).road([[40, 35], [49, 32.5]], 3, path);
  b.road([[57, 38], [57, 42]], 2.5, path).road([[65, 31], [71, 29], [73, 26.5]], 3, path);
  b.gate(45.4, 30.8, 45.4, 35.6).gate(70, 26.8, 72.8, 30.4, 3.4);
  b.clear(13, 37, 3).clear(77, 19, 8.5).clear(34, 36, 3).clear(56, 32, 3).clear(32, 19, 2.4);
  b.prop('temple', [12, 33.4]).prop('altar', [12, 35.2]).prop('column', [6.5, 35], [17.5, 35]).prop('stump', [6.5, 40]).prop('brazier', [9.4, 36], [14.6, 36]);
  b.prop('column', [48, 28.4], [52, 28.4], [60, 28.4], [64, 28.4], [48, 36.2], [56, 36.2], [64, 36.2]).prop('stump', [56, 28.4], [52, 36.2], [60, 36.6]);
  b.prop('column', [70.4, 13.4], [83.6, 13.4], [69, 21.5], [85, 21.5]).prop('brazier', [77, 10.8], [68, 17], [86, 17]).prop('bust', [28, 16.6], [36, 16.6]);
  b.foe(1, 'pot', [32, 37], [37, 33]).foe(1, 'snake', [38, 39], [30, 40]).foe(1, 'bones', [40, 36]);
  b.foe(2, 'bones', [30, 20], [34.4, 20]).foe(2, 'pot', [32, 16.6, 'elite']);
  b.foe(3, 'bones', [54, 31], [60, 33.6], [57, 30]).foe(3, 'pot', [52, 34], [62, 30.6]).foe(3, 'snake', [58, 35], [55, 34], [63, 34]);
  b.foe(4, 'bones', [57, 44, 'elite']).foe(4, 'snake', [54.6, 45], [59.4, 45]);
  b.later(1, 'pot', [30, 34], [36, 39], [39, 34]).later(3, 'bones', [51, 32], [62, 32]).later(3, 'pot', [56, 30], [57, 34]);
  b.scatter(['olive', 'cypress', 'rock', 'vase'], 9, 13, 38, 9, 7, 0.7).scatter(['olive', 'olive', 'cypress', 'vase', 'rock'], 16, 34, 36, 10, 7.6, 0.5);
  b.scatter(['cypress', 'vase', 'stump'], 7, 32, 19, 6.6, 5, 0.6).scatter(['olive', 'cypress', 'vase', 'vase'], 11, 56, 32, 10.6, 6.6, 0.7).scatter(['vase', 'rock', 'olive'], 6, 57, 44.5, 6, 4, 0.6);
  b.vase([72, 11.6], [82, 11.6]);
  return {
    id: 'ruins', chapter: 1, width: b.w, height: b.h, cells: b.cells, props: b.props, vases: b.vases, foes: b.foes,
    start: { x: 12, y: 37.4 }, posts: [{ x: 16.4, y: 40 }, { x: 66.6, y: 33.4 }],
    chests: [{ at: { x: 32, y: 18 }, gives: { weapon: 'herring' } }, { at: { x: 57, y: 46 }, gives: { relic: 'sandals' } }],
    people: [{ id: 'phyllis', at: { x: 9, y: 38.6 } }],
    gates: [{ room: 1, from: { x: 45.4, y: 30.8 }, to: { x: 45.4, y: 35.6 } }, { room: 3, from: { x: 70, y: 26.8 }, to: { x: 72.8, y: 30.4 } }],
    boss: { kind: 'terry', at: { x: 77, y: 17.4 }, arena: { x: 77, y: 19, rx: 11, ry: 9.6 } },
    exit: { x: 77, y: 12.6 },
  };
}

function below(): RealmDef {
  const b = new Brush(94, 54, 21);
  b.oval(12, 13, 9, 7, stone, 0.09).oval(33, 17, 10.5, 8, grass, 0.1).oval(35, 37, 8.6, 6.6, grass, 0.09).oval(35, 37, 3.4, 2.6, mosaic);
  b.oval(56, 25, 11.4, 8.8, grass, 0.09).oval(59, 43, 7.4, 5, grass, 0.07).oval(79, 25, 12, 10, stone, 0.04).oval(79, 25, 7.6, 6.2, mosaic);
  b.road([[17, 14], [26, 16]], 3, bridge, false).road([[33, 23], [35, 32]], 3, bridge, false).road([[41, 19], [48, 23]], 3, bridge, false);
  b.road([[57, 31], [59, 40]], 2.6, bridge, false).road([[65, 25], [70, 25]], 3.4, bridge, false);
  b.gate(43.2, 17.6, 41.8, 22.4).gate(67.6, 22.6, 67.6, 27.6);
  b.clear(12, 13, 3).clear(33, 17, 3).clear(56, 25, 3.4).clear(79, 25, 9).clear(35, 37, 2.6);
  b.prop('skulls', [6, 10]).prop('brazier', [9, 8.6], [15, 8.6], [72, 19], [86, 19], [72, 31], [86, 31]).prop('coffin', [20, 17.4]);
  b.prop('spike', [79, 16.8], [70.6, 22], [87.6, 22]).prop('crystal', [30, 35], [40, 35], [52, 45], [65, 42]);
  b.foe(1, 'bones', [32, 15], [36, 19]).foe(1, 'shade', [37, 14], [29, 20]).foe(1, 'snake', [33, 20], [30, 14]);
  b.foe(2, 'shade', [33, 38], [38, 38]).foe(2, 'bones', [35, 35, 'elite']);
  b.foe(3, 'bones', [54, 23], [60, 27], [56, 29]).foe(3, 'shade', [61, 21], [51, 27]).foe(3, 'statue', [57, 24.6]).foe(3, 'pot', [52, 21], [62, 24]);
  b.foe(4, 'statue', [59, 42.6]).foe(4, 'shade', [55.6, 44], [62.6, 44]);
  b.later(1, 'shade', [28, 16], [38, 18]).later(1, 'bones', [33, 14]).later(3, 'shade', [54, 20], [58, 30]).later(3, 'snake', [52, 25], [62, 26], [57, 21]);
  b.scatter(['spike', 'skulls', 'mushroom', 'vase'], 8, 12, 13, 8.6, 6.6, 0.7).scatter(['mushroom', 'deadtree', 'skulls', 'crystal', 'vase'], 16, 33, 17, 10, 7.6, 0.55);
  b.scatter(['mushroom', 'deadtree', 'vase'], 9, 35, 37, 8, 6, 0.65).scatter(['mushroom', 'crystal', 'deadtree', 'coffin', 'vase', 'skulls'], 19, 56, 25, 11, 8.4, 0.6);
  b.scatter(['mushroom', 'vase', 'skulls'], 8, 59, 43, 7, 4.6, 0.6).scatter(['skulls', 'vase', 'spike'], 8, 79, 25, 11.6, 9.6, 0.86);
  return {
    id: 'below', chapter: 2, width: b.w, height: b.h, cells: b.cells, props: b.props, vases: b.vases, foes: b.foes,
    start: { x: 10, y: 13 }, posts: [{ x: 14.6, y: 10.6 }, { x: 64.4, y: 28 }],
    chests: [{ at: { x: 35, y: 37.4 }, gives: { weapon: 'yarn' } }, { at: { x: 59, y: 45 }, gives: { relic: 'cape' } }],
    people: [{ id: 'sharon', at: { x: 7.4, y: 14.4 } }],
    gates: [{ room: 1, from: { x: 43.2, y: 17.6 }, to: { x: 41.8, y: 22.4 } }, { room: 3, from: { x: 67.6, y: 22.6 }, to: { x: 67.6, y: 27.6 } }],
    boss: { kind: 'gravy', at: { x: 80, y: 23.4 }, arena: { x: 79, y: 25, rx: 12, ry: 10 } },
    exit: { x: 79, y: 18.6 },
  };
}

function above(): RealmDef {
  const b = new Brush(96, 56, 33);
  b.oval(12, 42, 9, 6.6, stone, 0.06).oval(33, 36, 10.5, 8, stone, 0.08).oval(33, 36, 5.4, 4, mosaic).oval(21, 20, 7.6, 6, grass, 0.07);
  b.oval(56, 30, 11.6, 8.4, stone, 0.07).road([[47, 30], [65, 30]], 4, mosaic).oval(56, 12, 8, 5.6, grass, 0.07).oval(80, 24, 13, 11, stone, 0.03).oval(80, 24, 8.6, 7, mosaic);
  b.road([[18, 41], [25, 38]], 3, bridge, false).road([[28, 30], [23, 24]], 2.6, bridge, false).road([[42, 34], [47, 31.6]], 3, bridge, false);
  b.road([[56, 23], [56, 16]], 2.6, bridge, false).road([[66, 28], [70, 26.4]], 3.4, bridge, false);
  b.gate(44, 30, 45.4, 35.6).gate(68.4, 24.4, 68.4, 30.4);
  b.clear(12, 42, 3).clear(16.4, 45, 1.6).clear(33, 36, 4).clear(56, 30, 4).clear(80, 24, 9.4).clear(21, 20, 2.4).clear(56, 12, 2.4);
  b.prop('goldcolumn', [6, 39], [17, 38.4], [26, 31], [40, 31], [26, 41], [40, 41], [49, 25], [63, 25], [49, 35], [63, 35], [70.6, 17], [89.4, 17], [69.6, 30], [90.4, 30]);
  b.prop('harp', [29, 31.4]).prop('orb', [37, 40.4], [51, 34.6], [61, 34.6]).prop('bed', [80, 15.6]).prop('slipper', [73.4, 14.6]).prop('lamp', [87, 14.6]);
  b.foe(1, 'harpy', [31, 34], [37, 37]).foe(1, 'cherub', [35, 32], [29, 38]).foe(1, 'statue', [34, 37]);
  b.foe(2, 'harpy', [19, 19], [23.4, 21]).foe(2, 'cherub', [21, 17.6], [24, 18.6]);
  b.foe(3, 'statue', [54, 29], [60, 32]).foe(3, 'harpy', [58, 26], [52, 33]).foe(3, 'cherub', [62, 28], [51, 27]).foe(3, 'pot', [57, 34], [55, 26], [60, 29]);
  b.foe(4, 'statue', [56, 12, 'elite']).foe(4, 'cherub', [52.6, 11], [59.4, 11]);
  b.later(1, 'cherub', [33, 32], [38, 35]).later(1, 'pot', [30, 37], [36, 38]).later(3, 'harpy', [55, 31], [60, 26]).later(3, 'statue', [57, 28]);
  b.scatter(['cloudbush', 'vase', 'cypress'], 9, 12, 42, 8.6, 6.2, 0.7).scatter(['cloudbush', 'vase', 'cypress', 'orb'], 13, 33, 36, 10, 7.6, 0.72).scatter(['olive', 'cloudbush', 'vase'], 10, 21, 20, 7, 5.4, 0.6);
  b.scatter(['cloudbush', 'vase', 'cypress', 'vase'], 14, 56, 30, 11, 8, 0.75).scatter(['olive', 'vase', 'cloudbush'], 9, 56, 12, 7.4, 5, 0.6).scatter(['cloudbush', 'vase'], 8, 80, 24, 12.6, 10.6, 0.88);
  return {
    id: 'above', chapter: 3, width: b.w, height: b.h, cells: b.cells, props: b.props, vases: b.vases, foes: b.foes,
    start: { x: 11, y: 42.4 }, posts: [{ x: 14.6, y: 39.6 }, { x: 65, y: 31.8 }],
    chests: [{ at: { x: 21, y: 20.4 }, gives: { weapon: 'fork' } }, { at: { x: 56, y: 10 }, gives: { relic: 'helmet' } }, { at: { x: 16.4, y: 45 }, gives: { relic: 'bell' } }],
    people: [{ id: 'doorman', at: { x: 8, y: 44 } }],
    gates: [{ room: 1, from: { x: 44, y: 30 }, to: { x: 45.4, y: 35.6 } }, { room: 3, from: { x: 68.4, y: 24.4 }, to: { x: 68.4, y: 30.4 } }],
    boss: { kind: 'bronton', at: { x: 80, y: 21 }, arena: { x: 80, y: 24, rx: 13, ry: 11 } },
    exit: { x: 80, y: 18.6 },
  };
}

export const ORDER: RealmId[] = ['ruins', 'below', 'above'];
const made = new Map<RealmId, RealmDef>();
export function realmOf(id: RealmId): RealmDef {
  if (!made.has(id)) made.set(id, { ruins, below, above }[id]());
  return made.get(id)!;
}
