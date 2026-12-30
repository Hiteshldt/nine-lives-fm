import { Ground } from '../sim/terrain.ts';
import type { RealmDef, RealmId } from '../sim/types.ts';
import { lay, type Journey, type Way } from './journey.ts';

const { grass, stone, path, mosaic, bridge } = Ground;

// Five long roads. Each place says how far it is from the last one, what's there, and who minds.

const lane: Way = { verge: [10, grass], path: [3.4, path] };
const planks: Way = { path: [3.6, bridge] };
const track: Way = { verge: [2.4, bridge], path: [1.9, bridge] };

const ruins: Journey = {
  id: 'ruins', chapter: 1, seed: 7, way: lane, ground: grass, verge: ['olive', 'cypress', 'vase', 'rock', 'stump', 'olive'],
  places: [
    { step: [0, 0], size: [13, 10], floor: [7, 5, stone], person: ['phyllis', [-4, 1.6]], post: [4.6, 3], props: [['temple', [0, -4]], ['altar', [0, -2.2]], ['column', [-5.6, -2.4], [5.6, -2.4]], ['brazier', [-2.6, -1.4], [2.6, -1.4]]], litter: [['olive', 'cypress', 'rock', 'vase'], 16] },
    { step: [31, -2], size: [15, 11], fight: [{ pot: 3, snake: 2 }, { pot: 2, crab: 2 }], shut: true, traps: [['spikes', 3, [-4, 2], [4, -2]]], litter: [['olive', 'olive', 'cypress', 'vase', 'rock'], 26] },
    { step: [36, 3], size: [19, 13], floor: [14, 9, stone], scene: ['crumb', [-9, 0], 8], post: [-12.6, 4], fight: [{ pot: 5, snake: 2 }, { bones: 3, pot: 3 }], shut: true,
      props: [['house', [-7, -5.6], [1, -7], [9, -5], [-6, 6.6], [10, 6]], ['stall', [-1.6, 5.6], [5, -2.6]], ['well', [0, 0.6]], ['brazier', [-4, -1.6], [4, 2.6]]], litter: [['vase', 'vase', 'cypress', 'olive', 'vase'], 24] },
    { step: [0, 24], size: [12, 7.4], side: true, way: track, fight: [{ crab: 4 }], cage: [[0, 3], 'ginger'], props: [['boat', [-6, 1]], ['rock', [7, -2]]], litter: [['vase', 'rock', 'cypress'], 10] },
    { step: [38, -7], size: [10, 7], ground: stone, way: { path: [6, stone] }, scene: ['icarus1', [0, 0], 9], fight: [{ bones: 3, crab: 2 }], traps: [['spikes', 2.6, [-15, 1.6], [-19, 2.6], [-3, 0], [4, 1]]], props: [['column', [-6, -4], [6, -4], [-6, 4.4], [6, 4.4]]], litter: [['vase', 'stump'], 8] },
    { step: [4, -22], size: [11, 8], side: true, way: track, fight: [{ bones: 2, snake: 2, elite: 'pot' }], chest: [[0, -2.6], { weapon: 'herring' }], floor: [4, 3, mosaic], props: [['bust', [-3.4, -3], [3.4, -3]], ['column', [-6, 0], [6, 0]]], litter: [['olive', 'vase', 'cypress'], 12] },
    { step: [25, 32], size: [16, 12], fight: [{ snake: 4, pot: 3 }, { bones: 4, crab: 2 }], shut: true, traps: [['spikes', 2.8, [-5, -2], [0, 3], [5, -1]]], litter: [['olive', 'olive', 'olive', 'vase', 'rock', 'cypress'], 34] },
    { step: [22, 13], size: [7, 5], side: true, way: track, treat: [1.4, 0], litter: [['olive', 'vase'], 5] },
    { step: [-32, 27], size: [17, 12], floor: [11, 7, stone], post: [11.6, -2.6], fight: [{ bones: 4, pot: 3 }, { crab: 3, bones: 2 }, { champion: 'pot', snake: 3 }], shut: true, traps: [['spikes', 2.5, [-4, 0], [0, 3.4], [4, 0], [0, -3.4]]], props: [['column', [-8, -6], [-3, -7.4], [3, -7.4], [8, -6], [-8, 6.6], [8, 6.6]], ['stump', [-3, 7.6], [3, 7.6]], ['stall', [-10, 0.6]], ['brazier', [-5.4, -4.4], [5.4, -4.4]]], litter: [['vase', 'olive', 'vase', 'cypress'], 22] },
    { step: [-3, 23], size: [11, 7.4], side: true, way: track, fight: [{ crab: 3, snake: 3 }], chest: [[-3, 1.6], { relic: 'sandals' }], cage: [[3.4, 1.6], 'black'], litter: [['vase', 'rock', 'olive'], 10] },
    { step: [-41, 3], size: [15.6, 11], ground: stone, maze: ['wall', 7, 5], fight: [{ snake: 4, bones: 3 }], shut: true, cage: [[6, -6], 'grey'], treat: [-6, 6] },
    { step: [-38, 6], size: [16, 12], floor: [11, 7, stone], post: [10, -4], fight: [{ crab: 4, pot: 3 }, { crab: 3, bones: 3 }], shut: true, props: [['stall', [-7, -5], [0, -7], [7, -6]], ['boat', [-10, 4], [8, 6]], ['well', [0, 1]], ['brazier', [-4, 5], [4, -3]]], litter: [['vase', 'vase', 'rock', 'cypress', 'vase'], 24] },
    { step: [-22, 30], size: [14, 11], fight: [{ snake: 5, bee: 4 }, { satyr: 2, snake: 3 }], shut: true, traps: [['spikes', 2.8, [-4, 1], [3, -2]]], props: [['bust', [-6, -5], [6, -5]]], litter: [['olive', 'olive', 'vase', 'cypress', 'rock'], 28] },
    { step: [0, 26], size: [10, 7], side: true, way: track, fight: [{ satyr: 2, crab: 2 }], cage: [[0, 2.4], 'cream'], treat: [-5, 0], litter: [['olive', 'vase', 'stump'], 11] },
    { step: [36, 22], size: [19, 14], ground: stone, floor: [13, 9, mosaic], post: [-15, 2], fight: [{ bones: 5 }, { pot: 5, snake: 3 }, { champion: 'bones', crab: 3 }], shut: true, traps: [['spikes', 2.4, [-6, 0], [6, 0], [0, 5], [0, -5]]], props: [['column', [-13, -7], [-7, -10], [0, -11], [7, -10], [13, -7], [-13, 7], [-7, 10], [7, 10], [13, 7]], ['brazier', [-4, -8], [4, -8], [-4, 8], [4, 8]]], litter: [['stump', 'vase', 'vase'], 16] },
    { step: [40, -6], size: [15, 11], fight: [{ bee: 7 }, { satyr: 3, snake: 3 }], shut: true, props: [['hive', [-6, -4], [5, -5], [7, 4]]], litter: [['olive', 'cypress', 'vase', 'hive', 'olive'], 28] },
    { step: [38, 8], size: [11, 8], ground: stone, way: { path: [6, stone] }, fight: [{ bones: 3, harpy: 2 }], traps: [['spikes', 2.2, [-18, -3], [-13, -3.6], [-3, 2], [3, -2]]], props: [['column', [-6, -5], [6, -5], [-6, 5], [6, 5]]], litter: [['vase', 'stump'], 9] },
    { step: [22, 30], size: [16, 12], floor: [10, 6, stone], post: [-10, -5], fight: [{ satyr: 3, bones: 3 }, { champion: 'satyr', pot: 4 }], shut: true, props: [['house', [-8, -6.6], [3, -8.4], [10, -5]], ['well', [2, 1]], ['stall', [-7, 5]]], litter: [['vase', 'olive', 'cypress', 'vase'], 24] },
    { step: [-38, 8], size: [12, 9], scene: ['rival', [0, 0], 5], post: [4, 4], treat: [-6, -4], props: [['bust', [-3, -4], [3, -4]], ['brazier', [-6, 2]]], litter: [['cypress', 'olive', 'vase'], 14] },
  ],
  boss: { kind: 'terry', step: [-36, 2], size: [12.6, 10.4], ground: stone, props: [['column', [-7, -6.4], [7, -6.4], [-8.6, 2.5], [8.6, 2.5]], ['brazier', [0, -8.4], [-9.6, -2], [9.6, -2], [-6, 8], [6, 8]]], litter: [['vase', 'vase', 'stump'], 6] },
  far: [['ship', [0.22, 0.3], [0.86, 0.72]], ['colossus', [0.42, 0.36]], ['islet', [0.1, 0.1], [0.62, 0.06], [0.95, 0.3], [0.3, 0.93], [0.72, 0.62]], ['whale', [0.6, 0.45], [0.05, 0.5]]],
};

const garden: Journey = {
  id: 'garden', chapter: 2, seed: 12, way: lane, ground: grass, verge: ['rosebush', 'blossom', 'topiary', 'vase', 'rosebush', 'lantern'],
  places: [
    { step: [0, 0], size: [12, 9], post: [4.6, 3], props: [['arch', [6, -3.4]], ['blossom', [-6, -4], [0, -5]], ['lantern', [8, 2.6]]], litter: [['rosebush', 'blossom', 'topiary', 'vase'], 16] },
    { step: [33, -4], size: [16, 12], fight: [{ satyr: 2, snake: 3 }, { bee: 6, satyr: 1 }], shut: true, traps: [['thorn', 3.2, [-4, 2], [5, -2]]], litter: [['blossom', 'blossom', 'rosebush', 'vase', 'topiary'], 30] },
    { step: [1, 23], size: [11, 7.4], side: true, way: track, fight: [{ bee: 6, elite: 'satyr' }], chest: [[0, 2.4], { weapon: 'pan' }], props: [['hive', [-5, -1], [5, -1], [-6, 3]]], litter: [['rosebush', 'vase', 'hive'], 12] },
    { step: [35, 6], size: [15, 11], scene: ['stavros', [-9, -1], 6], person: ['stavros', [-8.4, -3.6]], fight: [{ hedge: 3, satyr: 2 }, { satyr: 3, harpy: 1 }], shut: true, props: [['victim', [-6, -5], [6, -5], [-8, 2], [8, 2], [-4, 6.4], [4, 6.4]], ['bench', [-1.4, 3], [4.4, 3]]], litter: [['rosebush', 'topiary', 'vase', 'lantern'], 24] },
    { step: [38, 0], size: [19, 14], floor: [11, 8, stone], post: [-13, 3], fight: [{ satyr: 3, hedge: 2, bee: 3 }, { harpy: 3, snake: 3 }, { champion: 'satyr', bee: 4 }], shut: true, traps: [['thorn', 2.8, [-7, 4], [7, 4], [-7, -4], [7, -4]]], props: [['fountain', [0, -1]], ['gazebo', [-11, -6], [11, -6]], ['bench', [-5, 6.6], [5, 6.6]], ['lantern', [-5, -7], [5, -7], [-9, 8], [9, 8]]], litter: [['rosebush', 'topiary', 'blossom', 'vase', 'rosebush'], 34] },
    { step: [2, 26], size: [12, 8], side: true, way: track, fight: [{ hedge: 3, bee: 4 }], cage: [[0, 3], 'cream'], treat: [-7, 1], litter: [['rosebush', 'topiary', 'vase'], 14] },
    { step: [21, -37], size: [15.6, 11], maze: ['hedgewall', 7, 5], fight: [{ snake: 4, bee: 4, hedge: 1 }], shut: true, cage: [[6, 6], 'brown'], treat: [-6, -6] },
    { step: [-40, -7], size: [15, 12], floor: [9, 7, stone], post: [11, 4], duel: [-2, -1], shut: true, props: [['lantern', [-8, -6], [8, -6], [-9, 6], [6, 8]], ['victim', [0, -9]], ['gazebo', [-11, -1]]], litter: [['rosebush', 'blossom', 'vase'], 20] },
    { step: [1, -23], size: [10, 7], side: true, way: track, fight: [{ harpy: 2, satyr: 2 }], chest: [[0, -1], { relic: 'comb' }], litter: [['blossom', 'rosebush', 'vase'], 11] },
    { step: [-38, -1], size: [15, 11], scene: ['icarus2', [8, 0], 8], post: [-8, 5.4], fight: [{ harpy: 3, cherub: 2 }, { satyr: 4, bee: 3 }, { champion: 'hedge', snake: 3 }], shut: true, cage: [[9, -5], 'ginger'], treat: [-10, -4], traps: [['thorn', 2.6, [-4, 0], [4, 0], [0, 4]]], litter: [['blossom', 'rosebush', 'topiary', 'vase'], 24] },
    { step: [-36, -4], size: [15, 11], floor: [9, 6, stone], post: [9, 4], fight: [{ satyr: 3, bee: 4 }, { harpy: 2, hedge: 2 }], shut: true, props: [['fountain', [0, 0]], ['bench', [-5, 5], [5, 5]], ['lantern', [-7, -5], [7, -5]]], litter: [['rosebush', 'topiary', 'vase', 'blossom'], 24] },
    { step: [6, -42], size: [14, 11], fight: [{ hedge: 3, snake: 3 }, { satyr: 3, cherub: 2 }], shut: true, traps: [['thorn', 2.6, [-4, 2], [4, -2]]], props: [['lantern', [-8, -4], [0, -7], [8, -4], [-6, 6], [6, 6]]], litter: [['blossom', 'topiary', 'vase', 'rosebush', 'topiary'], 26] },
    { step: [-2, -26], size: [10, 7], side: true, way: track, fight: [{ harpy: 2, bee: 4 }], cage: [[0, 2.4], 'black'], treat: [5, 0], litter: [['rosebush', 'blossom', 'vase'], 11] },
    { step: [38, -4], size: [18, 12], floor: [12, 8, mosaic], post: [-13, 3], fight: [{ satyr: 4 }, { bee: 6, harpy: 1 }, { champion: 'harpy', bee: 3 }], shut: true, props: [['gazebo', [-11, -5], [11, -5]], ['bench', [-4, 7], [4, 7]], ['lantern', [-5, -8], [5, -8]], ['victim', [0, -9.4]]], litter: [['topiary', 'rosebush', 'vase'], 24] },
    { step: [38, 2], size: [15, 11], fight: [{ hedge: 4 }, { snake: 5, satyr: 2 }], shut: true, traps: [['thorn', 2.4, [-5, 0], [0, 3], [5, 0]]], litter: [['blossom', 'blossom', 'rosebush', 'vase', 'topiary'], 30] },
    { step: [34, -12], size: [11, 8], ground: stone, fight: [{ cherub: 4 }], traps: [['thorn', 2.2, [-3, 1], [3, -1]]], props: [['victim', [-7, -3], [7, -3], [-6, 4], [6, 4]]], litter: [['rosebush', 'lantern', 'vase'], 10] },
    { step: [0, -30], size: [15, 11], floor: [10, 7, stone], post: [9, 5], fight: [{ satyr: 4, hedge: 2 }, { champion: 'cherub', bee: 5 }], shut: true, props: [['victim', [-9, -4], [-4, -7], [4, -7], [9, -4], [-9, 4], [0, 8]], ['lantern', [-6, 1], [6, 1]]], litter: [['rosebush', 'topiary', 'vase'], 18] },
  ],
  boss: { kind: 'maureen', step: [-38, -2], size: [13.8, 11.4], ground: stone, props: [['column', [-7.6, -3.6], [7.6, -3.6], [-7.6, 3.8], [7.6, 3.8], [-3.4, 7.6], [3.4, 7.6]], ['victim', [-11, -5], [11, -5], [-10.6, 6], [10.6, 6]]], litter: [['rosebush', 'vase'], 8] },
  far: [['islet', [0.16, 0.44], [0.5, 0.42], [0.9, 0.9], [0.97, 0.45], [0.2, 0.95]], ['ship', [0.32, 0.5]], ['whale', [0.78, 0.93], [0.06, 0.8]]],
};

const below: Journey = {
  id: 'below', chapter: 3, seed: 21, way: { verge: [9, grass], path: [3.2, path] }, ground: grass, verge: ['mushroom', 'skulls', 'deadtree', 'crystal', 'vase', 'tomb'],
  places: [
    { step: [0, 0], size: [12, 9], ground: stone, post: [4.6, 3], props: [['brazier', [-3, -4.6], [3, -4.6]], ['skulls', [-7, -3]], ['spike', [0, -6.6]]], litter: [['spike', 'skulls', 'mushroom', 'vase'], 14] },
    { step: [34, 2], size: [16, 12], fight: [{ bones: 4, shade: 1 }, { bat: 6, bones: 1 }], shut: true, traps: [['spikes', 2.8, [-4, 2], [5, -1]]], props: [['tomb', [-6, -5], [-2, -6], [3, -6], [7, -4], [-7, 5], [6, 6]]], litter: [['tomb', 'deadtree', 'mushroom', 'skulls', 'vase'], 24] },
    { step: [0, 24], size: [11, 7.4], side: true, way: track, fight: [{ shade: 3, elite: 'bones' }], chest: [[0, 2], { weapon: 'yarn' }], floor: [4, 3, mosaic], litter: [['mushroom', 'crystal', 'vase'], 12] },
    { step: [35, 0], size: [11, 8], ground: stone, post: [-4, 4], person: ['sharon', [7, -2.4]], scene: ['ferry', [4, 0], 5], props: [['boat', [2, 6.4]], ['brazier', [8, 3]], ['coffin', [-6, -4]]], litter: [['skulls', 'vase', 'mushroom'], 8] },
    { step: [33, 6], size: [13, 7.4], ground: bridge, way: planks, ride: true, fight: [{ shade: 4 }, { bat: 7 }, { bones: 4, shade: 2 }, { champion: 'shade', bat: 3 }], shut: true, props: [['brazier', [-9, -3], [9, -3], [-9, 4], [9, 4]]] },
    { step: [39, -3], size: [18, 13], scene: ['icarus3', [-8, 0], 9], post: [-12, 4], fight: [{ statue: 1, bones: 4, shade: 2 }, { bat: 6, snake: 3 }, { bones: 4, statue: 1 }], shut: true, traps: [['spikes', 2.5, [-6, -2], [0, 3], [6, -2]]], props: [['coffin', [-4, -8], [4, -8]]], litter: [['skulls', 'deadtree', 'tomb', 'vase', 'coffin', 'mushroom'], 34] },
    { step: [2, -25], size: [10, 7], side: true, way: track, fight: [{ shade: 2, bat: 4 }], cage: [[0, -1], 'grey'], treat: [6, 1], litter: [['crystal', 'mushroom', 'vase'], 11] },
    { step: [15, 37], size: [16, 12], fight: [{ shade: 4, snake: 4 }, { statue: 2, bat: 4 }], shut: true, traps: [['spikes', 2.6, [-4, 0], [4, 2]]], props: [['crystal', [-7, -6], [0, -8], [7, -6], [-9, 3], [9, 3]]], litter: [['crystal', 'crystal', 'mushroom', 'vase', 'deadtree'], 30] },
    { step: [27, 5], size: [10, 7], side: true, way: track, fight: [{ statue: 1, shade: 2 }], chest: [[2, 0], { relic: 'cape' }], treat: [-4, 3], litter: [['crystal', 'vase', 'skulls'], 10] },
    { step: [-41, 9], size: [15.6, 11], ground: stone, maze: ['bonewall', 7, 5], fight: [{ bones: 4, bat: 5 }], shut: true, cage: [[6, -6], 'black'], treat: [-6, 6] },
    { step: [-38, -1], size: [14, 10], post: [-7, 5], fight: [{ bones: 4, shade: 3 }, { champion: 'bones', bat: 4 }], shut: true, cage: [[0, -6], 'cream'], props: [['brazier', [-5, -4], [5, -4]], ['tomb', [-9, -2], [9, -2]]], litter: [['tomb', 'skulls', 'deadtree', 'vase'], 18] },
    { step: [-38, -1], size: [16, 11], fight: [{ bones: 5, bat: 3 }, { statue: 1, shade: 3 }], shut: true, traps: [['spikes', 2.6, [-5, 1], [0, -3], [5, 1]]], litter: [['skulls', 'deadtree', 'vase', 'tomb', 'mushroom'], 28] },
    { step: [-32, 17], size: [13, 10], post: [5, -5], fight: [{ bat: 8 }, { ember: 3, shade: 2 }], shut: true, props: [['crystal', [-7, -4], [0, -7], [7, -3], [-6, 5]]], litter: [['crystal', 'mushroom', 'vase', 'crystal'], 22] },
    { step: [8, 34], size: [17, 12], floor: [11, 7, stone], fight: [{ shade: 4, bones: 2 }, { bones: 5 }, { champion: 'shade', bat: 4 }], shut: true, props: [['coffin', [-9, -5], [-4, -8], [4, -8], [9, -5]], ['tomb', [-10, 3], [10, 3], [-5, 8], [5, 8]], ['brazier', [-3, -3], [3, -3]]], litter: [['skulls', 'vase', 'tomb', 'mushroom'], 24] },
    { step: [0, 26], size: [10, 7], side: true, way: track, fight: [{ statue: 1, bat: 4 }], cage: [[0, 2.4], 'ginger'], treat: [5, 0], litter: [['mushroom', 'crystal', 'vase'], 11] },
    { step: [42, 6], size: [13, 7.4], ground: bridge, way: planks, ride: true, fight: [{ bat: 7 }, { shade: 4, bones: 1 }, { bones: 5 }], shut: true, props: [['brazier', [-9, -3], [9, -3], [-9, 4], [9, 4]]] },
    { step: [38, -4], size: [17, 12], post: [-11, 4], fight: [{ snake: 5, bones: 3 }, { statue: 2, bat: 3 }], shut: true, traps: [['spikes', 2.3, [-6, 0], [-2, 4], [2, -4], [6, 0]]], litter: [['deadtree', 'mushroom', 'skulls', 'vase', 'crystal'], 30] },
    { step: [38, 6], size: [14, 10], floor: [8, 6, stone], post: [6, 5], fight: [{ shade: 4, bat: 3 }, { champion: 'statue', bones: 3 }], shut: true, props: [['brazier', [-6, -5], [6, -5]], ['spike', [-10, 0], [10, -2]]], litter: [['skulls', 'spike', 'tomb', 'vase'], 18] },
  ],
  boss: { kind: 'gravy', step: [37, -3], size: [13.6, 11.4], ground: stone, props: [['brazier', [-8, -7], [8, -7], [-8, 7], [8, 7]], ['spike', [0, -9.6], [-10, -3], [10, -3]]], litter: [['skulls', 'vase', 'spike'], 8] },
  far: [['giantskull', [0.3, 0.4], [0.94, 0.94], [0.08, 0.9]], ['islet', [0.6, 0.4], [0.46, 0.05], [0.2, 0.12], [0.98, 0.3], [0.66, 0.97]]],
};

const forge: Journey = {
  id: 'forge', chapter: 4, seed: 44, way: { verge: [9, stone], path: [3.4, path] }, ground: stone, verge: ['lavarock', 'vase', 'cog', 'pipes', 'lavarock', 'swords'],
  places: [
    { step: [0, 0], size: [12, 9], post: [-4.6, 3], props: [['furnace', [2, -4.6]], ['anvil', [-3, -2]], ['brazier', [6, 2]]], litter: [['lavarock', 'vase', 'cog'], 14] },
    { step: [-35, 2], size: [16, 12], ground: grass, fight: [{ ember: 3, pot: 3 }, { golem: 1, ember: 3 }], shut: true, traps: [['geyser', 3.4, [-4, 1], [5, -2]]], litter: [['lavarock', 'lavarock', 'crystal', 'vase', 'deadtree'], 28] },
    { step: [0, -23], size: [11, 7.4], side: true, way: track, fight: [{ ember: 2, golem: 1 }], chest: [[0, -2], { relic: 'mitt' }], props: [['swords', [-4, -3], [4, -3]]], litter: [['lavarock', 'vase'], 10] },
    { step: [-38, -4], size: [19, 13], floor: [12, 8, mosaic], post: [13, 3], person: ['bolt', [11, -2.6]], scene: ['bolt', [12, 0], 7], fight: [{ golem: 2, ember: 2 }, { bones: 5 }, { ember: 4, satyr: 2 }], shut: true, traps: [['geyser', 3, [-6, 0], [0, 4], [6, 1], [0, -4]]], props: [['cog', [-10, -6], [-5, -8], [5, -8], [10, -6], [-9, 7], [9, 7]], ['crane', [-13, 1]], ['pipes', [-2, 9], [2, 9]]], litter: [['cog', 'pipes', 'vase', 'swords', 'lavarock'], 30] },
    { step: [-3, 24], size: [11, 7.4], side: true, way: track, fight: [{ ember: 3, golem: 1 }], cage: [[0, 2.6], 'brown'], treat: [6, 0], litter: [['lavarock', 'vase', 'cart'], 11] },
    { step: [-38, 7], size: [16, 11], fight: [{ bat: 7 }, { golem: 1, bat: 4, bones: 2 }], shut: true, props: [['cart', [-5, -4], [4, -5], [6, 4]], ['crane', [-10, 0]]], litter: [['cart', 'crystal', 'lavarock', 'vase', 'crystal'], 28] },
    { step: [-10, 38], size: [15, 12], floor: [9, 7, mosaic], post: [9, -6], scene: ['icarus4', [3, -7], 4], duel: [-1, 1], shut: true, props: [['furnace', [-9, -5], [9, 4]], ['brazier', [-6, 7], [5, 8]], ['chains', [-3, -9], [3, -9]]], litter: [['lavarock', 'swords', 'vase'], 18] },
    { step: [-26, 5], size: [10, 7], side: true, way: track, fight: [{ golem: 1, ember: 2 }], chest: [[-2, 0], { relic: 'helmet' }], treat: [3, 3], litter: [['lavarock', 'crystal', 'vase'], 10] },
    { step: [39, 9], size: [17, 12], ground: grass, fight: [{ ember: 4, satyr: 2 }, { golem: 2 }, { champion: 'golem', ember: 2 }], shut: true, cage: [[0, -8], 'ginger'], traps: [['geyser', 2.8, [-5, 0], [0, 3], [5, 0]]], props: [['pipes', [-9, -5], [9, -5], [-10, 4], [10, 4]]], litter: [['lavarock', 'pipes', 'vase', 'cog', 'deadtree'], 28] },
    { step: [1, 24], size: [10, 7], side: true, way: track, fight: [{ ember: 4 }], cage: [[2, 2], 'grey'], treat: [-5, 0], litter: [['crystal', 'lavarock', 'vase'], 10] },
    { step: [39, -2], size: [14, 10], post: [7, 4.6], fight: [{ golem: 2, bat: 4 }, { ember: 5, satyr: 2 }, { champion: 'ember', bones: 3 }], shut: true, traps: [['geyser', 2.6, [-4, 1], [4, -1]]], props: [['furnace', [0, -6]], ['anvil', [-6, -4], [6, -4]]], litter: [['lavarock', 'swords', 'cog', 'vase'], 18] },
    { step: [38, 3], size: [16, 12], fight: [{ ember: 5, pot: 3 }, { golem: 2, bat: 3 }], shut: true, traps: [['geyser', 2.6, [-5, -2], [0, 3], [5, -2]]], props: [['pipes', [-9, -5], [-9, 4], [9, -5]], ['cog', [0, -9]]], litter: [['lavarock', 'pipes', 'vase', 'cog'], 26] },
    { step: [4, 34], size: [15, 11], post: [-7, -4], fight: [{ bat: 8 }, { bones: 4, ember: 3 }], shut: true, props: [['cart', [-6, -5], [3, -7], [8, 3], [-7, 5]], ['crane', [9, -4]]], litter: [['crystal', 'cart', 'crystal', 'vase', 'lavarock'], 28] },
    { step: [28, 2], size: [9.6, 6.8], side: true, way: track, fight: [{ golem: 1, bat: 3 }], cage: [[0, 2.4], 'black'], treat: [4.4, -1], litter: [['crystal', 'vase', 'lavarock'], 9] },
    { step: [-38, 12], size: [18, 13], floor: [12, 8, mosaic], post: [13, 3], fight: [{ golem: 2, ember: 3 }, { satyr: 4, bones: 2 }, { champion: 'golem', bat: 4 }], shut: true, traps: [['geyser', 2.8, [-6, 0], [0, 4], [6, 0], [0, -4]]], props: [['cog', [-10, -7], [-4, -9], [4, -9], [10, -7]], ['crane', [-13, 0]], ['furnace', [0, -11]], ['anvil', [-7, 7], [7, 7]]], litter: [['cog', 'swords', 'vase', 'pipes'], 26] },
    { step: [-38, 6], size: [15, 11], ground: grass, fight: [{ ember: 6 }, { golem: 1, satyr: 3 }], shut: true, traps: [['geyser', 2.4, [-4, 2], [4, -2]]], litter: [['lavarock', 'deadtree', 'vase', 'crystal', 'lavarock'], 28] },
    { step: [-38, -4], size: [14, 10], post: [5, 5], fight: [{ golem: 2, bones: 3 }, { champion: 'ember', ember: 3 }], shut: true, props: [['furnace', [-5, -6], [5, -6]], ['chains', [0, -7]], ['swords', [-9, 2], [9, 2]]], litter: [['lavarock', 'swords', 'vase', 'cog'], 18] },
  ],
  boss: { kind: 'colin', step: [-36, 4], size: [13.6, 11.4], ground: stone, props: [['anvil', [-7, -7], [7, -7]], ['brazier', [-9, 6.6], [9, 6.6], [-9, -4], [9, -4]], ['swords', [-11.4, 1], [11.4, 1]], ['cog', [0, -9.8]]], litter: [['lavarock', 'vase'], 8] },
  far: [['chimney', [0.3, 0.42], [0.62, 0.4], [0.95, 0.06], [0.05, 0.1]], ['islet', [0.45, 0.42], [0.8, 0.96], [0.1, 0.95], [0.98, 0.4]]],
};

const above: Journey = {
  id: 'above', chapter: 5, seed: 33, way: { verge: [9, stone], path: [3.6, mosaic] }, ground: stone, verge: ['cloudbush', 'vase', 'cypress', 'goldcolumn', 'orb', 'cloudbush'],
  places: [
    { step: [0, 0], size: [12, 9], post: [4.6, 3], person: ['doorman', [6, -1.6]], scene: ['list', [4, 0], 4], props: [['goldcolumn', [-5, -4], [0, -5.4], [5, -5]]], litter: [['cloudbush', 'vase', 'cypress'], 14] },
    { step: [34, -6], size: [16, 11], ground: grass, fight: [{ cherub: 3, harpy: 2 }, { statue: 1, cherub: 2, pot: 3 }], shut: true, traps: [['bolt', 3.2, [-4, 1], [5, -1]]], litter: [['cloudbush', 'olive', 'vase', 'cypress'], 26] },
    { step: [4, 23], size: [11, 7.4], side: true, way: track, fight: [{ harpy: 2, cherub: 2 }], chest: [[-2, 1], { weapon: 'fork' }], cage: [[5, 1], 'black'], litter: [['cloudbush', 'vase'], 11] },
    { step: [36, -9], size: [12, 7.4], way: planks, ride: true, ground: mosaic, fight: [{ cherub: 4 }, { harpy: 5 }, { cherub: 3, harpy: 2 }, { champion: 'harpy' }], shut: true, props: [['goldcolumn', [-8, -3], [8, -3], [-8, 4], [8, 4]]] },
    { step: [39, 0], size: [20, 14], floor: [13, 9, mosaic], post: [-14, 3], fight: [{ statue: 2, book: 2 }, { cherub: 4, golem: 1 }, { statue: 2, harpy: 3 }], shut: true, traps: [['bolt', 2.8, [-6, 0], [0, 4], [6, 0], [0, -4]]], props: [['goldcolumn', [-10, -7], [-5, -8.6], [5, -8.6], [10, -7], [-10, 7.6], [-5, 9], [5, 9], [10, 7.6]], ['orb', [-8, 0], [8, 0]], ['harp', [0, -9]], ['globe', [14, -3]]], litter: [['cloudbush', 'vase', 'orb', 'vase'], 26] },
    { step: [0, -26], size: [11, 7.4], side: true, way: track, fight: [{ book: 2, cherub: 3 }], chest: [[-3, -1], { relic: 'bell' }], cage: [[4, -1], 'cream'], litter: [['cloudbush', 'vase', 'harp'], 10] },
    { step: [38, 8], size: [18, 13], floor: [13, 9, mosaic], scene: ['icarus5', [-9, 0], 9], fight: [{ book: 4 }, { book: 3, statue: 2 }, { champion: 'book', cherub: 3 }], shut: true, props: [['bookcase', [-9, -6.6], [-4, -8], [4, -8], [9, -6.6], [-6, -1.6], [6, -1.6], [-9, 4.6], [0, 5], [9, 4.6]], ['globe', [0, -3]]], litter: [['vase', 'orb', 'bench'], 14] },
    { step: [25, -15], size: [9, 6.4], side: true, way: track, fight: [{ book: 2 }], treat: [2, 0], litter: [['cloudbush', 'vase'], 8] },
    { step: [6, 45], size: [14, 10], post: [6, -5], fight: [{ harpy: 4, cherub: 3 }, { statue: 3 }], shut: true, traps: [['bolt', 2.2, [-6, -2], [-3, 3], [0, -1], [3, 3], [6, -2]]], cage: [[9, 3], 'brown'], litter: [['cloudbush', 'goldcolumn', 'vase'], 18] },
    { step: [-40, 6], size: [18, 13], ground: grass, fight: [{ satyr: 3, hedge: 2, harpy: 2 }, { golem: 1, book: 3 }, { champion: 'statue', cherub: 3 }], shut: true, treat: [0, -10], props: [['harp', [-8, -6]], ['bench', [8, -6]]], litter: [['cloudbush', 'olive', 'vase', 'cypress', 'orb'], 30] },
    { step: [0, 25], size: [10, 7], side: true, way: track, fight: [{ statue: 1, book: 2 }], treat: [3, 2], litter: [['cloudbush', 'vase', 'orb'], 10] },
    { step: [-38, -2], size: [15, 11], post: [9, 4], fight: [{ cherub: 4, harpy: 2 }, { book: 3, statue: 1 }], shut: true, props: [['harp', [-7, -5], [0, -7], [7, -5]], ['bench', [-4, 5], [4, 5]]], litter: [['cloudbush', 'vase', 'orb', 'cypress'], 24] },
    { step: [-36, 3], size: [16, 11], ground: grass, fight: [{ satyr: 4, harpy: 2 }, { golem: 1, hedge: 3 }], shut: true, traps: [['bolt', 2.4, [-5, 0], [0, 3], [5, -1]]], litter: [['olive', 'cloudbush', 'vase', 'cypress', 'cloudbush'], 28] },
    { step: [-30, 26], size: [13, 10], post: [4, -5], fight: [{ book: 4 }, { cherub: 4, statue: 1 }], shut: true, props: [['goldcolumn', [-7, -4], [7, -4], [-7, 4], [7, 4]], ['orb', [0, -6]]], litter: [['vase', 'orb', 'cloudbush'], 18] },
    { step: [-2, 27], size: [9.4, 6.6], side: true, way: track, fight: [{ harpy: 3 }], cage: [[0, 2.2], 'grey'], treat: [-4.4, -1], litter: [['cloudbush', 'vase'], 8] },
    { step: [30, 28], size: [18, 12], floor: [12, 8, mosaic], fight: [{ book: 4, cherub: 2 }, { statue: 2, golem: 1 }, { champion: 'book', harpy: 3 }], shut: true, props: [['bookcase', [-10, -5.6], [-4, -8], [4, -8], [10, -5.6], [-7, 3], [7, 3]], ['globe', [0, -2]], ['orb', [-3, 7], [3, 7]]], litter: [['vase', 'orb', 'bench'], 16] },
    { step: [40, 4], size: [13, 7.4], way: planks, ride: true, ground: mosaic, fight: [{ harpy: 5 }, { cherub: 5 }, { book: 3, harpy: 2 }], shut: true, props: [['goldcolumn', [-9, -3], [9, -3], [-9, 4], [9, 4]]] },
    { step: [38, -6], size: [15, 11], post: [-9, 4], fight: [{ statue: 2, cherub: 3 }, { champion: 'golem', harpy: 3 }], shut: true, traps: [['bolt', 2.2, [-5, 1], [0, -3], [5, 1], [0, 4]]], props: [['goldcolumn', [-8, -6], [8, -6]], ['lamp', [0, -8]]], litter: [['cloudbush', 'vase', 'goldcolumn'], 20] },
    { step: [36, 6], size: [12, 9], post: [4, 4.4], scene: ['truce', [0, 0], 5], props: [['goldcolumn', [-5, -5], [5, -5]]], litter: [['cloudbush', 'vase'], 12] },
  ],
  boss: { kind: 'bronton', step: [36, 1], size: [14, 12], ground: stone, props: [['bed', [0, -8.6]], ['slipper', [-6.6, -9.4]], ['lamp', [7, -9.4]], ['goldcolumn', [-10, -7.4], [10, -7.4], [-10.6, 7], [10.6, 7]]], litter: [['cloudbush', 'vase'], 9] },
  far: [['moonboat', [0.3, 0.42], [0.9, 0.5]], ['islet', [0.12, 0.5], [0.55, 0.44], [0.75, 0.05], [0.98, 0.95], [0.3, 0.96]], ['whale', [0.06, 0.06], [0.45, 0.97]]],
};

export const ORDER: RealmId[] = ['ruins', 'garden', 'below', 'forge', 'above'];
const JOURNEYS: Record<RealmId, Journey> = { ruins, garden, below, forge, above };
const made = new Map<RealmId, RealmDef>();
export function realmOf(id: RealmId): RealmDef {
  if (!made.has(id)) made.set(id, lay(JOURNEYS[id]));
  return made.get(id)!;
}
