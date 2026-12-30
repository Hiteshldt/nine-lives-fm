import type Phaser from 'phaser';
import { clamp } from '../sim/geometry.ts';
import { Ground } from '../sim/terrain.ts';
import type { RealmDef, Vec } from '../sim/types.ts';
import { mulberry32 } from '../sim/world.ts';
import { ATLAS, DEPTH, MOODS, PX } from './art.ts';

interface Tuft {
  /** World pixels. */
  x: number;
  y: number;
  kind: string;
  seed: number;
  /** Seconds until it has grown back. */
  cut: number;
}

const REGROW = 25;

/** Grass that sways, gets pushed aside, and can be mown with a sword. Only what's on screen has a picture. */
export class Grass {
  private readonly cells: Tuft[][];
  private readonly width: number;
  private readonly pool: Phaser.GameObjects.Image[] = [];
  private readonly scene: Phaser.Scene;
  /** The most tufts to draw at once. Turned down on slow machines. */
  limit = 460;

  constructor(scene: Phaser.Scene, realm: RealmDef, busy: (x: number, y: number) => boolean) {
    this.scene = scene;
    this.width = realm.width;
    const roll = mulberry32(realm.chapter * 97);
    const [thick, thin] = MOODS[realm.id].grass;
    this.cells = Array.from(realm.cells, (g, i) => {
      const [cx, cy] = [i % realm.width, Math.floor(i / realm.width)];
      const want = g === Ground.grass ? thick : g === Ground.stone ? thin : 0;
      const out: Tuft[] = [];
      for (let n = want; n > 0; n--) {
        if (roll() > n) continue;
        const [x, y] = [cx + roll(), cy + roll()];
        // Not hanging over an edge, and not inside a wall.
        if ([[0.4, 0], [-0.4, 0], [0, 0.35], [0, -0.3]].some(([dx, dy]) => { const c = realm.cells[Math.floor(y + dy!) * realm.width + Math.floor(x + dx!)]; return !c || c === Ground.path || c === Ground.bridge; }) || busy(x, y)) continue;
        const flower = roll();
        out.push({ x: Math.round(x * PX), y: Math.round(y * PX), kind: `tuft_${realm.id}_${flower > 0.86 ? 3 : flower > 0.7 ? 2 : flower > 0.35 ? 1 : 0}`, seed: roll() * 6.28, cut: 0 });
      }
      return out;
    });
  }

  /** Mows everything in a sweep. Returns where the clippings should fly from. */
  mow(at: Vec, angle: number, reach: number, arc: number): Vec[] {
    const hit: Vec[] = [];
    const [ax, ay, far] = [at.x * PX, at.y * PX, reach * PX];
    for (let cy = Math.floor(at.y - reach); cy <= at.y + reach; cy++) {
      for (let cx = Math.floor(at.x - reach); cx <= at.x + reach; cx++) {
        for (const t of this.cells[cy * this.width + cx] ?? []) {
          const [dx, dy] = [t.x - ax, t.y - ay];
          if (t.cut > 0 || Math.hypot(dx, dy) > far) continue;
          const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle)));
          if (off > arc && Math.hypot(dx, dy) > 10) continue;
          t.cut = REGROW;
          hit.push({ x: t.x / PX, y: t.y / PX });
        }
      }
    }
    return hit;
  }

  /** `movers` are the feet of everybody nearby, in world pixels. They push the grass out of their way. */
  draw(view: { x: number; y: number; w: number; h: number }, time: number, dt: number, movers: Vec[]): void {
    let n = 0;
    const [x0, x1, y0, y1] = [Math.floor(view.x / PX) - 1, Math.ceil((view.x + view.w) / PX) + 1, Math.floor(view.y / PX) - 1, Math.ceil((view.y + view.h) / PX) + 2];
    for (let cy = Math.max(0, y0); cy < y1; cy++) {
      for (let cx = Math.max(0, x0); cx < Math.min(this.width, x1); cx++) {
        const cell = this.cells[cy * this.width + cx];
        if (!cell) continue;
        for (const t of cell) {
          if (t.cut > 0) t.cut -= dt;
          if (t.cut > 3 || n >= this.limit) continue;
          // Gusts roll across from the left.
          const gust = Math.sin(time * 1.7 - t.x * 0.021 - t.y * 0.012);
          let lean = gust * 0.8 + Math.max(0, gust) * 0.7 + Math.sin(time * 3.1 + t.seed) * 0.45;
          for (const m of movers) {
            const [dx, dy] = [t.x - m.x, t.y - m.y];
            const d = Math.abs(dx) + Math.abs(dy) * 1.6;
            if (d < 17) lean += (dx < 0 ? -1 : 1) * (1 - d / 17) * 4;
          }
          const image = this.pool[n] ?? (this.pool[n] = this.scene.add.image(0, 0, ATLAS, 'dot').setOrigin(0.5, 1));
          image.setVisible(true).setFrame(`${t.kind}_${clamp(Math.round(lean) + 2, 0, 4)}`).setPosition(t.x, t.y + 1).setDepth(DEPTH.standing(t.y)).setScale(1, t.cut > 0 ? Math.max(0.2, 1 - t.cut / 3) : 1);
          n += 1;
        }
      }
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i]!.setVisible(false);
  }
}
