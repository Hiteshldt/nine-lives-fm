import Phaser from 'phaser';
import { DEPTH } from './art.ts';
import { DITHER, NOISE } from './glsl.ts';
import type { Weather } from './hours.ts';

const KEY = 'sky';

// One see-through layer does two jobs: its colour adds light, and its alpha takes light away.
const SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform float uTime;
uniform vec2 uScroll;
uniform vec2 uView;
uniform vec3 uRay;
uniform float uCloud;
uniform float uMist;
uniform vec3 uMistColor;
uniform float uRain;
varying vec2 outTexCoord;
${NOISE}
${DITHER}
void main() {
  vec2 px = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uView);
  vec2 p = px + uScroll;
  float t = uTime;
  // Shafts of light leaning in from the top right, each at its own pace.
  float lane = px.x + px.y * 0.62 + uScroll.x * 0.55 + uScroll.y * 0.3;
  float shaft = noise(vec2(lane / 34.0 + t * 0.05, t * 0.11)) * 0.62 + noise(vec2(lane / 13.0 - t * 0.04, t * 0.17 + 7.0)) * 0.38;
  shaft = smoothstep(0.52, 0.86, shaft) * (1.0 - 0.72 * px.y / uView.y);
  float dark = smoothstep(0.50, 0.74, fbm(p / 165.0 + vec2(-t * 0.028, t * 0.012))) * uCloud;
  float mist = smoothstep(0.42, 0.86, fbm(p / vec2(130.0, 62.0) + vec2(t * 0.05, sin(t * 0.1)))) * uMist;
  vec3 add = uRay * shaft * (1.0 - dark * 0.6) + uMistColor * mist;
  add = crunch(add, px, 96.0);
  // Rain, near and far, blown a little sideways.
  if (uRain > 0.02) for (int i = 0; i < 2; i++) {
    float k = float(i), lean = px.x + px.y * (0.22 + k * 0.05) + uScroll.x * (1.0 - k * 0.3), col = floor(lean / (1.0 + k));
    float s = hash(vec2(col, 3.0 + k)), len = 70.0 + s * 60.0;
    float fall = (px.y + uScroll.y) / len - t * (3.4 + s * 1.5 + k) + s * 9.0;
    add += step(1.0 - uRain * (0.16 + k * 0.05), hash(vec2(col, floor(fall) + k))) * step(0.72 - k * 0.1, fract(fall)) * (0.30 - k * 0.1) * vec3(0.78, 0.9, 1.0);
  }
  gl_FragColor = vec4(add, clamp(dark + mist * 0.75, 0.0, 0.9));
}`;

const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

/** Sunbeams, the shadows of passing clouds, and mist. */
export class Sky {
  private readonly shader: Phaser.GameObjects.Shader;
  private readonly image: Phaser.GameObjects.Image;
  private scroll = { x: 0, y: 0 };
  private time = 0;
  private now: Weather;

  constructor(scene: Phaser.Scene, now: Weather, width: number, height: number) {
    const [w, h] = [Math.ceil(width) + 2, Math.ceil(height) + 2];
    this.now = now;
    this.shader = scene.add.shader({
      name: 'Sky', fragmentSource: SOURCE,
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        set('uTime', this.time);
        set('uScroll', [this.scroll.x, this.scroll.y]);
        set('uView', [w, h]);
        const { ray, cloud, mist, rain } = this.now;
        set('uRain', rain);
        set('uRay', rgb(ray.color).map((v) => v * ray.power));
        set('uCloud', cloud);
        set('uMist', mist.power);
        set('uMistColor', rgb(mist.color).map((v) => v * 0.8));
      },
    }, 0, 0, w, h).setDepth(DEPTH.deep - 1);
    if (scene.textures.exists(KEY)) scene.textures.remove(KEY);
    this.shader.setRenderToTexture(KEY);
    this.image = scene.add.image(0, 0, KEY).setOrigin(0).setDepth(DEPTH.rays);
  }

  destroy(): void {
    this.shader.destroy();
    this.image.destroy();
  }

  draw(x: number, y: number, time: number, now: Weather): void {
    this.now = now;
    this.scroll = { x: Math.floor(x), y: Math.floor(y) };
    this.time = time;
    this.image.setPosition(this.scroll.x, this.scroll.y);
  }
}
