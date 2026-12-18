import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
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
//     s'échappent une fois), ils vont se loger dans le croissant de l'arche, qui s'arrondit en pleine lune : la porte s'ouvre.
//  2. L'Envers (world/arena.ts, underRoom) : le cimetière de l'autre côté, dans le noir, une petite lueur autour de soi. On y
//     ramasse des âmes. Les spectres n'avancent que quand on leur tourne le dos ; regardés, ils se figent, et s'effacent si on
//     leur fonce dessus de face. Chaque âme élargit
//     un peu la lueur, mais attire du monde : on repasse la porte quand on veut, avec ce qu'on a. À terre, tout est perdu.
//
// On ne s'y bat pas : les coups passeraient au travers. Reste à regarder, courir, et dasher.

const WISPS = 5;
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
const PACE = 2.8;
const PACE_PER = 0.13;
const PACE_MAX = 6;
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
  /** Où il va ; `fled` : il s'est déjà échappé une fois ; `home` : attrapé, il rejoint l'arche. */
  to: Point;
  fled: boolean;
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
    return this.phase === 'door' || this.phase === 'leave';
  }

  /** La mission : les feux follets s'égaillent entre les tombes. `arch` : le pied de l'arche du Cimetière. */
  seek(world: WorldMap, arch: Point): void {
    this.stop();
    this.world = world;
    this.arch = { ...arch };
    this.lit = 0;
    // (Les allées et les tombes, à l'est de l'arche : les cases libres du Cimetière.)
    this.cells = this.free(world, arch.x + 1, arch.y - 6, arch.x + 24, arch.y + 9);
    for (let i = 0; i < WISPS; i++) {
      const at = this.away(this.cells, [arch, ...this.wisps], 5);
      this.wisps.push({ ...at, to: at, fled: false, home: false, seed: Math.random() * 9 });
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
    if (this.me) this.me.veil = 1;
    this.me = null;
    for (const h of [this.hunt, this.hud]) {
      h.root.hidden = true;
      h.ask('');
    }
  }

  update(dt: number, input: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.world && world !== this.world) return this.stop();
    this.t += dt;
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
    this.under(dt, input, player);
  }

  // ── La mission ──

  private chase(dt: number, player: Actor): void {
    // Trop loin du Cimetière : ils retournent dormir.
    if (dist(player, { x: this.arch.x + 11, y: this.arch.y + 1 }) > 30) {
      this.hooks.toast('Les feux follets se rendorment');
      return this.stop();
    }
    const cup = { x: this.arch.x, y: this.arch.y - 5.2 };
    for (const w of this.wisps) {
      const d = dist(w, w.to);
      if (w.home) {
        w.to = cup;
        const step = Math.min(d, dt * 13);
        if (d > 0.01) [w.x, w.y] = [w.x + ((cup.x - w.x) / d) * step, w.y + ((cup.y - w.y) / d) * step];
        continue;
      }
      if (d > 0.05) {
        const step = Math.min(d, dt * 11);
        [w.x, w.y] = [w.x + ((w.to.x - w.x) / d) * step, w.y + ((w.to.y - w.y) / d) * step];
        continue;
      }
      if (dist(w, player) > 1.5) continue;
      if (!w.fled) {
        // Il file une fois, pas trop loin : on le suit des yeux.
        w.fled = true;
        const near = this.cells.filter((c) => dist(c, w) > 5 && dist(c, w) < 11 && dist(c, player) > 5);
        w.to = near.length ? pick(near) : this.away(this.cells, [player], 5);
        sfx('flee');
      } else {
        w.home = true;
        this.fx.impact(w.x, w.y - 0.6, FLAME[1]);
        sfx('coin');
      }
    }
    for (const w of this.wisps.filter((w) => w.home && dist(w, cup) < 0.1)) {
      this.wisps.splice(this.wisps.indexOf(w), 1);
      this.lit++;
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

  private under(dt: number, input: InputSample, player: Actor): void {
    this.me = player;
    this.mercy = Math.max(0, this.mercy - dt);
    player.veil = this.mercy > 0 && Math.floor(this.mercy * 12) % 2 ? 0.35 : 1;
    for (const s of this.souls) s.born = Math.min(1, s.born + dt * 2.5);
    const soul = this.souls.find((s) => s.born >= 0.6 && dist(s, player) < 1);
    if (soul) {
      this.souls.splice(this.souls.indexOf(soul), 1);
      this.got++;
      this.fx.impact(soul.x, soul.y - 0.6, FLAME[1]);
      sfx('coin');
      this.sow(player);
      if (this.got === SOULS_MIN) this.hooks.toast('Assez d’âmes pour repartir', 'ou pas…');
      while (this.ghosts.length < Math.min(GHOSTS_MAX, GHOSTS + Math.floor(this.got / 3))) this.haunt(player);
    }

    const ang = (player.dir * Math.PI) / 4;
    const [fx, fy] = [Math.sin(ang), Math.cos(ang)];
    const pace = Math.min(PACE_MAX, PACE + this.got * PACE_PER);
    for (const g of this.ghosts) {
      const { a } = g;
      a.prevX = a.x;
      a.prevY = a.y;
      a.animT += dt;
      a.tickTimers(dt);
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
      if (!seen && g.show >= 1) {
        a.dir = dirFromVector(-dx, -dy);
        a.x -= (dx / d) * pace * dt;
        a.y -= (dy / d) * pace * dt;
      }
      if (d < TOUCH && !seen && this.mercy <= 0 && player.dashT <= 0) {
        this.hearts--;
        this.mercy = MERCY;
        // (Les autres spectres tout proches s'effacent avec lui : un coup n'en amène pas trois.)
        for (const h of this.ghosts) if (dist(h.a, player) < 5) h.gone = true;
        player.flash = { color: '#6fd8ff', t: 0.25, dur: 0.25, alpha: 0.8 };
        this.hooks.shake(0.2);
        sfx('hurt');
        if (this.hearts <= 0) {
          sfx('faint');
          return this.end(false);
        }
      }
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

    const atDoor = Math.abs(player.x - this.arch.x) < 1.6 && player.y > this.arch.y - 0.5 && player.y < this.arch.y + 1.5;
    this.hud.ask(!atDoor ? '' : this.got >= SOULS_MIN ? `[E] Repartir avec ${this.got} âmes` : this.got ? `[E] Repartir (il faut ${SOULS_MIN} âmes pour que ça compte)` : '[E] Repartir');
    if (atDoor && input.interact) {
      this.gone = this.got < SOULS_MIN;
      return this.end(!this.gone);
    }
    this.hud.marks.textContent = '♥'.repeat(this.hearts) + '♡'.repeat(HEARTS - this.hearts);
    this.hud.count.textContent = `${this.got} âme${this.got > 1 ? 's' : ''}`;
    this.hud.bar.style.width = `${Math.min(1, this.got / SOULS_MIN) * 100}%`;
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
      for (const w of this.wisps) drawFlame(b, ...at(w), k, time + w.seed, 1);
      return;
    }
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

/**
 * Derrière l'arche (GHOST_ARCH, dessinée juste après : elle en cache les bords) : la lune du croissant, qui se remplit avec
 * les feux follets, et le tourbillon de la porte. Au grain du décor, un carré par pixel.
 */
function drawGate(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, at: Point, open: number, moon: number, time: number): void {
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
        px(cx + x, cy + y, s > 0.55 ? (d < 0.4 ? FLAME[0] : FLAME[2]) : s > -0.1 ? '#4a3fb8' : d < 0.3 ? '#2a2470' : '#1a1548');
      }
  }
}
