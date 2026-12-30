/** Decoration only. Nothing in here affects the rules. Positions are in tiles, at the foot of the picture. */
export interface SceneryItem {
  sprite: string;
  x: number;
  y: number;
  /** Lies on the ground, so everything walks over it. */
  flat?: boolean;
}

/** Windows that are lit at the start of the night: building, then window number. */
export type LitWindows = Record<string, number[]>;

export interface Scenery {
  items: SceneryItem[];
  lit: LitWindows;
  chimneys: [number, number][];
}

const house = (sprite: string, left: number, tiles: number): SceneryItem => ({ sprite: `house_${sprite}`, x: left + tiles / 2, y: 8 });

const edgeTrees: SceneryItem[] = [
  ['tree_a', 69.4, 10],
  ['tree_c', 71.2, 11.6],
  ['tree_b', 69.2, 13],
  ['tree_a', 71, 15],
  ['tree_c', 69.4, 17.2],
  ['tree_b', 71, 18.6],
  ['tree_a', 69.2, 20.4],
  ['tree_c', 71, 22],
  ['tree_b', -0.4, 10.6],
  ['tree_c', -0.6, 13.4],
  ['tree_a', -0.7, 16.2],
].map(([sprite, x, y]) => ({ sprite: sprite as string, x: x as number, y: y as number }));

const behindTheHouses: SceneryItem[] = [0.5, 4, 8, 12, 16, 20.5, 24, 28.5, 33, 37, 41, 44, 48, 52, 56, 60, 64, 68, 71.5].map((x, i) => ({
  sprite: ['tree_a', 'tree_b', 'tree_c'][i % 3]!,
  x,
  y: 4.2 + (i % 2) * 0.5,
}));

const rooftops: SceneryItem[] = [];
let left = -2;
for (const [i, tiles] of [
  [0, 9],
  [1, 11],
  [2, 8],
  [3, 10],
  [4, 9],
  [1, 11],
  [2, 8],
  [0, 9],
] as const) {
  rooftops.push({ sprite: `roofline_${i}`, x: left + tiles / 2, y: 26.3 });
  left += tiles;
}

export const NIGHT_1_SCENERY: Scenery = {
  items: [
    ...behindTheHouses,
    house('pub', 0, 11),
    house('red', 13, 9),
    house('wash', 22, 10),
    house('plum', 34, 9),
    house('chips', 45, 10),
    house('volta', 57, 15),
    { sprite: 'boat', x: 5, y: 22.1 },
    { sprite: 'gangplank', x: 10.55, y: 21.38, flat: true },
    { sprite: 'bush', x: 1.5, y: 21.85 },
    { sprite: 'bush', x: 1.9, y: 17.25 },
    { sprite: 'pond', x: 18, y: 20.2, flat: true },
    { sprite: 'tree_small', x: 22.5, y: 21.95 },
    { sprite: 'compost', x: 26, y: 21.95 },
    { sprite: 'tree_big', x: 31, y: 20.95 },
    { sprite: 'greenhouse', x: 43, y: 21.95 },
    { sprite: 'tower_0', x: 53, y: 18.95 },
    { sprite: 'tower_1', x: 62.15, y: 18.95 },
    { sprite: 'tower_2', x: 66.85, y: 18.95 },
    { sprite: 'junk', x: 55, y: 20.95 },
    { sprite: 'bush', x: 15.2, y: 16.9 },
    { sprite: 'bush', x: 48.8, y: 21.9 },
    ...edgeTrees,
    ...rooftops,
  ],
  lit: { house_pub: [0, 2, 3], house_red: [0, 1, 3], house_wash: [], house_plum: [0, 1], house_chips: [], house_volta: [0], boat: [0, 1] },
  chimneys: [
    [31, 17],
    [320, 17],
    [571, 17],
    [853, 17],
  ],
};
