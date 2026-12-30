import Phaser from 'phaser';
import { ringEdge } from '../sim/combat.ts';
import { clamp, dist, lerp } from '../sim/geometry.ts';
import { HERO } from '../sim/tuning.ts';
import type { PropKind, RealmId, SimEvent, Vec, ZoneLook } from '../sim/types.ts';
import { bossOf, LAST_WORDS, type World } from '../sim/world.ts';
import { FoeView, HeroView, SLASH } from './actors.ts';
import { ATLAS, DEPTH, loadArt, loadRealm, MOODS, PX, type Mood } from './art.ts';
import { Fx } from './fx.ts';
import { Lighting } from './lighting.ts';

/** Scenery big enough to hide a cat behind. */
const TALL: PropKind[] = ['column', 'olive', 'cypress', 'temple', 'deadtree', 'coffin', 'goldcolumn', 'cloudbush', 'harp', 'bed', 'lamp', 'spike', 'bust'];
/** Things that give off light: colour, size, and whether it flickers. */
const LIT: Partial<Record<PropKind, { tint: number; size: 'glow_big' | 'glow_mid' | 'glow_small'; scale: number; lift: number; flicker: boolean }>> = {
  brazier: { tint: 0xffc88a, size: 'glow_big', scale: 0.9, lift: 26, flicker: true },
  mushroom: { tint: 0x8affe8, size: 'glow_mid', scale: 1.1, lift: 14, flicker: false },
  crystal: { tint: 0xe0b0ff, size: 'glow_mid', scale: 1, lift: 20, flicker: false },
  orb: { tint: 0xbcd4ff, size: 'glow_mid', scale: 1.2, lift: 30, flicker: true },
  lamp: { tint: 0xfff0b0, size: 'glow_big', scale: 1.5, lift: 50, flicker: false },
  deadtree: { tint: 0x9affe8, size: 'glow_mid', scale: 1, lift: 50, flicker: false },
};
const ZONE: Record<ZoneLook, number> = { slam: 0xff5a3c, bolt: 0xffe45c, fire: 0xff8a3c, rock: 0xd99a6a, ring: 0xff7a5a, charge: 0xff5a3c };
const SHOT_GLOW: Record<string, number> = { soul: 0x8affe8, arrow: 0xffc0d0, fire: 0xffb06a, spark: 0xcfe0ff, yarn: 0xffb0a0, shard: 0xffffff };

/** Draws a World. It never changes one. */
export class Stage extends Phaser.Scene {
  onFrame: (dt: number) => void = () => {};
  private readonly whenReady: (stage: Stage) => void;
  private light!: Lighting;
  private fx!: Fx;
  private mood!: Mood;
  private hero!: HeroView;
  private foes = new Map<number, FoeView>();
  private shots = new Map<number, Phaser.GameObjects.Image>();
  private tall: Phaser.GameObjects.Image[] = [];
  private lamps: { x: number; y: number; kind: PropKind }[] = [];
  private flames: Phaser.GameObjects.Image[] = [];
  private vases: Phaser.GameObjects.Image[] = [];
  private chests: Phaser.GameObjects.Image[] = [];
  private posts: Phaser.GameObjects.Image[] = [];
  private people: Phaser.GameObjects.Image[] = [];
  private pickups: Phaser.GameObjects.Image[] = [];
  private portal!: Phaser.GameObjects.Image;
  private deep!: Phaser.GameObjects.TileSprite;
  private foam!: Phaser.GameObjects.TileSprite;
  private rays!: Phaser.GameObjects.Graphics;
  private drift: { image: Phaser.GameObjects.Image; x: number; y: number; seed: number }[] = [];
  private clock = 0;
  private shake = 0;
  private flash = 0;
  private punch = 0;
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
    this.whenReady(this);
  }

  override update(_time: number, delta: number): void {
    this.onFrame(Math.min(delta, 100) / 1000);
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
    this.deep?.setSize(this.view.w + 4, this.view.h + 4);
    this.foam?.setSize(this.view.w + 4, this.view.h + 4);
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
    this.pickups = [];
    this.mood = MOODS[realm.id];
    this.size = { w: realm.width * PX, h: realm.height * PX };
    this.deep = this.add.tileSprite(0, 0, this.view.w + 4, this.view.h + 4, `${realm.id}_deep`).setOrigin(0).setDepth(DEPTH.deep);
    this.foam = this.add.tileSprite(0, 0, this.view.w + 4, this.view.h + 4, `${realm.id}_foam`).setOrigin(0).setDepth(DEPTH.foam);
    this.add.image(0, 0, realm.id).setOrigin(0).setDepth(DEPTH.ground);
    this.light.resize(this.view.w, this.view.h);
    this.fx = new Fx(this);
    this.rays = this.add.graphics().setDepth(DEPTH.rays).setBlendMode(Phaser.BlendModes.ADD);

    for (const [i, { kind, at }] of realm.props.entries()) {
      const image = this.stand(kind === 'olive' && i % 2 ? 'olive_1' : kind, at, 4).setFlipX(['olive', 'cypress', 'rock', 'mushroom', 'crystal', 'deadtree', 'cloudbush', 'skulls'].includes(kind) && i % 3 === 0);
      if (TALL.includes(kind)) this.tall.push(image);
      if (kind !== 'temple' && kind !== 'bed') this.add.image(at.x * PX, at.y * PX, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(Math.max(0.8, image.width / 34), 1);
      if (LIT[kind]) this.lamps.push({ x: at.x * PX, y: at.y * PX, kind });
      if (kind === 'brazier') this.flames.push(this.add.image(at.x * PX, at.y * PX - 20, ATLAS, 'flame_0').setOrigin(0.5, 1).setDepth(DEPTH.standing(at.y * PX) + 0.1));
    }
    this.vases = realm.vases.map((at, i) => this.stand(`vase_${i % 3}`, at, 3));
    this.chests = realm.chests.map((c) => this.stand('chest', c.at, 4));
    this.posts = realm.posts.map((at) => this.stand('post', at, 6));
    this.people = realm.people.map((q) => this.stand(`${q.id}_0`, q.at, 3));
    this.portal = this.add.image(realm.exit.x * PX, realm.exit.y * PX, ATLAS, 'portal').setDepth(DEPTH.floor).setVisible(false);
    this.hero = new HeroView(this);
    this.drift = Array.from({ length: this.mood.drift.count }, (_, i) => ({ image: this.add.image(0, 0, ATLAS, this.mood.drift.sprite).setTint(this.mood.drift.tints[i % this.mood.drift.tints.length]!).setDepth(DEPTH.effects - 0.5), x: Math.random() * 800, y: Math.random() * 500, seed: Math.random() * 9 }));
    this.snap(w.hero.at);
  }

  private stand(sprite: string, at: Vec, sink: number): Phaser.GameObjects.Image {
    const y = Math.round(at.y * PX);
    return this.add.image(Math.round(at.x * PX), y + sink, ATLAS, sprite).setOrigin(0.5, 1).setDepth(DEPTH.standing(y));
  }

  jolt(pixels: number): void {
    if (!this.calm) this.shake = Math.max(this.shake, pixels);
  }

  /** Reacts to one thing the rules say happened. */
  react(e: SimEvent, w: World): void {
    const { fx } = this;
    switch (e.type) {
      case 'swing':
        if (e.weapon === 'fork') for (const s of [-0.12, 0, 0.12]) fx.bolt(e.at, { x: e.at.x + Math.cos(e.angle + s) * e.reach, y: e.at.y + Math.sin(e.angle + s) * e.reach }, 0xffe45c, 0.12);
        else if (e.weapon !== 'yarn') fx.slash(e.at, e.angle, e.reach * 0.96, e.arc, SLASH[e.weapon], e.stage % 2 === 0 ? 1 : -1, e.stage === 2 ? 0.24 : 0.17);
        if (e.stage === 2) this.jolt(1.5);
        break;
      case 'special':
        this.jolt(5);
        this.flash = 0.12;
        fx.ripple(e.at, 3, SLASH[e.weapon][1], 0.4);
        if (e.weapon === 'opener') for (let i = 0; i < 6; i++) this.time.delayedCall(i * 135, () => fx.slash(w.hero.at, i * 1.9, 2.3, 2.6, SLASH.opener, 1, 0.2));
        break;
      case 'hurtFoe':
        fx.number(e.at, String(e.amount), e.big ? 0xffd24a : 0xffffff, e.big ? 2 : 1);
        fx.burst(e.at, e.big ? 10 : 5, [0xffffff, 0xffe08a, 0xff9a4a], { angle: e.angle, spread: 1.3, speed: e.big ? 130 : 90, lift: 12, life: 0.3 });
        fx.bit('star', e.at.x * PX, e.at.y * PX - 12, { life: 0.14, scale: e.big ? 2 : 1.3, add: true });
        if (e.big) this.jolt(3);
        break;
      case 'foeDown': {
        const bits = { pot: [0xc86a3c, 0xec9558, 0x8f3f2c], snake: [0x6fd08a, 0x2f8a5b], bones: [0xf0e6d0, 0xcdbda4], shade: [0xa5f2dc, 0x4fc8b8], harpy: [0xe58fae, 0xb0558a], cherub: [0xffffff, 0xffd766], statue: [0xb9b3d2, 0xe5b040] }[e.kind as 'pot'] ?? [0xffffff, 0xffe08a];
        fx.burst(e.at, 18, bits, { speed: 110, up: 50, gravity: 260, life: 0.8, sprite: ['shard'] });
        fx.burst(e.at, 8, [0xffffff, 0xffe8b0], { speed: 40, up: 30, gravity: -30, life: 0.7, sprite: ['puff_1', 'puff_2', 'puff_3'] });
        fx.ripple(e.at, 1.6, 0xffe8b0, 0.3);
        this.jolt(2.5);
        break;
      }
      case 'hurtHero':
        fx.number(e.at, `-${e.amount}`, 0xff5a4a, 2);
        fx.burst(e.at, 8, [0xff5a4a, 0xffffff], { speed: 80 });
        this.jolt(5);
        this.flash = -0.2;
        break;
      case 'heroDown': this.jolt(8); break;
      case 'saved': fx.ripple(w.hero.at, 5, 0xffe08a, 0.6); this.flash = 0.3; break;
      case 'dash': fx.burst(e.at, 7, [0xffffff, 0xe8dcc8], { speed: 40, up: 6, gravity: 0, life: 0.35, lift: 1, sprite: ['puff_1', 'puff_2', 'puff_3'] }); break;
      case 'pop': fx.burst(e.at, 6, [SHOT_GLOW[e.look] ?? 0xffffff, 0xffffff], { speed: 60, gravity: 0, life: 0.25 }); break;
      case 'boom': this.boom(e.at, e.look, e.r); break;
      case 'blink':
        for (const at of [e.from, e.to]) fx.burst(at, 10, [0xa5f2dc, 0x4fc8b8, 0xffffff], { speed: 50, gravity: -40, up: 10, life: 0.5 });
        break;
      case 'zap': fx.bolt(e.from, e.to, 0xffe45c, 0.22); break;
      case 'vase': {
        fx.burst(e.at, 12, [0xc86a3c, 0xec9558, 0x3f8a96, 0xfbe6bc], { speed: 80, up: 50, gravity: 280, life: 0.7, sprite: 'shard' });
        fx.burst(e.at, 4, [0xffe08a], { speed: 30, up: 30, gravity: -20, life: 0.6, sprite: 'star' });
        break;
      }
      case 'chest':
        fx.burst(e.at, 26, [0xffe08a, 0xffffff, 0xf2c14e], { speed: 90, up: 90, gravity: 160, life: 1.1, sprite: 'star' });
        fx.ripple(e.at, 4, 0xffe08a, 0.7);
        this.flash = 0.2;
        break;
      case 'post': fx.burst(e.at, 16, [0x9affb0, 0xffffff, 0xffe08a], { speed: 40, up: 60, gravity: -30, life: 1, sprite: 'star' }); fx.ripple(e.at, 3, 0x9affb0, 0.6); break;
      case 'eat': fx.number(w.hero.at, `+${e.amount}`, 0x8af0a0, 2); fx.burst(w.hero.at, 10, [0x8af0a0, 0xffffff], { speed: 30, up: 50, gravity: -20, life: 0.8, sprite: 'star' }); break;
      case 'level':
        this.flash = 0.25;
        fx.ripple(w.hero.at, 5, 0xffe08a, 0.7);
        fx.burst(w.hero.at, 30, [0xffe08a, 0xffffff, 0xffb43c], { speed: 110, up: 60, gravity: 100, life: 1, sprite: 'star' });
        break;
      case 'gate': fx.ripple(e.at, 4, 0xffe08a, 0.6); this.jolt(4); break;
      case 'wave':
        for (const at of e.spots) { fx.ripple(at, 1.6, 0xff7a5a, 0.5); fx.burst(at, 12, [0x8a6448, 0xd9c39c, 0xffffff], { speed: 60, up: 60, gravity: 200, life: 0.7 }); }
        this.jolt(4);
        break;
      case 'bossPhase': this.jolt(9); this.flash = 0.3; break;
      case 'bossStun': fx.burst(bossOf(w)!.at, 10, [0xffe08a, 0xffffff], { speed: 60, lift: 50, up: 30, gravity: 40, life: 1, sprite: 'star' }); break;
      case 'bossDown':
        this.jolt(12);
        this.flash = 0.6;
        for (let i = 0; i < 5; i++) this.time.delayedCall(i * 170, () => { fx.burst({ x: e.at.x + (Math.random() - 0.5) * 3, y: e.at.y + (Math.random() - 0.5) * 2 }, 22, [0xffe08a, 0xffffff, 0xff9a4a], { speed: 150, up: 80, life: 1.1, sprite: ['star', 'puff_2'] }); this.jolt(6); });
        break;
      default:
    }
  }

  private boom(at: Vec, look: ZoneLook, r: number): void {
    const { fx } = this;
    if (look === 'bolt') {
      if (r < 5) fx.bolt({ x: at.x + 1, y: at.y - 9 }, at, 0xffe45c, 0.24);
      fx.burst(at, 10, [0xfff6b0, 0xffe45c, 0x8fb0ff], { speed: 100, life: 0.35 });
      this.flash = Math.max(this.flash, 0.1);
      this.jolt(3);
    } else if (look === 'rock' || look === 'slam') {
      fx.ripple(at, r * 1.15, 0xffe0b0, 0.35);
      fx.burst(at, 16, [0x8a6448, 0xd9c39c, 0xb99c74], { speed: 100, up: 60, gravity: 260, life: 0.6, lift: 2 });
      this.jolt(look === 'slam' ? 6 : 3);
    } else if (look === 'fire') fx.burst(at, r > 3 ? 14 : 3, [0xff6a2c, 0xffb43c, 0xfff0a0], { speed: 30, up: 40, gravity: -60, life: 0.5, lift: 2 });
    else if (look === 'ring') this.jolt(3);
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
    const flow = { ruins: [5, 2], below: [3, 1.4], above: [9, 1] }[w.realm.id] as [number, number];
    this.deep.setPosition(Math.floor(scrollX) - 1, Math.floor(scrollY) - 1).setTilePosition(Math.floor(scrollX * 0.82 + t * flow[0]), Math.floor(scrollY * 0.82 + t * flow[1]));
    this.foam.setPosition(this.deep.x, this.deep.y).setTilePosition(Math.floor(scrollX * 0.9 - t * flow[0] * 1.6), Math.floor(scrollY * 0.9 + t * flow[1] * 2));

    this.fx.begin();
    this.drawZones(w);
    this.drawGates(w);
    this.fx.draw(dt);
    this.drawPointer(w);
    this.drawLight(w);
    this.drawAir(dt);
    this.flash = Math.abs(this.flash) < 0.01 ? 0 : this.flash - Math.sign(this.flash) * dt * 0.9;
    if (this.flash !== 0 && !this.calm) this.fx.pen.fillStyle(this.flash > 0 ? 0xffffff : 0xff2a1a, Math.min(0.5, Math.abs(this.flash))).fillRect(scrollX - 2, scrollY - 2, this.view.w + 4, this.view.h + 4);
    if (w.hero.napping && Math.random() < dt * 1.6) this.fx.bit('z', this.hero.at.x + 8, this.hero.at.y - 14, { vx: 8, vy: -14, life: 1.6, tint: 0xffffff });
    if (w.hero.dash && Math.random() < dt * 50) this.fx.bit(['puff_1', 'puff_2', 'puff_3'], this.hero.at.x, this.hero.at.y - 6, { life: 0.3, tint: 0xff8a6a, alpha: 0.7, depth: DEPTH.standing(this.hero.at.y) - 1 });
  }

  private drawFoes(w: World, alpha: number, dt: number): void {
    const here = new Set<number>();
    for (const foe of w.foes) {
      if (foe.hp <= 0 && foe.kind !== w.realm.boss.kind) continue;
      if (foe.hp <= 0 && w.phase === 'done') continue;
      here.add(foe.id);
      let view = this.foes.get(foe.id);
      if (!view) this.foes.set(foe.id, (view = new FoeView(this, foe, w.time > 0.1)));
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
      if (Math.random() < dt * 24) this.fx.bit('puff_3', image.x, image.y, { life: 0.3, tint: SHOT_GLOW[s.look]!, depth: DEPTH.effects - 2 });
      if (s.look === 'yarn') this.fx.pen.lineStyle(1, 0xf4524d, 0.9);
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
    this.flames.forEach((f, i) => f.setFrame(`flame_${Math.floor(this.clock * 9 + i) % 4}`));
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

  private drawZones(w: World): void {
    const { fx } = this;
    for (const z of w.zones) {
      const color = z.mine ? (z.look === 'bolt' ? 0xffe45c : z.look === 'fire' ? 0xff8a3c : 0x8fd8ff) : ZONE[z.look];
      const warning = z.warn > 0;
      const near = warning ? 1 - z.warn / z.warnFor : 1;
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * 22);
      if (z.shape === 'circle') {
        if (warning && !z.mine) {
          fx.disc(z.at, z.r, color, 0.16 + near * 0.12);
          fx.disc(z.at, z.r * near, color, 0.26);
          fx.hoop(fx.floor, z.at, z.r, 0xffffff, 0.4 + pulse * 0.5, 2, 4);
          if (z.look === 'rock') {
            const y = z.at.y * PX - z.warn * 260;
            fx.pen.fillStyle(0x5a4238, 1).fillRect(z.at.x * PX - 8, y - 14, 16, 14).fillStyle(0xb99c74, 1).fillRect(z.at.x * PX - 7, y - 13, 11, 6);
          }
        } else if (!warning) fx.disc(z.at, z.r, z.look === 'fire' ? 0xffb43c : 0xffffff, 0.55 * (1 - z.live / z.liveFor));
        if (z.look === 'fire' && !warning && Math.random() < 0.5) fx.bit('flame_1', z.at.x * PX + (Math.random() - 0.5) * 14, z.at.y * PX, { life: 0.3, vy: -20, scale: 0.6 });
      } else if (z.shape === 'ring') {
        if (warning) fx.hoop(fx.floor, z.at, 0.6 + near, color, 0.8, 2, 4);
        else {
          const r = ringEdge(z);
          const fade = 1 - (z.live / z.liveFor) * 0.55;
          for (const [d, c, s] of [[0, 0xffffff, 3], [-0.18, color, 3], [-0.38, color, 2]] as const) if (r + d > 0.2) fx.hoop(fx.floor, z.at, r + d, c, fade * (d === 0 ? 1 : 0.7), s, 4);
        }
      } else if (warning) {
        fx.lane(z.at, z.angle, z.r, z.width, color, 0.18 + near * 0.16);
        fx.lane(z.at, z.angle, z.r * near, z.width * 0.5, color, 0.24);
      } else if (z.look === 'bolt') fx.bolt(z.at, { x: z.at.x + Math.cos(z.angle) * z.r, y: z.at.y + Math.sin(z.angle) * z.r }, 0xffe45c, 0.08);
      else if (z.look === 'fire') {
        fx.lane(z.at, z.angle, z.r, z.width, 0xff8a3c, 0.6 * (1 - z.live / z.liveFor));
        for (let k = 0; k < 3; k++) { const d = Math.random() * z.r; fx.bit(`flame_${k}`, (z.at.x + Math.cos(z.angle) * d) * PX, (z.at.y + Math.sin(z.angle) * d) * PX, { life: 0.35, vy: -26, depth: DEPTH.effects - 1 }); }
      }
    }
    for (const s of w.shots) {
      if (s.look !== 'yarn') continue;
      const [a, b] = [this.hero.at, { x: s.at.x * PX, y: s.at.y * PX - 8 }];
      fx.pen.fillStyle(0xf4524d, 0.95);
      const n = Math.ceil(dist(a, b) / 3);
      for (let i = 0; i < n; i++) fx.pen.fillRect(Math.round(lerp(a.x, b.x, i / n)), Math.round(lerp(a.y - 8, b.y, i / n) + Math.sin((i / n) * Math.PI) * 4), 1, 1);
    }
  }

  /** Divine red tape: gold ropes of light until the room is clear. */
  private drawGates(w: World): void {
    const bars = [...w.gates.filter((g) => !g.open), ...(w.arenaGate.some((s) => s.on) ? [w.gates.at(-1)!] : [])];
    for (const g of bars) {
      const n = Math.ceil(dist(g.from, g.to) * PX / 3);
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const x = lerp(g.from.x, g.to.x, t) * PX;
          const y = lerp(g.from.y, g.to.y, t) * PX - 6 - k * 9 + Math.sin(this.clock * 5 + i * 0.5 + k * 2) * 1.6;
          this.fx.pen.fillStyle(i % 3 === 0 ? 0xffffff : k === 1 ? 0xffb43c : 0xffe08a, 0.85).fillRect(Math.round(x), Math.round(y), 2, 2);
        }
      }
      for (const end of [g.from, g.to]) this.fx.pen.fillStyle(0x8a5a2c, 1).fillRect(end.x * PX - 2, end.y * PX - 30, 5, 32).fillStyle(0xf2c868, 1).fillRect(end.x * PX - 2, end.y * PX - 30, 2, 32).fillRect(end.x * PX - 4, end.y * PX - 34, 9, 5);
    }
  }

  /** A paw print at the edge of the screen, towards whatever needs doing next. */
  private drawPointer(w: World): void {
    if (w.phase !== 'playing' || w.foes.some((f) => f.awake && f.hp > 0 && dist(f.at, w.hero.at) < 10)) return;
    const room = [1, 3].find((r) => w.foes.some((f) => f.room === r && f.hp > 0));
    const goal = w.bossDown ? w.realm.exit : room ? w.foes.filter((f) => f.room === room && f.hp > 0).sort((a, b) => dist(a.at, w.hero.at) - dist(b.at, w.hero.at))[0]!.at : w.realm.boss.at;
    const d = dist(goal, w.hero.at);
    if (d < 6) return;
    const a = Math.atan2(goal.y - w.hero.at.y, goal.x - w.hero.at.x);
    const out = 30 + Math.sin(this.clock * 5) * 3;
    const [x, y] = [this.hero.at.x + Math.cos(a) * out, this.hero.at.y - 8 + Math.sin(a) * out];
    const { pen } = this.fx;
    for (const [dx, dy, c] of [[1, 1, 0x1a1230], [0, 0, 0xffe08a]] as const) {
      pen.fillStyle(c, 0.9);
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      pen.fillPoints([new Phaser.Math.Vector2(x + ux * 6 + dx, y + uy * 6 + dy), new Phaser.Math.Vector2(x - ux * 3 - uy * 5 + dx, y - uy * 3 + ux * 5 + dy), new Phaser.Math.Vector2(x - ux + dx, y - uy + dy), new Phaser.Math.Vector2(x - ux * 3 + uy * 5 + dx, y - uy * 3 - ux * 5 + dy)], true);
    }
  }

  private drawLight(w: World): void {
    const { scrollX, scrollY } = this.cameras.main;
    const { light, mood } = this;
    const t = this.clock;
    light.begin(scrollX, scrollY, w.omens.includes('fog') ? mood.fog : mood.ambient);
    light.glow('glow_big', this.hero.at.x, this.hero.at.y - 8, mood.hero, 0.9, w.omens.includes('fog') ? 1.1 : 1.3);
    for (const lamp of this.lamps) {
      const l = LIT[lamp.kind]!;
      light.glow(l.size, lamp.x, lamp.y - l.lift * 0.4, l.tint, l.flicker ? 0.86 + Math.sin(t * 11 + lamp.x) * 0.08 + Math.sin(t * 23 + lamp.y) * 0.05 : 0.8 + Math.sin(t * 2 + lamp.x) * 0.1, l.scale);
    }
    for (const c of w.realm.chests) light.glow('glow_mid', c.at.x * PX, c.at.y * PX - 6, 0xffe6a0, 0.7 + Math.sin(t * 3) * 0.15);
    for (const p of w.realm.posts) light.glow('glow_mid', p.x * PX, p.y * PX - 16, p === w.lastPost ? 0xffe6a0 : 0xd8c8ff, 0.8);
    if (w.sinceBoss > LAST_WORDS) light.glow('glow_big', w.realm.exit.x * PX, w.realm.exit.y * PX, 0xfff0b0, 1);
    for (const s of w.shots) light.glow('glow_mid', s.at.x * PX, s.at.y * PX - 6, SHOT_GLOW[s.look]!, 0.9, 0.8);
    for (const z of w.zones) if (z.warn <= 0 || z.look === 'bolt') light.glow(z.r > 2 ? 'glow_big' : 'glow_mid', z.at.x * PX, z.at.y * PX, z.look === 'bolt' ? 0xfff6c0 : 0xffc89a, 0.9, 1.2);
    for (const f of w.foes) {
      if (f.kind === 'shade') light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 14, 0xa0fff0, 0.7);
      if (f.kind in { terry: 1, gravy: 1, bronton: 1 } && f.awake) light.glow('glow_big', f.at.x * PX, f.at.y * PX - 24, f.kind === 'bronton' ? 0xfff0c0 : 0xffd8b8, 0.85, 1.2);
    }
    light.end();
  }

  private drawAir(dt: number): void {
    const { scrollX, scrollY } = this.cameras.main;
    const { drift, rays } = this.mood;
    const [w, h] = [this.view.w + 40, this.view.h + 40];
    for (const d of this.drift) {
      d.x += (drift.vx + Math.sin(this.clock * 0.9 + d.seed) * 9) * dt;
      d.y += (drift.vy + Math.cos(this.clock * 1.3 + d.seed) * 5) * dt;
      // Wrapped around the camera, so there's always some about.
      d.image.setPosition(scrollX - 20 + ((((d.x - scrollX * 0.9) % w) + w) % w), scrollY - 20 + ((((d.y - scrollY * 0.9) % h) + h) % h)).setAlpha(0.35 + 0.45 * Math.sin(this.clock * 2 + d.seed) ** 2).setRotation(drift.sprite === 'leaf' ? this.clock + d.seed : 0);
    }
    this.rays.clear();
    if (rays === null) return;
    for (let i = 0; i < 5; i++) {
      const x = scrollX + ((((i * 170 - scrollX * 0.35 + this.clock * 4) % (w + 200)) + w + 200) % (w + 200)) - 60;
      const wide = 26 + (i % 3) * 18;
      this.rays.fillStyle(rays, 0.045 + 0.025 * Math.sin(this.clock * 0.6 + i * 2));
      this.rays.fillPoints([new Phaser.Math.Vector2(x, scrollY - 4), new Phaser.Math.Vector2(x + wide, scrollY - 4), new Phaser.Math.Vector2(x + wide - 130, scrollY + this.view.h + 4), new Phaser.Math.Vector2(x - 150, scrollY + this.view.h + 4)], true);
    }
  }

  private moveCamera(w: World, dt: number, focus: Vec | null): void {
    const { w: vw, h: vh, zoom } = this.view;
    const { hero } = w;
    const boss = bossOf(w);
    let target: Vec = { x: this.hero.at.x + hero.vel.x * 3.4, y: this.hero.at.y - 10 + hero.vel.y * 2.4 };
    if (boss?.awake && boss.hp > 0) target = { x: lerp(this.hero.at.x, boss.at.x * PX, 0.36), y: lerp(this.hero.at.y, boss.at.y * PX, 0.36) - 14 };
    if (focus) target = { x: focus.x * PX, y: focus.y * PX - 20 };
    const pull = 1 - Math.exp(-(focus ? 3 : 5) * dt);
    this.look.x += (target.x - this.look.x) * pull;
    this.look.y += (target.y - this.look.y) * pull;
    this.shake = Math.max(0, this.shake - dt * 20);
    this.punch = Math.max(0, this.punch - dt * 4);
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

/** How long the world should hold its breath for a hit, in seconds. */
export function hitStop(e: SimEvent): number {
  if (e.type === 'hurtFoe') return e.big ? 0.075 : 0.032;
  if (e.type === 'foeDown') return 0.07;
  if (e.type === 'hurtHero') return 0.09;
  if (e.type === 'bossDown') return 0.35;
  if (e.type === 'saved') return HERO.mercy * 0.4;
  return 0;
}
