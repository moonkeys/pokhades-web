import { moveSfx, sfx } from '../../audio/audio';
import type { Actor } from '../../entities/actor';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { TILE } from '../../world/tiles';
import { clamp, dist, Game, rand, ring, shade, type Pt, type View } from './kit';

// Le jeu du Perchoir (22 décembre 2026, quatrième retour du joueur : « il faut faire mieux que les plumes »). Au pays des
// Vol, on vole : une ascendance nous jette en l'air, on plane où l'on veut, par-dessus les falaises, et l'on ramène les petits
// de Roucarnage qui n'osent plus descendre. Repasser au-dessus d'une ascendance relance le vol sans toucher terre.

const CHICK = 16;
/** Rapasdepic : il traverse le ciel ; qui le touche tombe. */
const FALCON = 22;
const GUSTS = 5;
const CHICKS = 5;
/** Un vol : sa durée (s), sa hauteur (px), son allure (cases/s ; un Pokémon en court 9,4). */
const FLIGHT = 2.7;
/** Chaque relance en plein vol dure un peu moins : il faut bien finir par se poser. */
const TIRED = 0.45;
const TOP = 44;
const GLIDE = 9;
const GRAB = 1.35;
const PALE = ['#ffffff', '#d6ecff', '#a8d4ff'];

interface Chick {
  a: Actor;
  /** Autour de quoi il tourne, et où il en est. */
  at: Pt;
  turn: number;
  /** Attrapé : il suit, à tant de pas derrière nous ; -1 : libre. */
  rank: number;
  /** Rendu à son père : il file au nid. */
  home: number;
}
interface Falcon {
  a: Actor;
  way: Pt;
  t: number;
}

export class Envol extends Game {
  private gusts: (Pt & { pop: number })[] = [];
  private chicks: Chick[] = [];
  private falcons: Falcon[] = [];
  /** Le temps de vol qui reste ; 0 : au sol. */
  private air = 0;
  private h = 0;
  private vel: Pt = { x: 0, y: 0 };
  private trail: Pt[] = [];
  /** Les petits ramenés dans ce vol, et l'élan (un dash par vol). */
  private combo = 0;
  private links = 0;
  private rush = 0;
  private rushed = false;
  /** Depuis la dernière ascendance prise (s). */
  private since = 9;
  private box = { x0: 0, y0: 0, x1: 0, y1: 0 };

  begin(): void {
    const c = this.s.field.cells;
    this.box = { x0: Math.min(...c.map((p) => p.x)), y0: Math.min(...c.map((p) => p.y)), x1: Math.max(...c.map((p) => p.x)), y1: Math.max(...c.map((p) => p.y)) };
    for (let i = 0; i < GUSTS; i++) this.gusts.push({ ...this.s.field.spot({ from: [this.me, ...this.gusts], gap: 6, near: this.me, min: 3, max: i < 2 ? 7 : 16, roomy: 0.8 }), pop: 0 });
    for (let i = 0; i < CHICKS; i++) this.hatch();
    this.offer();
  }
  private hatch(): void {
    const at = this.s.field.spot({ from: [this.me, ...this.chicks.filter((c) => c.rank < 0).map((c) => c.at)], gap: 4, near: this.me, min: 7, max: 16 });
    const a = this.cast(CHICK, at);
    a.aloft = true;
    a.perch = TOP;
    this.chicks.push({ a, at, turn: Math.random() * 6, rank: -1, home: 0 });
  }

  step(dt: number, raw: InputSample): void {
    for (const g of this.gusts) g.pop = Math.min(1, g.pop + dt * 2);
    this.fly(dt, raw);
    this.brood(dt);
    this.hunt(dt);
    this.ask = this.air ? (this.rushed ? 'Repasse sur un tourbillon pour rester en l’air' : 'Dirige ton vol · dash : un élan') : 'Marche dans un tourbillon pour t’envoler';
  }
  private fly(dt: number, raw: InputSample): void {
    const { me, box } = this;
    this.since += dt;
    const g = this.gusts.find((g) => g.pop >= 1 && dist(g, me) < (this.air ? 1.25 : 0.85));
    if (g && (!this.air || this.since > 0.7)) {
      if (!this.air) {
        this.vel = { x: 0, y: 0 };
        this.combo = this.links = 0;
      }
      this.air = Math.max(1, FLIGHT - TIRED * this.links++);
      this.rushed = false;
      this.since = 0;
      this.still = true;
      this.burst(g, PALE, 22, 1.5);
      moveSfx('flying', 'gust');
      // Il sert, et se reforme ailleurs : on ne tourne pas sur le même.
      Object.assign(g, this.s.field.spot({ from: this.gusts, gap: 6, near: me, min: 6, max: 13, roomy: 0.8 }), { pop: 0 });
    }
    if (!this.air) return;
    this.air = Math.max(0.001, this.air - dt);
    this.rush = Math.max(0, this.rush - dt);
    if (raw.dash && !this.rushed) {
      this.rushed = true;
      this.rush = 0.28;
      moveSfx('flying', 'wing-attack');
    }
    const l = Math.max(1, Math.hypot(raw.mx, raw.my));
    const v = GLIDE * (this.rush > 0 ? 2.1 : 1);
    const ease = Math.min(1, dt * (this.rush > 0 ? 14 : 6));
    // (Tout en bas, il ne dirige plus : à pousser contre une falaise, il repartait au-dessus d'elle et ne se posait jamais.)
    const steer = this.air < 0.32 ? 0 : v;
    this.vel.x += ((raw.mx / l) * steer - this.vel.x) * ease;
    this.vel.y += ((raw.my / l) * steer - this.vel.y) * ease;
    [me.prevX, me.prevY] = [me.x, me.y];
    me.x = clamp(me.x + this.vel.x * dt, box.x0, box.x1);
    me.y = clamp(me.y + this.vel.y * dt, box.y0, box.y1);
    if (Math.hypot(this.vel.x, this.vel.y) > 1) me.dir = dirFromVector(this.vel.x, this.vel.y);
    me.aloft = true;
    // Il ne se pose que sur du terrain à lui : au-dessus d'une falaise ou d'un sapin, le vent le porte jusqu'à la case d'à côté.
    const ok = this.s.field.has(me.x, me.y);
    if (!ok && this.air < 0.32) {
      this.air = 0.2;
      const to = this.s.field.cells.reduce((b, c) => (dist(c, me) < dist(b, me) ? c : b));
      const d = Math.max(0.01, dist(to, me));
      const go = Math.min(d, 7 * dt);
      me.x += ((to.x - me.x) / d) * go;
      me.y += ((to.y - me.y) / d) * go;
      this.vel = { x: 0, y: 0 };
    }
    const want = TOP * Math.min(1, this.air / 0.55);
    this.h += (want - this.h) * Math.min(1, dt * 9);
    me.perch = this.h;
    this.trail.unshift({ x: me.x, y: me.y });
    this.trail.length = Math.min(this.trail.length, 90);
    if (this.air > 0.02 || !ok) return;
    this.land();
  }
  private land(): void {
    this.air = 0;
    this.h = this.me.perch = 0;
    this.me.aloft = false;
    this.still = false;
    this.burst(this.me, ['#e8dcc8', '#c8b8a0'], 10, 0.8);
    for (const c of this.chicks) if (c.rank >= 0 && !c.home) c.home = 0.01;
    this.offer();
  }
  /** Toujours un tourbillon à quelques pas, à pied : posé sur une corniche, on ne voyait que ceux d'en face, derrière la falaise. */
  private offer(): void {
    const { field, world } = this.s;
    const key = (x: number, y: number) => y * world.w + x;
    const start = { x: Math.floor(this.me.x), y: Math.floor(this.me.y - 0.2) };
    const steps = new Map([[key(start.x, start.y), 0]]);
    const queue = [start];
    for (let q = 0; q < queue.length; q++) {
      const { x, y } = queue[q];
      const n = steps.get(key(x, y))!;
      if (n >= 8) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [x + dx, y + dy];
        if (steps.has(key(nx, ny)) || !field.has(nx + 0.5, ny + 0.7)) continue;
        steps.set(key(nx, ny), n + 1);
        queue.push({ x: nx, y: ny });
      }
    }
    if (this.gusts.some((g) => steps.has(key(Math.floor(g.x), Math.floor(g.y - 0.2))))) return;
    const near = queue.filter((c) => steps.get(key(c.x, c.y))! >= 4);
    const at = near.length ? near[Math.floor(Math.random() * near.length)] : queue[queue.length - 1];
    const far = this.gusts.reduce((b, g) => (dist(g, this.me) > dist(b, this.me) ? g : b));
    Object.assign(far, { x: at.x + 0.5, y: at.y + 0.7, pop: 0 });
  }
  private brood(dt: number): void {
    const { me } = this;
    for (const c of [...this.chicks]) {
      const a = c.a;
      a.moving = true;
      const was = { x: a.x, y: a.y };
      if (c.home) {
        // Rendu : il rejoint son père à tire-d'aile.
        c.home += dt;
        const k = this.s.keeper;
        const d = Math.max(0.01, dist(k, a));
        a.x += ((k.x - a.x) / d) * Math.min(d, 13 * dt);
        a.y += ((k.y - a.y) / d) * Math.min(d, 13 * dt);
        a.veil = clamp(2.2 - c.home * 1.6, 0, 1);
        if (d < 0.6 || c.home > 1.4) {
          this.chicks.splice(this.chicks.indexOf(c), 1);
          this.dismiss(a);
          continue;
        }
      } else if (c.rank >= 0) {
        const p = this.trail[Math.min(this.trail.length - 1, 6 + c.rank * 6)] ?? me;
        a.x += (p.x - a.x) * Math.min(1, dt * 14);
        a.y += (p.y - a.y) * Math.min(1, dt * 14);
        a.perch += (this.h + 2 - a.perch) * Math.min(1, dt * 8);
      } else {
        // (Ils s'agitent à mesure que le compte monte.)
        c.turn += dt * (1.1 + this.s.score * 0.05);
        a.x = c.at.x + Math.cos(c.turn) * 1.5;
        a.y = c.at.y + Math.sin(c.turn) * 1;
        a.perch = TOP + Math.sin(this.t * 3 + c.turn) * 3;
        if (this.h > TOP * 0.45 && dist(a, me) < GRAB) {
          c.rank = this.combo++;
          this.gain(me);
          this.burst({ x: a.x, y: a.y - TOP / TILE }, ['#ffffff', '#ffe27a', '#c8a070'], 12);
          // Une belle volée : une seconde rendue à chacun, à partir du troisième.
          if (this.combo > 2) {
            this.s.left = Math.min(this.s.sheet.time, this.s.left + 1);
            this.say(me, `×${this.combo} · +1 s`, '#8affc0');
          }
          this.hatch();
        }
      }
      if (Math.hypot(a.x - was.x, a.y - was.y) > 0.005) a.dir = dirFromVector(a.x - was.x, a.y - was.y);
    }
  }
  private hunt(dt: number): void {
    const { box, me } = this;
    const n = this.s.score >= 9 ? 2 : this.s.score >= 3 ? 1 : 0;
    if (this.falcons.length < n) {
      const a = this.cast(FALCON, { x: box.x0 - 4, y: me.y });
      a.aloft = true;
      a.perch = TOP;
      this.falcons.push({ a, way: { x: 1, y: 0 }, t: 99 });
    }
    for (const f of this.falcons) {
      f.t += dt;
      // Une traversée finie, il revient de l'autre bord, à notre hauteur.
      if (f.t > 3.4) {
        f.t = 0;
        const side = Math.random() < 0.5 ? -1 : 1;
        [f.a.x, f.a.y] = [me.x - side * 14, me.y + rand(-4, 4)];
        const [dx, dy] = [me.x + rand(-3, 3) - f.a.x, me.y + rand(-2, 2) - f.a.y];
        const l = Math.hypot(dx, dy);
        f.way = { x: dx / l, y: dy / l };
        [f.a.prevX, f.a.prevY] = [f.a.x, f.a.y];
        f.a.dir = dirFromVector(dx, dy);
        sfx('alert');
      }
      f.a.x += f.way.x * 8.5 * dt;
      f.a.y += f.way.y * 8.5 * dt;
      f.a.moving = true;
      if (this.h < TOP * 0.4 || this.mercy > 0 || dist(f.a, me) > 0.95) continue;
      this.mercy = 1.5;
      me.flash = { color: '#ff8a5a', t: 0.25, dur: 0.25, alpha: 0.8 };
      this.s.shake(0.2);
      this.late(3, me);
      this.air = Math.min(this.air, 0.35);
    }
  }
  end(): void {
    this.me.perch = 0;
    this.me.aloft = false;
    // (Fini en plein vol, par-dessus la falaise : on se pose sur la case la plus proche.)
    if (this.air && !this.s.field.has(this.me.x, this.me.y)) {
      const to = this.s.field.cells.reduce((b, c) => (dist(c, this.me) < dist(b, this.me) ? c : b));
      [this.me.x, this.me.y, this.me.prevX, this.me.prevY] = [to.x, to.y, to.x, to.y];
    }
  }

  floor(v: View): void {
    for (const g of this.gusts) {
      shade(v, g.x, g.y, 0.9 * g.pop, 0.14);
      ring(v, g.x, g.y, 0.95 * g.pop, 'rgba(70,120,200,0.8)');
      ring(v, g.x, g.y, 0.55 + 0.4 * ((this.t * 1.4) % 1), `rgba(255,255,255,${0.5 * (1 - ((this.t * 1.4) % 1)) * g.pop})`);
    }
    // En l'air : où l'on se posera.
    if (this.air) ring(v, this.me.x, this.me.y, 0.7, 'rgba(255,226,122,0.9)', 1, clamp(this.air / FLIGHT, 0, 1));
  }
  things(): { y: number; draw(v: View): void }[] {
    // Le tourbillon : des brins d'air qui montent en vrille.
    return this.gusts.map((g) => ({
      y: g.y + 0.1,
      draw: ({ b, camX, camY, k }: View) => {
        const s = Math.max(1, Math.round(k));
        for (let i = 0; i < 26; i++) {
          const u = (this.t * 0.85 + i / 26) % 1;
          const a = i * 2.4 + this.t * 6;
          const r = (0.28 + 0.62 * u) * TILE;
          const [x, y] = [g.x * TILE + Math.cos(a) * r, g.y * TILE - u * 42 + Math.sin(a) * r * 0.35];
          // (Un brin bleu sous le blanc : tout blanc, il se perdait sur la roche claire.)
          for (const [c, o, m] of [['60,110,190', 1, 0.7], ['255,255,255', 0, 0.95]] as const) {
            b.fillStyle = `rgba(${c},${m * Math.sin(u * Math.PI) * g.pop})`;
            b.fillRect(Math.round((x - camX) * k), Math.round((y - camY) * k) + o * s, s * (i % 3 ? 3 : 6), s);
          }
        }
      },
    }));
  }
}
