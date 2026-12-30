import { tree, bush, hedge, fence, fenceSide, pond } from './garden.ts';
import { Ink } from './ink.ts';
import { drawCat } from './cat.ts';
import { any, capsule, dice, ellipse, Pixels, poly } from './pixels.ts';
import { GLASS, GRASS, HEDGE, INK, LEAF, METAL, ROOF, WOOD, type Paint } from './palette.ts';
import { television, type Glow } from './buildings.ts';
import { write } from './font.ts';

type Art = Record<string, Pixels>;

function lamppost(working: boolean): Pixels {
  const p = new Ink(34, 70);
  p.oval(17, 65, 8, 3, INK)
    .oval(17, 64, 7, 2.7, '#525273')
    .rect(13, 55, 9, 9, '#262037')
    .rect(14, 55, 2, 8, '#857694')
    .rect(15, 19, 5, 38, '#231d36')
    .rect(16, 19, 1, 38, '#97819a');
  for (const y of [22, 46, 53, 60]) p.rect(13, y, 9, 3, INK).rect(13, y, 8, 1, '#ffb958');
  // Brass ribs, a domed cap and a warm, frosted shade.
  p.shape('#322745', [7, 11], [27, 11], [24, 24], [10, 24]).shape(working ? '#ff9b42' : '#584977', [9, 11], [25, 11], [23, 22], [11, 22]);
  if (working) p.oval(17, 16, 5, 6, '#ffeb86').oval(17, 16, 3, 5, '#ffffea');
  for (const d of [-1, 1]) p.line(17 + d * 4, 11, 17 + d * 3, 22, '#a96441');
  p.oval(17, 10, 9, 6, '#423457')
    .oval(15, 9, 6, 4, '#706082')
    .rect(6, 10, 23, 2, INK)
    .rect(7, 9, 21, 1, '#ecac64')
    .rect(16, 1, 3, 5, '#eb9757')
    .rect(10, 22, 15, 2, INK)
    .rect(11, 22, 13, 1, '#ffbe60');
  // The sensor face is lit and labelled by LampView.
  p.rect(8, 27, 19, 15, '#303349')
    .rect(8, 27, 19, 1, '#ffe6a8')
    .rect(10, 29, 15, 9, '#100f2b')
    .rect(11, 39, 13, 1, '#747ba3')
    .rect(25, 22, 2, 7, '#988db2');
  return p.outline(INK);
}

function prize(seed: number): Pixels {
  const p = new Ink(34, 28);
  p.blit(television(32, 26, 'static', '#ff4b38', '#992749', seed), 1, 1);
  for (let k = 0; k < 4; k++) p.rect(6, 8 + k * 3, 15, 1, '#70c5df');
  p.text(['..w....', '...w...', '.wwwww.', '..www..', '.wwwww.', '...w...', '..w....'], { w: '#fff7c5' }, 10, 9);
  return p.outline(INK);
}

function box(cat: boolean, blink = false): Pixels {
  const p = new Ink(34, 34);
  // Fold the flaps flat when empty. An approaching cat stays visible above
  // the lid, while a hiding cat has both paws hooked around the open rim.
  if (cat) {
    p.shape('#ba6341', [6, 20], [4, 13], [30, 13], [28, 20])
      .rect(5, 13, 24, 2, '#ffd57c')
      .rect(6, 16, 22, 5, INK)
      .shape('#d77b46', [6, 18], [1, 19], [2, 22], [7, 23])
      .shape('#ffb861', [28, 18], [33, 17], [31, 22], [27, 23])
      .line(2, 19, 6, 18, '#ffdda1')
      .line(28, 18, 32, 17, '#ffefaa');
    p.blit(drawCat('down', { phase: 0, swing: 0, bob: 0, tail: 0, stretch: 0, blink, peek: true }), -1, 1);
  } else {
    p.rect(7, 17, 20, 5, '#ffc678').rect(7, 18, 20, 1, '#b76946').rect(18, 17, 4, 4, '#ffe7a3').rect(6, 19, 22, 2, '#f6aa56');
  }
  p.rect(6, 20, 22, 12, '#9f493d')
    .rect(7, 20, 19, 11, '#ed8a40')
    .rect(6, 20, 22, 1, '#ffcf79')
    .rect(18, 20, 4, 11, '#ffd27a')
    .rect(18, 20, 1, 10, '#fff0b5')
    .rect(8, 22, 9, 8, '#fff1c2')
    .text(['..r.r..', 'r.r.r.r', 'r.....r', '..rrr..', '.rrrrr.', '.rrrrr.'], { r: '#963345' }, 9, 23)
    .rect(23, 28, 3, 1, '#ac5039')
    .rect(24, 26, 2, 1, '#ac5039');
  if (cat)
    for (const x of [9, 21])
      p.rect(x - 1, 20, 6, 3, INK)
        .rect(x, 19, 4, 3, '#fffae3')
        .rect(x, 21, 4, 1, '#ffc480');
  return p.outline(INK);
}

function pot(broken: boolean): Pixels {
  const p = new Pixels(20, 24);
  if (broken) {
    p.paint(ellipse(10, 21, 8, 2), '#66453a')
      .paint(poly([2, 21], [6, 16], [8, 22]), '#c9674b')
      .paint(poly([11, 22], [16, 17], [18, 22]), '#a84f3f');
    p.line(5, 19, 12, 16, HEDGE.light)
      .paint(ellipse(13, 15, 2.2, 1.8), '#f0757d')
      .set(13, 15, '#f2c14e');
    return p.outline(INK);
  }
  p.paint(poly([5, 13], [15, 13], [13.4, 22], [6.6, 22]), '#c9674b')
    .rect(4, 12, 12, 3, '#dd8260')
    .rect(4, 14, 12, 1, '#a84f3f')
    .rect(12, 15, 2, 7, '#a84f3f');
  p.line(10, 12, 10, 6, HEDGE.main).line(10, 10, 6, 7, HEDGE.main).line(10, 10, 14, 7, HEDGE.main);
  for (const [x, y] of [
    [10, 4],
    [6, 6.4],
    [14, 6],
  ] as const)
    p.paint(ellipse(x, y, 2.4, 2.2), '#f0757d').set(x, y, '#f2c14e');
  return p.outline(INK);
}

function bottles(broken: boolean): Pixels {
  const p = new Pixels(20, 24);
  if (broken) {
    p.paint(ellipse(10, 20, 8.5, 2.4), '#f4f7ff');
    for (const [x, y] of [
      [3, 18],
      [8, 16],
      [14, 18],
      [17, 20],
    ] as const)
      p.paint(poly([x, y], [x + 3, y - 3], [x + 3, y + 1]), '#b9d3e8');
    return p.outline(INK);
  }
  for (const x of [3, 8, 13])
    p.rect(x, 9, 4, 12, '#f4f7ff')
      .rect(x + 3, 9, 1, 12, '#b9c7dc')
      .rect(x + 1, 6, 2, 3, '#f4f7ff')
      .rect(x + 1, 5, 2, 1, '#e8b04e');
  p.rect(1, 15, 18, 7, '#5a88b0').rect(1, 15, 18, 1, '#86b3d4').rect(1, 18, 18, 1, '#3d6489');
  return p.outline(INK);
}

function gnome(broken: boolean): Pixels {
  const p = new Ink(24, 31);
  if (broken) {
    p.paint(poly([1, 22], [9, 17], [10, 22]), '#c5473f')
      .paint(ellipse(13, 20, 3.4, 2.6), '#f1c3a0')
      .paint(poly([14, 22], [18, 16], [19, 22]), '#4380a3')
      .set(12, 20, INK)
      .set(15, 20, INK);
    return p.outline(INK);
  }
  p.oval(8, 28, 4, 1.8, INK)
    .oval(16, 28, 4, 1.8, INK)
    .oval(12, 21, 8, 6, '#2674b8')
    .rect(5, 22, 14, 3, '#552445')
    .rect(10, 22, 4, 3, '#ffdc6e')
    .oval(12, 17, 7, 5, '#fff2d2')
    .oval(12, 14, 7, 4, '#ffbc7b')
    .rect(8, 13, 2, 3, INK)
    .rect(15, 13, 2, 3, INK)
    .oval(12, 16, 3, 2, '#fc7758')
    .shape('#ec303c', [5, 11], [10, 3], [16, 1], [16, 6], [20, 12])
    .line(7, 9, 11, 4, '#ffa377')
    .rect(4, 10, 16, 3, '#9d2141')
    .rect(4, 10, 16, 1, '#ff8041')
    .rect(9, 19, 6, 2, '#fffef2');
  return p.outline(INK);
}

/** A telescoping pair of rabbit ears with a brass mounting plate. */
function aerial(): Pixels {
  const p = new Ink(30, 22);
  for (const d of [-1, 1]) {
    const x = 15 + 11 * d;
    p.line(15, 17, x, 3, '#ff9932')
      .line(14, 17, x - 1, 3, '#fff2a4')
      .line(13, 17, x - 2, 3, '#ffbd34')
      .oval(x - 1, 3, 2.6, 2.6, '#ff9437')
      .oval(x - 1, 2, 1.9, 1.9, '#ffe461')
      .set(x - 2, 2, '#fffff6');
  }
  p.oval(14, 18, 6, 4, '#ad4335').oval(14, 17, 5, 3.5, '#ffb62b').rect(8, 18, 13, 2, '#ffe977').rect(12, 14, 3, 2, '#fffbd0');
  return p.outline(INK);
}

function greenhouse(): Pixels {
  const p = new Ink(70, 61),
    r = dice(41);
  const metal = '#4e677f',
    edge = '#abf0d3',
    base = '#264157';
  p.shape(base, [2, 25], [35, 2], [68, 25], [68, 58], [2, 58])
    .shape('#67acae', [5, 24], [35, 5], [65, 24])
    .rect(4, 26, 62, 28, '#346977')
    .rect(4, 26, 62, 11, '#488891')
    .rect(4, 48, 62, 8, '#123841');
  for (const x of [11, 23, 35, 47, 59]) {
    const y = 32 + Math.floor(r() * 7);
    p.rect(x - 4, 46, 9, 8, '#ba4c42')
      .rect(x - 5, 45, 11, 2, '#f39062')
      .rect(x, y, 1, 14, '#88da86');
    for (let i = 0; i < 12; i++) {
      const dx = x + Math.floor(r() * 10) - 5,
        dy = y + Math.floor(r() * 10) - 3;
      p.oval(dx, dy, 2.5, 1.8, r() > 0.5 ? '#24805d' : '#376155').line(dx, dy - 1, dx + 2, dy - 2, '#93e88b');
    }
    p.oval(x - 3, y, 2, 2, '#fa5646')
      .set(x - 4, y - 1, '#ffd876')
      .oval(x + 2, y + 4, 2, 2, '#d84533')
      .set(x + 1, y + 3, '#ff9d66');
  }
  for (const x of [3, 16, 29, 40, 53, 66]) {
    const y = 4 + Math.round(Math.abs(x - 35) * 0.67);
    p.rect(x - 1, y, 3, 57 - y, metal).rect(x - 1, y, 1, 56 - y, edge);
  }
  p.line(2, 24, 35, 2, edge)
    .line(35, 2, 67, 24, edge)
    .line(3, 24, 35, 3, metal)
    .line(35, 3, 66, 24, metal)
    .rect(2, 23, 66, 4, base)
    .rect(3, 23, 64, 2, edge)
    .rect(3, 40, 64, 1, '#78beb2')
    .rect(1, 55, 68, 3, metal)
    .rect(1, 55, 68, 1, edge);
  for (const x of [5, 18, 42, 55]) p.line(x, 37, x + 6, 28, '#90d8cb').line(x + 2, 37, x + 8, 28, '#64b7b7');
  p.oval(35, 16, 6, 6, base).oval(35, 16, 5, 5, '#f69042').oval(35, 16, 4, 4, '#ffdc75').rect(35, 11, 1, 11, metal).rect(30, 16, 11, 1, metal);
  for (let i = 0; i < 33; i++) {
    const x = (i % 2 ? 6 : 63) + Math.floor(r() * 10) - 5,
      y = 22 + Math.floor(r() * 14);
    p.oval(x, y, 2, 2, '#244458').line(x - 1, y, x + 1, y - 2, '#56ca80');
    if (i % 5 === 0) p.rect(x, y + 1, 2, 2, '#fc93a8');
  }
  return p.outline(INK);
}

/** Two tiles by two of dead televisions. One of them isn't as dead as the others. */
function tower(seed: number, on: boolean): Pixels {
  const p = new Pixels(36, 58);
  p.blit(television(32, 24, 'off', '#a56f4a', '#6b432f', seed), 2, 32);
  p.blit(television(25, 19, on ? 'static' : 'off', '#7f89a8', '#5a6384', seed + 1), seed % 2 === 0 ? 3 : 8, 14);
  p.blit(television(18, 13, 'off', '#c98d5b', '#8a5a3e', seed + 2), 9, 2);
  return p.outline(INK);
}

function junk(): Pixels {
  const p = new Pixels(36, 28);
  p.blit(television(21, 17, 'off', '#7f89a8', '#5a6384', 8), 1, 9).blit(television(17, 13, 'off', '#a56f4a', '#6b432f', 4), 18, 13);
  p.line(24, 12, 30, 3, METAL.light).line(24, 12, 19, 4, METAL.light);
  return p.outline(INK);
}

function compost(): Pixels {
  const p = new Pixels(36, 28);
  for (let i = 0; i < 4; i++)
    p.rect(2, 8 + i * 5, 32, 4, WOOD.main)
      .rect(2, 8 + i * 5, 32, 1, WOOD.light)
      .rect(2, 12 + i * 5, 32, 1, WOOD.deep);
  p.paint(ellipse(18, 8, 14, 5), '#66453a')
    .paint(ellipse(13, 5, 4, 2), GRASS.dark)
    .paint(ellipse(23, 6, 4, 2), LEAF.b)
    .set(18, 4, '#f2c14e');
  return p.outline(INK);
}

/** Rooftops along the bottom of the screen. They frame the street and hide the edge of the world. */
function roofline(tiles: number, c: Paint, seed: number): { art: Pixels; glows: Glow[] } {
  const w = tiles * 16;
  const p = new Ink(w, 78),
    roll = dice(seed);
  const glows: Glow[] = [];
  const atNight = '#161431',
    slate = '#2e2e56',
    blue = '#454575';
  // A low, dark silhouette frames the playable space. Cool glazed shingles catch the sky.
  p.rect(0, 13, w, 65, atNight);
  for (let y = 15; y < 78; y += 6) {
    for (let x = y % 4 ? -5 : 0; x < w; x += 11) {
      p.rect(x, y, 10, 5, slate)
        .rect(x, y, 10, 1, blue)
        .rect(x + 1, y + 5, 8, 1, '#202046')
        .rect(x + 9, y + 1, 1, 4, '#252449');
      if (roll() > 0.6) p.rect(x + 1, y + 1, 4, 1, blue);
      if (roll() > 0.86) p.rect(x + 2, y, 4, 1, c.main);
    }
  }
  p.rect(0, 10, w, 5, atNight).rect(0, 11, w, 2, blue).rect(0, 11, w, 1, '#7c70ac');
  for (let x = 0; x < w; x += 14) p.rect(x, 10, 2, 4, atNight).rect(x, 10, 1, 2, '#a082bd');
  for (const sx of [Math.floor(w * 0.17), Math.floor(w * 0.67)]) {
    const lit = roll() > 0.4;
    p.rect(sx - 3, 25, 30, 26, atNight).rect(sx - 1, 25, 23, 20, c.deep);
    p.rect(sx, 25, 20, 17, atNight);
    for (let i = 0; i < 2; i++) {
      const x = sx + 2 + i * 9;
      p.rect(x, 27, 7, 13, lit ? '#ff8a4c' : GLASS.off)
        .rect(x, 27, 7, 4, lit ? '#ffdf81' : GLASS.offLight)
        .rect(x, 31, 7, 1, atNight)
        .rect(x, 38, 7, 2, lit ? '#ae3851' : atNight);
      if (lit) glows.push([x, 27, 7, 13]);
    }
    p.shape(atNight, [sx - 7, 26], [sx + 10, 14], [sx + 27, 26])
      .line(sx - 7, 25, sx + 10, 14, c.light)
      .line(sx + 10, 14, sx + 27, 25, c.main)
      .rect(sx - 2, 42, 24, 2, c.light);
  }
  const cx = Math.floor(w * 0.46);
  p.rect(cx, 1, 17, 24, atNight)
    .rect(cx + 1, 3, 14, 20, '#73405f')
    .rect(cx + 11, 3, 4, 20, '#412548');
  for (let y = 6; y <= 22; y += 4) p.rect(cx + 1, y, 14, 1, '#402143').rect(cx + (y % 8 ? 4 : 8), y, 1, 4, '#402143');
  p.rect(cx - 2, 1, 21, 5, atNight)
    .rect(cx - 1, 1, 19, 2, '#aa6474')
    .rect(cx + 2, 1, 12, 1, INK);
  p.rect(cx - 2, 23, 21, 3, atNight).rect(cx, 23, 17, 1, c.light);
  const wire = (x0: number, x1: number, sag: number) => {
    p.curve('#110e24', 0.7, [x0, 7], [x0 + 28, 7 + sag], [x1 - 25, 10 + sag], [x1, 7]);
  };
  wire(-28, cx + 1, 23);
  wire(cx + 14, w + 28, 21);
  for (let i = 0; i < 36; i++) {
    const x = Math.floor(roll() * w),
      y = Math.floor(roll() * 20) + 9;
    if (x % 50 > 18) continue;
    p.oval(x, y, 3, 2.2, atNight)
      .line(x - 4, y - 3, x, y, slate)
      .rect(x - 2, y - 3, 2, 1, blue);
  }
  return { art: p, glows };
}

export function rooflines(): Record<string, { art: Pixels; glows: Glow[] }> {
  const plan = [
    ['red', 9],
    ['slate', 11],
    ['teal', 8],
    ['plum', 10],
    ['moss', 9],
  ] as const;
  return Object.fromEntries(plan.map(([color, tiles], i) => [`roofline_${i}`, roofline(tiles, ROOF[color], i * 13 + 4)]));
}

function small(): Art {
  const bin = new Pixels(18, 26);
  bin.rect(3, 7, 12, 17, METAL.main).rect(3, 7, 3, 17, METAL.light).rect(12, 7, 3, 17, METAL.dark);
  for (const y of [11, 15, 19]) bin.rect(3, y, 12, 1, METAL.dark);
  bin
    .paint(ellipse(9, 6, 7.4, 2.8), METAL.light)
    .paint(ellipse(9, 6.6, 6.4, 2), METAL.main)
    .rect(7, 2, 4, 2, METAL.dark);
  const post = new Pixels(18, 34);
  post
    .rect(3, 6, 12, 26, '#c5473f')
    .rect(3, 6, 2, 26, '#e36a55')
    .rect(13, 6, 2, 26, '#8f2f3a')
    .paint(ellipse(9, 6, 7, 3.6), '#e36a55')
    .rect(5, 13, 8, 2, INK)
    .rect(5, 17, 8, 5, '#f1e6d2')
    .rect(6, 19, 5, 1, METAL.dark)
    .rect(2, 30, 14, 3, '#8f2f3a');
  const cone = new Pixels(16, 18);
  cone
    .paint(poly([8, 1], [12, 14], [4, 14]), '#f08a3c')
    .rect(1, 14, 14, 3, '#c5622d')
    .rect(5, 8, 6, 3, '#f4f7ff');
  const bench = new Pixels(40, 24);
  for (const y of [4, 8]) bench.rect(2, y, 36, 3, WOOD.main).rect(2, y, 36, 1, WOOD.light);
  bench
    .rect(2, 13, 36, 4, WOOD.light)
    .rect(2, 16, 36, 1, WOOD.deep)
    .rect(5, 17, 2, 6, METAL.deep)
    .rect(33, 17, 2, 6, METAL.deep)
    .rect(5, 4, 1, 12, METAL.deep)
    .rect(34, 4, 1, 12, METAL.deep);
  // A low enamel sign on a brick plinth. At the rear collision edge
  // Tuna's eyes stay above the top of the sign.
  const board = new Ink(46, 20);
  const pine = '#1b424d',
    edge = '#7fb9a0',
    ivory = '#ffefb5';
  board
    .rect(2, 1, 42, 14, pine)
    .rect(1, 2, 44, 12, pine)
    .rect(2, 2, 42, 1, edge)
    .rect(2, 12, 42, 1, edge)
    .rect(2, 3, 1, 9, edge)
    .rect(43, 3, 1, 9, edge);
  write(board, 'VOLTA', 5, 4, ivory);
  board.text(['.y...', '.yy..', 'yyyy.', 'yyyyy', 'yyyy.', '.yy..', '.y...'], { y: '#ffbc46' }, 36, 4);
  board.rect(3, 15, 40, 4, '#693648').rect(2, 15, 42, 1, '#ed9a6c').rect(4, 16, 38, 2, '#a24e48');
  for (const x of [10, 22, 34]) board.rect(x, 16, 1, 2, '#6e3947');
  return {
    bin: bin.outline(INK),
    postbox: post.outline(INK),
    cone: cone.outline(INK),
    bench: bench.outline(INK),
    bush: bush(),
    noticeboard: board.outline(INK),
  };
}

function onAirSign(on: boolean): Pixels {
  const p = new Pixels(47, 16);
  p.rect(0, 0, 47, 15, INK).rect(1, 1, 45, 13, on ? '#ff4a45' : '#4a2338');
  if (on) p.rect(1, 1, 45, 2, '#ff8f7d');
  write(p, 'ON AIR', 6, 4, on ? '#fff6e0' : '#8c5566');
  return p;
}

/** Thought bubbles. Each one says how Gravy knows, because "he's angry" isn't enough to learn from. */
function bubbles(): Art {
  const make = (rim: string, draw: (p: Pixels) => void): Pixels => {
    const p = new Pixels(23, 22);
    p.paint(any(ellipse(11.5, 9, 10.5, 8.5), poly([8, 15], [14, 15], [11.5, 21])), rim).paint(
      any(ellipse(11.5, 9, 9.3, 7.3), poly([9.4, 14], [13, 14], [11.5, 19])),
      '#fffaf0',
    );
    draw(p);
    return p;
  };
  const eye = (p: Pixels): void => {
    p.paint(poly([4.5, 9], [11.5, 4.6], [18.5, 9], [11.5, 13.4]), INK)
      .paint(poly([6.4, 9], [11.5, 6], [16.6, 9], [11.5, 12]), '#ffffff')
      .paint(ellipse(11.5, 9, 2.4, 2.4), '#c5473f')
      .set(11, 8, INK);
  };
  const ear = (p: Pixels): void => {
    p.paint(ellipse(10, 7.6, 4, 4.6), DARK)
      .paint(ellipse(10, 8, 2.4, 3), '#fffaf0')
      .paint(capsule(11, 11, 9, 14, 1.4), DARK)
      .paint(ellipse(10, 8.4, 1.2, 1.6), DARK);
    p.rect(16, 6, 1, 5, DARK).rect(18, 4, 1, 9, DARK);
  };
  const DARK = '#4a3040';
  return {
    bubble_eye: make('#f4524d', eye),
    bubble_ear: make('#f2a94c', ear),
    bubble_mail: make('#f2a94c', (p) => {
      p.rect(5, 5, 13, 9, DARK).rect(6, 6, 11, 7, '#ffe9a8').line(6, 6, 11, 10, DARK).line(16, 6, 11, 10, DARK);
    }),
    bubble_nose: make('#7f89a8', (p) => {
      p.paint(ellipse(11.5, 8, 4.6, 3.2), DARK)
        .paint(ellipse(10, 7, 1.4, 0.9), '#8c6f80')
        .set(10, 10, '#fffaf0')
        .set(13, 10, '#fffaf0');
      p.line(6, 13, 8, 12, DARK).line(17, 13, 15, 12, DARK);
    }),
    bubble_what: make('#f2a94c', (p) => {
      p.rect(9, 4, 5, 2, DARK).rect(13, 5, 2, 4, DARK).rect(11, 8, 3, 2, DARK).rect(11, 9, 2, 2, DARK).rect(11, 12, 2, 2, DARK);
    }),
    bubble_sigh: make('#7f89a8', (p) => {
      for (const x of [6, 11, 16]) p.rect(x, 8, 2, 2, DARK);
    }),
  };
}

/** Soft light, in hard steps. A light is drawn as white; the game tints it. */
function glow(radius: number, levels: number, strength: number, squash = 1): Pixels {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const p = new Pixels(radius * 2, Math.round(radius * 2 * squash));
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      const d = Math.hypot(x + 0.5 - radius, (y + 0.5) / squash - radius) / radius;
      if (d >= 1) continue;
      const bright = (1 - d * d) ** 1.35 * levels + (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 - 0.5;
      const step = Math.max(0, Math.min(levels, Math.round(bright)));
      if (step > 0)
        p.set(
          x,
          y,
          `#ffffff${Math.round((step / levels) * strength * 255)
            .toString(16)
            .padStart(2, '0')}`,
        );
    }
  }
  return p;
}

function effects(): Art {
  const puff = (r: number): Pixels => new Pixels(12, 12).paint(ellipse(6, 6, r, r), '#ffffff');
  const leaf = new Pixels(4, 3).set(0, 1, LEAF.c).set(1, 0, LEAF.a).set(1, 1, LEAF.a).set(2, 1, LEAF.b).set(3, 2, LEAF.d);
  const note = new Pixels(9, 11);
  note
    .rect(3, 1, 1, 7, '#ffffff')
    .rect(3, 1, 5, 2, '#ffffff')
    .rect(7, 1, 1, 6, '#ffffff')
    .paint(ellipse(2.4, 8.4, 2, 1.6), '#ffffff')
    .paint(ellipse(6.4, 7.4, 2, 1.6), '#ffffff');
  const envelope = new Pixels(11, 9);
  envelope.rect(1, 1, 9, 7, '#ffe9a8').line(1, 1, 5, 4, '#a5733a').line(9, 1, 5, 4, '#a5733a').outline(INK);
  const paw = new Pixels(11, 11);
  paw.paint(
    any(
      ellipse(5.5, 7.4, 3, 2.5),
      ellipse(1.8, 4.6, 1.2, 1.6),
      ellipse(4.2, 2.4, 1.2, 1.7),
      ellipse(7, 2.4, 1.2, 1.7),
      ellipse(9.4, 4.6, 1.2, 1.6),
    ),
    '#ffffff',
  );
  const shadow = new Pixels(24, 10).paint(ellipse(12, 5, 11, 4.4), '#09092290');
  const arrow = new Pixels(13, 13)
    .text(['gg...gg..', 'ygg..ygg.', '.ygg..ygg', '..ygg..yg', '.ygg..ygg', 'ygg..ygg.', 'gg...gg..'], { g: '#ffdd7b', y: '#fa934f' }, 2, 3)
    .outline(INK);
  return {
    dot: new Pixels(1, 1).rect(0, 0, 1, 1, '#ffffff'),
    puff_0: puff(5),
    puff_1: puff(3.6),
    puff_2: puff(2.2),
    leaf,
    note,
    envelope,
    paw,
    shadow,
    arrow,
    halo: glow(47, 42, 1),
    glow_lamp: glow(78, 15, 1),
    glow_window: glow(44, 18, 0.85, 0.7),
    glow_small: glow(15, 4, 0.9),
    glow_cat: glow(24, 10, 0.55),
    glow_tiny: glow(7, 3, 1),
  };
}

export function propSprites(): Art {
  const out: Art = {
    lamp_on: lamppost(true),
    lamp_off: lamppost(false),
    box: box(false),
    box_cat_0: box(true),
    box_cat_1: box(true, true),
    aerial: aerial(),
    greenhouse: greenhouse(),
    junk: junk(),
    pond: pond(),
    compost: compost(),
    tower_0: tower(2, true),
    tower_1: tower(5, false),
    tower_2: tower(8, false),
    loot_tv_0: prize(21),
    loot_tv_1: prize(22),
    tree_big: tree(80, 92, 3),
    tree_small: tree(68, 77, 7, true),
    tree_a: tree(58, 68, 15),
    tree_b: tree(50, 60, 29),
    tree_c: tree(64, 74, 47),
    onair_off: onAirSign(false),
    onair_on: onAirSign(true),
    ...small(),
    ...bubbles(),
    ...effects(),
  };
  for (const [name, make] of [
    ['pot', pot],
    ['bottles', bottles],
    ['gnome', gnome],
  ] as const) {
    const up = make(false);
    out[`${name}_up`] = up;
    out[`${name}_left`] = up.lean(-4);
    out[`${name}_right`] = up.lean(4);
    out[`${name}_down`] = make(true);
  }
  for (let i = 0; i < 4; i++) {
    out[`fence_${i}`] = fence(dice(i * 31 + 5), i === 0);
    out[`hedge_${i}`] = hedge(dice(i * 57 + 3));
  }
  out['fence_side_0'] = fenceSide(dice(2));
  out['fence_side_1'] = fenceSide(dice(9));
  return out;
}
