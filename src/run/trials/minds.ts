import { moveSfx, sfx } from '../../audio/audio';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { CAVE, PROPS, TILE, VALLEY_ART } from '../../world/tiles';
import { ROCK_ROOM, SLABS } from '../../world/trialrooms';
import { blit, clamp, dist, Game, heart, pick, rand, ring, shade, type Pt, type View } from './kit';

// Les jeux de tête et de nerfs (18 décembre 2026) : la Falaise des Ténèbres, la Fontaine, la tombe du Sanctuaire, la
// grotte de l'Éboulis.

// ── Ténèbres : un, deux, trois, soleil ──

const GEMS = 5;
/** Il compte, il se retourne, il regarde. */
type Beat = 'count' | 'turn' | 'look';
/**
 * Noctali compte, le dos tourné : on vole. « Trois » : il se retourne ; il regarde, et tout ce qui bouge perd un cœur. Le
 * compte n'a jamais le même rythme.
 */
export class Soleil extends Game {
  private gems: (Pt & { kind: number; age: number })[] = [];
  private beat: Beat = 'count';
  private clock = 0;
  private span = 2.6;
  private word = 0;
  private seen = 0;

  begin(): void {
    for (let i = 0; i < GEMS; i++) this.seed();
    this.s.keeper.dir = 4;
  }
  private seed(): void {
    const { field, keeper } = this.s;
    this.gems.push({ ...field.spot({ from: [this.me, ...this.gems], gap: 4.5, near: keeper, min: 2.5, max: 12 }), kind: Math.floor(Math.random() * VALLEY_ART.gems.length), age: 0 });
  }
  step(dt: number): void {
    const { keeper } = this.s;
    this.clock += dt;
    const hard = clamp(this.t / 50, 0, 1);
    if (this.beat === 'count') {
      keeper.dir = 4;
      const w = Math.min(2, Math.floor((this.clock / this.span) * 3));
      if (w >= this.word) {
        this.say(keeper, ['Un…', 'Deux…', 'Trois…'][w], '#d8c8ff');
        sfx('click');
        this.word = w + 1;
      }
      if (this.clock >= this.span) this.go('turn', 0.42 - 0.12 * hard);
    } else if (this.beat === 'turn') {
      // Il se retourne : de quoi s'arrêter.
      keeper.dir = this.clock < this.span / 2 ? 2 : 0;
      if (this.clock >= this.span) {
        this.go('look', rand(0.9, 1.6));
        this.say(keeper, 'NOCTALI !', '#ff5a5a');
        sfx('alert');
        this.seen = 0;
      }
    } else {
      keeper.dir = dirFromVector(this.me.x - keeper.x, this.me.y - keeper.y);
      // (Un souffle de grâce : on a le droit de finir son pas.)
      if (this.clock > 0.14 && (this.me.moving || this.me.dashT > 0)) this.seen += dt;
      if (this.seen > 0.05 && this.hurt('#ff3a3a')) {
        this.say(this.me, 'Vu !', '#ff5a5a');
        this.burst(this.me, ['#ff3a3a', '#3a1020', '#ffb0b0'], 18, 1.3);
        moveSfx('dark', 'bite');
        this.go('count', this.pace(hard));
        return;
      }
      if (this.clock >= this.span) this.go('count', this.pace(hard));
    }
    for (const g of this.gems) g.age += dt;
    for (const g of [...this.gems]) {
      if (dist(g, this.me) > 0.95) continue;
      this.gems.splice(this.gems.indexOf(g), 1);
      this.gain(g, 1, '#d8b0ff');
      this.burst(g, ['#ffffff', '#d8b0ff', '#b45aff'], 10);
      this.seed();
    }
  }
  private pace(hard: number): number {
    return rand(1.1, 3) - 0.35 * hard;
  }
  private go(beat: Beat, span: number): void {
    [this.beat, this.clock, this.span, this.word] = [beat, 0, span, 0];
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.gems.map((g) => ({
      y: g.y,
      draw: (v: View) => {
        shade(v, g.x, g.y, 0.3);
        blit(v, this.s.atlas, VALLEY_ART.gems[g.kind], g.x, g.y - 0.15 - 0.1 * Math.sin(this.t * 3 + g.x), 0, 1.5);
      },
    }));
  }
  glow(v: View): void {
    const { b, camX, camY, k } = v;
    for (const g of this.gems) ring(v, g.x, g.y, 0.5 + 0.15 * Math.sin(this.t * 4 + g.y), 'rgba(216,176,255,0.6)');
    if (this.beat === 'count') return;
    // Son regard : le monde rougit sur les bords, ses yeux s'allument.
    const u = this.beat === 'turn' ? 0.35 * (this.clock / this.span) : 1;
    const { width: W, height: H } = b.canvas;
    const g = b.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.62);
    g.addColorStop(0, 'rgba(120,0,20,0)');
    g.addColorStop(1, `rgba(150,0,24,${0.6 * u})`);
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
    if (this.beat !== 'look') return;
    const { keeper } = this.s;
    const [x, y] = [(keeper.x * TILE - camX) * k, ((keeper.y - 0.75) * TILE - camY) * k];
    const r = 24 * k * (1 + 0.08 * Math.sin(this.t * 20));
    const e = b.createRadialGradient(x, y, 0, x, y, r);
    e.addColorStop(0, 'rgba(255,60,60,0.75)');
    e.addColorStop(1, 'rgba(255,60,60,0)');
    b.fillStyle = e;
    b.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ── Fée : le bal ──

/** Haut, droite, bas, gauche. */
const SIDES = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }] as const;
const ROUND = 1.35;
const FAR = 6.5;
const HIT = 0.2;
interface Note {
  side: number;
  /** L'instant où il touche la ronde (s). */
  at: number;
  gone: boolean;
}
/** Les cœurs viennent de quatre côtés, en mesure ; on fait un pas vers celui qui touche la ronde. */
export class Bal extends Game {
  still = true;
  private notes: Note[] = [];
  private beat = 1.6;
  private last = -1;
  private run = 0;
  private pads = [0, 0, 0, 0];

  begin(): void {
    this.marks = '♪';
  }
  step(dt: number, raw: InputSample): void {
    this.pads = this.pads.map((p) => Math.max(0, p - dt * 4));
    const hard = clamp(this.t / 40, 0, 1);
    const speed = 2.2 - 0.9 * hard;
    // Un temps, parfois un contretemps ; jamais deux cœurs du même côté à la suite, sauf en rafale.
    while (this.beat < this.t + speed + 0.1 && this.beat < this.s.sheet.time - 0.6) {
      const prev = this.notes.at(-1)?.side ?? 0;
      const side = Math.random() < 0.2 ? prev : (prev + 1 + Math.floor(Math.random() * 3)) % 4;
      this.notes.push({ side, at: this.beat, gone: false });
      const step = 0.82 - 0.26 * hard;
      this.beat += Math.random() < 0.12 + 0.22 * hard ? step / 2 : step;
    }
    const [ax, ay] = [Math.abs(raw.mx), Math.abs(raw.my)];
    const dir = Math.max(ax, ay) < 0.4 ? -1 : ax > ay ? (raw.mx > 0 ? 1 : 3) : raw.my > 0 ? 2 : 0;
    if (dir >= 0 && dir !== this.last) this.press(dir);
    this.last = dir;
    for (const n of this.notes) {
      if (n.gone || this.t < n.at + HIT) continue;
      n.gone = true;
      if (this.run >= 5) this.say(this.me, 'Raté', '#b8a8c8');
      this.run = 0;
    }
    this.notes = this.notes.filter((n) => !n.gone || this.t < n.at + 0.6);
    this.marks = this.run >= 3 ? `♪ ×${this.run}` : '♪';
    // Mélofée mène la danse.
    const next = this.notes.find((n) => !n.gone);
    if (next && next.at - this.t < 0.25) {
      const { keeper } = this.s;
      const s = SIDES[next.side];
      keeper.dir = dirFromVector(s.x, s.y);
      if (!keeper.action) keeper.playAction(['Hop'], 0);
    }
  }
  private press(dir: number): void {
    const s = SIDES[dir];
    this.me.dir = dirFromVector(s.x, s.y);
    this.me.playAction(['Hop', 'Walk'], 0);
    this.pads[dir] = 1;
    const n = this.notes.find((n) => !n.gone && n.side === dir && Math.abs(n.at - this.t) < HIT);
    if (!n) {
      this.run = 0;
      return sfx('click');
    }
    n.gone = true;
    this.run++;
    const off = Math.abs(n.at - this.t);
    const at = { x: this.me.x + s.x * ROUND, y: this.me.y + s.y * ROUND * 0.8 };
    const great = off < 0.085;
    this.gain(at, 1, great ? '#ffd8f0' : '#e8b0d8');
    if (great) this.say(this.me, 'Parfait !', '#ff9ad8');
    this.burst(at, ['#ffd8f0', '#ff8ac8', '#ffffff'], great ? 14 : 7);
  }
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    ring(v, this.me.x, this.me.y, ROUND + 0.05, 'rgba(255,190,232,0.85)', 2);
    for (const [i, s] of SIDES.entries()) {
      const at = { x: this.me.x + s.x * ROUND, y: this.me.y + s.y * ROUND * 0.8 };
      b.fillStyle = `rgba(255,150,214,${0.35 + 0.6 * this.pads[i]})`;
      b.beginPath();
      b.ellipse((at.x * TILE - camX) * k, (at.y * TILE - camY) * k, 8 * k, 5 * k, 0, 0, Math.PI * 2);
      b.fill();
      ring(v, at.x, at.y, 0.52, '#ffffff');
    }
  }
  glow(v: View): void {
    const speed = 2.2 - 0.9 * clamp(this.t / 40, 0, 1);
    for (const n of this.notes) {
      if (n.gone) continue;
      const u = (n.at - this.t) / speed;
      if (u > 1) continue;
      const s = SIDES[n.side];
      const r = ROUND + (FAR - ROUND) * Math.max(-0.1, u);
      const at = { x: this.me.x + s.x * r, y: this.me.y + s.y * r * 0.8 };
      const now = Math.abs(n.at - this.t) < HIT;
      if (now) ring(v, at.x, at.y, 0.75, '#ffffff', 2);
      v.b.globalAlpha = clamp((1 - u) * 5, 0, 1);
      heart(v, at.x, at.y, now ? '#ffffff' : ['#ff6ab0', '#ffb03a', '#6ac8ff', '#9a7aff'][n.side], now ? 2.6 : 2);
      v.b.globalAlpha = 1;
    }
  }
}

// ── Psy : la tombe ──

const TONES = ['#ff6e50', '#ffd750', '#6eff6e', '#82e6ff', '#a08cff', '#ff8ae0'];
const LAST = 7;
/** Chaque dalle a sa teinte et sa hauteur de son ; la mélodie s'allonge d'une note à chaque tour. */
export class Enigme extends Game {
  private tune: number[] = [];
  private show = -1;
  private clock = 0;
  private at = 0;
  private on = -1;
  private lit = SLABS.map(() => 0);
  private lid = 0;

  begin(): void {
    this.tune = [this.other(-1), 0, 0];
    this.tune[1] = this.other(this.tune[0]);
    this.tune[2] = this.other(this.tune[1]);
    this.play();
  }
  private other(prev: number): number {
    const l = SLABS.map((_, i) => i).filter((i) => i !== prev);
    return pick(l);
  }
  private play(): void {
    this.show = 0;
    this.clock = -0.9;
    this.at = 0;
  }
  private spot(i: number): Pt {
    const { hub } = this.s.world;
    return { x: hub.x + SLABS[i].x, y: hub.y + SLABS[i].y };
  }
  private ringOut(i: number): void {
    this.lit[i] = 1;
    this.burst(this.spot(i), [TONES[i], '#ffffff'], 8, 0.8);
    moveSfx('psychic', 'psybeam');
    sfx('click');
  }
  step(dt: number): void {
    this.lit = this.lit.map((l) => Math.max(0, l - dt * 2.2));
    this.lid = Math.min(this.s.score / LAST, this.lid + dt * 0.4);
    // La dalle où l'on est : elle ne compte qu'en y entrant.
    const on = SLABS.findIndex((_, i) => Math.hypot(this.me.x - this.spot(i).x, (this.me.y - this.spot(i).y) / 0.75) < 1.15);
    const into = on !== this.on && on >= 0;
    this.on = on;
    if (this.show >= 0) {
      this.ask = 'Regarde…';
      this.clock += dt;
      const step = Math.max(0.36, 0.62 - this.tune.length * 0.03);
      if (this.clock < step * this.show) return;
      if (this.show < this.tune.length) this.ringOut(this.tune[this.show++]);
      else this.show = -1;
      return;
    }
    this.ask = `À toi : ${this.at}/${this.tune.length}`;
    if (!into) return;
    if (on !== this.tune[this.at]) {
      this.lit[on] = 0;
      this.mercy = 0;
      this.hurt('#b45aff');
      this.say(this.me, 'Faux…', '#d0a0ff');
      return this.play();
    }
    this.ringOut(on);
    if (++this.at < this.tune.length) return;
    this.gain(this.me, 1, '#e0c0ff');
    this.s.shake(0.12);
    sfx('rockSmash');
    for (let i = 0; i < SLABS.length; i++) this.lit[i] = 1;
    if (this.s.score >= LAST) {
      this.over = true;
      return;
    }
    this.tune.push(this.other(this.tune.at(-1)!));
    this.play();
    this.clock = -1.4;
  }
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (let i = 0; i < SLABS.length; i++) {
      const p = this.spot(i);
      const l = this.lit[i];
      const [x, y] = [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k];
      for (const [r, c] of [[1.3, '#1c1630'], [1.15, '#4a4264'], [1, '#322a4c']] as const) {
        b.fillStyle = c;
        b.beginPath();
        b.ellipse(x, y, r * TILE * k, r * 0.75 * TILE * k, 0, 0, Math.PI * 2);
        b.fill();
      }
      b.globalAlpha = 0.28 + 0.72 * l;
      b.fillStyle = TONES[i];
      b.beginPath();
      b.ellipse(x, y, 0.78 * TILE * k, 0.58 * TILE * k, 0, 0, Math.PI * 2);
      b.fill();
      b.globalAlpha = 1;
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    // Une gemme flotte au-dessus de chaque dalle : on la reconnaît aussi à sa forme.
    return SLABS.map((_, i) => {
      const p = this.spot(i);
      return { y: p.y - 0.6, draw: (v: View) => blit(v, this.s.atlas, VALLEY_ART.gems[i % VALLEY_ART.gems.length], p.x, p.y - 1 - 0.12 * Math.sin(this.t * 2 + i) - this.lit[i] * 0.5, 0, 1.5) };
    });
  }
  glow(v: View): void {
    const { b, camX, camY, k } = v;
    for (let i = 0; i < SLABS.length; i++) {
      const l = this.lit[i];
      if (l <= 0) continue;
      const p = this.spot(i);
      const [x, y, r] = [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k, 2.6 * TILE * k];
      const g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, TONES[i]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      b.globalAlpha = 0.75 * l;
      b.globalCompositeOperation = 'lighter';
      b.fillStyle = g;
      b.fillRect(x - r, y - r, r * 2, r * 2);
      b.globalCompositeOperation = 'source-over';
      b.globalAlpha = 1;
      ring(v, p.x, p.y, 1.3 + (1 - l) * 0.8, TONES[i], 2);
    }
    // Le fond de la tombe s'éclaire, mélodie après mélodie.
    const { hub } = this.s.world;
    const [x, y, r] = [(hub.x * TILE - camX) * k, ((hub.y - 2) * TILE - camY) * k, 6 * TILE * k];
    if (this.lid <= 0) return;
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(190,130,255,${0.5 * this.lid})`);
    g.addColorStop(1, 'rgba(190,130,255,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ── Roche : les rochers ──

/** Une case du jeu en vaut deux de la carte : un rocher fait deux cases de large. */
const CELL = 2;
const PUSH = 0.16;
interface Block {
  /** Où il est (cases du jeu), d'où il vient, et où il en est. */
  c: number;
  r: number;
  from: Pt;
  u: number;
}
interface Level {
  walls: boolean[];
  goals: number[];
  blocks: number[];
  start: number;
}
const { cols: C, rows: R } = ROCK_ROOM;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Les cases où l'on va à pied depuis `from`. */
function walkFrom(from: number, shut: (i: number) => boolean): Set<number> {
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    const i = todo.pop()!;
    for (const [dx, dy] of STEPS) {
      const [x, y] = [(i % C) + dx, Math.floor(i / C) + dy];
      const j = y * C + x;
      if (x < 0 || y < 0 || x >= C || y >= R || seen.has(j) || shut(j)) continue;
      seen.add(j);
      todo.push(j);
    }
  }
  return seen;
}
/**
 * Une salle de `n` rochers, faite à l'envers : ils partent de leurs dalles, et on les tire au hasard. Ce qu'on a tiré se
 * repousse : elle a toujours une solution, et n'est jamais deux fois la même.
 */
export function makeLevel(n: number): Level {
  let best: Level | null = null;
  let score = -1;
  const start = (R - 1) * C + Math.floor(C / 2);
  for (let tries = 0; tries < 40; tries++) {
    const walls = Array.from({ length: C * R }, () => false);
    for (let i = 0; i < 4 + Math.floor(n / 2); i++) walls[(1 + Math.floor(Math.random() * (R - 2))) * C + 1 + Math.floor(Math.random() * (C - 2))] = true;
    const inner = walls.map((w, i) => (!w && i % C > 0 && i % C < C - 1 && i >= C && i < C * (R - 1) ? i : -1)).filter((i) => i >= 0);
    const goals: number[] = [];
    while (goals.length < n) {
      const g = pick(inner);
      if (!goals.includes(g)) goals.push(g);
    }
    const blocks = [...goals];
    const moved = goals.map(() => 0);
    let at = start;
    for (let s = 0; s < 60; s++) {
      const reach = walkFrom(at, (i) => walls[i] || blocks.includes(i));
      const moves: [number, number, number][] = [];
      for (const [b, i] of blocks.entries())
        for (const [dx, dy] of STEPS) {
          const [x, y] = [i % C, Math.floor(i / C)];
          const [x2, y2] = [x + dx * 2, y + dy * 2];
          const [p, q] = [(y + dy) * C + x + dx, y2 * C + x2];
          // (On le tire vers soi : il faut la place de reculer.)
          if (x2 < 0 || y2 < 0 || x2 >= C || y2 >= R || !reach.has(p) || walls[q] || blocks.includes(q)) continue;
          moves.push([b, p, q]);
        }
      if (!moves.length) break;
      const [b, p, q] = pick(moves);
      blocks[b] = p;
      moved[b]++;
      at = q;
    }
    // Le joueur part du bas de la salle : il doit pouvoir y revenir à pied.
    if (walls[start] || blocks.includes(start) || !walkFrom(at, (i) => walls[i] || blocks.includes(i)).has(start)) continue;
    const far = blocks.filter((b) => !goals.includes(b)).length;
    const s = far * 10 + Math.min(...moved);
    if (s > score) [best, score] = [{ walls, goals, blocks: [...blocks], start }, s];
    if (far === n && Math.min(...moved) >= 2) break;
  }
  return best ?? { walls: Array.from({ length: C * R }, () => false), goals: [C * 2 + 4], blocks: [C * 3 + 4], start };
}
/** On pousse, on ne tire pas. Les salles se suivent, un rocher de plus toutes les deux. */
export class Rochers extends Game {
  private level!: Level;
  private blocks: Block[] = [];
  private depth = 0;
  private press = 0;
  private done = 0;
  private base = 0;

  begin(): void {
    this.next();
  }
  private get origin(): Pt {
    const { hub } = this.s.world;
    return { x: hub.x + ROCK_ROOM.x, y: hub.y + ROCK_ROOM.y };
  }
  private next(): void {
    this.level = makeLevel(Math.min(4, 1 + Math.ceil(this.depth / 2) + (this.depth ? 0 : 1)));
    this.depth++;
    this.base = this.s.score;
    this.reset();
  }
  private reset(): void {
    this.blocks = this.level.blocks.map((i) => ({ c: i % C, r: Math.floor(i / C), from: { x: i % C, y: Math.floor(i / C) }, u: 1 }));
    this.s.score = this.base;
    this.done = 0;
    const p = this.mid(this.level.start % C, Math.floor(this.level.start / C));
    this.me.x = this.me.prevX = p.x;
    this.me.y = this.me.prevY = p.y + 0.4;
    for (const b of this.level.blocks) this.burst(this.mid(b % C, Math.floor(b / C)), ['#b8b0a0', '#6a6258'], 6);
    this.wall();
  }
  /** Le milieu d'une case du jeu, sur la carte. */
  private mid(c: number, r: number): Pt {
    const o = this.origin;
    return { x: o.x + (c + 0.5) * CELL, y: o.y + (r + 0.5) * CELL };
  }
  /** Ce qui barre : les pierres levées et les rochers (un dash non plus n'y passe pas). */
  private wall(): void {
    const { world } = this.s;
    const o = this.origin;
    for (let r = 0; r < R; r++)
      for (let c = 0; c < C; c++) {
        const shut = this.level.walls[r * C + c] || this.blocks.some((b) => b.c === c && b.r === r) ? 1 : 0;
        for (let dy = 0; dy < CELL; dy++) for (let dx = 0; dx < CELL; dx++) {
          const i = Math.floor(o.y + r * CELL + dy) * world.w + Math.floor(o.x + c * CELL + dx);
          world.blocked[i] = world.solid[i] = shut;
        }
      }
  }
  end(): void {
    const { world } = this.s;
    const o = this.origin;
    for (let y = 0; y < R * CELL; y++) for (let x = 0; x < C * CELL; x++) {
      const i = Math.floor(o.y + y) * world.w + Math.floor(o.x + x);
      world.blocked[i] = world.solid[i] = 0;
    }
  }
  step(dt: number, raw: InputSample): void {
    this.ask = '[E] Remettre la salle en place';
    for (const b of this.blocks) b.u = Math.min(1, b.u + dt / 0.17);
    if (this.done > 0) {
      // Toutes en place : un temps pour le voir, puis la salle d'après.
      if ((this.done += dt) > 0.9) this.next();
      return;
    }
    if (raw.interact) {
      sfx('rockSmash');
      this.s.shake(0.1);
      return this.reset();
    }
    const [ax, ay] = [Math.abs(raw.mx), Math.abs(raw.my)];
    const [dx, dy] = Math.max(ax, ay) < 0.4 ? [0, 0] : ax > ay ? [Math.sign(raw.mx), 0] : [0, Math.sign(raw.my)];
    const o = this.origin;
    // Le corps tient sur une demi-case au-dessus des pieds (Actor.collides) : on regarde juste devant lui.
    const [px, py] = [this.me.x + dx * 0.75, this.me.y - 0.25 + dy * 0.6];
    const [c, r] = [Math.floor((px - o.x) / CELL), Math.floor((py - o.y) / CELL)];
    const b = dx || dy ? this.blocks.find((b) => b.c === c && b.r === r && b.u >= 1) : undefined;
    if (!b) {
      this.press = 0;
      return;
    }
    if ((this.press += dt) < PUSH) return;
    this.press = 0;
    const [c2, r2] = [b.c + dx, b.r + dy];
    const shut = c2 < 0 || r2 < 0 || c2 >= C || r2 >= R || this.level.walls[r2 * C + c2] || this.blocks.some((o) => o.c === c2 && o.r === r2);
    if (shut) return sfx('click');
    b.from = { x: b.c, y: b.r };
    [b.c, b.r, b.u] = [c2, r2, 0];
    this.wall();
    this.burst(this.mid(c2, r2), ['#b8b0a0', '#8a8074'], 8);
    moveSfx('rock', 'rock-throw');
    this.s.shake(0.04);
    const set = this.blocks.filter((b) => this.level.goals.includes(b.r * C + b.c)).length;
    const was = this.s.score - this.base;
    this.s.score = this.base + set;
    if (set > was) {
      sfx('statUp');
      this.burst(this.mid(c2, r2), ['#ffe27a', '#ffffff'], 16);
    }
    if (set < this.level.goals.length) return;
    this.done = 0.01;
    this.say(this.me, 'Ouvert !', '#ffe27a');
    this.s.shake(0.15);
    sfx('doorOpen');
  }
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (const i of this.level.goals) {
      const p = this.mid(i % C, Math.floor(i / C));
      const on = this.blocks.some((b) => b.r * C + b.c === i && b.u >= 1);
      const s = 13 * k;
      const [x, y] = [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k];
      b.fillStyle = on ? 'rgba(255,214,90,0.5)' : 'rgba(20,14,10,0.55)';
      b.fillRect(Math.round(x - s), Math.round(y - s), Math.round(s * 2), Math.round(s * 2));
      b.strokeStyle = on ? '#ffe27a' : '#d8b060';
      b.lineWidth = Math.max(1, Math.round(k * 1.5));
      b.strokeRect(Math.round(x - s), Math.round(y - s), Math.round(s * 2), Math.round(s * 2));
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    const out: { y: number; draw(v: View): void }[] = [];
    for (const [i, w] of this.level.walls.entries()) {
      if (!w) continue;
      const p = this.mid(i % C, Math.floor(i / C));
      // (Une pile de pierres ne se pousse pas : on ne la confond pas avec un rocher rond.)
      out.push({ y: p.y + 0.9, draw: (v) => (shade(v, p.x, p.y + 0.7, 1), blit(v, this.s.atlas, CAVE.rocks[0], p.x, p.y + 0.95)) });
    }
    for (const b of this.blocks) {
      const u = 1 - (1 - b.u) ** 2;
      const p = this.mid(b.from.x + (b.c - b.from.x) * u, b.from.y + (b.r - b.from.y) * u);
      out.push({ y: p.y + 0.9, draw: (v) => (shade(v, p.x, p.y + 0.75, 1.05), blit(v, this.s.atlas, PROPS.boulder[0], p.x, p.y + 0.98)) });
    }
    return out;
  }
  glow(v: View): void {
    for (const i of this.level.goals) {
      const p = this.mid(i % C, Math.floor(i / C));
      if (!this.blocks.some((b) => b.r * C + b.c === i)) ring(v, p.x, p.y, 0.9 + 0.1 * Math.sin(this.t * 3), 'rgba(255,214,90,0.5)');
    }
  }
}
