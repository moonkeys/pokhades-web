import { loadSheet } from '../assets/pmd';
import { moveSfx, sfx } from '../audio/audio';
import { Actor, dirFromVector } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { GHOST_ARCH, TILE } from '../world/tiles';
import { trialHud, type TrialHud } from './trialhud';

// L'épreuve du Cimetière (18 décembre 2026, demande du joueur : « le biome spectre, il y a une espèce de portail. Il faut
// que le portail il s'ouvre dès que tu fais un truc, une mission, et ça t'emmène quelque part »).
//
//  1. La mission, une fois pour toutes : Ectoplasma a laissé filer WISPS feux follets entre les tombes. On les rattrape (ils
//     filent FLIGHTS fois, en crochet, puis s'essoufflent ; un dash les cueille au vol), « plouf », ils vont se loger dans le croissant de l'arche, qui s'arrondit en pleine lune : la porte s'ouvre.
//  2. L'Envers (world/arena.ts, underRoom) : le cimetière de l'autre côté, dans le noir, une petite lueur autour de soi. On y
//     ramasse des âmes. Les spectres n'avancent que quand on leur tourne le dos ; regardés, ils se figent, et s'effacent si on
//     leur fonce dessus de face. Celui qui nous touche nous ligote (« dès qu'un fantôme nous touche, on est ligoté ») : on se débat
//     en martelant les touches ; trop tard, c'est un cœur. Chaque âme élargit
//     un peu la lueur, mais attire du monde : on repasse la porte quand on veut, avec ce qu'on a. À terre, tout est perdu.
//
// On ne s'y bat pas : les coups passeraient au travers. Reste à regarder, courir, et dasher.

const WISPS = 5;
/** Combien de fois chacun file avant de s'essouffler, et son pas (cases/s). */
const FLIGHTS = 2;
const BOLT = 12;
/** Il faut au moins tant d'âmes pour que le passage compte. */
export const SOULS_MIN = 5;
const HEARTS = 3;
const MERCY = 2;
/** Trois âmes à la fois, à distance du joueur, de la porte et des autres. */
const SOULS_UP = 3;
/** La lueur (cases) : au départ, par âme, au plus. */
const LIGHT = 3.6;
const LIGHT_PER = 0.12;
const LIGHT_MAX = 5.4;
/** Les spectres : combien, leur pas (cases/s ; le joueur marche à 9,4), et ce qu'ils gagnent à chaque âme. */
const GHOSTS = 2;
const GHOSTS_MAX = 8;
const PACE = 3.4;
const PACE_PER = 0.14;
const PACE_MAX = 6.4;
/** Tout près, dans le dos, il se jette sur nous : tant de fois plus vite. */
const LUNGE = 3.2;
const LUNGE_RATE = 1.7;
/** Ligoté : le temps pour se débattre, le nombre de touches qu'il faut, et ce que chaque prise de plus y ajoute. */
const HOLD = 2.4;
const STRUGGLE = 8;
const TIGHTER = 3;
/** Regardé : dans ce cône devant soi (cosinus), jusqu'à cette distance. Fixé trop longtemps, il s'efface et revient ailleurs. */
const LOOK = 0.5;
const LOOK_FAR = 9;
const STARE = 2.2;
const TOUCH = 0.8;
/** Fantominus, Spectrum, Feuforêve. */
const SPECIES = [92, 93, 200];
const FADE = 0.45;

type Phase = 'off' | 'hunt' | 'open' | 'door' | 'under' | 'leave';
type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
interface Point {
  x: number;
  y: number;
}
interface Wisp extends Point {
  /** D'où il part et où il va, en crochet (`bend`, de côté) ; `u` : où il en est (1 : posé) ; `span` : la durée du trajet. */
  from: Point;
  to: Point;
  bend: number;
  u: number;
  span: number;
  fled: number;
  /** Attrapé, il rejoint l'arche. */
  home: boolean;
  seed: number;
}
interface Soul extends Point {
  seed: number;
  born: number;
}
interface Haunter {
  a: Actor;
  stare: number;
  /** Il s'efface (vers 0) ou paraît (vers 1). */
  show: number;
  gone: boolean;
}
/** Une goutte de feu spectral : elle saute, retombe, s'éteint. */
interface Drop extends Point {
  h: number;
  vx: number;
  vy: number;
  vh: number;
  t: number;
  dur: number;
  c: string;
}
/** L'onde d'un « plouf », au sol. */
interface Ripple extends Point {
  t: number;
  r: number;
}
export interface GhostResult {
  won: boolean;
  left: boolean;
  souls: number;
}
export interface GhostTrialHooks {
  toast(text: string, stamp?: string): void;
  shake(n: number): void;
  /** La mission est faite : la porte reste ouverte (Save.trials.ghost). */
  opened(): void;
  enter(): WorldMap;
  exit(): void;
  done(r: GhostResult): void;
}

/** Les teintes du feu spectral, du cœur au bord. */
const FLAME = ['#f2ffff', '#a8f4ff', '#4fd4ee', '#2a86c8'];
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];

export class GhostTrial {
  fade = 0;
  readonly npcs: Actor[] = [];
  private phase: Phase = 'off';
  private t = 0;
  private world: WorldMap | null = null;
  /** Le pied de l'arche : celle du Cimetière, puis celle de l'Envers. */
  private arch: Point = { x: 0, y: 0 };
  private wisps: Wisp[] = [];
  private lit = 0;
  private souls: Soul[] = [];
  private ghosts: Haunter[] = [];
  private cells: Point[] = [];
  private got = 0;
  private hearts = HEARTS;
  private mercy = 0;
  private won = false;
  private gone = false;
  private drops: Drop[] = [];
  private ripples: Ripple[] = [];
  /** Celui qui nous tient, depuis quand, et les touches déjà martelées. */
  private hold: { by: Haunter; t: number; n: number; need: number } | null = null;
  private grabs = 0;
  /** La commande du pas d'avant : seule une touche de plus, ou une direction de plus, compte. */
  private last = { dir: -1, key: false };
  /** Où est le joueur (pour la lueur, que le rendu dessine entre deux pas). */
  private me: Actor | null = null;
  /** L'arche du Cimetière, et ce que sa porte luit (0 à 1). */
  private gate: (Point & { glow: number }) | null = null;
  private readonly hunt: TrialHud;
  private readonly hud: TrialHud;

  constructor(
    parent: HTMLElement,
    private readonly fx: CombatFx,
    private readonly hooks: GhostTrialHooks,
  ) {
    this.hunt = trialHud(parent, 'LES FEUX FOLLETS');
    this.hud = trialHud(parent, 'L’ENVERS');
  }

  get active(): boolean {
    return this.phase !== 'off';
  }
  get inside(): boolean {
    return this.phase === 'under' || (this.phase === 'leave' && this.world !== null);
  }
  get frozen(): boolean {
    return this.phase === 'door' || this.phase === 'leave' || this.hold !== null;
  }

  /** La mission : les feux follets s'égaillent entre les tombes. `arch` : le pied de l'arche du Cimetière. */
  seek(world: WorldMap, arch: Point): void {
    this.stop();
    this.world = world;
    this.arch = { ...arch };
    this.lit = 0;
    // (Les allées et les tombes, à l'est de l'arche : les cases libres du Cimetière.)
    this.cells = this.free(world, arch.x + 1, arch.y - 2, arch.x + 24, arch.y + 12);
    for (let i = 0; i < WISPS; i++) {
      const at = this.away(this.cells, [arch, ...this.wisps], 5);
      this.wisps.push({ ...at, from: at, to: at, bend: 0, u: 1, span: 1, fled: 0, home: false, seed: Math.random() * 9 });
      this.plouf(at, 0.6);
    }
    this.phase = 'hunt';
    this.hunt.root.hidden = false;
    this.hooks.toast('Rattrape les feux follets', `${WISPS}`);
    sfx('flee');
  }

  /** La porte : le voile tombe, on passe de l'autre côté. */
  start(): void {
    this.stop();
    this.phase = 'door';
    this.got = 0;
    this.hearts = HEARTS;
    this.mercy = 0;
    this.won = this.gone = false;
    this.grabs = 0;
    sfx('ability');
  }

  stop(): void {
    this.phase = 'off';
    this.t = 0;
    this.world = null;
    this.fade = 0;
    this.npcs.length = 0;
    this.wisps = [];
    this.souls = [];
    this.ghosts = [];
    this.drops = [];
    this.ripples = [];
    this.hold = null;
    if (this.me) this.me.veil = 1;
    this.me = null;
    for (const h of [this.hunt, this.hud]) {
      h.root.hidden = true;
      h.ask('');
    }
  }

  /** `raw` : les touches telles quelles (ligoté, le joueur ne bouge plus, mais il se débat). */
  update(dt: number, input: InputSample, raw: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.world && world !== this.world) return this.stop();
    this.t += dt;
    this.wash(dt);
    if (this.phase === 'hunt') return this.chase(dt, player);
    if (this.phase === 'open') {
      if (this.t < 1.1) this.hooks.shake(0.03);
      if (this.t >= 1.6) this.stop();
      return;
    }
    if (this.phase === 'door' || this.phase === 'leave') {
      this.fade = Math.min(1, this.t / FADE);
      if (this.t < FADE) return;
      if (this.phase === 'door') return this.arrive(player);
      const r: GhostResult = { won: this.won, left: this.gone, souls: this.got };
      this.stop();
      this.hooks.exit();
      this.fade = 1;
      return this.hooks.done(r);
    }
    this.fade = Math.max(0, this.fade - dt / FADE);
    this.under(dt, input, raw, player);
  }

  // ── Les éclaboussures ──

  /** « Plouf » : une gerbe de gouttes de feu, et une onde au sol (18 décembre 2026 : « des petits ploufs quand tu rattrapes un feu follet »). */
  private plouf(at: Point, size = 1): void {
    this.ripples.push({ x: at.x, y: at.y, t: 0, r: 1.5 * size });
    if (size >= 1) this.ripples.push({ x: at.x, y: at.y, t: -0.14, r: 1 });
    const n = Math.round(16 * size);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const v = (1.4 + Math.random() * 2.2) * size;
      this.drops.push({ x: at.x, y: at.y, h: 0.35, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55, vh: (4 + Math.random() * 3.5) * Math.sqrt(size), t: 0, dur: 0.9, c: pick(FLAME.slice(0, 3)) });
    }
  }
  private wash(dt: number): void {
    for (const d of this.drops) {
      d.t += dt;
      d.vh -= 17 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.h += d.vh * dt;
    }
    this.drops = this.drops.filter((d) => d.t < d.dur && d.h > 0);
    for (const r of this.ripples) r.t += dt * 1.9;
    this.ripples = this.ripples.filter((r) => r.t < 1);
  }

  // ── La mission ──

  private chase(dt: number, player: Actor): void {
    // Trop loin du Cimetière : ils retournent dormir.
    if (dist(player, { x: this.arch.x + 11, y: this.arch.y + 4 }) > 30) {
      this.hooks.toast('Les feux follets se rendorment');
      return this.stop();
    }
    const cup = { x: this.arch.x, y: this.arch.y - 5.2 };
    for (const w of this.wisps) {
      if (w.u < 1) {
        // En crochet, de plus en plus vite puis de moins en moins ; il sème des étincelles.
        w.u = Math.min(1, w.u + dt / w.span);
        const e = w.home ? w.u * w.u : 1 - (1 - w.u) ** 2;
        const [dx, dy] = [w.to.x - w.from.x, w.to.y - w.from.y];
        const side = Math.sin(e * Math.PI) * w.bend;
        w.x = w.from.x + dx * e - dy * side;
        w.y = w.from.y + dy * e + dx * side;
        if (Math.random() < dt * 34) this.drops.push({ x: w.x + (Math.random() - 0.5) * 0.4, y: w.y, h: 0.6, vx: 0, vy: 0, vh: 0.6, t: 0, dur: 0.45, c: pick(FLAME.slice(1)) });
      }
      if (w.home) continue;
      const d = dist(w, player);
      // Essoufflé, ou cueilli en plein vol d'un dash.
      if (d < (player.dashT > 0 ? 1.5 : w.fled >= FLIGHTS ? 1.2 : 0)) {
        this.plouf(w);
        this.fx.number('buff', w.x, w.y - 0.8, 0, '+1', FLAME[1]);
        this.hooks.shake(0.06);
        moveSfx('water', 'bubble');
        sfx('coin');
        // (Un petit saut sur place, puis il file à l'arche.)
        this.bolt(w, cup, 0.35, 0.85);
        w.home = true;
        continue;
      }
      if (w.u < 1 || w.fled >= FLIGHTS || d > 2.6) continue;
      // Il file, pas trop loin, jamais vers nous : on le suit des yeux.
      w.fled++;
      const near = this.cells.filter((c) => dist(c, w) > 4 && dist(c, w) < 10 && dist(c, player) > 5 && this.wisps.every((o) => o === w || dist(o.to, c) > 3));
      const to = near.length ? pick(near) : this.away(this.cells, [player], 5);
      this.bolt(w, to, (Math.random() < 0.5 ? -1 : 1) * 0.3, dist(w, to) / BOLT);
      this.plouf(w, 0.45);
      sfx('flee');
    }
    for (const w of this.wisps.filter((w) => w.home && w.u >= 1)) {
      this.wisps.splice(this.wisps.indexOf(w), 1);
      this.lit++;
      this.plouf(cup, 0.8);
      this.hooks.shake(0.05);
      sfx('statUp');
    }
    const n = WISPS - this.wisps.filter((w) => !w.home).length;
    this.hunt.count.textContent = `${n}/${WISPS}`;
    this.hunt.marks.textContent = '';
    this.hunt.bar.style.width = `${(n / WISPS) * 100}%`;
    if (this.lit < WISPS) return;
    this.phase = 'open';
    this.t = 0;
    this.hunt.root.hidden = true;
    sfx('quake');
    sfx('ability');
    this.hooks.toast('Le portail s’ouvre');
    this.hooks.opened();
  }

  private bolt(w: Wisp, to: Point, bend: number, span: number): void {
    w.from = { x: w.x, y: w.y };
    w.to = to;
    w.bend = bend;
    w.span = Math.max(0.25, span);
    w.u = 0;
  }

  // ── L'Envers ──

  private arrive(player: Actor): void {
    const w = this.hooks.enter();
    this.world = w;
    this.arch = { ...w.hub };
    this.me = player;
    const X: Point[] = [];
    for (let y = 1; y < w.h - 1; y++) for (let x = 1; x < w.w - 1; x++) if (w.reachable[y * w.w + x] && !w.blocked[y * w.w + x]) X.push({ x: x + 0.5, y: y + 0.6 });
    this.cells = X;
    this.phase = 'under';
    this.t = 0;
    this.hud.root.hidden = false;
    while (this.souls.length < SOULS_UP) this.sow(player);
    while (this.ghosts.length < GHOSTS) this.haunt(player);
    this.hooks.toast('L’Envers', 'Ne leur tourne pas le dos');
  }

  private under(dt: number, input: InputSample, raw: InputSample, player: Actor): void {
    this.me = player;
    this.mercy = Math.max(0, this.mercy - dt);
    player.veil = this.mercy > 0 && Math.floor(this.mercy * 12) % 2 ? 0.35 : 1;
    for (const s of this.souls) s.born = Math.min(1, s.born + dt * 2.5);
    const soul = this.souls.find((s) => s.born >= 0.6 && dist(s, player) < 1);
    if (soul) {
      this.souls.splice(this.souls.indexOf(soul), 1);
      this.got++;
      this.plouf(soul, 0.8);
      sfx('coin');
      this.sow(player);
      if (this.got === SOULS_MIN) this.hooks.toast('Assez d’âmes pour repartir', 'ou pas…');
      while (this.ghosts.length < Math.min(GHOSTS_MAX, GHOSTS + Math.floor(this.got / 3))) this.haunt(player);
    }

    if (this.hold) this.struggle(dt, raw, player);
    else this.last = { dir: -1, key: true };
    if (this.phase !== 'under') return;
    const ang = (player.dir * Math.PI) / 4;
    const [fx, fy] = [Math.sin(ang), Math.cos(ang)];
    const pace = Math.min(PACE_MAX, PACE + this.got * PACE_PER);
    for (const g of this.ghosts) {
      const { a } = g;
      a.prevX = a.x;
      a.prevY = a.y;
      a.animT += dt;
      a.tickTimers(dt);
      // Il nous tient : collé dans notre dos, bien visible.
      if (this.hold?.by === g) continue;
      if (g.gone) {
        g.show = Math.max(0, g.show - dt * 3);
        a.veil = g.show;
        if (g.show <= 0) this.place(g, player);
        continue;
      }
      const dx = a.x - player.x;
      const dy = a.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const seen = d < LOOK_FAR && (dx * fx + dy * fy) / d > LOOK;
      g.show = Math.min(1, g.show + dt * 2);
      a.moving = !seen;
      // Regardé : il se fige, se cache à moitié. Trop longtemps : il s'efface, et revient ailleurs.
      a.veil = g.show * (seen ? 0.5 : 0.95);
      g.stare = seen ? g.stare + dt : Math.max(0, g.stare - dt * 0.5);
      // (Ou si on lui fonce dessus, de face : il a plus peur que nous.)
      if (g.stare > STARE || (seen && d < 1.1)) {
        g.gone = true;
        if (d < 1.1) sfx('flee');
        continue;
      }
      if (!seen && g.show >= 1 && d > (this.hold ? 2 : 0.6)) {
        const v = pace * (d < LUNGE && this.mercy <= 0 ? LUNGE_RATE : 1);
        a.dir = dirFromVector(-dx, -dy);
        a.x -= (dx / d) * v * dt;
        a.y -= (dy / d) * v * dt;
      }
      if (d < TOUCH && !seen && g.show >= 1 && !this.hold && this.mercy <= 0 && player.dashT <= 0) this.grab(g, player);
    }
    // (Deux spectres l'un sur l'autre n'en feraient qu'un.)
    for (const g of this.ghosts)
      for (const h of this.ghosts) {
        const d = dist(g.a, h.a);
        if (g !== h && d < 1.4 && d > 0.01) {
          g.a.x += ((g.a.x - h.a.x) / d) * dt * 1.5;
          g.a.y += ((g.a.y - h.a.y) / d) * dt * 1.5;
        }
      }

    const held = this.hold;
    const atDoor = !held && Math.abs(player.x - this.arch.x) < 1.6 && player.y > this.arch.y - 0.5 && player.y < this.arch.y + 1.5;
    this.hud.ask(held ? `Ligoté ! Débats-toi : martèle les touches  ${'■'.repeat(Math.round((Math.min(1, held.n / held.need)) * STRUGGLE)).padEnd(STRUGGLE, '□')}` : !atDoor ? '' : this.got >= SOULS_MIN ? `[E] Repartir avec ${this.got} âmes` : this.got ? `[E] Repartir (il faut ${SOULS_MIN} âmes pour que ça compte)` : '[E] Repartir');
    if (atDoor && input.interact) {
      this.gone = this.got < SOULS_MIN;
      return this.end(!this.gone);
    }
    this.hud.marks.textContent = '♥'.repeat(this.hearts) + '♡'.repeat(HEARTS - this.hearts);
    this.hud.count.textContent = `${this.got} âme${this.got > 1 ? 's' : ''}`;
    this.hud.bar.style.width = `${Math.min(1, this.got / SOULS_MIN) * 100}%`;
  }

  /** Un spectre nous a rejoints : ses liens nous serrent, on ne bouge plus. */
  private grab(g: Haunter, player: Actor): void {
    this.hold = { by: g, t: 0, n: 0, need: STRUGGLE + TIGHTER * this.grabs++ };
    g.show = 1;
    g.stare = 0;
    g.a.veil = 0.95;
    g.a.moving = false;
    g.a.x = g.a.prevX = player.x;
    g.a.y = g.a.prevY = player.y - 0.35;
    player.flash = { color: '#8a6cff', t: 0.25, dur: 0.25, alpha: 0.8 };
    player.playAction(['Hurt'], 0);
    this.hooks.shake(0.16);
    moveSfx('ghost', 'wrap');
  }
  private struggle(dt: number, raw: InputSample, player: Actor): void {
    const h = this.hold!;
    h.t += dt;
    const dir = Math.hypot(raw.mx, raw.my) > 0.4 ? dirFromVector(raw.mx, raw.my) : -1;
    const key = raw.dash || raw.interact || raw.ult || raw.move >= 0;
    if ((dir >= 0 && dir !== this.last.dir) || (key && !this.last.key)) {
      h.n++;
      player.playAction(['Hurt'], 0);
      this.hooks.shake(0.05);
      this.drops.push(...[-1, 1].map((s) => ({ x: player.x + s * 0.4, y: player.y, h: 0.6, vx: s * 2, vy: 0, vh: 3, t: 0, dur: 0.5, c: LINKS[1] })));
      sfx('hit');
    }
    this.last = { dir, key };
    const free = h.n >= h.need;
    if (!free && h.t < HOLD) return;
    this.hold = null;
    this.mercy = MERCY;
    // (Les autres spectres tout proches s'effacent avec lui : un coup n'en amène pas trois.)
    for (const g of this.ghosts) if (g === h.by || dist(g.a, player) < 5) g.gone = true;
    this.plouf(player);
    if (free) {
      this.hooks.shake(0.12);
      return sfx('flee');
    }
    this.hearts--;
    player.flash = { color: '#6fd8ff', t: 0.25, dur: 0.25, alpha: 0.8 };
    this.hooks.shake(0.2);
    sfx('hurt');
    if (this.hearts > 0) return;
    sfx('faint');
    this.end(false);
  }

  private end(won: boolean): void {
    this.won = won;
    this.phase = 'leave';
    this.t = 0;
    this.hud.ask('');
    if (won) sfx('ability');
  }
  private sow(player: Actor): void {
    const far = this.cells.filter((c) => dist(c, player) > 10);
    this.souls.push({ ...this.away(far, [this.arch, ...this.souls], 7), seed: Math.random() * 9, born: 0 });
  }
  private haunt(player: Actor): void {
    const a = new Actor(pick(SPECIES), 0, 0);
    void loadSheet(a.speciesId, ['Idle', 'Walk']).then((s) => {
      a.sheet = s;
      a.setPose(['Idle']);
    });
    const g: Haunter = { a, stare: 0, show: 0, gone: false };
    this.place(g, player);
    this.ghosts.push(g);
    this.npcs.push(a);
  }
  /** Il paraît dans le noir, hors de la lueur, de préférence dans le dos. */
  private place(g: Haunter, player: Actor): void {
    const at = this.away(this.cells.filter((c) => dist(c, player) < 16), [player], 9);
    g.a.x = g.a.prevX = at.x;
    g.a.y = g.a.prevY = at.y;
    g.a.veil = g.show = 0;
    g.stare = 0;
    g.gone = false;
  }

  private drawWash(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const px = Math.ceil(k);
    for (const r of this.ripples) {
      if (r.t < 0) continue;
      b.globalAlpha = 1 - r.t;
      const R = r.r * TILE * (1 - (1 - r.t) ** 2);
      const n = Math.max(12, Math.round(R * 4));
      b.fillStyle = FLAME[r.t < 0.4 ? 1 : 2];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        b.fillRect(Math.round((r.x * TILE + Math.cos(a) * R - camX) * k), Math.round((r.y * TILE + Math.sin(a) * R * 0.5 - camY) * k), px, px);
      }
    }
    for (const d of this.drops) {
      b.globalAlpha = Math.min(1, (d.dur - d.t) * 4);
      b.fillStyle = d.c;
      const s = d.t < d.dur * 0.5 ? px * 2 : px;
      b.fillRect(Math.round((d.x * TILE - camX) * k), Math.round(((d.y - d.h) * TILE - camY) * k), s, s);
    }
    b.globalAlpha = 1;
  }

  /** Les cases libres d'un rectangle. */
  private free(w: WorldMap, x0: number, y0: number, x1: number, y1: number): Point[] {
    const out: Point[] = [];
    for (let y = Math.floor(y0); y <= y1; y++)
      for (let x = Math.floor(x0); x <= x1; x++) {
        const i = y * w.w + x;
        // (Une case entourée de libre : un feu dans un coin de stèles ne s'attrape pas.)
        if ([0, 1, -1, w.w, -w.w].every((o) => w.inside[i + o] && !w.blocked[i + o] && !w.water[i + o])) out.push({ x: x + 0.5, y: y + 0.6 });
      }
    return out;
  }
  /** Une case au hasard, à `r` cases au moins de tous ces points (au mieux, si aucune ne va). */
  private away(cells: readonly Point[], from: readonly Point[], r: number): Point {
    for (let k = r; k > 0; k--) {
      const ok = cells.filter((c) => from.every((p) => dist(c, p) >= k));
      if (ok.length) return { ...pick(ok) };
    }
    return { ...(cells[0] ?? this.arch) };
  }

  // ── Le dessin ──

  /** La lueur autour du joueur (cases). */
  private get light(): number {
    return Math.min(LIGHT_MAX, LIGHT + this.got * LIGHT_PER);
  }

  /**
   * Ce que l'arche montre : derrière elle, la porte (`open`) et la lune du croissant. `gate` : l'arche du Cimetière telle que
   * la sauvegarde la veut (null : pas bâtie). Celle de l'Envers est toujours ouverte.
   */
  extras(gate: { x: number; y: number; open: boolean } | null, time: number): Extra[] {
    const out: Extra[] = [];
    const hunting = this.phase === 'hunt' || this.phase === 'open';
    this.gate = null;
    if (gate) {
      const open = hunting ? (this.phase === 'open' ? Math.min(1, this.t) : 0) : gate.open ? 1 : 0;
      const moon = hunting ? this.lit / WISPS : gate.open ? 1 : 0;
      this.gate = { x: gate.x, y: gate.y, glow: 0.35 * moon + 0.65 * open };
      out.push({ y: gate.y * TILE - 1, draw: (b, camX, camY, k) => drawGate(b, camX, camY, k, gate, open, moon, time) });
    }
    if (this.phase === 'under' || (this.phase === 'leave' && this.souls.length)) out.push({ y: this.arch.y * TILE - 1, draw: (b, camX, camY, k) => drawGate(b, camX, camY, k, this.arch, 1, 1, time) });
    // Les liens : leur moitié du fond derrière le Pokémon, celle de devant par-dessus lui.
    const [h, me] = [this.hold, this.me];
    if (h && me) for (const front of [false, true]) out.push({ y: me.y * TILE + (front ? 1 : -1), draw: (b, camX, camY, k) => drawLinks(b, (me.x * TILE - camX) * k, (me.y * TILE - camY) * k, k, h.t, h.n / h.need, front) });
    return out;
  }

  /** Après l'étalonnage : les feux follets ; et, dans l'Envers, le noir autour de la lueur, les âmes et les yeux qui y percent. */
  drawLit(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    const at = (p: Point): [number, number] => [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k];
    if (this.gate?.glow) {
      const [x, y] = at({ x: this.gate.x, y: this.gate.y - 3.2 });
      glow(b, x, y, 70 * k, '80,190,255', (0.26 + 0.05 * Math.sin(time * 1.7)) * this.gate.glow);
    }
    if (this.phase === 'hunt') {
      // (Posé, il tangue ; essoufflé, il vacille et rapetisse.)
      for (const w of this.wisps) {
        const tired = w.fled >= FLIGHTS && !w.home && w.u >= 1;
        const sway = w.u >= 1 ? 0.22 : 0;
        drawFlame(b, ...at({ x: w.x + Math.sin(time * 1.9 + w.seed) * sway, y: w.y + Math.cos(time * 1.3 + w.seed) * sway * 0.5 }), k, time * (tired ? 1.8 : 1) + w.seed, tired ? 0.72 + 0.12 * Math.sin(time * 13 + w.seed) : 1);
      }
      this.drawWash(b, camX, camY, k);
      return;
    }
    if (this.phase === 'open') this.drawWash(b, camX, camY, k);
    const me = this.me;
    if (!me || (this.phase !== 'under' && this.phase !== 'leave')) return;
    const [W, H] = [b.canvas.width, b.canvas.height];
    const [px, py] = at({ x: me.x, y: me.y - 0.5 });
    const breathe = 1 + 0.03 * Math.sin(time * 2.3);
    const r = this.light * TILE * k * breathe;
    const dark = b.createRadialGradient(px, py, r * 0.55, px, py, r * 1.7);
    dark.addColorStop(0, 'rgba(6,6,20,0)');
    dark.addColorStop(0.5, 'rgba(6,6,20,0.72)');
    dark.addColorStop(1, 'rgba(5,5,16,0.95)');
    b.fillStyle = dark;
    b.fillRect(0, 0, W, H);
    // La porte luit au loin : on sait toujours où est la sortie.
    const [ax, ay] = at({ x: this.arch.x, y: this.arch.y - 1.8 });
    glow(b, ax, ay, 44 * k, '110,90,255', 0.5 + 0.08 * Math.sin(time * 2));
    for (const s of this.souls) drawFlame(b, ...at(s), k, time + s.seed, s.born);
    this.drawWash(b, camX, camY, k);
    // Deux yeux rouges dans le noir : ils avancent. Figés, ils se ferment.
    for (const g of this.ghosts) {
      const d = dist(g.a, me);
      if (d < this.light * 0.9 || !g.a.moving || g.show < 0.5) continue;
      const [x, y] = at({ x: g.a.x, y: g.a.y - 0.8 });
      glow(b, x, y, 9 * k, '255,50,60', 0.35);
      b.fillStyle = '#ff5a62';
      for (const s of [-3, 2]) b.fillRect(Math.round(x + s * k), Math.round(y), Math.max(1, Math.round(k)), Math.max(1, Math.round(k * 2)));
    }
  }
}

/** Les liens du spectre, du clair au sombre. */
const LINKS = ['#e6dcff', '#a88cff', '#5b3fb8'];
/**
 * Trois anneaux de brume nouée autour du Pokémon, au pixel du décor : ils se resserrent en un quart de seconde, tremblent, et
 * s'effilochent à mesure qu'on se débat (`loose`, 0 à 1). (Aucune planche PMD n'a de pose ligotée : le Pokémon joue « Hurt » dessous.)
 */
function drawLinks(b: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, loose: number, front: boolean): void {
  const tight = Math.min(1, t / 0.25);
  const px = Math.ceil(k);
  for (let i = 0; i < 3; i++) {
    const rx = 19 - 8 * tight + Math.sin(t * 22 + i * 2) * 0.7 + loose * 2.5;
    const cy = -11 - i * 5;
    const tilt = [0.22, -0.2, 0.16][i];
    for (let a = 0; a < 64; a++) {
      const u = (a / 64) * Math.PI * 2;
      if (Math.sin(u) > 0 !== front) continue;
      // (Rompus par endroits.)
      if (loose > 0.3 && Math.sin(a * 0.9 + i * 2.4) > 1.35 - loose) continue;
      const [dx, dy] = [Math.cos(u) * rx, Math.sin(u) * 3.4];
      const lit = Math.sin(u * 3 - t * 9 + i) > 0.5;
      for (let h = 0; h < 3; h++) {
        b.fillStyle = front ? LINKS[h === 2 ? 2 : lit || (!h && loose < 0.5) ? 0 : 1] : LINKS[2];
        b.fillRect(Math.round(x + dx * k), Math.round(y + (cy + dy + dx * tilt + h) * k), px, px);
      }
    }
  }
}

function glow(b: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void {
  const g = b.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  b.save();
  b.globalCompositeOperation = 'lighter';
  b.fillStyle = g;
  b.fillRect(x - r, y - r, r * 2, r * 2);
  b.restore();
}

/** Une flamme de pixels, au-dessus de son pied (x, y) : des rangées qui se resserrent vers le haut et ondulent. */
function drawFlame(b: CanvasRenderingContext2D, x: number, y: number, k: number, time: number, born: number): void {
  const lift = (7 + Math.sin(time * 2.1) * 2) * k;
  glow(b, x, y - lift - 3 * k, 20 * k, '90,210,255', 0.42 * born);
  const H = Math.round(11 * born);
  const half = [2, 3, 4, 4, 4, 3, 3, 2, 2, 1, 1];
  for (let i = 0; i < H; i++) {
    const sway = Math.round(Math.sin(time * 7 + i * 0.55) * (i / 11) * 2.4);
    for (let c = 0; c < 3; c++) {
      const w = half[i] - c * 1.4 - (c && i > 7 ? 1 : 0);
      if (w <= 0) continue;
      b.fillStyle = FLAME[2 - c];
      b.fillRect(Math.round(x + (sway - w) * k), Math.round(y - lift - i * k), Math.round(w * 2 * k), Math.ceil(k));
    }
  }
}

/** Les couleurs du tourbillon : celles des feux follets ; l'arche de Noctali a les siennes (main.ts). */
const SWIRL = [FLAME[0], FLAME[2], '#4a3fb8', '#2a2470', '#1a1548'] as const;
/**
 * Derrière l'arche (GHOST_ARCH, dessinée juste après : elle en cache les bords) : la lune du croissant, qui se remplit avec
 * les feux follets, et le tourbillon de la porte. Au grain du décor, un carré par pixel.
 */
export function drawGate(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, at: Point, open: number, moon: number, time: number, pal: readonly string[] = SWIRL): void {
  const [, , w] = GHOST_ARCH.rect;
  // Le coin haut-gauche de l'arche, en pixels du décor.
  const ox = at.x * TILE - w / 2;
  const oy = at.y * TILE - GHOST_ARCH.foot;
  const px = (x: number, y: number, c: string) => {
    b.fillStyle = c;
    b.fillRect(Math.round((ox + x - camX) * k), Math.round((oy + y - camY) * k), Math.ceil(k), Math.ceil(k));
  };
  // Fermée : un trou noir, rien derrière.
  if (open < 1) {
    b.fillStyle = '#0c0a18';
    b.fillRect(Math.round((ox + 36 - camX) * k), Math.round((oy + 54 - camY) * k), 37 * k, 46 * k);
  }
  if (moon > 0) {
    const [cx, cy, R] = [54.5, 18, 21];
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x, y);
        // Elle se remplit par le bas, comme une coupe.
        if (d > R || (R - y) / (2 * R) > moon + 0.03 * Math.sin(time * 3 + x * 0.4)) continue;
        const spot = Math.hypot(x + 6, y + 5) < 4 || Math.hypot(x - 7, y - 4) < 5 || Math.hypot(x + 3, y - 11) < 3;
        px(cx + x, cy + y, d > R - 2 ? FLAME[3] : spot ? '#9fdcf4' : d > R - 6 ? FLAME[1] : '#dcfaff');
      }
  }
  if (open > 0) {
    const [cx, cy] = [54.5, 78];
    const [rx, ry] = [18 * open, 23 * open];
    for (let y = -Math.ceil(ry); y <= ry; y++)
      for (let x = -Math.ceil(rx); x <= rx; x++) {
        const d = Math.hypot(x / rx, y / ry);
        if (d > 1) continue;
        // Deux bras qui s'enroulent vers le fond.
        const s = Math.sin(Math.atan2(y / ry, x / rx) * 2 + d * 7 - time * 2.6);
        px(cx + x, cy + y, s > 0.55 ? (d < 0.4 ? pal[0] : pal[1]) : s > -0.1 ? pal[2] : d < 0.3 ? pal[3] : pal[4]);
      }
  }
}
