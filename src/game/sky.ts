import Phaser from 'phaser';
import type { RealmId } from '../sim/types.ts';
import { DEPTH, MOODS } from './art.ts';
import { DITHER, NOISE } from './glsl.ts';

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
  gl_FragColor = vec4(add, clamp(dark + mist * 0.75, 0.0, 0.9));
}`;

const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

/** Sunbeams, the shadows of passing clouds, and mist. */
export class Sky {
  private readonly shader: Phaser.GameObjects.Shader;
  private readonly image: Phaser.GameObjects.Image;
  private scroll = { x: 0, y: 0 };
  private time = 0;
  /** Turned right down for a moment when somebody steals the sunshine. */
  strength = 1;

  constructor(scene: Phaser.Scene, id: RealmId, width: number, height: number) {
    const [w, h] = [Math.ceil(width) + 2, Math.ceil(height) + 2];
    const { ray, cloud, mist } = MOODS[id].sky;
    this.shader = scene.add.shader({
      name: 'Sky', fragmentSource: SOURCE,
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        set('uTime', this.time);
        set('uScroll', [this.scroll.x, this.scroll.y]);
        set('uView', [w, h]);
        set('uRay', rgb(ray.color).map((v) => v * ray.power * this.strength));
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

  draw(x: number, y: number, time: number): void {
    this.scroll = { x: Math.floor(x), y: Math.floor(y) };
    this.time = time;
    this.image.setPosition(this.scroll.x, this.scroll.y);
  }
}
