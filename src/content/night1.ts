import type { LevelDef } from '../sim/types.ts';

const SOUTH = Math.PI / 2;
const WEST = Math.PI;

/**
 * Lantern Street. The legend is in sim/grid.ts.
 *
 * Left:   a car park with a boat in it. That's the station.
 * Top:    the shops, with alleys between them.
 * Bottom: three gardens you can cross by pouncing the fences, then the TV repair yard.
 *
 * Gravy guards the yard, then walks his round through the third garden and looks into the second.
 * The first garden is out of his way, so new players can try things there.
 */
export const NIGHT_1: LevelDef = {
  night: 1,
  street: 'Lantern Street',
  job: { part: 'aerial', from: 'Volta & Sons' },
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    '###########..###################..#########..##########..###############',
    '###########..###################..#########..##########..###############',
    '###########..###################..#########..##########..###############',
    'T...................................................................TTTT',
    'T...................................................................TTTT',
    'T:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::TTTT',
    'T:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::TTTT',
    'T:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::TTTT',
    'T:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::TTTT',
    'T...................................................................TTTT',
    'T____________HHHHH"HHHHHFFFFFFFF"FFFFFHHHH"HHHHHHHfffffff,,fffffffffTTTT',
    'T____________H""""""""""F""""%%%%""""F"",,,,,,,,""f,XX,,,==,,XXXXXXXTTTT',
    'TBBBBBBBB____H""""""""""F""%%%%%%%%""F~~~~,,~~~~""f,XX,,,==,,XXXXXXXTTTT',
    'TBBBBBBBB____H"""ww"""""F"%%%%%%%%%%"F~~~~,,~~~~""f,XX,,,==,,XXXXXXXTTTT',
    'TBBBBBBBB____H"""ww"""""F"%%%%TT%%%%"F,,,,,,,,,,,,f,,,,,,=====,,,,,,TTTT',
    'TBBBBBBBB____H""""""""""F""%%%TT%%%""F~~~TTTT~~~""f,,,oo,,,,,=====,,TTTT',
    'TBBBBBBBB____H""""""""T"Fvv"%%%%%%"""F"""TTTT"""""f,,,,,,,,,,,====,,TTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ],
  start: { x: 10.4, y: 19.6 },
  home: { x: 9, y: 17, w: 3, h: 4.4 },
  loot: { x: 64.5, y: 20.5 },
  lamps: [
    { id: 'L1', at: { x: 16.5, y: 9.3 } },
    { id: 'L2', at: { x: 29.5, y: 14.4 } },
    { id: 'L3', at: { x: 42.5, y: 9.3 } },
    { id: 'L4', at: { x: 55.5, y: 14.4 } },
  ],
  dogs: [
    {
      id: 'gravy',
      name: 'Gravy',
      route: [
        { at: { x: 60.4, y: 18 }, wait: 4.5, look: 0.6 },
        { at: { x: 58, y: 12.6 }, wait: 0.8, look: WEST },
        { at: { x: 42.5, y: 13.4 } },
        { at: { x: 43, y: 18.4 }, wait: 2.2, look: WEST },
        { at: { x: 42.5, y: 13.4 } },
        { at: { x: 32.5, y: 14 }, wait: 2.2, look: SOUTH },
        { at: { x: 45, y: 11.4 } },
        { at: { x: 58, y: 12.6 } },
      ],
    },
  ],
  boxes: [
    { id: 'box-leaves', at: { x: 35.4, y: 20.8 } },
    { id: 'box-alley', at: { x: 44, y: 7.4 } },
    { id: 'box-yard', at: { x: 52.6, y: 20.9 } },
  ],
  props: [
    { id: 'gnome', kind: 'gnome', at: { x: 22.4, y: 17.2 } },
    { id: 'pot-house', kind: 'pot', at: { x: 19.5, y: 8.2 } },
    { id: 'bottles', kind: 'bottles', at: { x: 37.5, y: 8.2 } },
    { id: 'pot-garden', kind: 'pot', at: { x: 48.4, y: 16.5 } },
  ],
  furniture: [
    { kind: 'noticeboard', at: { x: 8.25, y: 14.25 } },
    { kind: 'cone', at: { x: 9.5, y: 21.6 } },
    { kind: 'bench', at: { x: 23, y: 14.5 } },
    { kind: 'postbox', at: { x: 34.3, y: 8.6 } },
    { kind: 'bin', at: { x: 11.5, y: 6 } },
    { kind: 'bin', at: { x: 32.6, y: 6.4 } },
    { kind: 'bin', at: { x: 55.5, y: 6 } },
    { kind: 'bench', at: { x: 50, y: 8.6 } },
  ],
  secondsToAir: 150,
};
