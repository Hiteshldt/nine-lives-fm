import Phaser from 'phaser';
import { DITHER, NOISE } from './glsl.ts';

const NODE = 'FilterLens';
const RINGS = 4;

const SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform sampler2D uMainSampler;
uniform vec2 uSize;
uniform float uPixel;
uniform float uTime;
uniform float uZoom;
uniform vec2 uCenter;
uniform vec4 uRing[${RINGS}];
uniform float uHaze;
uniform float uSplit;
uniform float uBloom;
uniform vec3 uShade;
uniform vec3 uLight;
uniform float uColor;
uniform float uEdge;
uniform vec4 uHole;
varying vec2 outTexCoord;
${NOISE}
${DITHER}
vec3 bright(vec2 uv) {
  vec3 c = texture2D(uMainSampler, uv).rgb;
  float l = max(c.r, max(c.g, c.b)), low = min(c.r, min(c.g, c.b));
  // Only things that glow: bright, and not just pale.
  return c * smoothstep(0.72, 1.0, l) * (0.35 + 0.65 * smoothstep(0.05, 0.45, l - low));
}
void main() {
  vec2 uv = (outTexCoord - uCenter) / uZoom + uCenter;
  vec2 at = uv * uSize;
  vec2 push = vec2(0.0);
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 r = uRing[i];
    if (r.w <= 0.0) continue;
    vec2 off = at - r.xy;
    float far = length(off), width = 9.0 * uPixel;
    float k = 1.0 - smoothstep(0.0, width, abs(far - r.z));
    push -= off / max(far, 1.0) * k * r.w * uPixel;
  }
  if (uHaze > 0.0) push += vec2(noise(vec2(at.y / (7.0 * uPixel) + uTime * 5.0, at.x / (40.0 * uPixel))) - 0.5, 0.0) * uHaze * uPixel * (0.3 + 0.7 * outTexCoord.y);
  uv += push / uSize;
  vec3 c = texture2D(uMainSampler, uv).rgb;
  if (uSplit > 0.0) {
    vec2 s = (outTexCoord - 0.5) * uSplit * uPixel * 5.0 / uSize.y;
    c.r = texture2D(uMainSampler, uv + s).r;
    c.b = texture2D(uMainSampler, uv - s).b;
  }
  if (uBloom > 0.0) {
    vec2 one = uPixel / uSize;
    vec3 glow = bright(uv) * 0.16;
    for (int i = 0; i < 6; i++) {
      float a = float(i) * 1.0472;
      vec2 dir = vec2(cos(a), sin(a));
      glow += bright(uv + dir * one * 2.5) * 0.085 + bright(uv + dir.yx * one * 6.5) * 0.055;
    }
    c += glow * uBloom;
  }
  // Colour grade: tint the shadows and the light apart from each other, then set how strong colours are.
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uColor);
  c *= mix(uShade, uLight, smoothstep(0.08, 0.82, l));
  vec2 v = outTexCoord - 0.5;
  c *= 1.0 - uEdge * smoothstep(0.22, 0.95, dot(v, v) * 2.3);
  if (uHole.z < 4.0) {
    float d = length((outTexCoord - uHole.xy) * vec2(uSize.x / uSize.y, 1.0));
    float rim = smoothstep(uHole.z, uHole.z - 0.004, d);
    c = mix(vec3(0.05, 0.035, 0.11), c, rim);
    c = mix(vec3(0.95, 0.70, 0.24), c, step(0.010, abs(d - uHole.z)) + step(uHole.z, 0.012));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export interface Grade {
  /** Multiplies the darks and the lights, as red, green, blue. */
  shade: [number, number, number];
  light: [number, number, number];
  color: number;
  edge: number;
  haze: number;
  bloom: number;
}

interface Ring {
  /** World pixels. */
  x: number;
  y: number;
  r: number;
  age: number;
  life: number;
  power: number;
}

class LensControl extends Phaser.Filters.Controller {
  uniforms: Record<string, number | number[]> = {};
  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, NODE);
  }
}

class LensNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE, manager, undefined, SOURCE);
  }

  override setupUniforms(controller: Phaser.Filters.Controller): void {
    for (const [name, value] of Object.entries((controller as LensControl).uniforms)) this.programManager.setUniform(name, value);
  }
}

/** The glass everything is seen through: bloom, shockwaves, heat, colour, and the closing eye between places. */
export class Lens {
  private readonly control: LensControl | null = null;
  private rings: Ring[] = [];
  private punch = 0;
  private split = 0;
  private hole: { x: number; y: number; r: number; to: number; speed: number; done: () => void } | null = null;
  /** True while something is happening to somebody else. */
  elsewhere = false;
  /** 1 is a normal picture. Falls towards grey when he dies. */
  color = 1;
  /** 2 is everything, 1 drops the bloom, 0 drops the lot. */
  quality = 2;

  constructor(scene: Phaser.Scene) {
    const renderer = scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    if (scene.renderer.type !== Phaser.WEBGL) return;
    if (!renderer.renderNodes.hasNode(NODE)) renderer.renderNodes.addNodeConstructor(NODE, LensNode);
    this.control = new LensControl(scene.cameras.main);
    scene.cameras.main.filters.external.add(this.control);
  }

  /** Bends the picture outwards from a spot. */
  wave(x: number, y: number, r: number, power: number, life = 0.45): void {
    this.rings.push({ x, y, r, age: 0, life, power });
    if (this.rings.length > RINGS) this.rings.shift();
  }

  /** A quick lurch towards the action. */
  kick(amount: number, split = amount * 6): void {
    if (this.elsewhere) return;
    this.punch = Math.max(this.punch, amount);
    this.split = Math.max(this.split, split);
  }

  /** Closes or opens the eye around a spot on the page, given from 0 to 1. */
  eye(open: boolean, at: { x: number; y: number }, seconds = 0.55): Promise<void> {
    return new Promise((done) => {
      if (!this.control) return done();
      this.hole = { ...at, r: open ? 0 : 1.5, to: open ? 1.5 : 0, speed: 1.5 / seconds, done };
    });
  }

  draw(dt: number, time: number, view: { w: number; h: number; zoom: number }, camera: { x: number; y: number }, grade: Grade, calm: boolean): void {
    if (!this.control) return;
    this.punch *= Math.exp(-dt * 9);
    this.split *= Math.exp(-dt * 7);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    const { hole } = this;
    if (hole) {
      const step = hole.speed * dt * (hole.to > hole.r ? 0.35 + hole.r : 0.25 + hole.r);
      hole.r = hole.to > hole.r ? Math.min(hole.to, hole.r + step) : Math.max(hole.to, hole.r - step - dt * 0.05);
      if (hole.r === hole.to) {
        const { done, to } = hole;
        // A closed eye stays closed until it's told to open.
        if (to > 0) this.hole = null;
        hole.done = () => {};
        done();
      }
    }
    const size = [view.w * view.zoom, view.h * view.zoom];
    const ring = (i: number): number[] => {
      const r = this.rings[i];
      if (!r || calm) return [0, 0, 0, 0];
      const t = r.age / r.life;
      // The picture's y runs upwards in here.
      return [(r.x - camera.x) * view.zoom, size[1]! - (r.y - camera.y) * view.zoom, r.r * (1 - (1 - t) ** 2) * view.zoom, r.power * (1 - t)];
    };
    this.control.setActive(this.quality > 0 || this.hole !== null);
    this.control.uniforms = {
      uSize: size, uPixel: view.zoom, uTime: time, uZoom: 1 + (calm ? 0 : this.punch), uCenter: [0.5, 0.5],
      'uRing[0]': Array.from({ length: RINGS }, (_, i) => ring(i)).flat(),
      uHaze: calm ? 0 : grade.haze, uSplit: calm || this.split < 0.02 ? 0 : this.split, uBloom: this.quality > 1 ? grade.bloom : 0,
      uShade: grade.shade, uLight: grade.light, uColor: grade.color * this.color, uEdge: grade.edge,
      uHole: this.hole ? [this.hole.x, 1 - this.hole.y, this.hole.r, 0] : [0.5, 0.5, 9, 0],
    };
  }
}
