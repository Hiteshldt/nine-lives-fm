import Phaser from 'phaser';
import { clamp, dist, lerp } from '../sim/geometry.ts';
import { PROP_R } from '../sim/tuning.ts';
import type { PropKind, RealmDef, RealmId, SimEvent, Vec } from '../sim/types.ts';
import { bossOf, LAST_WORDS, type World } from '../sim/world.ts';
import { FOOT } from '../shared/spriteSize.ts';
import { FoeView, HeroView } from './actors.ts';
import { ATLAS, DEPTH, loadArt, loadRealm, MOODS, PX, VFX, type Mood } from './art.ts';
import { Fx } from './fx.ts';
import { Grass } from './grass.ts';
import { Lens } from './lens.ts';
import { Lighting } from './lighting.ts';
import { drawGates, drawHealth, drawPointer, drawZones, SHOT_GLOW } from './marks.ts';
import { react } from './react.ts';
import { Sea } from './sea.ts';
import { Sky } from './sky.ts';

/** Scenery big enough to hide a cat behind. */
const TALL: PropKind[] = ['column', 'olive', 'cypress', 'temple', 'deadtree', 'coffin', 'goldcolumn', 'cloudbush', 'harp', 'bed', 'lamp', 'spike', 'bust', 'blossom', 'topiary', 'fountain', 'victim', 'lantern', 'arch', 'furnace', 'chains', 'cog'];
/** Too wide or too odd a shape to throw a long shadow. */
const FLAT: PropKind[] = ['temple', 'bed', 'fountain', 'arch', 'slipper', 'altar', 'furnace'];
const EITHER_WAY: PropKind[] = ['olive', 'cypress', 'rock', 'mushroom', 'crystal', 'deadtree', 'cloudbush', 'skulls', 'blossom', 'rosebush', 'topiary', 'lavarock', 'victim', 'anvil', 'swords'];
/** Scenery that comes in more than one version, and how many. */
const KINDS: Partial<Record<PropKind, number>> = { olive: 2, blossom: 2, victim: 3 };
/** Things that give off light: colour, size, and whether it flickers. */
const LIT: Partial<Record<PropKind, { tint: number; size: 'glow_big' | 'glow_mid' | 'glow_small'; scale: number; lift: number; flicker: boolean }>> = {
  brazier: { tint: 0xffc88a, size: 'glow_big', scale: 1, lift: 26, flicker: true },
  mushroom: { tint: 0x8affe8, size: 'glow_mid', scale: 1.2, lift: 14, flicker: false },
  crystal: { tint: 0xe0b0ff, size: 'glow_mid', scale: 1.1, lift: 20, flicker: false },
  orb: { tint: 0xbcd4ff, size: 'glow_mid', scale: 1.2, lift: 30, flicker: true },
  lamp: { tint: 0xfff0b0, size: 'glow_big', scale: 1.5, lift: 50, flicker: false },
  deadtree: { tint: 0x9affe8, size: 'glow_mid', scale: 1, lift: 50, flicker: false },
  lantern: { tint: 0xffd0a0, size: 'glow_big', scale: 0.8, lift: 40, flicker: true },
  furnace: { tint: 0xffa860, size: 'glow_big', scale: 1.6, lift: 26, flicker: true },
  lavarock: { tint: 0xff9a5a, size: 'glow_mid', scale: 0.9, lift: 8, flicker: true },
  anvil: { tint: 0xffb070, size: 'glow_mid', scale: 0.8, lift: 24, flicker: true },
};
const CLIPPINGS: Record<RealmId, number[]> = { ruins: [0xb4c862, 0x7f9a48], garden: [0x93d873, 0x4fa85c, 0xff8ab8], below: [0x8f74d8, 0x4fe0c4], forge: [0x9a5a44, 0xff7a2c], above: [0xd4f6e4, 0x8fd0b8] };

/** Draws a World. It never changes one. */
export class Stage extends Phaser.Scene {
  onFrame: (dt: number) => void = () => {};
  private readonly whenReady: (stage: Stage) => void;
  private light!: Lighting;
  fx!: Fx;
  lens!: Lens;
  grass!: Grass;
  clippings: number[] = [];
  /** Called with how many beads of light have just reached him. */
  onCaught: (n: number) => void = () => {};
  private mood!: Mood;
  hero!: HeroView;
  private foes = new Map<number, FoeView>();
  private shots = new Map<number, Phaser.GameObjects.Image>();
  private tall: Phaser.GameObjects.Image[] = [];
  private lamps: { x: number; y: number; kind: PropKind }[] = [];
  private flames: Phaser.GameObjects.Image[] = [];
  private fountains: Phaser.GameObjects.Image[] = [];
  private trees: Vec[] = [];
  private treats: Phaser.GameObjects.Image[] = [];
  private vases: Phaser.GameObjects.Image[] = [];
  private chests: Phaser.GameObjects.Image[] = [];
  private posts: Phaser.GameObjects.Image[] = [];
  private people: Phaser.GameObjects.Image[] = [];
  private pickups: Phaser.GameObjects.Image[] = [];
  private portal!: Phaser.GameObjects.Image;
  private sea: Sea | null = null;
  sky: Sky | null = null;
  private realm: RealmDef | null = null;
  private drift: { image: Phaser.GameObjects.Image; of: Mood['drift'][number]; x: number; y: number; seed: number }[] = [];
  private clock = 0;
  private shake = 0;
  /** Overrides how dark it is, for scenes. */
  shade: number | null = null;
  /** White above zero, red below it. */
  flash = 0;
  /** Seconds it's been running slowly. */
  private struggling = 0;
  private readonly look: Vec = { x: 0, y: 0 };
  private view = { w: 0, h: 0, zoom: 1, dpr: 1 };
  private size = { w: 0, h: 0 };
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(whenReady: (stage: Stage) => void) {
    super('stage');
    this.whenReady = whenReady;
  }

  preload(): void {
    loadArt(this);
  }

  create(): void {
    this.cameras.main.setOrigin(0, 0);
    this.light = new Lighting(this);
    this.lens = new Lens(this);
    this.whenReady(this);
  }

  override update(_time: number, delta: number): void {
    this.onFrame(Math.min(delta, 100) / 1000);
    this.easeOff(delta);
  }

  /** Drops the expensive parts if the machine can't keep up. */
  private easeOff(delta: number): void {
    if (document.hidden || delta > 400) return;
    this.struggling = Math.max(0, this.struggling + (delta > 24 ? delta : -delta * 1.5) / 1000);
    if (this.struggling < 2.5 || this.lens.quality === 0) return;
    this.struggling = 0;
    this.lens.quality -= 1;
    if (this.grass) this.grass.limit = this.lens.quality === 1 ? 320 : 180;
  }

  /** Fits the canvas to the window. Each game pixel covers a whole number of screen pixels. */
  fit(width: number, height: number, dpr: number): void {
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    const tilesWide = h > w ? 14 : 24;
    const zoom = Math.max(1, Math.floor(Math.min(w / (tilesWide * PX), h / (13.5 * PX))));
    // In this order: resize() alone leaves the old CSS size in place when the zoom works out at 1.
    this.scale.resize(w, h);
    this.scale.setZoom(1 / dpr);
    this.cameras.main.setZoom(zoom);
    this.view = { w: w / zoom, h: h / zoom, zoom, dpr };
    this.light.resize(this.view.w, this.view.h);
    if (this.realm) this.openAir(this.realm);
  }

  /** The parts that are the size of the window: what's below, and what's overhead. */
  private openAir(realm: RealmDef): void {
    this.sea?.destroy();
    this.sky?.destroy();
    this.sea = new Sea(this, realm, this.view.w, this.view.h);
    this.sky = new Sky(this, realm.id, this.view.w, this.view.h);
  }

  /** Fetches a realm's pictures. Finished straight away if they're already here. */
  fetch(id: RealmId): Promise<void> {
    loadRealm(this, id);
    return new Promise((resolve) => {
      if (this.load.list.size === 0) resolve();
      else {
        this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
        this.load.start();
      }
    });
  }

  /** Puts up a whole realm. */
  build(w: World): void {
    const { realm } = w;
    this.children.removeAll(true);
    this.foes.clear();
    this.shots.clear();
    this.tall = [];
    this.lamps = [];
    this.flames = [];
    this.fountains = [];
    this.trees = [];
    this.pickups = [];
    this.mood = MOODS[realm.id];
    this.size = { w: realm.width * PX, h: realm.height * PX };
    this.realm = realm;
    this.sea = null;
    this.sky = null;
    this.openAir(realm);
    this.clippings = CLIPPINGS[realm.id];
    this.lens.color = 1;
    this.add.image(0, 0, realm.id).setOrigin(0).setDepth(DEPTH.ground);
    this.light.resize(this.view.w, this.view.h);
    this.fx = new Fx(this);

    for (const [i, { kind, at }] of realm.props.entries()) {
      const n = i % (KINDS[kind] ?? 1);
      const frame = n > 0 ? `${kind}_${n}` : kind;
      const image = this.stand(frame, at, 4).setFlipX(EITHER_WAY.includes(kind) && i % 3 === 0);
      const { sun } = this.mood;
      if (sun && !FLAT.includes(kind)) this.add.image(image.x, image.y - 3, ATLAS, frame).setOrigin(0.5, 1).setFlipX(image.flipX).setRotation(sun.angle).setScale(1, sun.length).setTint(0x140f28).setTintMode(1).setAlpha(sun.alpha).setDepth(DEPTH.shadow);
      if (kind === 'blossom') this.trees.push({ x: image.x, y: image.y - 50 });
      if (kind === 'fountain') this.fountains.push(image);
      if (TALL.includes(kind)) this.tall.push(image);
      if (!['temple', 'bed', 'arch', 'fountain'].includes(kind)) this.add.image(at.x * PX, at.y * PX, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(Math.max(0.8, image.width / 34), 1);
      if (LIT[kind]) this.lamps.push({ x: at.x * PX, y: at.y * PX, kind });
      if (kind === 'brazier') this.flames.push(this.add.image(at.x * PX, at.y * PX - 19, VFX, 'fx_flame_0').setOrigin(0.5, 1).setScale(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.standing(at.y * PX) + 0.1));
    }
    for (const t of realm.traps) this.add.image(t.at.x * PX, t.at.y * PX, ATLAS, `trap_${t.kind}`).setDepth(DEPTH.shadow - 0.5);
    this.treats = realm.treats.map((at) => this.add.image(at.x * PX, at.y * PX, ATLAS, 'treat').setDepth(DEPTH.standing(at.y * PX)));
    this.vases = realm.vases.map((at, i) => this.stand(`vase_${i % 3}`, at, 3));
    this.chests = realm.chests.map((c) => this.stand('chest', c.at, 4));
    this.posts = realm.posts.map((at) => this.stand('post', at, 6));
    this.people = realm.people.map((q) => this.stand(`${q.id}_0`, q.at, 3));
    this.portal = this.add.image(realm.exit.x * PX, realm.exit.y * PX, ATLAS, 'portal').setDepth(DEPTH.floor).setVisible(false);
    this.grass = new Grass(this, realm, (x, y) => realm.props.some((p) => Math.abs(p.at.x - x) < Math.max(0.5, PROP_R[p.kind]) && Math.abs(p.at.y - y) < Math.max(0.35, PROP_R[p.kind] * 0.7)) || realm.traps.some((t) => dist(t.at, { x, y }) < 1.1));
    if (this.lens.quality < 2) this.grass.limit = 240;
    this.hero = new HeroView(this, this.mood.sun);
    this.drift = this.mood.drift.flatMap((of) => Array.from({ length: of.count }, (_, i) => ({ image: this.add.image(0, 0, ATLAS, of.sprite).setTint(of.tints[i % of.tints.length]!).setScale(of.size ?? 1).setBlendMode(of.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setDepth(DEPTH.effects - 0.5), of, x: Math.random() * 800, y: Math.random() * 500, seed: Math.random() * 9 })));
    this.snap(w.hero.at);
  }

  private stand(sprite: string, at: Vec, sink: number): Phaser.GameObjects.Image {
    const y = Math.round(at.y * PX);
    return this.add.image(Math.round(at.x * PX), y + sink, ATLAS, sprite).setOrigin(0.5, 1).setDepth(DEPTH.standing(y));
  }

  jolt(pixels: number): void {
    if (!this.calm) this.shake = Math.max(this.shake, pixels);
  }

  react(e: SimEvent, w: World): void {
    react(this, e, w);
  }

  /** Where a spot in the world (in tiles) is on the page, in CSS pixels. */
  toPage(at: Vec, liftPixels = 0): Vec {
    const { scrollX, scrollY } = this.cameras.main;
    const k = this.view.zoom / this.view.dpr;
    return { x: (at.x * PX - scrollX) * k, y: (at.y * PX - liftPixels - scrollY) * k };
  }

  /** The other way: from the page to a spot in the world. */
  toWorld(x: number, y: number): Vec {
    const { scrollX, scrollY } = this.cameras.main;
    const k = this.view.zoom / this.view.dpr;
    return { x: (x / k + scrollX) / PX, y: (y / k + scrollY) / PX };
  }

  draw(w: World, alpha: number, dt: number, focus: Vec | null): void {
    this.clock += dt;
    this.hero.draw(w.hero, alpha, dt, w.phase === 'down' || w.phase === 'over', focus !== null);
    this.drawFoes(w, alpha, dt);
    this.drawThings(w);
    this.moveCamera(w, dt, focus);
    const { scrollX, scrollY } = this.cameras.main;

    const t = this.clock;
    this.sea?.draw(scrollX, scrollY, t);
    this.sky?.draw(scrollX, scrollY, t);
    const feet = [this.hero.at, ...[...this.foes.values()].filter((f) => f.solid).map((f) => f.at)];
    this.grass.draw({ x: scrollX, y: scrollY, w: this.view.w, h: this.view.h }, t, dt, feet);

    this.fx.begin();
    drawZones(this.fx, w, this.hero.at, t);
    drawGates(this.fx, w, t);
    const caught = this.fx.draw(dt, this.hero.at);
    if (caught > 0) this.onCaught(caught);
    drawHealth(this.fx, w, (kind) => FOOT[kind]!.ground);
    if (!focus) drawPointer(this.fx, w, this.hero.at, t);
    this.drawLight(w);
    this.drawAir(dt);
    this.flash = Math.abs(this.flash) < 0.01 ? 0 : this.flash - Math.sign(this.flash) * dt * 0.9;
    if (this.flash !== 0 && !this.calm) this.fx.pen.fillStyle(this.flash > 0 ? 0xffffff : 0xff2a1a, Math.min(0.5, Math.abs(this.flash))).fillRect(scrollX - 2, scrollY - 2, this.view.w + 4, this.view.h + 4);
    if (w.hero.napping && Math.random() < dt * 1.6) this.fx.bit('z', this.hero.at.x + 8, this.hero.at.y - 14, { vx: 8, vy: -14, life: 1.6, tint: 0xffffff });
    if ((w.hero.dash || w.hero.spin > 0) && Math.random() < dt * 42) this.fx.ghost(this.hero.sprite, w.hero.relics.includes('cape') ? 0xff7a3c : 0x7fe8ff);
    const moving = Math.hypot(w.hero.vel.x, w.hero.vel.y) > 2 && !w.hero.dash;
    if (moving && Math.random() < dt * 9) this.fx.bit('puff_3', this.hero.at.x + (Math.random() - 0.5) * 6, this.hero.at.y, { life: 0.4, vy: -7, tint: 0xf0e0c8, alpha: 0.5, depth: DEPTH.shadow });
    const down = w.phase === 'down' || w.phase === 'over';
    this.lens.color += ((down ? 0.12 : 1) - this.lens.color) * Math.min(1, dt * (down ? 2.2 : 5));
    const tired = !focus && w.hero.hp > 0 && w.hero.hp < w.hero.maxHp * 0.3 ? 0.5 + 0.25 * Math.sin(t * 6) : 0;
    this.lens.draw(dt, t, this.view, { x: scrollX, y: scrollY }, { ...this.mood.grade, edge: this.mood.grade.edge + tired }, this.calm);
  }

  /** Closes the eye on the cat, or opens it again. */
  eye(open: boolean, seconds?: number): Promise<void> {
    if (this.calm) return Promise.resolve();
    const { scrollX, scrollY } = this.cameras.main;
    // Opens in the middle, because he hasn't been drawn yet. Closes on him.
    const at = open ? { x: 0.5, y: 0.5 } : { x: clamp((this.hero.at.x - scrollX) / this.view.w, 0, 1), y: clamp((this.hero.at.y - 10 - scrollY) / this.view.h, 0, 1) };
    return this.lens.eye(open, at, seconds);
  }

  private drawFoes(w: World, alpha: number, dt: number): void {
    const here = new Set<number>();
    for (const foe of w.foes) {
      if (foe.hp <= 0 && foe.kind !== w.realm.boss.kind) continue;
      if (foe.hp <= 0 && w.phase === 'done') continue;
      here.add(foe.id);
      let view = this.foes.get(foe.id);
      if (!view) this.foes.set(foe.id, (view = new FoeView(this, foe, w.time > 0.1, this.mood.sun)));
      view.draw(foe, alpha, dt);
    }
    for (const [id, view] of this.foes) {
      if (here.has(id)) continue;
      view.destroy();
      this.foes.delete(id);
    }
    const flying = new Set<number>();
    for (const s of w.shots) {
      flying.add(s.id);
      let image = this.shots.get(s.id);
      if (!image) this.shots.set(s.id, (image = this.add.image(0, 0, ATLAS, 'dot').setDepth(DEPTH.effects - 1)));
      const beat = Math.floor(this.clock * 12) % 2;
      image.setFrame(s.look === 'arrow' ? 'arrow' : s.look === 'yarn' ? 'w_yarn' : s.look === 'shard' ? 'shard' : `${s.look}_${beat}`).setPosition(lerp(s.prev.x, s.at.x, alpha) * PX, lerp(s.prev.y, s.at.y, alpha) * PX - 8);
      image.setRotation(s.look === 'yarn' ? this.clock * 18 : s.look === 'soul' ? 0 : s.angle);
      if (Math.random() < dt * 40) this.fx.bit(['puff_2', 'puff_3'], image.x, image.y, { life: 0.32, tint: SHOT_GLOW[s.look], depth: DEPTH.effects - 2, add: true });
    }
    for (const [id, image] of this.shots) {
      if (flying.has(id)) continue;
      image.destroy();
      this.shots.delete(id);
    }
  }

  private drawThings(w: World): void {
    w.vases.forEach((v, i) => this.vases[i]!.setVisible(v.solid.on));
    w.chests.forEach((c, i) => this.chests[i]!.setFrame(c.open ? 'chest_open' : 'chest'));
    w.realm.posts.forEach((p, i) => this.posts[i]!.setFrame(p === w.lastPost ? 'post_lit' : 'post'));
    w.realm.people.forEach((q, i) => this.people[i]!.setFrame(`${q.id}_${Math.floor(this.clock * 1.6) % 2}`).setFlipX(w.hero.at.x < q.at.x));
    this.portal.setVisible(w.sinceBoss > LAST_WORDS).setAlpha(0.6 + Math.sin(this.clock * 4) * 0.25).setScale(1 + Math.sin(this.clock * 3) * 0.05);
    this.flames.forEach((f, i) => f.setFrame(`fx_flame_${Math.floor(this.clock * 15 + i * 5) % 12}`));
    this.fountains.forEach((f) => f.setFrame(`fountain_${Math.floor(this.clock * 8) % 4}`));
    w.realm.treats.forEach((t, i) => this.treats[i]!.setVisible(w.treats.includes(t)).setY(t.y * PX - 9 + Math.round(Math.sin(this.clock * 3 + i) * 2.4)));
    while (this.pickups.length < w.pickups.length) this.pickups.push(this.add.image(0, 0, ATLAS, 'sardine'));
    this.pickups.forEach((image, i) => {
      const p = w.pickups[i];
      image.setVisible(p !== undefined);
      if (p) image.setPosition(p.at.x * PX, p.at.y * PX - 6 + Math.sin(this.clock * 4 + i) * 2).setDepth(DEPTH.standing(p.at.y * PX));
    });
    const hiders = [this.hero.at, ...[...this.foes.values()].map((f) => f.at)];
    for (const image of this.tall) {
      const hiding = hiders.some((f) => f.y < image.y - 3 && f.y > image.y - image.height && Math.abs(f.x - image.x) < image.width / 2 + 3);
      image.setAlpha(image.alpha + ((hiding ? 0.2 : 1) - image.alpha) * 0.16);
    }
  }

  private drawLight(w: World): void {
    const { scrollX, scrollY } = this.cameras.main;
    const { light, mood } = this;
    const t = this.clock;
    light.begin(scrollX, scrollY, this.shade ?? (w.omens.includes('fog') ? mood.fog : mood.ambient));
    light.glow('glow_big', this.hero.at.x, this.hero.at.y - 8, mood.hero, 0.9, w.omens.includes('fog') ? 1.1 : 1.3);
    for (const lamp of this.lamps) {
      const l = LIT[lamp.kind]!;
      light.glow(l.size, lamp.x, lamp.y - l.lift * 0.4, l.tint, l.flicker ? 0.86 + Math.sin(t * 11 + lamp.x) * 0.08 + Math.sin(t * 23 + lamp.y) * 0.05 : 0.8 + Math.sin(t * 2 + lamp.x) * 0.1, l.scale);
    }
    for (const at of w.treats) light.glow('glow_mid', at.x * PX, at.y * PX - 8, 0xffe07a, 0.85 + Math.sin(t * 5) * 0.15, 1.1);
    for (const c of w.realm.chests) light.glow('glow_mid', c.at.x * PX, c.at.y * PX - 6, 0xffe6a0, 0.7 + Math.sin(t * 3) * 0.15);
    for (const p of w.realm.posts) light.glow('glow_mid', p.x * PX, p.y * PX - 16, p === w.lastPost ? 0xffe6a0 : 0xd8c8ff, 0.8);
    if (w.sinceBoss > LAST_WORDS) light.glow('glow_big', w.realm.exit.x * PX, w.realm.exit.y * PX, 0xfff0b0, 1);
    for (const s of w.shots) light.glow('glow_mid', s.at.x * PX, s.at.y * PX - 6, SHOT_GLOW[s.look], 0.9, 0.8);
    for (const z of w.zones) if (z.warn <= 0 || z.look === 'bolt') light.glow(z.r > 2 ? 'glow_big' : 'glow_mid', z.at.x * PX, z.at.y * PX, z.look === 'bolt' ? 0xfff6c0 : 0xffc89a, 0.9, 1.2);
    for (const f of w.foes) {
      if (f.kind === 'ember') light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 12, 0xffb070, 0.95, 1.1);
      if (f.kind === 'shade') light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 14, 0xa0fff0, 0.7);
      if (f.room === 99 && f.awake) light.glow('glow_big', f.at.x * PX, f.at.y * PX - 24, f.kind === 'bronton' ? 0xfff0c0 : 0xffd8b8, 0.85, 1.2);
    }
    light.end();
  }

  private drawAir(dt: number): void {
    const { scrollX, scrollY } = this.cameras.main;
    const [w, h] = [this.view.w + 40, this.view.h + 40];
    for (const d of this.drift) {
      const { image, of, seed } = d;
      d.x += (of.vx + Math.sin(this.clock * 0.9 + seed) * 9) * dt;
      d.y += (of.vy + Math.cos(this.clock * 1.3 + seed) * 5) * dt;
      // Wrapped around the camera, so there's always some about.
      image.setPosition(scrollX - 20 + ((((d.x - scrollX * 0.9) % w) + w) % w), scrollY - 20 + ((((d.y - scrollY * 0.9) % h) + h) % h)).setAlpha(0.35 + 0.55 * Math.sin(this.clock * 2 + seed) ** 2).setRotation(of.sprite === 'leaf' ? this.clock * 1.4 + seed : 0);
    }
    // Petals come off the trees.
    for (const t of this.trees) {
      if (Math.random() > dt * 1.5 || Math.abs(t.x - scrollX - w / 2) > w * 0.6 || Math.abs(t.y - scrollY - h / 2) > h * 0.7) continue;
      this.fx.bit('leaf', t.x + (Math.random() - 0.5) * 66, t.y + (Math.random() - 0.5) * 26, { vx: 12 + Math.random() * 16, vy: 16, gravity: 5, life: 2.6, tint: [0xffb0cc, 0xffe0ea, 0xff8ab4][Math.floor(Math.random() * 3)]!, spin: 3 });
    }
  }

  private moveCamera(w: World, dt: number, focus: Vec | null): void {
    const { w: vw, h: vh, zoom } = this.view;
    const { hero } = w;
    const boss = bossOf(w);
    let target: Vec = { x: this.hero.at.x + hero.vel.x * 3.4, y: this.hero.at.y - 10 + hero.vel.y * 2.4 };
    if (boss?.awake && boss.hp > 0) target = { x: lerp(this.hero.at.x, boss.at.x * PX, 0.4), y: lerp(this.hero.at.y, boss.at.y * PX - FOOT[boss.kind]!.ground * 0.9, 0.44) };
    if (focus) target = { x: focus.x * PX, y: focus.y * PX - 20 - (boss?.awake ? FOOT[boss.kind]!.ground * 0.32 : 0) };
    const pull = 1 - Math.exp(-(focus ? 3 : 5) * dt);
    this.look.x += (target.x - this.look.x) * pull;
    this.look.y += (target.y - this.look.y) * pull;
    this.shake = Math.max(0, this.shake - dt * 20);
    const along = (middle: number, seen: number, whole: number): number => (seen >= whole ? (whole - seen) / 2 : clamp(middle - seen / 2, 0, whole - seen));
    const jx = Math.sin(this.clock * 91) * this.shake * 0.6;
    const jy = Math.cos(this.clock * 77) * this.shake * 0.6;
    this.cameras.main.setScroll(Math.round((along(this.look.x, vw, this.size.w) + jx) * zoom) / zoom, Math.round((along(this.look.y, vh, this.size.h) + jy) * zoom) / zoom);
  }

  /** Jumps the camera straight to its target. */
  snap(at: Vec): void {
    this.look.x = at.x * PX;
    this.look.y = at.y * PX;
  }
}
