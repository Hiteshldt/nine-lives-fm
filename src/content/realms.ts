import { Ground } from '../sim/terrain.ts';
import type { BossKind, RealmDef, RealmId, Vec } from '../sim/types.ts';
import { Brush } from './brush.ts';

const { grass, stone, path, mosaic, bridge } = Ground;
type Spot = [number, number];
const vec = ([x, y]: Spot): Vec => ({ x, y });

/**
 * The five realms. In each one, rooms 1, 3 and 5 are on the way and lock behind a gate until they're clear. Rooms 2, 4
 * and 6 are off to the side and have the good stuff.
 */
interface Rest {
  chapter: number;
  start: Spot;
  posts: Spot[];
  chests: RealmDef['chests'];
  person?: [string, Spot];
  /** Both ends of the three gates, for rooms 1, 3 and 5. */
  gates: [Spot, Spot][];
  boss: BossKind;
  arena: [x: number, y: number, rx: number, ry: number];
}

function finish(id: RealmId, b: Brush, o: Rest): RealmDef {
  const [x, y, rx, ry] = o.arena;
  return {
    id, chapter: o.chapter, width: b.w, height: b.h, cells: b.cells, props: b.props, vases: b.vases, foes: b.foes, traps: b.traps, treats: b.treats,
    start: vec(o.start), posts: o.posts.map(vec), chests: o.chests, people: o.person ? [{ id: o.person[0], at: vec(o.person[1]) }] : [],
    gates: o.gates.map(([from, to], i) => ({ room: i * 2 + 1, from: vec(from), to: vec(to) })), path: [1, 3, 5],
    boss: { kind: o.boss, at: { x, y: y - 1.6 }, arena: { x, y, rx, ry } }, exit: { x, y: y - ry + 3.2 },
  };
}

function ruins(): RealmDef {
  const b = new Brush(130, 72, 7);
  b.oval(13, 38, 9.5, 7.5, grass, 0.09).oval(13, 37, 6, 4.4, stone);
  b.oval(35, 36, 12, 9, grass, 0.1).oval(33, 17, 8, 6, grass, 0.08).oval(33, 16.6, 3.6, 2.8, mosaic);
  b.oval(59, 32, 12, 8, grass, 0.08).road([[48, 32], [70, 32]], 7, stone).oval(59, 49, 8, 5.6, grass, 0.07);
  b.oval(86, 38, 13, 9.4, grass, 0.07).oval(86, 38, 8, 5.6, stone).road([[78, 38], [94, 38]], 4, mosaic).oval(86, 59, 9, 5.8, grass, 0.08);
  b.oval(114, 21, 12, 10, stone, 0.03).oval(114, 21, 7.8, 6.6, mosaic);
  b.road([[17, 37.5], [27, 36]], 3, path).road([[34, 29], [33, 21]], 3, path).road([[43, 35], [52, 32.5]], 3, path);
  b.road([[59, 38], [59, 46]], 2.6, path).road([[69, 32], [78, 36]], 3, path).road([[86, 45], [86, 55]], 2.6, path).road([[96, 34], [102, 29], [106, 25]], 3, path);
  b.gate(47.6, 30.8, 47.6, 36).gate(72.6, 31, 71.4, 36.2).gate(98.6, 28, 102.6, 32.4, 4);
  b.secret([14, 43], [16, 55], grass).secret([64, 26], [73, 17], grass).secret([95, 43], [106, 50], grass);
  b.clear(13, 37, 3).clear(114, 21, 9.2).clear(35, 36, 3.4).clear(59, 32, 3.4).clear(33, 17, 2.4).clear(86, 38, 4);
  b.prop('temple', [12, 33.4]).prop('altar', [12, 35.2]).prop('column', [6.5, 35], [17.5, 35]).prop('stump', [6.5, 40]).prop('brazier', [9.4, 36], [14.6, 36]);
  b.prop('column', [51, 28.4], [55, 28.4], [63, 28.4], [67, 28.4], [51, 36.2], [59, 36.4], [67, 36.2]).prop('stump', [59, 28.4], [55, 36.2], [63, 36.6]).prop('bust', [29, 14.6], [37, 14.6]);
  b.prop('column', [78, 33], [83, 32], [89, 32], [94, 33], [78, 43.4], [94, 43.4]).prop('stump', [83, 44.4], [89, 44.4]).prop('brazier', [80.6, 35.4], [91.4, 35.4], [80.6, 41], [91.4, 41]);
  b.prop('column', [107, 14.6], [121, 14.6], [105.4, 23.5], [122.6, 23.5]).prop('brazier', [114, 12.4], [104.4, 19], [123.6, 19], [108, 29], [120, 29]);
  b.trap('spikes', 3, [29.5, 36], [40, 35.4]).trap('spikes', 2.7, [55, 32], [59, 32], [63, 32]).trap('spikes', 2.6, [84, 38], [88, 38], [86, 48.4], [86, 51.4]);
  b.foe(1, 'pot', [33, 38], [38, 33]).foe(1, 'snake', [39, 39], [31, 41]).foe(1, 'bones', [41, 37]);
  b.foe(2, 'bones', [31, 18.6], [35.4, 18.6]).foe(2, 'pot', [33, 14.6, 'elite']);
  b.foe(3, 'bones', [57, 30], [63, 34], [60, 33.6]).foe(3, 'pot', [54, 34], [65, 30.6]).foe(3, 'snake', [61, 35], [57, 34], [66, 34]);
  b.foe(4, 'bones', [59, 49, 'elite']).foe(4, 'snake', [55.6, 50], [62.4, 50]).foe(4, 'pot', [56, 47], [62, 47]);
  b.foe(5, 'bones', [84, 35.4], [88, 41], [82, 40]).foe(5, 'pot', [90, 36], [86, 42.6], [82, 36.6]).foe(5, 'snake', [92, 39], [80, 38]).foe(5, 'satyr', [87, 35.6]);
  b.foe(6, 'pot', [83, 58], [89, 58], [86, 61, 'elite']).foe(6, 'bones', [82, 60.6], [90, 60.6]);
  b.later(1, 'pot', [30, 34], [37, 39], [40, 34]).later(3, 'bones', [54, 32], [65, 32]).later(3, 'pot', [59, 30], [60, 34]).later(5, 'bones', [80, 36], [92, 40], [86, 36]).later(5, 'satyr', [82, 38], [90, 38]);
  b.scatter(['olive', 'cypress', 'rock', 'vase'], 10, 13, 38, 9, 7, 0.7).scatter(['olive', 'olive', 'cypress', 'vase', 'rock'], 22, 35, 36, 11.6, 8.6, 0.55).scatter(['cypress', 'vase', 'stump', 'olive'], 10, 33, 17, 7.6, 5.6, 0.6);
  b.scatter(['olive', 'cypress', 'vase', 'vase'], 14, 59, 32, 11.6, 7.6, 0.74).scatter(['vase', 'rock', 'olive', 'cypress'], 11, 59, 49, 7.6, 5.2, 0.62).scatter(['olive', 'cypress', 'vase', 'rock', 'olive'], 20, 86, 38, 12.6, 9, 0.78);
  b.scatter(['vase', 'olive', 'vase', 'cypress'], 14, 86, 59, 8.6, 5.4, 0.64).scatter(['olive', 'rock'], 2, 16, 55, 3.4, 2.8, 0.8).scatter(['cypress', 'vase'], 3, 73, 17, 3.4, 2.8, 0.8).scatter(['olive', 'vase'], 3, 106, 50, 3.4, 2.8, 0.8);
  b.vase([109, 12.6], [119, 12.6]);
  return finish('ruins', b, {
    chapter: 1, start: [12, 37.4], posts: [[16.4, 40], [69, 34], [96.4, 40]], person: ['phyllis', [9, 38.6]],
    chests: [{ at: { x: 33, y: 16.2 }, room: 2, gives: { weapon: 'herring' } }, { at: { x: 59, y: 51.4 }, room: 4, gives: { relic: 'sandals' } }],
    gates: [[[47.6, 30.8], [47.6, 36]], [[72.6, 31], [71.4, 36.2]], [[98.6, 28], [102.6, 32.4]]], boss: 'terry', arena: [114, 21, 12, 10],
  });
}

function garden(): RealmDef {
  const b = new Brush(122, 88, 12);
  b.oval(14, 66, 9.6, 7.4, grass, 0.08).oval(37, 61, 12, 9, grass, 0.09).oval(20, 44, 8.4, 6.4, grass, 0.08).oval(63, 53, 13.6, 10, grass, 0.06).oval(63, 53, 7, 5.2, stone).oval(65, 75, 8.8, 6, grass, 0.08);
  b.oval(90, 41, 12.6, 9.4, grass, 0.07).oval(90, 41, 6.4, 4.4, mosaic).oval(109, 57, 8.4, 6.4, grass, 0.08).oval(92, 16, 13.4, 11, stone, 0.03).oval(92, 16, 8.4, 6.8, mosaic);
  b.road([[18, 65], [29, 62]], 3, path).road([[32, 55], [23, 47]], 2.6, path).road([[46, 59], [54, 55]], 3, path).road([[64, 60], [65, 71]], 2.6, path).road([[73, 49], [82, 43]], 3, path).road([[98, 46], [106, 54]], 2.6, path).road([[90, 34], [91, 24]], 3.2, path);
  b.road([[26, 61.6], [46, 60]], 2.4, path).road([[82, 42], [98, 42]], 2.4, path);
  b.gate(48.4, 54.6, 51.2, 59.6, 5).gate(76, 43.4, 79.4, 48.2, 4.4).gate(87.4, 29.4, 94, 29.4);
  b.secret([9, 71], [7, 80], grass, 3).secret([43, 68], [47, 79], grass).secret([101, 37], [113, 34], grass);
  b.clear(14, 66, 3).clear(37, 61, 3.6).clear(63, 53, 5).clear(90, 41, 4.6).clear(92, 16, 10.4).clear(20, 44, 2.6);
  b.prop('fountain', [63, 52]).prop('arch', [18.6, 62.4], [55, 51.6], [90.6, 33]).prop('blossom', [7, 63], [29, 56], [45, 66], [52, 47], [74, 59], [81, 36], [99, 47]);
  b.prop('victim', [33, 57.4], [41, 64.6], [57, 47], [70, 47.4], [84.4, 38], [96, 38], [80.6, 12], [103.4, 12], [82, 24.6], [102, 24.6]).prop('lantern', [21, 63], [31, 64], [57, 57.6], [69, 57.6], [85, 45.4], [95, 45.4], [87.6, 26], [96.4, 26]);
  // Something to hide behind when she looks at you.
  b.prop('column', [84.4, 12.4], [99.6, 12.4], [84.4, 19.8], [99.6, 19.8], [88.6, 23.4], [95.4, 23.4]);
  b.trap('thorn', 3.2, [34, 59.4], [40, 62.6]).trap('thorn', 2.9, [59, 57.4], [67, 57.4], [59, 48], [67, 48]).trap('thorn', 2.7, [86, 41], [94, 41], [90, 38], [90, 44.4]);
  b.foe(1, 'satyr', [36, 58], [41, 61]).foe(1, 'snake', [33, 63], [38, 65], [43, 59]).foe(1, 'hedge', [37, 55], [30, 60]);
  b.foe(2, 'hedge', [17, 42], [23, 42]).foe(2, 'satyr', [20, 46.4, 'elite']);
  b.foe(3, 'satyr', [57, 52], [69, 54], [63, 47]).foe(3, 'hedge', [55, 49], [71, 51]).foe(3, 'harpy', [60, 57], [68, 50]).foe(3, 'snake', [65, 58], [58, 55]);
  b.foe(4, 'hedge', [61, 75], [69, 75], [65, 78]).foe(4, 'harpy', [65, 73, 'elite']);
  b.foe(5, 'satyr', [87, 39], [94, 43], [90, 46]).foe(5, 'harpy', [84, 42], [97, 40]).foe(5, 'hedge', [89, 35.6], [83, 45]).foe(5, 'cherub', [92, 38], [87, 44]);
  b.foe(6, 'satyr', [106, 57], [112, 57], [109, 60, 'elite']).foe(6, 'snake', [107, 54.6], [111, 55]);
  b.later(1, 'snake', [32, 58], [42, 63]).later(1, 'satyr', [38, 56], [34, 65]).later(3, 'satyr', [58, 50], [68, 57]).later(3, 'harpy', [55, 54], [71, 48]).later(5, 'satyr', [84, 40], [97, 43]).later(5, 'cherub', [90, 37], [95, 45]).later(5, 'harpy', [88, 44]);
  b.scatter(['rosebush', 'blossom', 'vase', 'topiary'], 11, 14, 66, 9, 7, 0.7).scatter(['rosebush', 'topiary', 'blossom', 'vase', 'rosebush'], 22, 37, 61, 11.6, 8.6, 0.6).scatter(['rosebush', 'topiary', 'vase'], 12, 20, 44, 8, 6, 0.62);
  b.scatter(['rosebush', 'topiary', 'vase', 'blossom', 'rosebush'], 24, 63, 53, 13.2, 9.6, 0.76).scatter(['rosebush', 'topiary', 'vase', 'blossom'], 13, 65, 75, 8.4, 5.6, 0.66).scatter(['rosebush', 'blossom', 'topiary', 'vase'], 20, 90, 41, 12.2, 9, 0.76);
  b.scatter(['rosebush', 'topiary', 'vase', 'blossom'], 13, 109, 57, 8, 6, 0.66).scatter(['rosebush', 'vase'], 8, 92, 16, 13, 10.6, 0.9).scatter(['rosebush', 'vase'], 3, 7, 80, 3.2, 2.6, 0.8).scatter(['blossom', 'rosebush'], 2, 47, 79, 3.4, 2.8, 0.8).scatter(['topiary', 'vase'], 3, 113, 34, 3.4, 2.8, 0.8);
  return finish('garden', b, {
    chapter: 2, start: [12, 66], posts: [[16.6, 69], [71, 55.6], [96, 35.6]],
    chests: [{ at: { x: 20, y: 42.6 }, room: 2, gives: { weapon: 'pan' } }, { at: { x: 65, y: 76.6 }, room: 4, gives: { relic: 'comb' } }],
    gates: [[[48.4, 54.6], [51.2, 59.6]], [[76, 43.4], [79.4, 48.2]], [[87.4, 29.4], [94, 29.4]]], boss: 'maureen', arena: [92, 16, 13.4, 11],
  });
}

function below(): RealmDef {
  const b = new Brush(132, 74, 21);
  b.oval(12, 15, 9.4, 7.4, stone, 0.09).oval(34, 19, 11.6, 9, grass, 0.1).oval(36, 41, 9.4, 7, grass, 0.09).oval(36, 41, 3.6, 2.8, mosaic);
  b.oval(59, 27, 12.4, 9.4, grass, 0.09).oval(61, 49, 8.4, 6, grass, 0.07).oval(87, 38, 13, 9.6, grass, 0.08).oval(87, 38, 5, 3.6, mosaic).oval(86, 60, 9, 6, grass, 0.08).oval(115, 28, 13, 11, stone, 0.04).oval(115, 28, 8.2, 6.8, mosaic);
  b.road([[17, 16], [26, 18]], 3, bridge, false).road([[34, 26], [36, 36]], 3, bridge, false).road([[43, 21], [50, 25]], 3, bridge, false);
  b.road([[60, 35], [61, 45]], 2.6, bridge, false).road([[69, 30], [78, 35]], 3.2, bridge, false).road([[87, 46], [86, 56]], 2.6, bridge, false).road([[98, 35], [105, 31]], 3.4, bridge, false);
  b.gate(47.4, 19.8, 45.4, 25).gate(74.6, 29.6, 72.2, 35).gate(100.2, 30.6, 102.4, 36, 5);
  b.secret([8, 20], [10, 33], stone).secret([66, 20], [77, 13], grass).secret([97, 43], [108, 50], grass);
  b.clear(12, 15, 3).clear(34, 19, 3.4).clear(59, 27, 3.6).clear(115, 28, 10).clear(36, 41, 2.6).clear(87, 38, 4);
  b.prop('skulls', [6, 12]).prop('brazier', [9, 10.4], [15, 10.4], [107, 21], [123, 21], [107, 35], [123, 35], [80, 33], [94, 33]).prop('coffin', [21, 20]).prop('spike', [115, 18.6], [105.6, 25], [124.4, 25]).prop('crystal', [31, 39], [41, 39], [54, 50], [68, 49], [81, 41.6], [93, 41.6]);
  b.trap('spikes', 2.8, [31, 19], [38, 20.6]).trap('spikes', 2.5, [56, 27], [60, 29.6], [63, 25]).trap('spikes', 2.4, [83, 38], [91, 38], [87, 34.4], [87, 41.8]);
  b.foe(1, 'bones', [33, 17], [37, 21]).foe(1, 'shade', [38, 16], [30, 22]).foe(1, 'snake', [34, 23], [31, 15]);
  b.foe(2, 'shade', [34, 42], [39, 42]).foe(2, 'bones', [36, 38.6, 'elite']);
  b.foe(3, 'bones', [57, 25], [63, 29], [59, 31]).foe(3, 'shade', [64, 23], [54, 29]).foe(3, 'statue', [60, 26.6]).foe(3, 'pot', [55, 23], [65, 26]);
  b.foe(4, 'statue', [61, 48.6]).foe(4, 'shade', [57.6, 50], [64.6, 50]).foe(4, 'bones', [61, 52]);
  b.foe(5, 'shade', [84, 35], [91, 41], [82, 40]).foe(5, 'statue', [87, 36.4], [90, 39.6]).foe(5, 'bones', [84, 41], [92, 36], [87, 43]).foe(5, 'snake', [80, 37], [94, 39]);
  b.foe(6, 'bones', [83, 60], [89, 60], [86, 62.6, 'elite']).foe(6, 'shade', [82, 62], [90, 62]);
  b.later(1, 'shade', [29, 18], [39, 20]).later(1, 'bones', [34, 16]).later(3, 'shade', [57, 22], [61, 32]).later(3, 'snake', [55, 27], [65, 28], [60, 23]).later(5, 'shade', [87, 33], [80, 40], [94, 36]).later(5, 'bones', [84, 38], [90, 38]);
  b.scatter(['spike', 'skulls', 'mushroom', 'vase'], 9, 12, 15, 9, 7, 0.7).scatter(['mushroom', 'deadtree', 'skulls', 'crystal', 'vase'], 20, 34, 19, 11.2, 8.6, 0.58).scatter(['mushroom', 'deadtree', 'vase', 'crystal'], 11, 36, 41, 9, 6.6, 0.65);
  b.scatter(['mushroom', 'crystal', 'deadtree', 'coffin', 'vase', 'skulls'], 22, 59, 27, 12, 9, 0.64).scatter(['mushroom', 'vase', 'skulls', 'crystal'], 11, 61, 49, 8, 5.6, 0.62).scatter(['mushroom', 'deadtree', 'crystal', 'vase', 'coffin'], 22, 87, 38, 12.6, 9.2, 0.7);
  b.scatter(['skulls', 'mushroom', 'vase', 'deadtree'], 13, 86, 60, 8.6, 5.6, 0.64).scatter(['skulls', 'vase', 'spike'], 9, 115, 28, 12.6, 10.6, 0.88).scatter(['mushroom', 'crystal'], 3, 10, 33, 3.4, 2.8, 0.8).scatter(['deadtree', 'mushroom'], 3, 77, 13, 3.4, 2.8, 0.8).scatter(['mushroom', 'vase'], 3, 108, 50, 3.4, 2.8, 0.8);
  return finish('below', b, {
    chapter: 3, start: [10, 15], posts: [[14.6, 12.6], [70.6, 30.4], [96, 38.4]], person: ['sharon', [7.4, 16.4]],
    chests: [{ at: { x: 36, y: 41.4 }, room: 2, gives: { weapon: 'yarn' } }, { at: { x: 61, y: 46.4 }, room: 4, gives: { relic: 'cape' } }],
    gates: [[[47.4, 19.8], [45.4, 25]], [[74.6, 29.6], [72.2, 35]], [[100.2, 30.6], [102.4, 36]]], boss: 'gravy', arena: [115, 28, 13, 11],
  });
}

function forge(): RealmDef {
  const b = new Brush(132, 82, 44);
  b.oval(118, 62, 9.4, 7.4, stone, 0.07).oval(96, 57, 12, 9, stone, 0.08).oval(100, 37, 8.4, 6.2, grass, 0.08).oval(70, 50, 13.4, 9.6, grass, 0.07).oval(70, 50, 6, 4.2, mosaic).oval(68, 71, 9, 5.8, stone, 0.08);
  b.oval(43, 41, 12.8, 9.4, stone, 0.07).oval(43, 41, 5.6, 4, mosaic).oval(24, 60, 9, 6.4, grass, 0.08).oval(18, 18, 13, 11, stone, 0.03).oval(18, 18, 8.2, 6.8, mosaic);
  b.road([[113, 61], [104, 58]], 3, bridge, false).road([[97, 49], [99, 42]], 2.8, bridge, false).road([[87, 55], [80, 52]], 3, bridge, false).road([[70, 58], [68, 67]], 2.6, bridge, false).road([[60, 46], [52, 43]], 3.2, bridge, false).road([[35, 47], [28, 56]], 2.6, bridge, false).road([[36, 35], [27, 25]], 3.4, bridge, false);
  b.gate(84.6, 51, 82.8, 56.4, 5).gate(57.6, 42.2, 55.6, 47.6, 4.6).gate(33.8, 27.4, 29, 31.6, 4.4);
  b.secret([122, 68], [120, 76], stone, 2.8).secret([79, 43], [84, 31], stone).secret([35, 34], [42, 22], grass, 3);
  b.clear(118, 62, 3).clear(96, 57, 3.6).clear(70, 50, 4.6).clear(43, 41, 4.4).clear(18, 18, 10).clear(100, 37, 2.6);
  b.prop('furnace', [120, 57], [92, 50.6], [74, 42.8], [40, 34]).prop('anvil', [114, 64.4], [100, 60], [66, 46], [47, 44.6], [11, 11.4], [25, 11.4]).prop('brazier', [90, 60.4], [102, 54], [63, 53], [77, 53], [37, 44.4], [49, 38], [9, 24.6], [27, 24.6], [9.4, 14], [26.6, 14]);
  b.prop('cog', [106, 62], [64, 57], [51, 47], [18, 8.6]).prop('swords', [88, 52], [79, 47], [34, 42], [71, 73.4], [6.6, 19], [29.4, 19]).prop('chains', [97, 51.6], [70, 43.4], [44, 34.4]);
  b.trap('geyser', 3.6, [92, 57], [100, 56]).trap('geyser', 3.2, [66, 50], [70, 53], [74, 50], [70, 47]).trap('geyser', 3, [39, 41], [43, 44], [47, 41], [43, 38]);
  b.foe(1, 'ember', [94, 55], [99, 59], [91, 59]).foe(1, 'golem', [96, 58]).foe(1, 'bones', [98, 54], [92, 55]);
  b.foe(2, 'ember', [98, 36], [102, 36]).foe(2, 'golem', [100, 38.6]);
  b.foe(3, 'golem', [66, 48], [74, 52]).foe(3, 'ember', [70, 46], [64, 52], [76, 48]).foe(3, 'satyr', [68, 54], [73, 46]).foe(3, 'pot', [62, 48], [78, 51]);
  b.foe(4, 'ember', [65, 70, 'elite'], [71, 70]).foe(4, 'golem', [68, 73]);
  b.foe(5, 'golem', [40, 39], [46, 43]).foe(5, 'ember', [43, 37], [38, 43], [48, 40], [43, 45]).foe(5, 'bones', [36, 40], [50, 43], [43, 41]);
  b.foe(6, 'golem', [24, 58.6, 'elite']).foe(6, 'ember', [20, 60], [28, 61], [24, 63]);
  b.later(1, 'ember', [96, 53], [102, 57]).later(1, 'golem', [92, 57]).later(3, 'bones', [66, 51], [74, 48], [70, 55]).later(3, 'ember', [62, 50], [78, 50]).later(5, 'golem', [43, 40]).later(5, 'satyr', [38, 40], [48, 42]).later(5, 'ember', [40, 45], [46, 37]);
  b.scatter(['lavarock', 'vase', 'cog'], 9, 118, 62, 9, 7, 0.72).scatter(['lavarock', 'swords', 'vase', 'crystal'], 18, 96, 57, 11.6, 8.6, 0.72).scatter(['lavarock', 'vase', 'crystal'], 11, 100, 37, 8, 5.8, 0.64).scatter(['lavarock', 'vase', 'deadtree', 'cog'], 22, 70, 50, 13, 9.2, 0.76);
  b.scatter(['lavarock', 'vase', 'swords'], 12, 68, 71, 8.6, 5.4, 0.66).scatter(['lavarock', 'vase', 'cog', 'crystal'], 20, 43, 41, 12.4, 9, 0.74).scatter(['lavarock', 'vase', 'deadtree'], 13, 24, 60, 8.6, 6, 0.64).scatter(['lavarock', 'vase'], 9, 18, 18, 12.6, 10.6, 0.9);
  b.scatter(['lavarock', 'vase'], 2, 120, 76, 3, 2.4, 0.8).scatter(['crystal', 'lavarock'], 3, 84, 31, 3.4, 2.8, 0.8).scatter(['crystal', 'vase'], 2, 42, 22, 3.2, 2.6, 0.8);
  return finish('forge', b, {
    chapter: 4, start: [120, 62], posts: [[117, 65.6], [60.6, 49.6], [35.6, 37.6]],
    chests: [{ at: { x: 100, y: 34.6 }, room: 2, gives: { relic: 'mitt' } }, { at: { x: 68, y: 70 }, room: 4, gives: { relic: 'helmet' } }],
    gates: [[[84.6, 51], [82.8, 56.4]], [[57.6, 42.2], [55.6, 47.6]], [[33.8, 27.4], [29, 31.6]]], boss: 'colin', arena: [18, 18, 13, 11],
  });
}

function above(): RealmDef {
  const b = new Brush(134, 84, 33);
  b.oval(12, 58, 9.4, 7, stone, 0.06).oval(34, 52, 11.8, 9, stone, 0.08).oval(34, 52, 5.8, 4.4, mosaic).oval(20, 34, 8.4, 6.6, grass, 0.07);
  b.oval(59, 46, 13, 9.4, stone, 0.07).road([[48, 46], [70, 46]], 4, mosaic).oval(59, 25, 9, 6.4, grass, 0.07).oval(87, 52, 13, 9.4, stone, 0.06).oval(87, 52, 6.4, 4.6, mosaic).oval(86, 73, 9, 5.8, grass, 0.08).oval(115, 33, 13.6, 11.6, stone, 0.03).oval(115, 33, 9, 7.4, mosaic);
  b.road([[18, 57], [25, 54]], 3, bridge, false).road([[28, 45], [22, 39]], 2.6, bridge, false).road([[43, 50], [49, 47.6]], 3, bridge, false).road([[59, 38], [59, 30]], 2.6, bridge, false).road([[70, 47], [77, 50]], 3.2, bridge, false).road([[87, 60], [86, 69]], 2.6, bridge, false).road([[96, 46], [105, 39]], 3.4, bridge, false);
  b.gate(45.2, 46, 47, 51.4).gate(74.8, 46.4, 72.4, 51.6, 5).gate(98.6, 40.2, 102.4, 45, 5);
  b.secret([7, 63], [8, 74], stone, 3).secret([68, 39], [79, 31], grass).secret([98, 57], [111, 60], stone);
  b.clear(12, 58, 3).clear(16.4, 61, 1.6).clear(34, 52, 4).clear(59, 46, 4.2).clear(87, 52, 4.6).clear(115, 33, 10.6).clear(20, 34, 2.4).clear(59, 25, 2.6);
  b.prop('goldcolumn', [6, 55], [17, 54.4], [26, 47], [42, 47], [26, 57], [42, 57], [51, 41], [67, 41], [51, 51], [67, 51], [79, 47], [95, 47], [79, 57.4], [95, 57.4], [105, 25.6], [125, 25.6], [104.4, 40], [125.6, 40]);
  b.prop('harp', [30, 47.4], [92, 45.4]).prop('orb', [38, 56.4], [54, 50.6], [64, 50.6], [82, 56.8], [92, 56.8]).prop('bed', [115, 24.4]).prop('slipper', [108.4, 23.4]).prop('lamp', [122, 23.4]);
  b.trap('bolt', 3.4, [31, 52], [37, 53.6]).trap('bolt', 3, [55, 46], [59, 49], [63, 46], [59, 43]).trap('bolt', 2.8, [83, 52], [87, 55.6], [91, 52], [87, 48.6]);
  b.foe(1, 'harpy', [32, 50], [38, 53]).foe(1, 'cherub', [36, 48], [30, 54]).foe(1, 'statue', [35, 53]);
  b.foe(2, 'harpy', [18, 33], [22.4, 35]).foe(2, 'cherub', [20, 31.6], [23, 32.6]);
  b.foe(3, 'statue', [57, 45], [63, 48]).foe(3, 'harpy', [61, 42], [55, 49]).foe(3, 'cherub', [65, 44], [54, 43]).foe(3, 'pot', [60, 50], [58, 42], [63, 45]);
  b.foe(4, 'statue', [59, 25, 'elite']).foe(4, 'cherub', [55.6, 24], [62.4, 24]);
  b.foe(5, 'statue', [84, 50], [90, 54]).foe(5, 'golem', [87, 52]).foe(5, 'harpy', [82, 54], [92, 50]).foe(5, 'cherub', [87, 47], [80, 50], [94, 54]);
  b.foe(6, 'harpy', [83, 72], [89, 72], [86, 75, 'elite']).foe(6, 'satyr', [82, 74], [90, 74]);
  b.later(1, 'cherub', [34, 48], [39, 51]).later(1, 'pot', [31, 53], [37, 54]).later(3, 'harpy', [58, 47], [63, 42]).later(3, 'statue', [60, 44]).later(5, 'harpy', [84, 48], [90, 57]).later(5, 'cherub', [82, 48], [92, 56]).later(5, 'statue', [87, 55]);
  b.scatter(['cloudbush', 'vase', 'cypress'], 10, 12, 58, 9, 6.6, 0.7).scatter(['cloudbush', 'vase', 'cypress', 'orb'], 16, 34, 52, 11.4, 8.6, 0.74).scatter(['olive', 'cloudbush', 'vase'], 12, 20, 34, 8, 6.2, 0.6).scatter(['cloudbush', 'vase', 'cypress', 'vase'], 18, 59, 46, 12.6, 9, 0.77);
  b.scatter(['olive', 'vase', 'cloudbush'], 12, 59, 25, 8.6, 6, 0.6).scatter(['cloudbush', 'vase', 'cypress', 'orb'], 18, 87, 52, 12.6, 9, 0.78).scatter(['cloudbush', 'olive', 'vase'], 13, 86, 73, 8.6, 5.4, 0.64).scatter(['cloudbush', 'vase'], 9, 115, 33, 13.2, 11.2, 0.89);
  b.scatter(['cloudbush', 'vase'], 3, 8, 74, 3.2, 2.6, 0.8).scatter(['olive', 'cloudbush'], 2, 79, 31, 3.4, 2.8, 0.8).scatter(['cloudbush', 'vase'], 3, 111, 60, 3.4, 2.8, 0.8);
  return finish('above', b, {
    chapter: 5, start: [11, 58.4], posts: [[14.6, 55.6], [69, 48], [96, 49.4]], person: ['doorman', [8, 60]],
    chests: [{ at: { x: 20, y: 34.4 }, room: 2, gives: { weapon: 'fork' } }, { at: { x: 59, y: 22.6 }, room: 4, gives: { relic: 'bell' } }],
    gates: [[[45.2, 46], [47, 51.4]], [[74.8, 46.4], [72.4, 51.6]], [[98.6, 40.2], [102.4, 45]]], boss: 'bronton', arena: [115, 33, 13.6, 11.6],
  });
}

export const ORDER: RealmId[] = ['ruins', 'garden', 'below', 'forge', 'above'];
const made = new Map<RealmId, RealmDef>();
export function realmOf(id: RealmId): RealmDef {
  if (!made.has(id)) made.set(id, { ruins, garden, below, forge, above }[id]());
  return made.get(id)!;
}
