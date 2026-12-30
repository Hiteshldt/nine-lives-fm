import Phaser from 'phaser';
import type { Scenery } from '../content/night1.scenery.ts';
import { planPounce } from '../sim/cat.ts';
import { blockAt, tvBase } from '../sim/grid.ts';
import { torchShape } from '../sim/dog.ts';
import { clamp, lerp } from '../sim/geometry.ts';
import type { SimEvent, Vec } from '../sim/types.ts';
import type { World } from '../sim/world.ts';
import { CatView, DogView } from './actors.ts';
import { ATLAS, DEPTH, loadArt, PX, type Layout } from './art.ts';
import { Effects } from './effects.ts';
import { layGround, raiseFences } from './ground.ts';
import { LampView } from './lampView.ts';
import { Lighting } from './lighting.ts';
import { StreetLights } from './streetLights.ts';
import { Town } from './town.ts';

/** What the camera and the cat are up to. The rules only run in 'play'. */
export type Mood = 'title' | 'play' | 'caught' | 'lost' | 'broadcast';

const MOONLIGHT = 0x978fd6;
const TORCH = { calm: 0xfff2cc, curious: 0xffd07a, chase: 0xff8c66 };
/** The rooftops below this line are only there to frame the picture. */
const LAST_ROW = 24.6;

/** Draws a World. It never changes one. */
export class Stage extends Phaser.Scene {
  onFrame: (dt: number) => void = () => {};
  private readonly whenReady: (stage: Stage) => void;
  private light!: Lighting;
  private streetOverlay!: Phaser.GameObjects.Graphics;
  private effects!: Effects;
  private town!: Town;
  private streetLights!: StreetLights;
  private cat!: CatView;
  private dogs = new Map<string, DogView>();
  private lamps: LampView[] = [];
  private actors: Phaser.GameObjects.GameObject[] = [];
  private props = new Map<string, Phaser.GameObjects.Image>();
  private boxes = new Map<string, Phaser.GameObjects.Image>();
  private lootTv!: Phaser.GameObjects.Image;
  private lootAerial!: Phaser.GameObjects.Image;
  private envelopes: Phaser.GameObjects.Image[] = [];
  private pointer!: Phaser.GameObjects.Image;
  private readonly obstacles: Phaser.GameObjects.Image[] = [];
  private clock = 0;
  private shake = 0;
  private noteTimer = 0;
  private readonly look: Vec = { x: 0, y: 0 };
  private view = { w: 0, h: 0, zoom: 1, dpr: 1 };
  private worldSize = { w: 0, h: 0 };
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
    this.streetOverlay = this.add.graphics().setDepth(DEPTH.flat + 0.2);
    this.effects = new Effects(this);
    this.whenReady(this);
  }

  override update(_time: number, delta: number): void {
    this.onFrame(Math.min(delta, 100) / 1000);
  }

  /** Fits the canvas to the window. Each game pixel covers a whole number of screen pixels. */
  fit(width: number, height: number, dpr: number): void {
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    const tilesWide = h > w ? 12 : 29;
    const zoom = Math.max(1, Math.round(Math.min(w / (tilesWide * PX), h / (16.5 * PX))));
    // In this order: resize() alone leaves the old CSS size in place when the zoom works out at 1.
    this.scale.resize(w, h);
    this.scale.setZoom(1 / dpr);
    this.cameras.main.setZoom(zoom);
    this.view = { w: w / zoom, h: h / zoom, zoom, dpr };
    this.light.resize(this.view.w, this.view.h);
  }

  /** Builds the street. Called once per level. */
  build(world: World, scenery: Scenery): void {
    const layout = this.cache.json.get('layout') as Layout;
    this.worldSize = { w: world.grid.width * PX, h: LAST_ROW * PX };
    layGround(this, world.grid, layout.ground);
    raiseFences(this, world.grid);
    this.streetLights = new StreetLights(this);
    this.town = new Town(this, scenery, layout);
    for (const { kind, at } of world.level.furniture) {
      const y = Math.round(at.y * PX) + 3;
      const image = this.add
        .image(Math.round(at.x * PX), y, ATLAS, kind)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.standing(y - 3));
      if (kind !== 'noticeboard') this.obstacles.push(image);
    }

    this.pointer = this.add.image(0, 0, ATLAS, 'arrow').setDepth(DEPTH.bubbles).setVisible(false);
    this.reset(world);
  }

  /** Puts everybody back in place for a new attempt. */
  reset(world: World): void {
    for (const actor of this.actors) actor.destroy();
    this.actors = [];
    this.effects.clear();
    this.town.reset();
    for (const image of this.obstacles) image.setAlpha(1);
    this.shake = 0;
    this.noteTimer = 0;
    const before = new Set(this.children.list);

    this.cat = new CatView(this);
    this.dogs = new Map(world.dogs.map((d) => [d.id, new DogView(this)]));
    this.lamps = world.lamps.map((lamp) => new LampView(this, lamp));
    this.boxes = new Map(world.level.boxes.map((b) => [b.id, this.stand('box', b.at, 4)]));
    this.props = new Map(world.props.map((p) => [p.id, this.stand(`${p.kind}_up`, p.at, 2)]));
    const pedestal = tvBase(world.level.loot);
    this.lootTv = this.stand('loot_tv_0', pedestal, 3);
    this.lootAerial = this.stand('aerial', pedestal, 0);
    this.lootAerial.y -= 23;
    this.lootAerial.setDepth(this.lootTv.depth + 0.01);
    this.envelopes = [];

    this.actors = this.children.list.filter((o) => !before.has(o));
  }

  private stand(sprite: string, at: Vec, sink: number): Phaser.GameObjects.Image {
    const y = Math.round(at.y * PX);
    return this.add
      .image(Math.round(at.x * PX), y + sink, ATLAS, sprite)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.standing(y));
  }

  /** Reacts to one thing the rules say happened. */
  react(event: SimEvent, world: World): void {
    switch (event.type) {
      case 'noise':
        this.effects.ring(world.grid, event.heard);
        if (event.heard.kind === 'sprint') this.effects.dust(event.heard.at, event.heard.surface, 2);
        else if (event.heard.kind === 'walk' && event.heard.surface === 'leaves') this.effects.dust(event.heard.at, 'leaves', 1);
        break;
      case 'land':
        this.cat.land();
        this.effects.dust(event.at, event.surface, 5, 26);
        break;
      case 'crash':
        this.effects.shards(
          event.at,
          event.kind === 'pot'
            ? [0xc9674b, 0xf0757d, 0x66453a]
            : event.kind === 'bottles'
              ? [0xf4f7ff, 0xb9d3e8]
              : [0xc5473f, 0x4380a3, 0xf1c3a0],
        );
        this.jolt(3);
        break;
      case 'grabbed':
        this.jolt(4);
        for (let i = 0; i < 5; i++) this.effects.notes(event.at.x * PX, event.at.y * PX - 22, 0xffdf8a);
        break;
      case 'dogChase':
        this.dogs.get(event.dog)?.bark();
        break;
      case 'dogGaveUp':
        this.dogs.get(event.dog)?.giveUp();
        break;
      case 'caught':
        this.jolt(5);
        break;
      default:
    }
  }

  wake(at: Vec): Vec | null {
    return this.town.wake(at);
  }

  tuneIn(): boolean {
    return this.town.tuneIn();
  }

  jolt(pixels: number): void {
    if (!this.calm) this.shake = Math.max(this.shake, pixels);
  }

  /** Where a spot in the world (in tiles) is on the page, in CSS pixels. */
  toPage(at: Vec, liftPixels = 0): Vec {
    const { scrollX, scrollY } = this.cameras.main;
    const k = this.view.zoom / this.view.dpr;
    return { x: (at.x * PX - scrollX) * k, y: (at.y * PX - liftPixels - scrollY) * k };
  }

  draw(world: World, mood: Mood, alpha: number, dt: number, broadcastSeconds = 0): void {
    this.clock += dt;
    const posing = mood === 'broadcast';
    const caught = world.phase === 'caught';
    if (posing) this.cat.pose(this.town.boat.x + 82, this.town.boat.y + 57, dt, DEPTH.standing(this.town.boat.y + 151));
    else this.cat.draw(world.cat, alpha, dt, caught);
    for (const dog of world.dogs) this.dogs.get(dog.id)!.draw(dog, alpha, dt, caught || mood === 'broadcast');
    this.town.onAir(mood === 'broadcast');
    this.drawThings(world);
    const feet = [
      ...(posing || world.cat.hiddenIn ? [] : [{ x: this.cat.at.x, y: this.cat.at.y - this.cat.lift }]),
      ...[...this.dogs.values()].map((d) => d.at),
    ];
    this.town.seeThrough(feet, dt, [...this.obstacles, ...this.lamps.map((l) => l.post), ...this.props.values()]);

    this.moveCamera(world, mood, dt, broadcastSeconds);
    const { scrollX, scrollY } = this.cameras.main;
    this.effects.draw(dt);
    this.light.begin(scrollX, scrollY, MOONLIGHT);
    // Faint ones first: later lights paint over earlier ones.
    this.streetLights.draw(this.clock, this.light, this.effects.pen);
    for (const spot of [...this.boxes.values(), ...this.props.values()])
      this.light.glow('glow_small', spot.x, spot.y - 11, 0xffe7d1, 0.93, 2.4);
    this.light.glow('glow_small', 132, 218, 0xffcda0, 0.85, 1.9);
    this.light.glow('glow_cat', 359, 296, 0xffbbd6, 0.96, 2.65);
    this.light.glow('glow_cat', 292, 298, 0xabebff, 0.87, 2.3);
    this.streetOverlay.clear();
    for (const lamp of this.lamps) lamp.draw(this.clock, this.light);
    this.town.draw(this.clock, dt, this.light, this.effects.pen, this.effects);
    this.lightActors(world);
    if (world.cat.hiddenIn === null) {
      const x = this.cat.at.x,
        y = this.cat.at.y - this.cat.lift;
      this.light.glow('glow_small', x, y - 12, 0xfffaff, 1, 2.05);
      this.light.glow('glow_small', x, y - 12, 0xfff6ea, 0.9, 1.45);
    }
    this.light.end();

    this.drawMessages(world);
    this.drawPointer(world, mood);
    if (mood === 'play') this.showJump(world);
    this.drawMoths(world);
    if (mood === 'play' && world.cat.grab !== null) {
      const x = this.lootTv.x,
        y = this.lootTv.y - 55;
      this.effects.pen.fillStyle(0x0a0d27).fillRect(x - 15, y - 4, 30, 7);
      this.effects.pen.fillStyle(0xffc34d).fillRect(x - 13, y - 2, Math.round(26 * world.cat.grab), 3);
    }
    this.noteTimer -= dt;
    if ((posing || world.cat.idle > 3.5) && this.noteTimer <= 0 && !caught) {
      this.noteTimer = mood === 'broadcast' ? 0.4 : 1.1;
      this.effects.notes(this.cat.at.x + 8, this.cat.at.y - 25, mood === 'broadcast' ? 0xffdf8a : 0xa9c8ff);
    }
  }

  private drawThings(world: World): void {
    for (const box of world.level.boxes) {
      const inside = world.cat.hiddenIn === box.id;
      this.boxes.get(box.id)!.setFrame(inside ? (this.clock % 2.6 < 0.14 ? 'box_cat_1' : 'box_cat_0') : 'box');
    }
    for (const prop of world.props) {
      const image = this.props.get(prop.id)!;
      if (prop.state === 'down') image.setFrame(`${prop.kind}_down`);
      else if (prop.state === 'wobbling') {
        // Slow at first, then frantic, then gone.
        const swing = Math.sin(prop.wobble ** 1.6 * 34);
        image.setFrame(`${prop.kind}_${swing > 0.35 ? 'right' : swing < -0.35 ? 'left' : 'up'}`);
      }
    }
    this.lootTv.setFrame(`loot_tv_${Math.floor(this.clock * 12) % 2}`);
    this.lootAerial.setVisible(!world.cat.carrying && world.phase !== 'home');
    this.lootAerial.setAngle(world.cat.grab !== null ? Math.sin(this.clock * 40) * 5 : 0);
  }

  private lightActors(world: World): void {
    const flicker = 0.75 + 0.25 * Math.sin(this.clock * 23) * Math.sin(this.clock * 7.1);
    const tv = this.lootTv;
    this.light.glow('glow_window', tv.x, tv.y + 2, 0xc3dcff, 0.9 * flicker, 1.3);
    this.light.pane(tv.x - 16, tv.y - 26, 32, 25, 0xffffff, 0.93);
    if (!world.cat.carrying) {
      this.light.glow('glow_small', tv.x, tv.y - 39, 0xffd654, 0.82, 2);
      for (let i = 0; i < 3; i++) {
        const u = (this.clock * 0.68 + i / 3) % 1;
        const x = Math.round(tv.x + (i === 1 ? -17 : i === 2 ? 0 : 18)),
          y = Math.round(tv.y - 27 - u * 19);
        const r = Math.round(Math.sin(Math.PI * u) * 2);
        if (r)
          this.effects.pen
            .fillStyle(0xffe476)
            .fillRect(x - r, y, 1 + r * 2, 1)
            .fillRect(x, y - r, 1, 1 + r * 2);
      }
    }
    for (const dog of world.dogs) {
      const tint = dog.mode === 'chase' ? TORCH.chase : dog.mode === 'patrol' ? TORCH.calm : TORCH.curious;
      const shape = torchShape(world, dog, 32);
      this.light.beam(shape, tint);
      // A faint pool of colour stays visible even over the brightest paving stones.
      this.streetOverlay.fillStyle(tint, dog.mode === 'chase' ? 0.22 : 0.136).beginPath();
      this.streetOverlay.moveTo(shape[0]!.x * PX, shape[0]!.y * PX);
      for (const pt of shape.slice(1)) this.streetOverlay.lineTo(pt.x * PX, pt.y * PX);
      this.streetOverlay.closePath().fillPath();
      for (const [i, pt] of shape.entries())
        if (i % 2 === 1) this.streetOverlay.fillStyle(tint, 0.65).fillRect(Math.round(pt.x * PX), Math.round(pt.y * PX), 1, 1);
      const view = this.dogs.get(dog.id)!;
      this.light.glow('glow_small', view.at.x, view.at.y - 14, 0xfff4e0, 1, 2.7);
    }
    const { cat, level } = world;
    if (cat.carrying) {
      const { home } = level;
      this.light.glow(
        'glow_window',
        (home.x + home.w / 2) * PX,
        (home.y + home.h / 2) * PX,
        0xffc078,
        0.6 + 0.3 * Math.sin(this.clock * 4),
        1.6,
      );
    }
  }

  /** HUSHNET alerts fly from the lamppost to Gravy as little envelopes, so you can watch yourself being reported. */
  private drawMessages(world: World): void {
    while (this.envelopes.length < world.messages.length) {
      const image = this.add.image(0, 0, ATLAS, 'envelope').setDepth(DEPTH.bubbles);
      this.envelopes.push(image);
      this.actors.push(image);
    }
    this.envelopes.forEach((image, i) => {
      const message = world.messages[i];
      image.setVisible(message !== undefined);
      if (!message) return;
      const lamp = world.level.lamps.find((l) => l.id === message.lamp)!;
      const to = this.dogs.get(message.dog)!.at;
      const from = { x: lamp.at.x * PX + 4, y: lamp.at.y * PX - 34 };
      const spot = (t: number): Vec => ({ x: lerp(from.x, to.x, t), y: lerp(from.y, to.y - 24, t) - Math.sin(t * Math.PI) * 26 });
      const t = clamp(message.t, 0, 1);
      const p = spot(t);
      image.setPosition(Math.round(p.x), Math.round(p.y));
      for (let k = 1; k <= 7; k++) {
        const tail = spot(Math.max(0, t - k * 0.045));
        this.effects.pen.fillStyle(0xffdf8a, 0.75 - k * 0.09).fillRect(Math.round(tail.x), Math.round(tail.y), 2, 2);
      }
    });
  }

  /** Keep the guide at the edge until the actual aerial or landing is in view. */
  private drawPointer(world: World, mood: Mood): void {
    const {
      cat,
      level: { home, loot },
    } = world;
    this.pointer.setVisible(false);
    if (mood !== 'play' || cat.grab !== null || world.prompt || cat.hiddenIn) return;
    const { scrollX, scrollY } = this.cameras.main;
    const { w, h, zoom, dpr } = this.view;
    const x = (cat.carrying ? home.x + home.w / 2 : loot.x) * PX - scrollX;
    const y = (cat.carrying ? home.y + home.h / 2 : loot.y) * PX - scrollY;
    const top = Math.min(h * 0.36, (104 * dpr) / zoom);
    const bottom = h - Math.min(h * 0.29, (64 * dpr) / zoom);
    const lateral = x < 12 || x > w - 12;
    const nudge = this.calm ? 0 : Math.round(Math.sin(this.clock * 4));
    let px = x,
      py = y;
    let direction = Math.PI / 2;
    if (lateral) {
      direction = x < 12 ? Math.PI : 0;
      px = x < 12 ? 12 - nudge : w - 12 + nudge;
      py = clamp(this.cat.at.y - scrollY - 10, top, bottom);
    } else if (y > bottom + 36) {
      py = bottom + nudge;
    } else if (y < top) {
      direction = -Math.PI / 2;
      py = top - nudge;
    } else if (!cat.carrying) {
      py = this.lootTv.y - scrollY - 59 + nudge;
    } else {
      py = y - 38 + nudge;
    }
    if (Math.abs(px + scrollX - this.cat.at.x) < 19 && Math.abs(py + scrollY - this.cat.at.y + 10) < 22) return;
    this.pointer
      .setVisible(true)
      .setPosition(Math.round(px + scrollX), Math.round(py + scrollY))
      .setRotation(direction);
  }

  /** Only preview jumps that clear a barrier, using the same destination as the simulation. */
  private showJump(world: World): void {
    const { cat, grid } = world;
    if (cat.hiddenIn || cat.pounce || cat.cooldown > 0 || cat.grab !== null || world.prompt) return;
    const dx = Math.cos(cat.heading),
      dy = Math.sin(cat.heading);
    for (let step = 0.25; step <= 1.75; step += 0.25) {
      const block = blockAt(grid, cat.pos.x + dx * step, cat.pos.y + dy * step);
      if (block === 'open') continue;
      if (block !== 'fence' && block !== 'low') return;
      const end = planPounce(grid, cat.pos, cat.heading);
      if (Math.hypot(end.x - cat.pos.x, end.y - cat.pos.y) < step + 0.3) return;
      const pen = this.effects.pen;
      const x0 = this.cat.at.x,
        y0 = this.cat.at.y,
        x1 = end.x * PX,
        y1 = end.y * PX;
      for (let i = 2; i < 10; i++) {
        const t = i / 10;
        const x = Math.round(lerp(x0, x1, t)),
          y = Math.round(lerp(y0, y1, t) - Math.sin(Math.PI * t) * 18);
        if (Math.abs(x - x0) < 18 && y < y0 + 4 && y > y0 - 31) continue;
        pen
          .fillStyle(0x19132f, 0.72)
          .fillRect(x - 1, y - 1, 4, 4)
          .fillStyle(0x78ffcf)
          .fillRect(x, y, 2, 2);
      }
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        const x = Math.round(x1 + Math.cos(a) * 8),
          y = Math.round(y1 + Math.sin(a) * 4);
        pen
          .fillStyle(0x19132f, 0.65)
          .fillRect(x - 1, y, 4, 3)
          .fillStyle(0x87ffd0)
          .fillRect(x, y, 2, 2);
      }
      return;
    }
  }

  private drawMoths(world: World): void {
    for (const [i, lamp] of world.lamps.entries()) {
      if (lamp.state === 'broken') continue;
      for (let m = 0; m < 2; m++) {
        const t = this.clock * (1.5 + m * 0.4) + i * 2 + m * 3;
        const x = Math.round(lamp.at.x * PX + Math.sin(t * 1.3) * 11 + Math.sin(t * 3.7) * 4);
        const y = Math.round(lamp.at.y * PX - 50 + Math.cos(t * 1.7) * 8);
        this.effects.pen.fillStyle(0xfff6dc, 0.9).fillRect(x, y, Math.sin(t * 24) > 0 ? 2 : 1, 1);
      }
    }
  }

  private moveCamera(world: World, mood: Mood, dt: number, broadcastSeconds: number): void {
    const { w, h, zoom } = this.view;
    const target: Vec = { x: 0, y: 0 };
    let speed = 5;
    if (mood === 'broadcast') {
      // Hold on the boat, then drift along the street and back while the windows come on.
      const sweep = (1 - Math.cos(clamp((broadcastSeconds - 3.5) / 20, 0, 1) * Math.PI * 2)) / 2;
      Object.assign(target, { x: this.town.boat.x + 90 + sweep * (this.worldSize.w - 420), y: this.town.boat.y + 50 - sweep * 110 });
      speed = 2.6;
    } else {
      const { vel } = world.cat;
      Object.assign(target, { x: this.cat.at.x + vel.x * PX * 0.19, y: this.cat.at.y - 10 + vel.y * PX * 0.16 });
    }
    const pull = 1 - Math.exp(-speed * dt);
    this.look.x += (target.x - this.look.x) * pull;
    this.look.y += (target.y - this.look.y) * pull;
    this.shake = Math.max(0, this.shake - dt * 14);

    const along = (middle: number, seen: number, whole: number, share: number): number =>
      seen >= whole ? (whole - seen) * share : clamp(middle - seen / 2, 0, whole - seen);
    // On a tall phone the street is shorter than the screen. Keep it near the top and leave the space below for thumbs.
    const x = along(this.look.x, w, this.worldSize.w, 0.5) + (Math.random() - 0.5) * this.shake;
    const y = along(this.look.y, h, this.worldSize.h, 0.25) + (Math.random() - 0.5) * this.shake;
    this.cameras.main.setScroll(Math.round(x * zoom) / zoom, Math.round(y * zoom) / zoom);
  }

  /** Jumps the camera straight to its target. Used when a new attempt starts somewhere else. */
  snap(at: Vec): void {
    this.look.x = at.x * PX;
    this.look.y = at.y * PX - 10;
  }
}
