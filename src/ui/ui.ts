import { BOONS, DIFFICULTY_NAMES, RELIC_NAMES, WEAPON_NAMES } from '../content/gear.ts';
import { REALM_NAMES, type Beat, type Speaker } from '../content/story.ts';
import type { OmenKind, Verse } from '../shared/verse.ts';
import { pocketOf, type Hero } from '../sim/hero.ts';
import { HERO } from '../sim/tuning.ts';
import type { BoonId, Coat, Difficulty, RealmId, RelicId, Vec, WeaponId } from '../sim/types.ts';
import type { Foe, World } from '../sim/world.ts';
import { button, clockText, el, setText } from './dom.ts';
import { icon, type IconName } from './icons.ts';
import { TitleScene } from './titleScene.ts';

const DIFFICULTIES: Difficulty[] = ['house', 'alley', 'lion'];
const OMEN_ICONS: Record<OmenKind, IconName> = { crowd: 'crowd', fog: 'fog', grudges: 'fist', feast: 'fish', sunny: 'book' };

export interface Totals {
  seconds: number;
  felled: number;
  deaths: number;
  vases: number;
  treats: number;
  kittens: number;
}

/** Where each place is on the painted map, in its own pixels. */
const SPOTS: Record<RealmId, [number, number]> = { ruins: [66, 222], garden: [190, 198], below: [300, 246], forge: [362, 180], above: [318, 45] };
const ROAD: RealmId[] = ['ruins', 'garden', 'below', 'forge', 'above'];
const MAP = { w: 480, h: 270 };

type Place = (who: Speaker) => Vec;

/** Everything drawn with HTML: bars, bubbles and menus. It shows what it's told and reports button presses. */
export class Ui {
  onMute: () => void = () => {};
  onPause: () => void = () => {};
  onUse: () => void = () => {};
  onTick: () => void = () => {};
  onSpeak: (who: Speaker, loud: boolean) => void = () => {};
  touch = matchMedia('(pointer: coarse)').matches;
  private readonly root: HTMLElement;
  private readonly layer = el('div', 'layer');
  private readonly bubbles = el('div', 'bubbles');
  private readonly hp = el('i', 'fill');
  private readonly hpLag = el('i', 'lag');
  private readonly hpBar: HTMLElement;
  private readonly rage = el('i', 'fill');
  private readonly rageBar: HTMLElement;
  private readonly xp = el('i', 'fill');
  private readonly level = el('b', 'level');
  private readonly tin = el('div', 'tin');
  private readonly lives = el('div', 'lives');
  private readonly treats = el('div', 'treats');
  private readonly kittens = el('div', 'treats kittens');
  private readonly weapon = el('div', 'weapon');
  private readonly bossBar = el('div', 'boss');
  private readonly bossFill = el('i', 'fill');
  private readonly caption = el('p', 'caption');
  private readonly banner = el('div', 'banner');
  private readonly hints = el('div', 'hints');
  private readonly prompt: HTMLButtonElement;
  private readonly muteButton: HTMLButtonElement;
  private readonly title = new TitleScene();
  private captionTimer = 0;
  private bannerTimer = 0;
  private live: { node: HTMLElement; at: () => Vec; until: number }[] = [];
  private advance: (() => void) | null = null;

  constructor(root: HTMLElement, touchPad: HTMLElement) {
    this.root = root;
    this.hpBar = el('div', 'bar hp', this.hpLag, this.hp);
    this.hpBar.setAttribute('role', 'meter');
    this.rageBar = el('div', 'bar rage', this.rage, el('kbd', '', 'K'));
    this.muteButton = button('tool', '', () => this.onMute());
    const pause = button('tool', '', () => this.onPause());
    pause.append(icon('pause'));
    pause.setAttribute('aria-label', 'Pause');
    this.prompt = button('prompt', '', () => this.onUse());
    this.caption.setAttribute('aria-live', 'polite');
    this.bubbles.setAttribute('aria-live', 'polite');
    this.bossBar.append(el('div', 'bar', this.bossFill));
    root.append(
      el('div', 'hud',
        el('div', 'vitals', el('div', 'badge', this.level, el('div', 'bar xp', this.xp)), el('div', 'bars', this.hpBar, this.rageBar, el('div', 'pockets', this.tin, this.lives), el('div', 'pockets', this.kittens, this.treats))),
        this.bossBar, this.weapon,
      ),
      el('div', 'tools', this.muteButton, pause),
      this.prompt, this.hints, this.caption, this.banner, touchPad, el('i', 'letterbox'), this.bubbles, this.layer,
    );
    this.follow(this.touch);
    // A laptop with a touchscreen can be used either way, so follow whichever was used last.
    addEventListener('pointerdown', (e) => this.follow(e.pointerType === 'touch'), { capture: true });
    addEventListener('keydown', () => this.follow(false), { capture: true });
  }

  private follow(touch: boolean): void {
    this.touch = touch;
    this.root.classList.toggle('is-touch', touch);
  }

  setMuted(muted: boolean): void {
    this.muteButton.replaceChildren(icon(muted ? 'muted' : 'sound'));
    this.muteButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute');
  }

  private open(screen: string, content: HTMLElement | null, focus?: HTMLElement): void {
    this.close();
    this.root.dataset['screen'] = screen;
    this.layer.replaceChildren(...(content ? [content] : []));
    this.banner.classList.remove('shown');
    this.caption.classList.remove('shown');
    if (!this.touch) focus?.focus({ preventScroll: true });
  }

  private close(): void {
    this.advance = null;
    this.title.stop();
    this.layer.replaceChildren();
    this.bubbles.replaceChildren();
    this.live = [];
    this.prompt.hidden = true;
  }

  play(): void {
    this.close();
    this.root.dataset['screen'] = 'play';
  }

  /** The key or tap that means "yes, go on". Returns false if nothing was waiting for it. */
  next(): boolean {
    if (!this.advance) return false;
    this.advance();
    return true;
  }

  // ---- bubbles

  /** Keeps every bubble over the head it belongs to, and always on the page. Called once a frame. */
  frame(): void {
    const now = performance.now();
    this.live = this.live.filter((b) => {
      if (now > b.until) { b.node.remove(); return false; }
      const { x, y } = b.at();
      const { offsetWidth, offsetHeight } = b.node.firstElementChild as HTMLElement;
      const [half, bars] = [offsetWidth / 2 + 8, this.root.dataset['screen'] === 'scene' ? innerHeight * 0.09 : 0];
      b.node.style.transform = `translate(${Math.round(Math.min(innerWidth - half, Math.max(half, x)))}px, ${Math.round(Math.min(innerHeight - bars - 26, Math.max(offsetHeight + 26 + bars, y)))}px)`;
      return true;
    });
  }

  bubble(text: string, at: () => Vec, seconds: number, loud = false): void {
    const node = el('div', `bubble${loud ? ' loud' : ''}`, el('span', '', text));
    this.bubbles.append(node);
    this.live.push({ node, at, until: performance.now() + seconds * 1000 });
    this.frame();
  }

  /** A comic strip: one bubble at a time, by itself or as fast as you press. */
  strip(beats: Beat[], place: Place, done: () => void): void {
    this.open('scene', null);
    this.layer.replaceChildren(el('div', 'tap'));
    let i = -1;
    let timer = 0;
    const go = (): void => {
      clearTimeout(timer);
      i += 1;
      const beat = beats[i];
      if (!beat) {
        this.advance = null;
        done();
        return;
      }
      const [who, text, loud] = beat;
      const seconds = 1.1 + text.length * 0.045;
      // Heads can talk over each other. Everybody else waits.
      if (!who.startsWith('head')) { this.bubbles.replaceChildren(); this.live = []; }
      this.bubble(text, () => place(who), seconds + 0.6, loud === 'loud');
      this.onSpeak(who, loud === 'loud');
      timer = window.setTimeout(go, seconds * 1000);
    };
    this.advance = go;
    this.layer.firstElementChild!.addEventListener('pointerdown', () => this.next());
    go();
  }

  /** For scenes the stage acts out by itself. Any key moves on. */
  watch(onSkip: () => void): void {
    this.open('scene', el('div', 'tap'));
    this.advance = onSkip;
    this.layer.firstElementChild!.addEventListener('pointerdown', () => this.next());
  }

  // ---- while playing

  update(w: World, promptAt: Vec | null, boss: Foe | null): void {
    const { hero } = w;
    this.hp.style.width = `${(100 * hero.hp) / hero.maxHp}%`;
    this.hpLag.style.width = this.hp.style.width;
    this.hpBar.style.width = `${Math.min(112, 72 + hero.maxHp * 0.2)}%`;
    this.hpBar.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(hero.hp))));
    this.rage.style.width = `${(100 * hero.fury) / HERO.fury.max}%`;
    this.rageBar.classList.toggle('ready', hero.fury >= HERO.fury.cost);
    this.xp.style.width = `${(100 * hero.xp) / HERO.xpFor(hero.level)}%`;
    setText(this.level, String(hero.level));
    this.root.classList.toggle('low', hero.hp > 0 && hero.hp < hero.maxHp * 0.3);
    this.pockets(hero, w);
    this.bossBar.hidden = !boss;
    if (boss) {
      this.bossFill.style.width = `${Math.max(0, (100 * boss.hp) / boss.maxHp)}%`;
      this.bossBar.classList.toggle('stunned', boss.mode === 'stun');
      if (this.bossBar.dataset['who'] !== boss.kind) {
        this.bossBar.dataset['who'] = boss.kind;
        this.bossBar.replaceChildren(this.picture(`talk_${boss.kind}`), el('div', 'bar', this.bossFill));
      }
    }
    this.prompt.hidden = !w.prompt || !promptAt;
    if (!w.prompt || !promptAt) return;
    const key = `${this.touch}${w.prompt.do}`;
    if (this.prompt.dataset['key'] !== key) {
      this.prompt.dataset['key'] = key;
      this.prompt.setAttribute('aria-label', { open: 'Open', talk: 'Talk', scratch: 'Scratch', leave: 'Onwards' }[w.prompt.do]);
      this.prompt.replaceChildren(this.touch ? icon('claw') : el('kbd', '', 'E'));
    }
    this.prompt.style.transform = `translate(${Math.round(promptAt.x)}px, ${Math.round(promptAt.y)}px) translate(-50%, -100%)`;
  }

  private pockets(hero: Hero, w: World): void {
    const key = `${hero.sardines}/${pocketOf(hero)}/${hero.lives}/${hero.weapon}/${hero.weapons.length}/${w.treats.length}/${hero.freed.length}`;
    if (this.tin.dataset['key'] === key) return;
    this.tin.dataset['key'] = key;
    const row = (name: string, n: number, of: number): HTMLElement[] => Array.from({ length: of }, (_, i) => { const image = this.picture(name); image.classList.toggle('gone', i >= n); return image; });
    this.tin.replaceChildren(...row('sardine', hero.sardines, pocketOf(hero)), el('kbd', '', 'F'));
    this.tin.setAttribute('aria-label', `${hero.sardines} sardines`);
    this.lives.replaceChildren(icon('paw'), String(hero.lives));
    this.lives.setAttribute('aria-label', `${hero.lives} lives`);
    const all = w.realm.treats.length;
    this.treats.replaceChildren(...row('treat', all - w.treats.length, all));
    this.treats.setAttribute('aria-label', `${all - w.treats.length} of ${all} golden sardines`);
    this.kittens.replaceChildren(...w.cages.map((c) => { const image = this.picture(`kit_${c.coat}`); image.classList.toggle('gone', c.solid.on); return image; }));
    this.kittens.setAttribute('aria-label', `${w.cages.filter((c) => !c.solid.on).length} of ${w.cages.length} kittens`);
    this.weapon.replaceChildren(...hero.weapons.map((id) => { const image = this.picture(`w_${id}`); image.classList.toggle('held', id === hero.weapon); image.alt = WEAPON_NAMES[id]; return image; }), hero.weapons.length > 1 ? el('kbd', '', 'Q') : '');
  }

  private picture(name: string): HTMLImageElement {
    const image = el('img', 'pic');
    image.src = `art/${name}.png`;
    image.alt = '';
    return image;
  }

  /** What to press, in keys rather than words. Goes away once you've got the idea. */
  hint(on: boolean): void {
    if (on) {
      const key = (label: string, name: IconName): HTMLElement => el('div', 'hint', el('kbd', '', label), icon(name));
      this.hints.replaceChildren(el('div', 'hint cross', el('kbd', '', 'W'), el('kbd', '', 'A'), el('kbd', '', 'S'), el('kbd', '', 'D')), key('J', 'claw'), key('Space', 'dash'));
      this.hints.setAttribute('aria-label', 'WASD to walk, J to attack, Space to dodge');
    }
    this.hints.classList.toggle('shown', on && !this.touch);
  }

  /** A word from the Chorus. */
  remark(text: string, seconds = 2.6): void {
    clearTimeout(this.captionTimer);
    this.caption.replaceChildren(this.picture('talk_chorus'), text);
    this.caption.classList.add('shown');
    this.captionTimer = window.setTimeout(() => this.caption.classList.remove('shown'), seconds * 1000);
  }

  private announce(className: string, seconds: number, ...content: HTMLElement[]): void {
    clearTimeout(this.bannerTimer);
    this.banner.className = `banner ${className}`;
    this.banner.replaceChildren(...content);
    void this.banner.offsetWidth;
    this.banner.classList.add('shown');
    this.bannerTimer = window.setTimeout(() => this.banner.classList.remove('shown'), seconds * 1000);
  }

  found(gives: { weapon: WeaponId } | { relic: RelicId }): void {
    const [pic, name] = 'weapon' in gives ? [`w_${gives.weapon}`, WEAPON_NAMES[gives.weapon]] : [`r_${gives.relic}`, RELIC_NAMES[gives.relic]];
    this.announce('find', 2.8, this.picture(pic), el('h2', '', name));
  }

  arrive(id: RealmId): void {
    this.announce('realm', 2.8, el('h2', '', REALM_NAMES[id]));
  }

  bossCard(name: string): void {
    this.announce('foe', 2, el('h2', '', name));
  }

  // ---- menus

  showTitle(o: { difficulty: Difficulty; canContinue: number | null; onStart: (d: Difficulty) => void; onContinue: () => void }): void {
    let chosen = o.difficulty;
    const picks = DIFFICULTIES.map((d, i) => {
      const b = button('pick', '', () => choose(d));
      b.append(el('span', 'claws', ...Array.from({ length: i + 1 }, () => icon('claw'))), DIFFICULTY_NAMES[d]);
      b.setAttribute('role', 'radio');
      return b;
    });
    const choose = (d: Difficulty): void => {
      chosen = d;
      picks.forEach((b, i) => { b.classList.toggle('on', DIFFICULTIES[i] === d); b.setAttribute('aria-checked', String(DIFFICULTIES[i] === d)); });
      this.onTick();
    };
    const group = el('div', 'picks', ...picks);
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', 'Difficulty');
    const start = button('big', 'Play', () => o.onStart(chosen));
    const menu = el('main', 'menu', el('h1', 'unseen', 'Wrath of Tuna: an epic about a nap'), group, el('div', 'actions', start, o.canContinue !== null && button('big quiet', 'Continue', o.onContinue)));
    this.open('title', el('div', 'title', this.title.canvas, menu), start);
    choose(chosen);
    this.title.start();
  }

  showPause(w: World, onResume: () => void, onQuit: () => void): void {
    const { hero } = w;
    const go = button('big', 'Resume', onResume);
    const thing = (pic: string, name: string): HTMLElement => el('li', '', this.picture(pic), name);
    const boons = (Object.entries(hero.boons) as [BoonId, number][]).filter(([, n]) => n > 0).map(([b, n]) => { const li = el('li', '', icon(BOONS[b].icon), n > 1 ? `x${n}` : ''); li.style.color = BOONS[b].color; li.title = `${BOONS[b].name}: ${BOONS[b].does}`; return li; });
    const keys: [string, IconName][] = [['J', 'claw'], ['Space', 'dash'], ['K', 'rage'], ['F', 'fish'], ['Q', 'swap']];
    this.open('pause', el('div', 'sheet wide',
      el('ul', 'gear', ...hero.weapons.map((id) => thing(`w_${id}`, WEAPON_NAMES[id])), ...hero.relics.map((id) => thing(`r_${id}`, RELIC_NAMES[id]))),
      boons.length > 0 && el('ul', 'learned', ...boons),
      !this.touch && el('div', 'keys', ...keys.map(([k, name]) => el('span', '', el('kbd', '', k), icon(name)))),
      el('div', 'actions', go, button('plain', 'Quit', onQuit)),
    ), go);
  }

  showGifts(gifts: BoonId[], owned: Record<BoonId, number>, onPick: (b: BoonId) => void): void {
    const cards = gifts.map((b, i) => {
      const { name, does, icon: picture, color } = BOONS[b];
      const node = button('gift', '', () => onPick(b));
      node.style.setProperty('--glow', color);
      node.append(icon(picture), el('b', '', name), el('p', '', does), el('div', 'pips', ...Array.from({ length: 4 }, (_, k) => el('i', k < owned[b] ? 'had' : k === owned[b] ? 'new' : ''))), this.touch ? '' : el('kbd', '', String(i + 1)));
      return node;
    });
    const row = el('div', 'gifts', ...cards);
    this.open('gifts', row, cards[0]);
    row.addEventListener('keydown', (e) => { const card = cards[Number(e.key) - 1]; if (card) card.click(); });
  }

  /** The mountain, with a very small cat walking up it. */
  private map(from: RealmId): HTMLElement {
    const [a, b] = [SPOTS[from], SPOTS[ROAD[ROAD.indexOf(from) + 1]!]];
    const steps = 15, bow = Math.abs(b[0] - a[0]) * 0.16;
    const way = Array.from({ length: steps + 1 }, (_, i): [number, number] => { const t = i / steps; return [a[0] + (b[0] - a[0]) * t + Math.sin(t * Math.PI) * (b[1] < a[1] - 60 ? 52 : 0), a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * bow]; });
    const at = ([x, y]: [number, number]): Record<'left' | 'top', string> => ({ left: `${(100 * x) / MAP.w}%`, top: `${(100 * y) / MAP.h}%` });
    const cat = el('div', 'walker');
    const board = el('div', 'map', ...way.map((p, i) => { const dot = el('i', 'step'); Object.assign(dot.style, at(p), { animationDelay: `${0.5 + i * 0.2}s` }); return dot; }), cat);
    cat.style.setProperty('--way', b[0] < a[0] ? '-1' : '1');
    Object.assign(cat.style, at(b));
    cat.animate(way.map(at), { duration: 3200, delay: 500, fill: 'backwards' });
    // On a narrow screen most of the map hangs off the sides, so keep the walk in the middle.
    const wide = Math.max(innerWidth, (innerHeight * MAP.w) / MAP.h);
    board.style.left = `${Math.min(0, Math.max(innerWidth - wide, innerWidth / 2 - (wide * (a[0] + b[0])) / 2 / MAP.w))}px`;
    return board;
  }

  showVerse(v: Verse, totals: Totals, from: RealmId, onNext: () => void): void {
    const go = button('big', 'Onwards', onNext);
    const omens = v.omens.map((o) => el('div', 'omen', icon(OMEN_ICONS[o.kind]), o.line));
    this.open('verse', el('div', 'travel', this.map(from), el('div', 'tale', el('h2', '', v.title), el('p', 'lines', v.verse), this.facts(totals, 3), el('div', 'omens', ...omens), go)), go);
  }

  private facts(t: Totals, each: number): HTMLElement {
    const fact = (picture: Node, label: string, value: string): HTMLElement => { const node = el('div', '', picture, value); node.setAttribute('aria-label', `${label}: ${value}`); return node; };
    return el('div', 'facts', fact(icon('clock'), 'Time', clockText(t.seconds)), fact(icon('skull'), 'Felled', String(t.felled)), fact(icon('paw'), 'Lives lost', String(t.deaths)), fact(this.picture('vase_0'), 'Vases', String(t.vases)), fact(this.picture('kit_ginger'), 'Kittens', `${t.kittens}/${each}`), fact(this.picture('treat'), 'Golden sardines', `${t.treats}/${each}`));
  }

  showOver(onRetry: () => void, onQuit: () => void): void {
    const go = button('big', 'Again', onRetry);
    this.open('over', el('div', 'verse', el('div', 'tuna-face asleep'), el('div', 'nine', ...Array.from({ length: 9 }, () => icon('paw'))), el('div', 'actions', go, button('plain', 'Quit', onQuit))), go);
  }

  showEnding(v: Verse, totals: Totals, freed: Coat[], onHome: () => void): void {
    const go = button('big', 'Again', onHome);
    this.open('ending', el('div', 'verse', el('div', 'tuna-face asleep'), el('div', 'litter', ...freed.map((c) => this.picture(`kit_${c}`))), el('h2', '', 'The end.'), el('p', 'lines', v.verse), this.facts(totals, 15), go), go);
  }
}
