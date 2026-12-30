import type Phaser from 'phaser';
import { ATLAS, DEPTH } from './art.ts';
import type { Lighting } from './lighting.ts';

/** Reflected light and hanging lanterns are scenery, separate from the four listening posts. */
export class StreetLights {
  private readonly lanterns: { x: number; y: number; halo: Phaser.GameObjects.Image }[] = [];
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(scene: Phaser.Scene) {
    scene.add
      .image(0, 0, 'street')
      .setOrigin(0)
      .setDepth(DEPTH.flat - 0.5);
    const bulb = (x: number, y: number, tint: number, alpha: number, w: number, h = w) =>
      scene.add.image(x, y, ATLAS, 'halo').setTint(tint).setAlpha(alpha).setScale(w, h).setDepth(DEPTH.glow).setBlendMode('ADD');

    // Theatre signs and the radio boat cast different colours across the wet paving.
    for (const [x, y, tint, width] of [
      [75, 115, 0xff8138, 1],
      [273, 117, 0xff7061, 0.84],
      [405, 115, 0x35e5ec, 1.4],
      [610, 116, 0xff5960, 1],
      [812, 116, 0xff663a, 1.46],
      [985, 115, 0x779cff, 1.8],
      [775, 307, 0xfa476b, 1.1],
      [352, 311, 0xff4b8a, 1],
      [288, 300, 0x35dbfb, 0.5],
      [74, 320, 0xff3656, 1.25],
      [132, 228, 0xff7133, 0.36],
      [341, 289, 0xff3172, 0.8],
      [675, 307, 0x12e597, 0.75],
      [85, 281, 0xff8c38, 0.86],
      [59, 247, 0x906bff, 0.7],
    ] as const)
      bulb(x, y, tint, 0.14, width, 0.79);
    for (const [x, tint] of [
      [44, 0xffa449],
      [114, 0xff7060],
      [260, 0xffae68],
      [405, 0x24e8e2],
      [470, 0xffa349],
      [674, 0xffb751],
      [810, 0xff9179],
      [888, 0xffa555],
      [1004, 0x9c98ff],
    ] as const) {
      const wide = x === 405 || x === 810 || x === 1004;
      scene.add
        .image(x, 187, ATLAS, 'reflection')
        .setDepth(DEPTH.glow)
        .setTint(tint)
        .setScale(wide ? 1.6 : 0.82, 0.87)
        .setAlpha(0.26)
        .setBlendMode('ADD');
      bulb(x, 180, tint, 0.15, wide ? 1.35 : 0.55, 1.05);
    }

    // Small warm caps on the ends of the fences mark the four paths through.
    const posts = scene.add.graphics().setDepth(DEPTH.standing(256.01));
    for (const [left, right] of [
      [282, 310],
      [506, 534],
      [666, 694],
      [906, 950],
    ] as const) {
      for (const x of [left, right]) {
        posts
          .fillStyle(0x19162f)
          .fillRect(x - 3, 226, 7, 29)
          .fillRect(x - 4, 224, 9, 10)
          .fillStyle(0x71414b)
          .fillRect(x - 2, 234, 5, 20)
          .fillStyle(0xc57753)
          .fillRect(x - 2, 234, 1, 19)
          .fillStyle(0xba6042)
          .fillRect(x - 3, 225, 7, 8)
          .fillStyle(0xffcb62)
          .fillRect(x - 2, 226, 5, 6)
          .fillStyle(0xfff7b9)
          .fillRect(x - 1, 226, 3, 5)
          .fillStyle(0x21162c)
          .fillRect(x - 5, 223, 11, 2)
          .fillRect(x - 3, 221, 7, 2)
          .fillStyle(0xc97a60)
          .fillRect(x - 3, 222, 6, 1);
        bulb(x, 229, 0xff9634, 0.34, 0.29);
      }
    }
    for (const [left, right, high, count] of [
      [12, 165, 85, 5],
      [215, 344, 85, 4],
      [360, 503, 83, 4],
      [548, 684, 85, 4],
      [727, 872, 85, 4],
      [922, 1090, 82, 5],
    ] as const) {
      const height = (t: number) => Math.round(high + Math.sin(Math.PI * t) * 12);
      const depth = DEPTH.standing(126);
      const line = scene.add.graphics().setDepth(depth).fillStyle(0x181030, 1);
      for (let x = left; x < right;) {
        const y = height((x - left) / (right - left));
        const start = x++;
        while (x < right && height((x - left) / (right - left)) === y) x++;
        line.fillRect(start, y, x - start, 1);
      }
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const x = Math.round(left + (right - left) * t),
          y = height(t) + 8;
        if (i === 0 || i === count - 1) {
          scene.add.image(x, y, ATLAS, 'lantern').setDepth(depth).setScale(1);
          this.lanterns.push({ x, y, halo: bulb(x, y, 0xff541b, 0.44, 0.48) });
        } else {
          line.fillStyle(0xffb448).fillRect(x, y - 7, 2, 3);
          bulb(x, y - 5, 0xff9749, 0.44, 0.21);
        }
      }
    }
  }

  draw(time: number, light: Lighting, pen: Phaser.GameObjects.Graphics): void {
    const t = this.calm ? 0 : time;
    for (const { x, y, halo } of this.lanterns) {
      halo.setAlpha(0.25 + Math.sin(t * 3 + x) * 0.06);
      light.glow('glow_small', x, y, 0xff894f, 0.65, 1.6);
      light.pane(x - 5, y - 7, 10, 14);
    }
    // Warm greenhouse porthole and intermittent ripples beside the water lily.
    light.pane(684, 303, 9, 9);
    light.glow('glow_tiny', 688, 307, 0xffb249, 0.68, 2.2);
    for (let i = 0; i < 2; i++) {
      const s = (t * 0.48 + i * 0.5) % 1;
      if (s > 0.58) continue;
      const rx = Math.floor(2 + 10 * s);
      const x = 280 + i * 13,
        y = 303 - i * 9;
      pen
        .fillStyle(0xb9ffef, 0.7 - s)
        .fillRect(x - rx, y, 2, 1)
        .fillRect(x + rx, y, 2, 1)
        .fillRect(x - Math.floor(rx * 0.55), y + Math.round(rx * 0.5), rx, 1);
    }
    // Flecks of blossom drift across the gardens. Gold points flicker close to the ground.
    for (let i = 0; i < 42; i++) {
      const phase = i * 6.78;
      const x = Math.floor(201 + ((i * 53) % 585) + 11 * Math.cos(phase + t * 0.6));
      const y = 245 + Math.floor(((i * 23 + (i % 3 ? 0 : t * 11)) % 103) + 5 * Math.sin(phase + t * 1.4));
      const alpha = 0.45 + 0.35 * Math.sin(phase + t * 2.1);
      if (i % 3) pen.fillStyle(0xffdb64, alpha).fillRect(x, y, 1, 1);
      else
        pen
          .fillStyle(0xff81aa, alpha)
          .fillRect(x, y, 2, 1)
          .fillRect(x + 1, y + 1, 1, 1);
    }
  }
}
