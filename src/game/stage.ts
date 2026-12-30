import Phaser from 'phaser';
import { ORDER } from '../content/realms.ts';
import { clamp, dist, lerp } from '../sim/geometry.ts';
import { PROP_R } from '../sim/tuning.ts';
import type { PropKind, RealmDef, RealmId, SimEvent, Vec } from '../sim/types.ts';
import { bossOf, LAST_WORDS, type World } from '../sim/world.ts';
import { FOOT } from '../shared/spriteSize.ts';
import { FoeView, Follower, HeroView } from './actors.ts';
import { ATLAS, DEPTH, loadArt, loadRealm, MOODS, PX, VFX, type Mood } from './art.ts';
import { Critters } from './critters.ts';
import { Fx } from './fx.ts';
import { Grass } from './grass.ts';
import { Guide, nextGoal } from './guide.ts';
import { weatherAt, type Weather } from './hours.ts';
import { Lens } from './lens.ts';
import { Lighting } from './lighting.ts';
import { drawChampions, drawFriends, drawGates, drawHealth, drawPointer, drawZones, SHOT_GLOW } from './marks.ts';
import { react } from './react.ts';
import { Sea } from './sea.ts';
import { Sky } from './sky.ts';

/** Scenery big enough to hide a cat behind. */
const TALL: PropKind[] = ['column', 'olive', 'cypress', 'temple', 'deadtree', 'coffin', 'goldcolumn', 'cloudbush', 'harp', 'bed', 'lamp', 'spike', 'bust', 'blossom', 'topiary', 'fountain', 'victim', 'lantern', 'arch', 'furnace', 'chains', 'cog', 'house', 'stall', 'well', 'gazebo', 'crane', 'bookcase', 'globe', 'pipes', 'wall', 'hedgewall', 'bonewall', 'cloudwall', 'tomb'];
/** Too wide or too odd a shape to throw a long shadow. */
const FLAT: PropKind[] = ['temple', 'bed', 'fountain', 'arch', 'slipper', 'altar', 'furnace', 'house', 'stall', 'boat', 'gazebo', 'bookcase', 'wall', 'hedgewall', 'bonewall', 'cloudwall', 'bench'];
const EITHER_WAY: PropKind[] = ['olive', 'cypress', 'rock', 'mushroom', 'crystal', 'deadtree', 'cloudbush', 'skulls', 'blossom', 'rosebush', 'topiary', 'lavarock', 'victim', 'anvil', 'swords', 'stall', 'boat', 'bench', 'hive', 'tomb', 'cart', 'crane'];
/** Scenery that comes in more than one version, and how many. */
const KINDS: Partial<Record<PropKind, number>> = { olive: 2, blossom: 2, victim: 3, house: 2 };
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
/** Side of a square of scenery that's shown or hidden together, in tiles. */
const PLOT = 10;
/** Things further than this from the middle of the picture don't get one, in tiles. */
const NEARBY = 27;
/** How far apart kittens follow, in steps of his trail. */
const APART = 7;
/** Things that happen to one cat, or because of him. */
const PERSONAL: SimEvent['type'][] = ['swing', 'special', 'hurtHero', 'saved', 'dash', 'eat', 'post', 'level', 'treat', 'nap', 'floored', 'revived', 'heal', 'hurtFoe', 'clang'];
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
  /** The sun as it is right now. Every shadow reads from this one. */
  sun: { angle: number; length: number; alpha: number } | null = null;
  /** Everyone playing, and which of them is you. */
  cats: HeroView[] = [];
  hero!: HeroView;
  private foes = new Map<number, FoeView>();
  private shots = new Map<number, Phaser.GameObjects.Image>();
  /** Scenery by plot. Only the plots on screen are switched on. */
  private plots = new Map<number, Phaser.GameObjects.Image[]>();
  private shown = new Set<number>();
  private corner = '';
  private casts = new Set<Phaser.GameObjects.Image>();
  private tall: Phaser.GameObjects.Image[] = [];
  /** Landmarks out at sea, and what the water makes of them. */
  private far: { image: Phaser.GameObjects.Image; echo: Phaser.GameObjects.Image | null; y: number; ride: number }[] = [];
  private cages: { cage: Phaser.GameObjects.Image; kitten: Phaser.GameObjects.Image | null }[] = [];
  /** Actors in a scene, in world pixels, so scenery can get out of their way too. */
  extras: Vec[] = [];
  private crumb: Follower | null = null;
  private kittens: Follower[] = [];
  /** Where he's just been, in world pixels. The kittens walk in his footsteps. */
  private trail: Vec[] = [];
  private critters!: Critters;
  private guide!: Guide;
  private arrow: { at: number; way: number | null } = { at: -1, way: null };
  private weather!: Weather;
  /** How fast the floor is going, from 0 to 1. */
  private speed = 0;
  /** How far along the road the light thinks he is. Catches up slowly, so it never jumps. */
  private hour = 0;
  private untilThunder = 6;
  /** Called when there's thunder, and when a kitten wants to be found. */
  onNoise: (what: 'thunder' | 'mew', at: Vec) => void = () => {};
  private untilMew = 3;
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
    this.sky = new Sky(this, this.weather, this.view.w, this.view.h);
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

  /** Lets go of the pictures of everywhere but these. They're most of the memory the game uses. */
  forget(but: RealmId[]): void {
    for (const id of ORDER) if (!but.includes(id)) for (const key of [id, `${id}-mirror`, `${id}-shore`]) if (this.textures.exists(key)) this.textures.remove(key);
  }

  /** Puts up a whole realm. */
  build(w: World): void {
    const { realm } = w;
    this.children.removeAll(true);
    this.foes.clear();
    this.shots.clear();
    this.plots.clear();
    this.shown.clear();
    this.casts.clear();
    this.corner = '';
    this.kittens = [];
    this.trail = [];
    this.crumb = null;
    this.tall = [];
    this.lamps = [];
    this.flames = [];
    this.fountains = [];
    this.trees = [];
    this.pickups = [];
    this.mood = MOODS[realm.id];
    this.size = { w: realm.width * PX, h: realm.height * PX };
    this.realm = realm;
    this.guide = new Guide(w);
    this.hour = 0;
    this.speed = 0;
    this.arrow = { at: -1, way: null };
    this.weather = weatherAt(realm.id, 0);
    this.sun = this.mood.sun && { ...this.weather.sun };
    this.sea = null;
    this.sky = null;
    this.openAir(realm);
    this.clippings = CLIPPINGS[realm.id];
    this.lens.color = 1;
    this.add.image(0, 0, realm.id).setOrigin(0).setDepth(DEPTH.ground);
    this.light.resize(this.view.w, this.view.h);
    this.fx = new Fx(this);

    const wet = this.textures.exists(`${realm.id}-mirror`);
    this.far = realm.far.map(({ kind, at }) => ({ echo: wet ? this.add.image(at.x * PX, at.y * PX, ATLAS, `far_${kind}`).setOrigin(0.5, 0.035).setFlipY(true).setTint(0x5a94ac).setAlpha(0.42).setDepth(-2.2) : null, image: this.add.image(at.x * PX, at.y * PX, ATLAS, `far_${kind}`).setOrigin(0.5, 0.965).setDepth(-2 + at.y / 1000), y: at.y * PX, ride: ['ship', 'moonboat', 'whale'].includes(kind) ? 2.4 : 0 }));
    for (const [i, { kind, at }] of realm.props.entries()) {
      const n = i % (KINDS[kind] ?? 1);
      const frame = n > 0 ? `${kind}_${n}` : kind;
      const image = this.stand(frame, at, 4).setFlipX(EITHER_WAY.includes(kind) && i % 3 === 0);
      const plot = this.plot(at);
      plot.push(image);
      if (this.sun && !FLAT.includes(kind)) {
        const cast = this.add.image(image.x, image.y - 3, ATLAS, frame).setOrigin(0.5, 1).setFlipX(image.flipX).setTint(0x140f28).setTintMode(1).setDepth(DEPTH.shadow);
        this.casts.add(cast);
        plot.push(cast);
      }
      if (kind === 'blossom') this.trees.push({ x: image.x, y: image.y - 50 });
      if (kind === 'fountain') this.fountains.push(image);
      if (TALL.includes(kind)) this.tall.push(image);
      if (!['temple', 'bed', 'arch', 'fountain', 'house', 'gazebo', 'wall', 'hedgewall', 'bonewall', 'cloudwall'].includes(kind)) plot.push(this.add.image(at.x * PX, at.y * PX, ATLAS, 'shadow').setDepth(DEPTH.shadow).setScale(Math.max(0.8, image.width / 34), 1));
      if (LIT[kind]) this.lamps.push({ x: at.x * PX, y: at.y * PX, kind });
      if (kind === 'brazier') this.flames.push(this.add.image(at.x * PX, at.y * PX - 19, VFX, 'fx_flame_0').setOrigin(0.5, 1).setScale(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.standing(at.y * PX) + 0.1));
    }
    for (const t of realm.traps) this.plot(t.at).push(this.add.image(t.at.x * PX, t.at.y * PX, ATLAS, `trap_${t.kind}`).setDepth(DEPTH.shadow - 0.5));
    for (const plot of this.plots.values()) for (const image of plot) image.setVisible(false);
    this.cages = realm.cages.map(({ at, coat }) => ({ cage: this.stand('cage', at, 6), kitten: this.stand(`kit_${coat}_sit_0`, at, 0).setDepth(DEPTH.standing(at.y * PX) - 0.3) }));
    this.treats = realm.treats.map(({ at }) => this.add.image(at.x * PX, at.y * PX, ATLAS, 'treat').setDepth(DEPTH.standing(at.y * PX)));
    this.vases = realm.vases.map((at, i) => this.stand(`vase_${i % 3}`, at, 3));
    this.chests = realm.chests.map((c) => this.stand('chest', c.at, 4));
    this.posts = realm.posts.map((at) => this.stand('post', at, 6));
    this.people = realm.people.map((q) => this.stand(`${q.id}_0`, q.at, 3));
    this.portal = this.add.image(realm.exit.x * PX, realm.exit.y * PX, ATLAS, 'portal').setDepth(DEPTH.floor).setVisible(false);
    // Which tiles have something standing on them, so each tuft only has to ask about its own.
    const taken = new Map<number, { at: Vec; rx: number; ry: number }[]>();
    for (const t of [...realm.props.map((p) => ({ at: p.at, rx: Math.max(0.5, PROP_R[p.kind]), ry: Math.max(0.35, PROP_R[p.kind] * 0.7) })), ...realm.traps.map((q) => ({ at: q.at, rx: 1, ry: 0.9 }))]) {
      for (let y = Math.floor(t.at.y - t.ry); y <= t.at.y + t.ry; y++) for (let x = Math.floor(t.at.x - t.rx); x <= t.at.x + t.rx; x++) { const key = y * realm.width + x; taken.set(key, [...(taken.get(key) ?? []), t]); }
    }
    this.grass = new Grass(this, realm, (x, y) => taken.get(Math.floor(y) * realm.width + Math.floor(x))?.some((t) => Math.abs(t.at.x - x) < t.rx && Math.abs(t.at.y - y) < t.ry) ?? false);
    if (this.lens.quality < 2) this.grass.limit = 240;
    this.cats = w.heroes.map((h) => new HeroView(this, this.sun, h.role));
    this.hero = this.cats[w.me]!;
    this.critters = new Critters(this, realm);
    // Whoever he'd already let out before he stopped for the day.
    for (const c of w.cages) if (!c.solid.on) this.follow(c.coat, w.hero.at);
    if (w.lastPost !== realm.start) this.settle(w);
    this.drift = this.mood.drift.flatMap((of) => Array.from({ length: of.count }, (_, i) => ({ image: this.add.image(0, 0, ATLAS, of.sprite).setTint(of.tints[i % of.tints.length]!).setScale(of.size ?? 1).setBlendMode(of.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setDepth(DEPTH.effects - 0.5), of, x: Math.random() * 800, y: Math.random() * 500, seed: Math.random() * 9 })));
    this.snap(w.hero.at);
  }

  private plot(at: Vec): Phaser.GameObjects.Image[] {
    const key = Math.floor(at.x / PLOT) + Math.floor(at.y / PLOT) * 1000;
    const found = this.plots.get(key) ?? [];
    this.plots.set(key, found);
    return found;
  }

  /** Switches scenery on as it comes into view, and off again behind. */
  private unveil(): void {
    const { scrollX, scrollY } = this.cameras.main;
    const side = PLOT * PX;
    // Things are drawn upwards from their feet, so look further down than up.
    const [x0, x1, y0, y1] = [Math.floor((scrollX - 60) / side), Math.floor((scrollX + this.view.w + 60) / side), Math.floor((scrollY - 40) / side), Math.floor((scrollY + this.view.h + 130) / side)];
    const corner = `${x0},${x1},${y0},${y1}`;
    if (corner !== this.corner) {
      this.corner = corner;
      const now = new Set<number>();
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.plots.has(x + y * 1000)) now.add(x + y * 1000);
      for (const key of this.shown) if (!now.has(key)) for (const image of this.plots.get(key)!) image.setVisible(false);
      for (const key of now) if (!this.shown.has(key)) for (const image of this.plots.get(key)!) image.setVisible(true);
      this.shown = now;
    }
    const { sun } = this;
    if (sun) for (const key of this.shown) for (const image of this.plots.get(key)!) if (this.casts.has(image)) image.setRotation(sun.angle).setScale(1, sun.length).setAlpha(sun.alpha);
  }

  /** Somebody to tag along. */
  follow(coat: string, at: Vec): void {
    this.kittens.push(new Follower(this, `kit_${coat}`, { x: at.x * PX, y: at.y * PX + 6 }, this.sun));
  }

  private stand(sprite: string, at: Vec, sink: number): Phaser.GameObjects.Image {
    const y = Math.round(at.y * PX);
    return this.add.image(Math.round(at.x * PX), y + sink, ATLAS, sprite).setOrigin(0.5, 1).setDepth(DEPTH.standing(y));
  }

  /** True while something is happening to somebody else, so it doesn't knock your own screen about. */
  elsewhere = false;

  jolt(pixels: number): void {
    if (this.elsewhere) return;
    if (!this.calm) this.shake = Math.max(this.shake, pixels);
  }

  react(e: SimEvent, w: World): void {
    const other = e.who !== undefined && e.who !== w.me && PERSONAL.includes(e.type);
    const { flash } = this;
    this.elsewhere = this.lens.elsewhere = other;
    react(this, e, other ? (Object.create(w, { hero: { value: w.heroes[e.who!]! } }) as World) : w);
    if (other) this.flash = flash;
    this.elsewhere = this.lens.elsewhere = false;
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
    w.heroes.forEach((h, i) => this.cats[i]!.draw(h, alpha, dt, h.down || w.phase === 'down' || w.phase === 'over', focus !== null));
    this.drawFoes(w, alpha, dt);
    this.drawThings(w);
    this.moveCamera(w, dt, focus);
    this.unveil();
    this.passTime(w, dt);
    const { scrollX, scrollY } = this.cameras.main;

    const t = this.clock;
    this.ride(w, dt);
    this.sea?.draw(scrollX, scrollY, t, this.weather);
    this.sky?.draw(scrollX, scrollY, t, this.weather);
    this.drawFriends(w, alpha, dt);
    const paws = this.cats.filter((_, i) => !w.heroes[i]!.gone).map((c) => c.at);
    const feet = [...paws, ...[...this.foes.values()].filter((f) => f.solid).map((f) => f.at)];
    this.grass.draw({ x: scrollX, y: scrollY, w: this.view.w, h: this.view.h }, t, dt, feet);

    this.fx.begin();
    drawChampions(this.fx, w, t);
    drawZones(this.fx, w, this.hero.at, t);
    drawGates(this.fx, w, t);
    const caught = this.fx.draw(dt, this.hero.at);
    if (caught > 0) this.onCaught(caught);
    drawHealth(this.fx, w, (kind) => FOOT[kind]!.ground);
    if (!focus) drawFriends(this.fx, w, this.cats, t, { x: scrollX, y: scrollY, w: this.view.w, h: this.view.h });
    if (!focus) {
      // The way changes slowly, so there's no need to ask on every frame.
      if (t > this.arrow.at + 0.2 || t < this.arrow.at) this.arrow = { at: t, way: this.guide.way(w.hero.at, w.goal ?? nextGoal(w)) };
      if (this.arrow.way !== null) drawPointer(this.fx, w, this.hero.at, t, this.arrow.way);
    }
    this.drawLight(w, dt);
    this.drawAir(dt);
    this.flash = Math.abs(this.flash) < 0.01 ? 0 : this.flash - Math.sign(this.flash) * dt * 0.9;
    if (this.flash !== 0 && !this.calm) this.fx.pen.fillStyle(this.flash > 0 ? 0xffffff : 0xff2a1a, Math.min(0.5, Math.abs(this.flash))).fillRect(scrollX - 2, scrollY - 2, this.view.w + 4, this.view.h + 4);
    if (w.hero.napping && Math.random() < dt * 1.6) this.fx.bit('z', this.hero.at.x + 8, this.hero.at.y - 14, { vx: 8, vy: -14, life: 1.6, tint: 0xffffff });
    for (const h of w.heroes) {
      const cat = this.cats[h.id]!;
      if (h.gone) continue;
      if ((h.dash || h.spin > 0) && Math.random() < dt * 42) this.fx.ghost(cat.sprite, h.relics.includes('cape') ? 0xff7a3c : 0x7fe8ff);
      const moving = Math.hypot(h.vel.x, h.vel.y) > 2 && !h.dash;
      if (moving && Math.random() < dt * 9) this.fx.bit('puff_3', cat.at.x + (Math.random() - 0.5) * 6, cat.at.y, { life: 0.4, vy: -7, tint: 0xf0e0c8, alpha: 0.5, depth: DEPTH.shadow });
    }
    const down = w.phase === 'down' || w.phase === 'over';
    this.lens.color += ((down ? 0.12 : 1) - this.lens.color) * Math.min(1, dt * (down ? 2.2 : 5));
    const tired = !focus && w.hero.hp > 0 && w.hero.hp < w.hero.maxHp * 0.3 ? 0.5 + 0.25 * Math.sin(t * 6) : 0;
    this.lens.draw(dt, t, this.view, { x: scrollX, y: scrollY }, { ...this.weather.grade, edge: this.weather.grade.edge + tired }, this.calm);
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
      if (Math.abs(foe.at.x * PX - this.look.x) > NEARBY * PX || Math.abs(foe.at.y * PX - this.look.y) > NEARBY * PX) continue;
      here.add(foe.id);
      let view = this.foes.get(foe.id);
      if (!view) this.foes.set(foe.id, (view = new FoeView(this, foe, w.time > 0.1 && foe.awake, this.sun)));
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
      image.setFrame(s.look === 'arrow' ? 'arrow' : s.look === 'yarn' ? 'w_yarn' : s.look === 'quill' ? 'quill' : s.look === 'shard' ? 'shard' : s.look === 'letter' ? `letter_${beat}` : `${s.look}_${beat}`).setPosition(lerp(s.prev.x, s.at.x, alpha) * PX, lerp(s.prev.y, s.at.y, alpha) * PX - 8);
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
    w.realm.treats.forEach((t, i) => this.treats[i]!.setVisible(w.treats.includes(t)).setY(t.at.y * PX - 9 + Math.round(Math.sin(this.clock * 3 + i) * 2.4)));
    for (const f of this.far) f.image.setY(Math.round(f.y + Math.sin(this.clock * 1.1 + f.y) * f.ride)).setAngle(f.ride ? Math.sin(this.clock * 0.8 + f.y) * 1.6 : 0);
    for (const f of this.far) f.echo?.setScale(1 + Math.sin(this.clock * 2.1 + f.y) * 0.012, 0.8 + Math.sin(this.clock * 1.3 + f.y) * 0.03);
    w.cages.forEach((c, i) => {
      const view = this.cages[i]!;
      if (view.kitten) view.kitten.setFrame(`kit_${c.coat}_sit_${Math.floor(this.clock * 3 + i) % 2}`).setFlipX(w.hero.at.x < c.at.x);
      if (c.solid.on || !view.kitten) return;
      view.kitten.destroy();
      view.kitten = null;
      view.cage.setFrame('cage_open');
    });
    while (this.pickups.length < w.pickups.length) this.pickups.push(this.add.image(0, 0, ATLAS, 'sardine'));
    this.pickups.forEach((image, i) => {
      const p = w.pickups[i];
      image.setVisible(p !== undefined);
      if (p) image.setPosition(p.at.x * PX, p.at.y * PX - 6 + Math.sin(this.clock * 4 + i) * 2).setDepth(DEPTH.standing(p.at.y * PX));
    });
    const hiders = [...this.cats.map((c) => c.at), ...this.extras, ...[...this.foes.values()].map((f) => f.at)];
    for (const image of this.tall) {
      if (!image.visible) continue;
      const hiding = hiders.some((f) => f.y < image.y - 3 && f.y > image.y - image.height && Math.abs(f.x - image.x) < image.width / 2 + 3);
      image.setAlpha(image.alpha + ((hiding ? 0.2 : 1) - image.alpha) * 0.16);
    }
  }

  /** Some floors are going somewhere. Everything else goes past. */
  private ride(w: World, dt: number): void {
    const here = w.realm.rides.find((r) => dist(r.at, w.hero.at) < 15 && w.gates.some((g) => g.room === r.room && !g.open));
    this.speed += ((here ? 1 : 0) - this.speed) * Math.min(1, dt * 0.8);
    if (this.speed < 0.01 || !this.sea) return;
    this.sea.drift.x += 70 * this.speed * dt;
    this.sea.drift.y += 10 * this.speed * dt;
    const { scrollX, scrollY } = this.cameras.main;
    if (Math.random() < dt * 26 * this.speed) this.fx.bit('dot', scrollX + this.view.w + 6, scrollY + Math.random() * this.view.h, { vx: -230 - Math.random() * 120, vy: -14, life: 2.2, tint: w.realm.id === 'below' ? 0x8affe8 : 0xffffff, alpha: 0.6, scale: 1 + Math.random() });
  }

  /** Crumb goes where the rules say. The kittens are only for show, so they go where he's been. */
  private drawFriends(w: World, alpha: number, dt: number): void {
    const last = this.trail.at(-1);
    if (!last || Math.hypot(last.x - this.hero.at.x, last.y - this.hero.at.y) > 3) this.trail.push({ ...this.hero.at });
    if (this.trail.length > 90) this.trail.shift();
    if (w.friend) {
      const { prev, at, clash } = w.friend;
      const to = { x: lerp(prev.x, at.x, alpha) * PX, y: lerp(prev.y, at.y, alpha) * PX };
      this.crumb ??= new Follower(this, 'crumb', to, this.sun);
      this.crumb.put(to, dt, clash > 0 ? 'clash' : 'free');
    }
    this.kittens.forEach((k, i) => k.chase(this.trail[Math.max(0, this.trail.length - 1 - (i + (w.friend ? 2 : 1)) * APART)]!, dt, 5));
  }

  /** The light, the weather, and what the weather does. */
  private passTime(w: World, dt: number): void {
    const there = this.guide.progress(w.hero.at);
    this.hour += (there - this.hour) * Math.min(1, dt * 0.5);
    this.weather = weatherAt(w.realm.id, this.hour);
    if (this.sun) Object.assign(this.sun, this.weather.sun);
    const { rain } = this.weather;
    if (rain <= 0.05) return;
    const { scrollX, scrollY } = this.cameras.main;
    for (let i = 0; i < 3; i++) if (Math.random() < rain * dt * 40) {
      const [x, y] = [scrollX + Math.random() * this.view.w, scrollY + Math.random() * this.view.h];
      if (w.realm.cells[Math.floor(y / PX) * w.realm.width + Math.floor(x / PX)]) this.fx.bit(['puff_2', 'puff_3'], x, y, { life: 0.22, tint: 0xd8ecff, alpha: 0.7, depth: DEPTH.shadow });
    }
    this.untilThunder -= dt * rain;
    if (this.untilThunder > 0) return;
    this.untilThunder = 7 + Math.random() * 9;
    this.flash = Math.max(this.flash, 0.3);
    this.onNoise('thunder', w.hero.at);
  }

  get rain(): number {
    return this.weather.rain;
  }

  /** Straight to the right time of day, for when he turns up somewhere new. */
  settle(w: World): void {
    this.hour = this.guide.progress(w.hero.at);
  }

  private drawLight(w: World, dt: number): void {
    const { scrollX, scrollY } = this.cameras.main;
    const { light, mood } = this;
    const t = this.clock;
    light.begin(scrollX, scrollY, this.shade ?? (w.omens.includes('fog') ? this.weather.fog : this.weather.ambient));
    for (const h of w.heroes) if (!h.gone) light.glow('glow_big', this.cats[h.id]!.at.x, this.cats[h.id]!.at.y - 8, mood.hero, h.id === w.me ? 0.9 : 0.75, w.omens.includes('fog') ? 1.1 : 1.3);
    for (const lamp of this.lamps) {
      const l = LIT[lamp.kind]!;
      light.glow(l.size, lamp.x, lamp.y - l.lift * 0.4, l.tint, l.flicker ? 0.86 + Math.sin(t * 11 + lamp.x) * 0.08 + Math.sin(t * 23 + lamp.y) * 0.05 : 0.8 + Math.sin(t * 2 + lamp.x) * 0.1, l.scale);
    }
    this.critters.draw({ x: scrollX, y: scrollY, w: this.view.w, h: this.view.h }, t, dt, [...this.cats.map((c) => c.at), ...[...this.foes.values()].map((f) => f.at)], this.weather.night, this.fx, light);
    for (const c of w.cages) if (c.solid.on) light.glow('glow_mid', c.at.x * PX, c.at.y * PX - 12, 0xfff0c0, 0.8 + Math.sin(t * 4) * 0.12, 1.2);
    if (w.friend) light.glow('glow_mid', w.friend.at.x * PX, w.friend.at.y * PX - 6, 0xffe8c8, 0.6);
    this.untilMew -= dt;
    const lost = w.cages.find((c) => c.solid.on && dist(c.at, w.hero.at) < 13);
    if (lost && this.untilMew < 0) {
      this.untilMew = 2.6 + Math.random() * 2;
      this.onNoise('mew', lost.at);
      this.fx.bit('heart', lost.at.x * PX, lost.at.y * PX - 30, { vy: -14, life: 0.9 });
    }
    for (const { at } of w.treats) light.glow('glow_mid', at.x * PX, at.y * PX - 8, 0xffe07a, 0.85 + Math.sin(t * 5) * 0.15, 1.1);
    for (const c of w.realm.chests) light.glow('glow_mid', c.at.x * PX, c.at.y * PX - 6, 0xffe6a0, 0.7 + Math.sin(t * 3) * 0.15);
    for (const p of w.realm.posts) light.glow('glow_mid', p.x * PX, p.y * PX - 16, p === w.lastPost ? 0xffe6a0 : 0xd8c8ff, 0.8);
    if (w.sinceBoss > LAST_WORDS) light.glow('glow_big', w.realm.exit.x * PX, w.realm.exit.y * PX, 0xfff0b0, 1);
    for (const s of w.shots) light.glow('glow_mid', s.at.x * PX, s.at.y * PX - 6, SHOT_GLOW[s.look], 0.9, 0.8);
    for (const z of w.zones) if (z.warn <= 0 || z.look === 'bolt') light.glow(z.r > 2 ? 'glow_big' : 'glow_mid', z.at.x * PX, z.at.y * PX, z.look === 'bolt' ? 0xfff6c0 : 0xffc89a, 0.9, 1.2);
    for (const f of w.foes) {
      if (f.kind === 'ember') light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 12, 0xffb070, 0.95, 1.1);
      if (f.champion) light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 20, 0xffc070, 0.8, 1.6);
      if (f.kind === 'shade' || f.kind === 'book') light.glow('glow_mid', f.at.x * PX, f.at.y * PX - 14, 0xa0fff0, 0.7);
      if ((f.room === 99 || f.kind === 'duchess') && f.awake) light.glow('glow_big', f.at.x * PX, f.at.y * PX - 24, f.kind === 'bronton' ? 0xfff0c0 : 0xffd8b8, 0.85, 1.2);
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
    const jy = Math.cos(this.clock * 77) * this.shake * 0.6 + (this.calm ? 0 : Math.sin(this.clock * 1.5) * 2.5 * this.speed);
    this.cameras.main.setScroll(Math.round((along(this.look.x, vw, this.size.w) + jx) * zoom) / zoom, Math.round((along(this.look.y, vh, this.size.h) + jy) * zoom) / zoom);
  }

  /** Jumps the camera straight to its target. */
  snap(at: Vec): void {
    this.look.x = at.x * PX;
    this.look.y = at.y * PX;
  }
}
