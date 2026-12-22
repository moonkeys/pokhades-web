import { loadImage, loadSheet } from '../../assets/pmd';
import { sfx } from '../../audio/audio';
import type { TrialSheet } from '../../data/trials';
import { Actor, dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import type { CombatFx } from '../../render/combatfx';
import type { WorldMap } from '../../world/generate';
import { TILE, type SpriteDef } from '../../world/tiles';

// Ce que les jeux des habitats ont en commun (18 décembre 2026, run/habitattrial.ts) : où l'on peut aller, de quoi poser
// un sprite du jeu, une étincelle ou une marque au sol. Chaque règle, elle, est dans son fichier.

export interface Pt {
  x: number;
  y: number;
}
export type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
/** Une vue de dessin : le canevas, la caméra (px de la carte), l'échelle. */
export interface View {
  b: CanvasRenderingContext2D;
  camX: number;
  camY: number;
  k: number;
}

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
export const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Le terrain d'un jeu : les cases où l'on va, depuis le référent. */
export class Field {
  readonly cells: Pt[] = [];
  /** Celles qu'on voit : ni derrière un toit, ni derrière un arbre. */
  private shown: Pt[] = [];
  private readonly set = new Set<number>();
  constructor(
    readonly world: WorldMap,
    from: Pt,
    reach: number,
    /** La case compte (le type de la zone, l'eau…). */
    ok: (x: number, y: number, i: number) => boolean,
  ) {
    const { w, h } = world;
    const start = this.nearest(from, ok);
    if (start < 0) return;
    const queue = [start];
    this.set.add(start);
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q];
      const [x, y] = [i % w, Math.floor(i / w)];
      this.cells.push({ x: x + 0.5, y: y + 0.7 });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [x + dx, y + dy];
        const j = ny * w + nx;
        if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1 || this.set.has(j) || Math.hypot(nx + 0.5 - from.x, ny + 0.5 - from.y) > reach || !ok(nx, ny, j)) continue;
        this.set.add(j);
        queue.push(j);
      }
    }
    const veiled = new Set<number>();
    for (const o of world.objects) {
      const [, , sw, sh] = o.sprite.rect;
      if (sh < 24 || o.sprite.trunk === 0 || Math.hypot(o.x / TILE - from.x, o.y / TILE - from.y) > reach + 8) continue;
      for (let y = Math.floor((o.y - o.sprite.foot + 6) / TILE); y < Math.floor((o.y - 4) / TILE); y++)
        for (let x = Math.floor((o.x - sw / 2 + 3) / TILE); x <= Math.floor((o.x + sw / 2 - 3) / TILE); x++) veiled.add(y * w + x);
    }
    this.shown = this.cells.filter((c) => !veiled.has(Math.floor(c.y) * w + Math.floor(c.x)));
    if (!this.shown.length) this.shown = this.cells;
  }
  private nearest(p: Pt, ok: (x: number, y: number, i: number) => boolean): number {
    let best = -1;
    let bd = Infinity;
    for (let y = Math.floor(p.y) - 14; y <= p.y + 14; y++)
      for (let x = Math.floor(p.x) - 14; x <= p.x + 14; x++) {
        if (x < 1 || y < 1 || x >= this.world.w - 1 || y >= this.world.h - 1) continue;
        const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
        if (d < bd && ok(x, y, y * this.world.w + x)) [bd, best] = [d, y * this.world.w + x];
      }
    return best;
  }
  /** Une case de plus, ou de moins (une barrière posée par le jeu). */
  add(i: number): void {
    if (this.set.has(i)) return;
    this.set.add(i);
    this.cells.push({ x: (i % this.world.w) + 0.5, y: Math.floor(i / this.world.w) + 0.7 });
  }
  cut(i: number): void {
    if (!this.set.delete(i)) return;
    const [x, y] = [(i % this.world.w) + 0.5, Math.floor(i / this.world.w) + 0.7];
    const keep = (c: Pt) => c.x !== x || c.y !== y;
    this.cells.splice(0, this.cells.length, ...this.cells.filter(keep));
    this.shown = this.shown.filter(keep);
  }
  has(x: number, y: number): boolean {
    return this.set.has(Math.floor(y - 0.2) * this.world.w + Math.floor(x));
  }
  /** Tout un disque est libre. */
  clear(p: Pt, r: number): boolean {
    for (let a = 0; a < 12; a++) if (!this.has(p.x + Math.cos((a / 12) * Math.PI * 2) * r, p.y + Math.sin((a / 12) * Math.PI * 2) * r * 0.8)) return false;
    return this.has(p.x, p.y);
  }
  /** Une case au hasard, à `gap` au moins de `from` si l'on peut, entre `min` et `max` de `near`. */
  /**
   * Une case au hasard qui convient au mieux. `bare` : aussi loin que possible du décor (bottes de foin, barrières), sur ce
   * rayon ; on y cherche plus longtemps, sans s'arrêter à la première qui va.
   */
  spot(o: { from?: readonly Pt[]; gap?: number; near?: Pt; min?: number; max?: number; roomy?: number; bare?: number } = {}): Pt {
    const { from = [], gap = 3, near, min = 0, max = Infinity, roomy = 0, bare = 0 } = o;
    const props = bare ? this.world.objects.map((b) => ({ x: b.x / TILE, y: b.y / TILE })) : [];
    let best: Pt | null = null;
    let score = -Infinity;
    for (let i = 0; i < (bare ? 240 : 60); i++) {
      const c = pick(this.shown);
      let s = 0;
      if (near) {
        const d = dist(c, near);
        s -= Math.max(0, min - d) * 2 + Math.max(0, d - max) * 2;
      }
      for (const f of from) s -= Math.max(0, gap - dist(c, f)) * 1.5;
      if (roomy && !this.clear(c, roomy)) s -= 4;
      if (bare) s -= props.filter((p) => Math.abs(p.x - c.x) < bare + 0.5 && Math.abs(p.y - c.y) < bare).length * 0.5;
      if (s > score) [score, best] = [s, c];
      if (s >= 0 && !bare) break;
    }
    return { ...(best ?? this.shown[0]) };
  }
  /** Un pas de (dx, dy), arrêté par ce qui n'est pas du terrain : un axe après l'autre. Rend vrai s'il a buté. */
  slide(p: Pt, dx: number, dy: number): boolean {
    const a = this.has(p.x + dx, p.y);
    if (a) p.x += dx;
    const b = this.has(p.x, p.y + dy);
    if (b) p.y += dy;
    return !a || !b;
  }
}

const ICONS = new Map<string, HTMLImageElement | null>();
/** L'icône d'un objet du jeu (Essentials), 48 px pour 24 à l'échelle du monde ; null tant qu'elle charge. */
export function icon(name: string): HTMLImageElement | null {
  if (!ICONS.has(name)) {
    ICONS.set(name, null);
    void loadImage(`/game/assets/essentials/items/${name}.png`).then((img) => ICONS.set(name, img), () => {});
  }
  return ICONS.get(name) ?? null;
}
const OBJECTS = new Map<string, HTMLImageElement | null>();
/** Une planche d'objet du terrain d'Essentials (Graphics/Characters : quatre images de 32 px par rangée) ; null tant qu'elle charge. */
export function essObject(name: string): HTMLImageElement | null {
  if (!OBJECTS.has(name)) {
    OBJECTS.set(name, null);
    void loadImage(`/game/assets/essentials/objects/${name}.png`).then((img) => OBJECTS.set(name, img), () => {});
  }
  return OBJECTS.get(name) ?? null;
}
/** Une image (`col`, `row`) d'une planche d'objet, son pied en (x, y), `size` cases de large. */
export function drawObject(v: View, name: string, col: number, row: number, x: number, y: number, size = 1): void {
  const img = essObject(name);
  if (!img) return;
  const { b, camX, camY, k } = v;
  const s = size * TILE * k;
  b.drawImage(img, col * 32, row * 32, 32, 32, Math.round((x * TILE - camX) * k - s / 2), Math.round((y * TILE - camY) * k - s), Math.round(s), Math.round(s));
}
/** Une icône au sol ou en l'air, centrée en (x, y - h), avec son ombre. */
export function drawIcon(v: View, name: string, x: number, y: number, h = 0, size = 1, alpha = 1): void {
  const { b, camX, camY, k } = v;
  const img = icon(name);
  const [cx, cy] = [(x * TILE - camX) * k, (y * TILE - camY) * k];
  shade(v, x, y, 0.32 * size, 0.28 * alpha);
  if (!img) return;
  const s = 24 * size * k;
  b.globalAlpha = alpha;
  b.drawImage(img, Math.round(cx - s / 2), Math.round(cy - s * 0.82 - h * TILE * k), Math.round(s), Math.round(s));
  b.globalAlpha = 1;
}
/** Une ombre ronde. */
export function shade(v: View, x: number, y: number, r: number, alpha = 0.3): void {
  const { b, camX, camY, k } = v;
  b.fillStyle = `rgba(10,8,24,${alpha})`;
  b.beginPath();
  b.ellipse((x * TILE - camX) * k, (y * TILE - camY) * k, r * TILE * k, r * TILE * k * 0.5, 0, 0, Math.PI * 2);
  b.fill();
}
/** Un cercle au sol, vu comme les marques du combat (aplati). `u` : la part de son tour, à partir du haut. */
export function ring(v: View, x: number, y: number, r: number, color: string, width = 1, u = 1): void {
  const { b, camX, camY, k } = v;
  b.strokeStyle = color;
  b.lineWidth = Math.max(1, Math.round(width * k));
  b.beginPath();
  b.ellipse((x * TILE - camX) * k, (y * TILE - camY) * k, r * TILE * k, r * TILE * k * 0.55, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u);
  b.stroke();
}
/** Un petit cœur de pixels, centré en (x, y). */
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
export function heart(v: View, x: number, y: number, color: string, size = 2): void {
  const { b, camX, camY, k } = v;
  const s = size * k;
  const [px, py] = [(x * TILE - camX) * k - 3.5 * s, (y * TILE - camY) * k - 3 * s];
  for (const [c, o] of [['#4a1838', 1], [color, 0]] as const) {
    b.fillStyle = c;
    for (const [r, row] of HEART.entries()) for (let i = 0; i < 7; i++) if (row[i] === '1') b.fillRect(Math.round(px + i * s - o * k), Math.round(py + r * s - o * k), Math.ceil(s + 2 * o * k), Math.ceil(s + 2 * o * k));
  }
  b.fillStyle = 'rgba(255,255,255,0.85)';
  b.fillRect(Math.round(px + s), Math.round(py + s), Math.ceil(s), Math.ceil(s));
}
/** Un sprite de l'atlas, le pied en (x, y) ; `dx` : décalé de quelques px (il tremble). */
export function blit(v: View, atlas: CanvasImageSource, s: SpriteDef, x: number, y: number, dx = 0, size = 1): void {
  const [sx, sy, w, h] = s.rect;
  const { b, camX, camY, k } = v;
  b.drawImage(atlas, sx, sy, w, h, Math.round((x * TILE - (w / 2) * size + dx - camX) * k), Math.round((y * TILE - s.foot * size - camY) * k), Math.ceil(w * size * k), Math.ceil(h * size * k));
}
/** Une jauge au-dessus d'une chose, à la grille des pixels. */
export function gauge(v: View, x: number, y: number, u: number, color: string, w = 16): void {
  const { b, camX, camY, k } = v;
  const [px, py] = [Math.round((x * TILE - w / 2 - camX) * k), Math.round((y * TILE - camY) * k)];
  b.fillStyle = '#17131f';
  b.fillRect(px - k, py - k, (w + 2) * k, 4 * k);
  b.fillStyle = color;
  b.fillRect(px, py, w * k * clamp(u, 0, 1), 2 * k);
}
const TINTS = new Map<string, HTMLCanvasElement>();
/** Un sprite du jeu repeint d'une couleur (les trois champignons de la potion), une fois pour toutes. */
export function tinted(atlas: CanvasImageSource, s: SpriteDef, color: string): HTMLCanvasElement {
  const key = `${s.rect.join()}${color}`;
  let c = TINTS.get(key);
  if (c) return c;
  const [x, y, w, h] = s.rect;
  c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.filter = 'grayscale(1) brightness(1.5)';
  g.drawImage(atlas, x, y, w, h, 0, 0, w, h);
  g.filter = 'none';
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(atlas, x, y, w, h, 0, 0, w, h);
  TINTS.set(key, c);
  return c;
}

/** Une étincelle, une goutte, une feuille : elle saute, retombe, s'éteint. */
interface Spark extends Pt {
  h: number;
  vx: number;
  vy: number;
  vh: number;
  t: number;
  life: number;
  s: number;
  c: string;
}

/** Ce qu'un jeu reçoit du déroulé commun. */
export interface Stage {
  readonly sheet: TrialSheet;
  readonly world: WorldMap;
  readonly field: Field;
  /** Un enclos tout fait dans l'habitat (le pré clos de la ferme), et sa porte ; sinon, la règle bâtit le sien. */
  readonly pen: { x: number; y: number; w: number; h: number; gate: { x: number; y: number } } | null;
  /** Le référent, là où il se tient dans l'habitat (ou dans la salle). */
  readonly keeper: Actor;
  readonly player: Actor;
  readonly atlas: HTMLCanvasElement;
  readonly fx: CombatFx;
  readonly npcs: Actor[];
  /** Ce qu'on a choisi sur la fiche (le circuit de la course). */
  readonly option: string;
  /** L'habitat d'une case de la carte. */
  zone(x: number, y: number): string | null;
  /** Le temps qui reste (s) : un jeu peut en rendre ou en prendre. */
  left: number;
  score: number;
  hearts: number;
  toast(text: string, stamp?: string): void;
  shake(n: number): void;
}

/** Une règle. Le déroulé (run/habitattrial.ts) tient l'heure, le score, les cœurs ; elle, tout le reste. */
export abstract class Game {
  /** Le joueur ne bouge plus : ses touches sont pour le jeu (le bal). */
  still = false;
  /** Fini avant l'heure (la dernière mélodie). */
  over = false;
  /** Un cœur vient de partir : rien d'autre ne blesse pendant ce temps. */
  protected mercy = 0;
  protected t = 0;
  /** Le référent joue contre nous : [E] à côté de lui n'ouvre pas sa fiche (Drattak, sonné, se frappe). */
  mute = false;
  /** Ce qui s'écrit à la place des cœurs (l'eau qu'on porte, le pas de danse…) ; null : les cœurs. */
  marks: string | null = null;
  /** À la place du compte et des secondes (la place et le tour, dans une course) ; null : le compte. */
  count: string | null = null;
  /** Le mot de la fin (la place, dans une course) ; null : réussi, raté, ou temps écoulé. */
  verdict: string | null = null;
  /** L'invite du bas. */
  ask = '';
  private sparks: Spark[] = [];

  constructor(protected readonly s: Stage) {}

  /** Le premier pas : poser les choses. */
  abstract begin(): void;
  /** `raw` : les touches telles quelles, même quand le jeu retient le joueur. */
  abstract step(dt: number, raw: InputSample): void;
  /** Au ras du sol, sous les Pokémon. */
  floor(_v: View): void {}
  /** Ce qui tient debout, trié avec le reste. */
  things(): { y: number; draw(v: View): void }[] {
    return [];
  }
  /** Ce qui luit, par-dessus la nuit. */
  glow(_v: View): void {}
  /** La fin : rendre au joueur et à la carte ce qu'on leur a pris. */
  end(): void {}

  tick(dt: number, raw: InputSample): void {
    this.t += dt;
    this.mercy = Math.max(0, this.mercy - dt);
    this.drift(dt);
    this.step(dt, raw);
    if (this.roam && !this.still) this.stroll(dt);
  }
  /**
   * Le référent flâne autour de son poste pendant qu'on joue (21 décembre 2026, retour du joueur : « faut faire genre ils se
   * baladent un peu de manière aléatoire dans le jeu ») : quelques pas, une pause, ailleurs. Un jeu où il sert reste `roam`
   * à false (Drattak souffle de son nid). Plus d'office depuis que les jeux se jouent sur place (21 décembre 2026, « les
   * Pokémon qui donnent des missions, qu'ils soient placés de manière stratégique, qui bougent pas forcément beaucoup ») :
   * le référent reste à son poste.
   */
  roam = false;
  private strolling: { home: Pt | null; to: Pt | null; wait: number } = { home: null, to: null, wait: 1.5 };
  private stroll(dt: number): void {
    const k = this.s.keeper;
    const r = this.strolling;
    r.home ??= { x: k.x, y: k.y };
    if ((r.wait -= dt) > 0) {
      k.moving = false;
      return;
    }
    if (!r.to) {
      const to = { x: r.home.x + rand(-3.5, 3.5), y: r.home.y + rand(-2.5, 2.5) };
      if (this.s.field.has(to.x, to.y)) r.to = to;
      return;
    }
    const d = dist(k, r.to);
    if (d < 0.25 || this.walk(k, ((r.to.x - k.x) / d) * 1.7 * dt, ((r.to.y - k.y) / d) * 1.7 * dt)) {
      r.to = null;
      r.wait = rand(1, 3.5);
      k.moving = false;
    }
  }
  drift(dt: number): void {
    for (const p of this.sparks) {
      p.t += dt;
      p.vh -= 15 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.h = Math.max(0, p.h + p.vh * dt);
    }
    this.sparks = this.sparks.filter((p) => p.t < p.life);
  }
  drawSparks(v: View): void {
    const { b, camX, camY, k } = v;
    for (const p of this.sparks) {
      const u = p.t / p.life;
      b.globalAlpha = u > 0.6 ? (1 - u) / 0.4 : 1;
      b.fillStyle = p.c;
      b.fillRect(Math.round((p.x * TILE - camX) * k), Math.round(((p.y - p.h) * TILE - camY) * k), p.s * k, p.s * k);
    }
    b.globalAlpha = 1;
  }

  protected get me(): Actor {
    return this.s.player;
  }
  /** Une gerbe de pixels. */
  protected burst(at: Pt, colors: readonly string[], n = 12, force = 1): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const v = (1 + Math.random() * 2.4) * force;
      this.sparks.push({ x: at.x, y: at.y, h: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55, vh: (2.5 + Math.random() * 3.5) * Math.sqrt(force), t: 0, life: 0.5 + Math.random() * 0.4, s: Math.random() < 0.3 ? 2 : 1, c: pick(colors) });
    }
  }
  /** Un point (ou plusieurs), là où on l'a gagné. */
  protected gain(at: Pt, n = 1, color = '#ffe27a'): void {
    this.s.score += n;
    this.s.fx.number('buff', at.x, at.y - 0.9, 0, `+${n}`, color);
    sfx('coin');
  }
  /** Un mot qui flotte au-dessus de quelqu'un. */
  protected say(at: Pt, text: string, color = '#ffffff'): void {
    this.s.fx.number('buff', at.x, at.y - 1.6, 0, text, color);
  }
  /** Un cœur en moins. Rend faux si l'on vient déjà d'en perdre un. */
  protected hurt(color = '#ff5a3a'): boolean {
    if (this.mercy > 0) return false;
    this.mercy = 1.4;
    this.s.hearts--;
    this.me.flash = { color, t: 0.25, dur: 0.25, alpha: 0.8 };
    this.me.playAction(['Hurt'], 0);
    this.s.shake(0.18);
    sfx('hurt');
    return true;
  }
  /** Du temps en moins. */
  protected late(s: number, at: Pt): void {
    this.s.left -= s;
    this.s.fx.number('debuff', at.x, at.y - 0.9, 0, `-${s} s`, '#ff8a6a');
    sfx('buzzer');
  }
  /** Un Pokémon du jeu, posé là. */
  /** (`more` : d'autres actions PMD à charger, le sommeil d'un mouton assommé.) */
  protected cast(id: number, at: Pt, dir = 0, more: readonly string[] = []): Actor {
    const a = new Actor(id, at.x, at.y);
    a.dir = dir;
    void loadSheet(id, ['Idle', 'Hop', 'Hurt', 'Attack', ...more]).then((sheet) => {
      a.sheet = sheet;
      a.setPose(['Idle']);
    });
    this.s.npcs.push(a);
    return a;
  }
  protected dismiss(a: Actor): void {
    const i = this.s.npcs.indexOf(a);
    if (i >= 0) this.s.npcs.splice(i, 1);
  }
  /** Il va par là, d'un pas ; il tourne la tête où il va. */
  protected walk(a: Actor, dx: number, dy: number): boolean {
    const bump = this.s.field.slide(a, dx, dy);
    a.moving = Math.hypot(dx, dy) > 0.004;
    if (a.moving) a.dir = dirFromVector(dx, dy);
    return bump;
  }
}
