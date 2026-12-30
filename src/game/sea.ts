import Phaser from 'phaser';
import { CLIFF } from '../shared/spriteSize.ts';
import { Ground } from '../sim/terrain.ts';
import type { RealmDef, RealmId } from '../sim/types.ts';
import { DEPTH, PX } from './art.ts';
import { DITHER, NOISE } from './glsl.ts';

/** Detail of the shore map: points per tile. */
const FINE = 4;
/** How far out from the land the map can see, in tiles. */
const REACH = 5;

/**
 * What's at the bottom of the drop in each realm. `p` is a spot in world pixels, `d` is how far it is from the land
 * (0 at the shore, 1 far out) and `t` is the time.
 */
const DEEPS: Record<RealmId, string> = {
  ruins: `
    float n = fbm(p / 75.0 + vec2(t * 0.03, -t * 0.02));
    float near = exp(-d * 4.0);
    vec3 c = mix(vec3(0.05, 0.27, 0.42), vec3(0.09, 0.45, 0.56), n);
    c = mix(c, vec3(0.32, 0.78, 0.74), near * 0.85);
    c += web(p / 26.0 + n * 1.5, t) * mix(0.045, 0.32, near) * vec3(0.75, 1.0, 0.92);
    float lap = sin(d * 30.0 - t * 1.4 + n * 6.0);
    float foam = smoothstep(0.62, 0.92, lap) * smoothstep(0.3, 0.05, d) * (0.45 + 0.55 * noise(p / 7.0 + t * 0.3));
    foam = max(foam, step(d, 0.03 + 0.016 * sin(t * 1.6 + n * 9.0)));
    c = mix(c, vec3(0.93, 1.0, 0.97), foam * 0.88);
    float glint = smoothstep(0.83, 0.93, noise(p / vec2(6.0, 2.2) + vec2(t * 1.2, -t * 0.7))) * smoothstep(0.5, 0.78, noise(p / 95.0 + t * 0.05));
    c += glint * vec3(1.0, 0.86, 0.55) * 0.85;`,
  garden: `
    float n = fbm(p / 60.0 + vec2(-t * 0.02, t * 0.015));
    float near = exp(-d * 3.4);
    vec3 c = mix(vec3(0.10, 0.36, 0.42), vec3(0.22, 0.58, 0.55), n);
    c = mix(c, vec3(0.62, 0.90, 0.74), near * 0.6);
    c = mix(c, vec3(0.98, 0.62, 0.72), smoothstep(0.55, 0.9, fbm(p / vec2(120.0, 34.0) + t * 0.02)) * 0.55);
    c += web(p / 30.0 + n * 1.5, t * 0.7) * mix(0.035, 0.2, near);
    c = mix(c, vec3(0.95, 1.0, 0.95), step(d, 0.028 + 0.014 * sin(t * 1.2 + n * 9.0)) * 0.8);
    vec2 cell = floor(p / 38.0), f = fract(p / 38.0) - 0.5;
    float r = hash(cell);
    vec2 o = f - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.5 - vec2(sin(t * 0.5 + r * 9.0), cos(t * 0.4 + r * 7.0)) * 0.03;
    float pad = length(o * vec2(1.0, 1.35)), notch = abs(atan(o.y, o.x) - r * 5.0 + 2.5);
    if (r > 0.52 && d > 0.06 && pad < 0.17 + r * 0.09 && notch > 0.28) c = mix(vec3(0.16, 0.44, 0.27), vec3(0.42, 0.72, 0.36), step(pad, 0.12 + r * 0.06) * 0.6 + 0.4 * step(o.y, 0.0));
    if (r > 0.8 && d > 0.06 && length(o + vec2(0.03, 0.05)) < 0.07) c = mix(vec3(0.96, 0.45, 0.66), vec3(1.0, 0.86, 0.92), step(length(o + vec2(0.03, 0.06)), 0.035));
    vec2 q = p / 13.0 + vec2(t * 0.25, t * 0.1 + sin(t * 0.3 + p.x / 40.0));
    if (hash(floor(q) + 11.0) > 0.95 && length(fract(q) - 0.5) < 0.17) c = vec3(1.0, 0.80, 0.88);`,
  below: `
    vec2 q = p / 70.0;
    float w = fbm(q + vec2(t * 0.05, -t * 0.03)), v = fbm(q * 1.4 + w * 2.6 + vec2(-t * 0.06, t * 0.04));
    vec3 c = mix(vec3(0.045, 0.03, 0.09), vec3(0.15, 0.08, 0.26), w);
    float river = smoothstep(0.10, 0.0, abs(v - 0.5));
    c += river * mix(vec3(0.07, 0.42, 0.44), vec3(0.45, 0.20, 0.62), noise(q * 2.0 + 9.0)) * 0.85;
    c += smoothstep(0.022, 0.0, abs(v - 0.5)) * vec3(0.45, 1.0, 0.88) * 0.65;
    c += exp(-d * 8.0) * vec3(0.10, 0.44, 0.46) * (0.7 + 0.3 * sin(t * 1.4 + w * 20.0));
    vec2 s = p / 24.0 + vec2(sin(t * 0.7 + p.y / 30.0) * 0.4, t * 0.55);
    float soul = hash(floor(s));
    if (soul > 0.95) c += smoothstep(0.32, 0.0, length((fract(s) - 0.5) * vec2(1.2, 0.8))) * vec3(0.4, 1.0, 0.88) * (0.5 + 0.5 * sin(t * 2.0 + soul * 90.0));`,
  forge: `
    vec2 q = p / 46.0 + vec2(t * 0.045, t * 0.03) + (vec2(noise(p / 38.0 + t * 0.06), noise(p / 38.0 + 50.0 - t * 0.05)) - 0.5) * 0.9;
    float e = crack(q);
    float near = exp(-d * 5.0), pulse = 0.75 + 0.25 * sin(t * 1.1 + noise(p / 60.0) * 12.0);
    vec3 c = mix(vec3(0.16, 0.05, 0.07), vec3(0.34, 0.09, 0.08), noise(p / 11.0));
    float hot = smoothstep(0.20, 0.0, e) * pulse;
    c = mix(c, vec3(0.92, 0.22, 0.08), hot);
    c = mix(c, vec3(1.0, 0.62, 0.16), smoothstep(0.10, 0.0, e) * pulse);
    c = mix(c, vec3(1.0, 0.95, 0.66), smoothstep(0.045, 0.0, e));
    c = mix(c, vec3(1.0, 0.55, 0.14), near * (0.75 + 0.25 * sin(t * 2.0 + p.x / 20.0)));
    c = mix(c, vec3(1.0, 0.94, 0.62), step(d, 0.03 + 0.018 * sin(t * 1.3 + p.x / 17.0)));
    vec2 b = p / 64.0; float when = fract(t * 0.35 + hash(floor(b)) * 7.0);
    if (hash(floor(b) + 2.0) > 0.45 && when < 0.5) c = mix(c, vec3(1.0, 0.8, 0.3), smoothstep(0.03, 0.0, abs(length(fract(b) - 0.5) - when * 0.4)) * (1.0 - when * 2.0));`,
  above: `
    vec2 far = (p + uScroll * 0.55) / 150.0 + vec2(t * 0.012, 0.0), q = (p + uScroll * 0.18) / 88.0 + vec2(t * 0.03, t * 0.004);
    float a = fbm(far + fbm(far * 1.7) * 0.7), h = fbm(q + fbm(q * 1.6 + 4.0) * 0.8), up = fbm(q + vec2(-0.05, -0.075) + fbm(q * 1.6 + 4.0) * 0.8);
    vec3 c = mix(vec3(0.36, 0.48, 0.90), vec3(0.70, 0.62, 0.95), a);
    c = mix(c, vec3(0.98, 0.74, 0.82), smoothstep(0.45, 0.75, a) * 0.75);
    float puff = smoothstep(0.42, 0.62, h), lit = clamp((h - up) * 7.0 + 0.5, 0.0, 1.0);
    c = mix(c, mix(vec3(0.72, 0.62, 0.92), vec3(1.0, 0.97, 0.93), lit), puff * 0.92);
    c = mix(c, vec3(1.0, 0.86, 0.58), smoothstep(0.7, 1.0, lit) * puff * 0.55);
    c = mix(c, vec3(1.0, 0.98, 1.0), smoothstep(0.16, 0.0, d + (h - 0.5) * 0.24) * 0.8);`,
};

const source = (id: RealmId): string => `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform float uTime;
uniform vec2 uScroll;
uniform vec2 uView;
uniform vec2 uWorld;
uniform sampler2D uShore;
varying vec2 outTexCoord;
${NOISE}
${DITHER}
vec2 spot(vec2 i) { return vec2(hash(i), hash(i + 19.7)); }
/** The bright net that sunlight makes on shallow water. */
float web(vec2 p, float t) {
  float a = 8.0, b = 8.0;
  vec2 i = floor(p), f = fract(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.42 * sin(t * 0.9 + 6.283 * spot(i + g));
    float d = length(g + o - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return smoothstep(0.16, 0.0, b - a);
}
/** Distance to the nearest gap between plates of crust. */
float crack(vec2 p) {
  float a = 8.0, b = 8.0;
  vec2 i = floor(p), f = fract(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    float d = length(g + spot(i + g) - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}
void main() {
  vec2 px = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uView);
  vec2 p = px + uScroll;
  float d = texture2D(uShore, vec2(p.x / uWorld.x, 1.0 - p.y / uWorld.y)).r;
  if (p.x < 0.0 || p.y < 0.0 || p.x > uWorld.x || p.y > uWorld.y) d = 1.0;
  float t = uTime;
  ${DEEPS[id]}
  gl_FragColor = vec4(crunch(clamp(c, 0.0, 1.0), px, 26.0), 1.0);
}`;

/** A picture of how far every spot is from the land, as seen from the waterline. */
function shoreMap(scene: Phaser.Scene, realm: RealmDef): string {
  const key = `${realm.id}-shore`;
  if (scene.textures.exists(key)) return key;
  const [w, h] = [realm.width * FINE, realm.height * FINE];
  const drop = Math.round((CLIFF / PX) * FINE);
  const far = new Float32Array(w * h).fill(1e6);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const from = Math.floor((y - drop) / FINE);
      if (from < 0) continue;
      // Rock all the way down from here, unless there's a bridge in the way: water runs under those.
      const column = Array.from({ length: Math.floor(y / FINE) - from + 1 }, (_, i) => realm.cells[(from + i) * realm.width + Math.floor(x / FINE)]!);
      if (column[0] !== Ground.none && !column.includes(Ground.bridge)) far[y * w + x] = 0;
    }
  }
  const spread = (i: number, j: number, cost: number): void => { if (far[j]! + cost < far[i]!) far[i] = far[j]! + cost; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x > 0) spread(i, i - 1, 1); if (y > 0) { spread(i, i - w, 1); if (x > 0) spread(i, i - w - 1, 1.41); if (x < w - 1) spread(i, i - w + 1, 1.41); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) spread(i, i + 1, 1); if (y < h - 1) { spread(i, i + w, 1); if (x < w - 1) spread(i, i + w + 1, 1.41); if (x > 0) spread(i, i + w - 1, 1.41); } }
  const canvas = scene.textures.createCanvas(key, w, h)!;
  const pixels = canvas.context.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = Math.min(255, (far[i]! / (REACH * FINE)) * 255);
    pixels.data.set([v, v, v, 255], i * 4);
  }
  canvas.context.putImageData(pixels, 0, 0);
  canvas.refresh();
  canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

const KEY = 'sea';

/** Water, lava, mist or cloud. Worked out at the size of the game's own pixels, then blown up with everything else. */
export class Sea {
  private readonly shader: Phaser.GameObjects.Shader;
  private readonly image: Phaser.GameObjects.Image;
  private scroll = { x: 0, y: 0 };
  private time = 0;

  constructor(scene: Phaser.Scene, realm: RealmDef, width: number, height: number) {
    const [w, h] = [Math.ceil(width) + 2, Math.ceil(height) + 2];
    this.shader = scene.add.shader({
      name: `Sea-${realm.id}`, fragmentSource: source(realm.id), initialUniforms: { uShore: 0 },
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        set('uTime', this.time);
        set('uScroll', [this.scroll.x, this.scroll.y]);
        set('uView', [w, h]);
        set('uWorld', [realm.width * PX, realm.height * PX]);
      },
    }, 0, 0, w, h, [shoreMap(scene, realm)]).setDepth(DEPTH.deep);
    if (scene.textures.exists(KEY)) scene.textures.remove(KEY);
    this.shader.setRenderToTexture(KEY);
    this.image = scene.add.image(0, 0, KEY).setOrigin(0).setDepth(DEPTH.deep + 0.5);
  }

  destroy(): void {
    this.shader.destroy();
    this.image.destroy();
  }

  draw(x: number, y: number, time: number): void {
    this.scroll = { x: Math.floor(x), y: Math.floor(y) };
    this.time = time;
    this.image.setPosition(this.scroll.x, this.scroll.y);
  }
}
