import type Phaser from 'phaser';
import type { Grid } from '../sim/grid.ts';
import { ATLAS, DEPTH, PX, type Layout } from './art.ts';

const scatter = (x: number, y: number): number => {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

/** Chooses a picture for every tile and lays the whole street as two GPU layers. */
export function layGround(scene: Phaser.Scene, grid: Grid, index: Layout['ground']): Phaser.GameObjects.GameObject[] {
  const char = (x: number, y: number): string => grid.rows[y]?.[x] ?? 'T';
  const surface = (x: number, y: number): string => (y < 0 || x < 0 || x >= grid.width || y >= grid.height ? 'grass' : grid.surfaces[y * grid.width + x]!);
  const grassy = (x: number, y: number): boolean => ['grass', 'leaves'].includes(surface(x, y));
  const plankRun = (x: number, y: number, dx: number, dy: number): number => {
    let n = 1;
    for (const way of [1, -1]) for (let k = 1; char(x + dx * k * way, y + dy * k * way) === '='; k++) n += 1;
    return n;
  };

  const pick = (x: number, y: number): number => {
    const roll = scatter(x, y);
    const from = (name: string): number => index[name]![roll % index[name]!.length]!;
    switch (surface(x, y)) {
      case 'grass': return roll % 17 === 0 ? index['grass']![7]! : index['grass']![roll % 7]!;
      case 'stone': return char(x, y + 1) === ':' ? from('kerbSouth') : char(x, y - 1) === ':' ? from('kerbNorth') : from('stone');
      case 'planks': return plankRun(x, y, 0, 1) >= plankRun(x, y, 1, 0) ? from('planksAcross') : from('planksAlong');
      default: return from(surface(x, y));
    }
  };
  const fringe = (x: number, y: number): number => {
    if (grassy(x, y) || char(x, y) === '#') return -1;
    const sides = (grassy(x, y - 1) ? 1 : 0) | (grassy(x + 1, y) ? 2 : 0) | (grassy(x, y + 1) ? 4 : 0) | (grassy(x - 1, y) ? 8 : 0);
    return sides === 0 ? -1 : index['fringe']![sides]!;
  };

  const layer = (tile: (x: number, y: number) => number, depth: number): Phaser.GameObjects.GameObject => {
    const data = Array.from({ length: grid.height }, (_, y) => Array.from({ length: grid.width }, (_, x) => tile(x, y)));
    const map = scene.make.tilemap({ data, tileWidth: PX, tileHeight: PX });
    const tiles = map.addTilesetImage('ground')!;
    return map.createLayer(0, tiles, 0, 0)!.setDepth(depth);
  };
  return [layer(pick, DEPTH.ground), layer(fringe, DEPTH.fringe)];
}

/** Fences and hedges stand wherever the map says they do. */
export function raiseFences(scene: Phaser.Scene, grid: Grid): Phaser.GameObjects.Image[] {
  const isFence = (x: number, y: number): boolean => 'FfH'.includes(grid.rows[y]?.[x] ?? ' ');
  const made: Phaser.GameObjects.Image[] = [];
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      if (!isFence(x, y)) continue;
      const roll = scatter(x, y);
      const across = isFence(x - 1, y) || isFence(x + 1, y);
      const hedge = grid.rows[y]![x] === 'H';
      const sprite = hedge ? `hedge_${roll % 4}` : across ? `fence_${x % 4 === 0 ? 0 : 1 + (roll % 3)}` : `fence_side_${roll % 2}`;
      const foot = hedge ? (y + 1) * PX - 1 : across ? y * PX + 13 : (y + 1) * PX;
      made.push(scene.add.image((x + 0.5) * PX, foot, ATLAS, sprite).setOrigin(0.5, 1).setDepth(DEPTH.standing(foot)));
    }
  }
  return made;
}
