import { moveSfx, sfx } from '../../audio/audio';
import type { Actor } from '../../entities/actor';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { CAMP_PROPS, FENCES, TILE, TOWN_DECOR, type Tile } from '../../world/tiles';
import { blit, clamp, dist, drawIcon, Game, gauge, pick, rand, ring, shade, type Pt, type View } from './kit';

// Les jeux du plein air (18 décembre 2026) : le Pâturage, le Jardin, le Lagon, le Sous-bois, le Perchoir.

const LEAF = ['#8fd65a', '#5fae3c', '#cdf08a'];
const WATER = ['#e8fbff', '#9fe0ff', '#4fb0f0'];

// ── Normal : le troupeau ──

const SHEEP = 831;
const LOOSE = 5;
const PEN = 2.9;
/** Ils fuient qui approche à moins de `SCARE` cases (le double d'un dash), à ce pas ; le joueur en fait 9,4. */
const SCARE = 3.4;
const FLEE = 6.2;

interface Sheep {
  a: Actor;
  /** Où il broute, tranquille ; affolé jusqu'à… */
  to: Pt;
  wait: number;
  panic: number;
  /** Rentré, il se serre avec les autres. */
  home: number;
}
/**
 * On ne les attrape pas, on les pousse : un mouton fuit droit devant nous, et le troupeau se serre. Un enclos dessiné sur
 * place (deux coins de barrière par côté), au large du référent ; le compte n'a pas de plafond, un mouton rentré en
 * ramène un autre au loin.
 */
export class Troupeau extends Game {
  private flock: Sheep[] = [];
  private pen: Pt = { x: 0, y: 0 };

  begin(): void {
    const { field, keeper } = this.s;
    // (Sur un coin dégagé : posé dans les bottes de foin, l'enclos ne se voyait plus, 21 décembre 2026.)
    this.pen = field.spot({ near: keeper, min: 3.5, max: 9, roomy: PEN + 0.4, bare: 3.5 });
    for (let i = 0; i < LOOSE; i++) this.come();
  }
  private come(): void {
    const at = this.s.field.spot({ from: [this.pen, this.me, ...this.flock.map((f) => f.a)], gap: 6, near: this.pen, min: 6, max: 15 });
    this.flock.push({ a: this.cast(SHEEP, at, pick([0, 2, 4, 6])), to: at, wait: rand(0.5, 2), panic: 0, home: 0 });
    this.s.fx.poof(at.x, at.y);
  }
  step(dt: number): void {
    const { field } = this.s;
    const scare = this.me.dashT > 0 ? SCARE * 1.9 : SCARE;
    for (const f of [...this.flock]) {
      const a = f.a;
      if (f.home > 0) {
        // Rentré : deux bonds de joie, puis il s'en va brouter ailleurs, et un autre paraît au loin.
        f.home += dt;
        a.moving = false;
        if (f.home < 1.6) continue;
        this.s.fx.poof(a.x, a.y);
        this.dismiss(a);
        this.flock.splice(this.flock.indexOf(f), 1);
        this.come();
        continue;
      }
      const d = dist(a, this.me);
      f.panic = Math.max(0, f.panic - dt);
      if (d < scare) f.panic = this.me.dashT > 0 ? 0.9 : 0.35;
      let [vx, vy] = [0, 0];
      if (f.panic > 0) {
        // Droit devant soi, un peu vers les autres.
        const u = Math.max(0.01, d);
        [vx, vy] = [(a.x - this.me.x) / u, (a.y - this.me.y) / u];
        for (const o of this.flock) {
          if (o === f || o.home > 0) continue;
          const od = dist(o.a, a);
          if (od < 0.9) [vx, vy] = [vx + (a.x - o.a.x) * 0.9, vy + (a.y - o.a.y) * 0.9];
          else if (od < 5) [vx, vy] = [vx + ((o.a.x - a.x) / od) * 0.25, vy + ((o.a.y - a.y) / od) * 0.25];
        }
        // Coincé contre un bord : la direction libre la plus proche de celle-là (il ne reste pas collé au mur).
        const want = Math.atan2(vy, vx);
        let best = want;
        let off = Infinity;
        for (let i = 0; i < 16; i++) {
          const g = want + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 8;
          const o = Math.abs(((g - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (o < off && field.has(a.x + Math.cos(g) * 0.9, a.y + Math.sin(g) * 0.9)) [best, off] = [g, o];
        }
        const pace = FLEE * (d < 1.6 ? 1.25 : 1);
        this.walk(a, Math.cos(best) * pace * dt, Math.sin(best) * pace * dt);
        f.to = { x: a.x, y: a.y };
        f.wait = rand(0.4, 1.4);
      } else if ((f.wait -= dt) < 0) {
        // Il broute, et flâne. (Jamais vers l'enclos de lui-même.)
        const dd = dist(a, f.to);
        if (dd < 0.3 || this.walk(a, ((f.to.x - a.x) / dd) * 1.6 * dt, ((f.to.y - a.y) / dd) * 1.6 * dt)) {
          a.moving = false;
          f.wait = rand(0.8, 2.6);
          const to = { x: a.x + rand(-2.5, 2.5), y: a.y + rand(-2, 2) };
          if (field.has(to.x, to.y) && dist(to, this.pen) > PEN + 1) f.to = to;
        }
      } else a.moving = false;
      if (Math.hypot(a.x - this.pen.x, (a.y - this.pen.y) / 0.8) < PEN - 0.35) {
        f.home = 0.01;
        a.moving = false;
        a.playAction(['Hop'], 0);
        this.burst(a, ['#ffffff', '#f4ecd8', '#d8ccb0'], 10);
        this.gain(a);
      }
    }
  }
  floor(v: View): void {
    const { x, y } = this.pen;
    v.b.fillStyle = 'rgba(255,236,160,0.16)';
    v.b.beginPath();
    v.b.ellipse((x * TILE - v.camX) * v.k, (y * TILE - v.camY) * v.k, PEN * TILE * v.k, PEN * TILE * v.k * 0.8, 0, 0, Math.PI * 2);
    v.b.fill();
  }
  things(): { y: number; draw(v: View): void }[] {
    // Une barrière blanche de sept cases sur cinq, ouverte au milieu de chaque côté : on entre par où l'on veut.
    const [c, r] = FENCES.white.origin;
    const out: { y: number; draw(v: View): void }[] = [];
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const [col, row] = [i === -3 ? 0 : i === 3 ? 2 : 1, j === -2 ? 0 : j === 2 ? 2 : 1];
        if ((col === 1 && row === 1) || (row !== 1 && Math.abs(i) < 2) || (col !== 1 && j === 0)) continue;
        const [x, y] = [this.pen.x + i, this.pen.y + j];
        out.push({ y: y + 0.5, draw: (v) => this.tile(v, [c + col, r + row], x, y) });
      }
    return out;
  }
  private tile(v: View, [c, r]: Tile, x: number, y: number): void {
    v.b.drawImage(this.s.atlas, c * TILE, r * TILE, TILE, TILE, Math.round((x * TILE - 8 - v.camX) * v.k), Math.round((y * TILE - 8 - v.camY) * v.k), Math.ceil(TILE * v.k), Math.ceil(TILE * v.k));
  }
}

// ── Plante : le potager ──

const PLOTS = 6;
const DRINKS = 3;
interface Plot extends Pt {
  stage: number;
  thirst: number;
  /** Séchée ou cueillie : elle repousse dans… */
  rest: number;
  pop: number;
}
/** On porte trois gorgées, les pousses sont six, et la soif monte plus vite à mesure : c'est une tournée à organiser. */
export class Potager extends Game {
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (const p of this.plots)
      for (const [r, c] of [[0.85, '#5a3a24'], [0.72, p.rest <= 0 && p.thirst < 0.3 ? '#6b4830' : '#9a6e48']] as const) {
        b.fillStyle = c;
        b.beginPath();
        b.ellipse((p.x * TILE - camX) * k, ((p.y - 0.1) * TILE - camY) * k, r * TILE * k, r * 0.6 * TILE * k, 0, 0, Math.PI * 2);
        b.fill();
      }
  }
  private plots: Plot[] = [];
  private tub: Pt = { x: 0, y: 0 };
  private water = DRINKS;

  begin(): void {
    const { field, keeper } = this.s;
    this.tub = field.spot({ near: keeper, min: 1.8, max: 4 });
    for (let i = 0; i < PLOTS; i++) this.plots.push({ ...field.spot({ from: [this.tub, keeper, ...this.plots], gap: 3.6, near: this.tub, min: 3.2, max: 9.5 }), stage: 0, thirst: rand(0.1, 0.5), rest: 0, pop: 0 });
    this.show();
  }
  private show(): void {
    this.marks = '●'.repeat(this.water) + '○'.repeat(DRINKS - this.water) + '  ' + '♥'.repeat(Math.max(0, this.s.hearts));
  }
  step(dt: number): void {
    if (this.water < DRINKS && dist(this.me, this.tub) < 1.5) {
      this.water = DRINKS;
      this.burst(this.tub, WATER, 12);
      moveSfx('water', 'bubble');
    }
    // D'une gorgée toutes les treize secondes à une toutes les huit.
    const dry = 1 / (13 - 5 * clamp(this.t / 45, 0, 1));
    for (const p of this.plots) {
      p.pop = Math.max(0, p.pop - dt * 3);
      if (p.rest > 0) {
        if ((p.rest -= dt) <= 0) [p.stage, p.thirst, p.pop] = [0, 0.25, 1];
        continue;
      }
      p.thirst += dt * dry;
      if (p.thirst >= 1) {
        // Séchée sur pied.
        p.rest = 2.2;
        this.mercy = 0;
        this.hurt('#c8a050');
        this.burst(p, ['#a08048', '#6a5230', '#d8c080'], 12);
      } else if (p.thirst > 0.35 && this.water > 0 && dist(this.me, p) < 1.05) {
        this.water--;
        p.thirst = 0;
        p.stage++;
        p.pop = 1;
        this.burst(p, WATER, 10);
        if (p.stage < DRINKS) {
          moveSfx('water', 'bubble');
          continue;
        }
        p.rest = 1.2;
        this.gain(p, 1, '#ffd84a');
        this.burst(p, ['#ffd84a', '#ff9a3a', ...LEAF], 20, 1.3);
      }
    }
    this.show();
  }
  things(): { y: number; draw(v: View): void }[] {
    const g = CAMP_PROPS.garden;
    const { atlas } = this.s;
    return [
      { y: this.tub.y, draw: (v) => (shade(v, this.tub.x, this.tub.y, 0.5), blit(v, atlas, CAMP_PROPS.barrels[0], this.tub.x, this.tub.y), this.water < DRINKS && ring(v, this.tub.x, this.tub.y, 1.1 + 0.12 * Math.sin(this.t * 6), 'rgba(140,220,255,0.9)')) },
      ...this.plots.map((p, i) => ({
        y: p.y,
        draw: (v: View) => {
          if (p.rest > 0 && p.stage < DRINKS) return;
          // La soif la fait pâlir et trembler : on la voit de loin, sans lire sa jauge.
          const dry = p.rest > 0 ? 0 : p.thirst;
          shade(v, p.x, p.y, 0.4, 0.22);
          v.b.filter = dry > 0.35 ? `saturate(${1.2 - dry}) sepia(${dry * 0.8})` : 'none';
          const s = p.stage >= DRINKS ? g.blooms[i % 3] : [g.seedling, g.sprout, g.buds[i % 3]][p.stage];
          blit(v, atlas, s, p.x, p.y - p.pop * 0.25, dry > 0.75 ? Math.round(Math.sin(this.t * 30)) : 0);
          v.b.filter = 'none';
          if (p.rest <= 0) gauge(v, p.x, p.y - 1.6, 1 - p.thirst, p.thirst > 0.75 ? '#ff5a3a' : p.thirst > 0.35 ? '#ffc23a' : '#5fc8ff');
        },
      })),
    ];
  }
}

// ── Eau : les bouées ──

const GATE = 1.25;
const JELLY = 72;
/** Une course : chaque bouée rend de moins en moins de temps. On en voit deux d'avance, pour couper les virages. */
export class Bouees extends Game {
  private line: Pt[] = [];
  private jellies: { a: Actor; from: Pt; to: Pt; u: number; v: number }[] = [];

  begin(): void {
    // (Du bord : on court se jeter à l'eau pendant l'annonce.)
    this.s.left = 13;
    let near: Pt = this.me;
    for (let i = 0; i < 3; i++) this.line.push((near = this.next(near, i === 0 ? 3 : 6)));
    for (let i = 0; i < 4; i++) {
      const from = this.s.field.spot({ from: [this.me, ...this.jellies.map((j) => j.from)], gap: 7 });
      const to = this.s.field.spot({ near: from, min: 4, max: 7 });
      const a = this.cast(JELLY, from);
      a.canSwim = a.swimming = true;
      a.swimBlend = 1;
      this.jellies.push({ a, from, to, u: Math.random(), v: 1 });
    }
  }
  private next(from: Pt, min: number): Pt {
    return this.s.field.spot({ from: this.line.slice(-2), gap: 4, near: from, min, max: 12, roomy: 0.8 });
  }
  step(dt: number): void {
    for (const j of this.jellies) {
      const span = Math.max(1, dist(j.from, j.to));
      j.u += (dt * j.v * 2.4) / span;
      if (j.u > 1 || j.u < 0) j.v = -Math.sign(j.u - 0.5);
      j.u = clamp(j.u, 0, 1);
      const [x, y] = [j.from.x + (j.to.x - j.from.x) * j.u, j.from.y + (j.to.y - j.from.y) * j.u];
      j.a.dir = dirFromVector((j.to.x - j.from.x) * j.v, (j.to.y - j.from.y) * j.v);
      [j.a.x, j.a.y, j.a.moving] = [x, y, true];
      if (this.mercy <= 0 && dist(j.a, this.me) < 0.95) {
        this.mercy = 1.6;
        this.me.flash = { color: '#b07aff', t: 0.25, dur: 0.25, alpha: 0.8 };
        this.me.playAction(['Hurt'], 0);
        this.s.shake(0.15);
        this.late(2, this.me);
        moveSfx('poison', 'poison-sting');
      }
    }
    const b = this.line[0];
    if (dist(b, this.me) > GATE) return;
    this.line.shift();
    this.line.push(this.next(this.line[1], 6));
    this.gain(b);
    this.burst(b, WATER, 18, 1.2);
    const back = Math.max(1.1, 2.9 - this.s.score * 0.075);
    this.s.left = Math.min(this.s.sheet.time, this.s.left + back);
    moveSfx('water', 'bubble');
  }
  floor(v: View): void {
    // Les bouées, des anneaux qui dansent ; la prochaine en clair, celles d'après en pâle, un trait entre les deux.
    const { b, camX, camY, k } = v;
    const [p, q] = this.line;
    if (!p) return;
    b.setLineDash([3 * k, 4 * k]);
    b.strokeStyle = 'rgba(255,255,255,0.35)';
    b.lineWidth = k;
    b.beginPath();
    b.moveTo((p.x * TILE - camX) * k, (p.y * TILE - camY) * k);
    b.lineTo((q.x * TILE - camX) * k, (q.y * TILE - camY) * k);
    b.stroke();
    b.setLineDash([]);
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.line.map((p, i) => ({
      y: p.y - 1,
      draw: (v: View) => {
        const bob = Math.sin(this.t * 3 + i) * 0.06;
        v.b.globalAlpha = [1, 0.6, 0.3][i] ?? 0.3;
        for (const [w, c] of [[4, '#17233f'], [3, i ? '#cfe4f4' : '#ff5a4a']] as const) ring(v, p.x, p.y + bob, GATE, c, w);
        // (Rouge et blanche, comme une vraie.)
        if (!i) {
          v.b.setLineDash([5 * v.k, 7 * v.k]);
          ring(v, p.x, p.y + bob, GATE, '#ffffff', 3);
          v.b.setLineDash([]);
        }
        v.b.globalAlpha = 1;
      },
    }));
  }
  glow(v: View): void {
    const p = this.line[0];
    if (p) ring(v, p.x, p.y, GATE + 0.25 + 0.2 * ((this.t * 1.4) % 1), `rgba(255,240,170,${0.8 * (1 - ((this.t * 1.4) % 1))})`);
    // Trop loin pour la voir : une flèche au bord de soi.
    if (p && dist(p, this.me) > 5) point(v, this.me, p, '#ffe27a');
  }
}
/** Une flèche qui tourne autour du joueur, vers ce qu'on ne voit pas. */
function point(v: View, from: Pt, to: Pt, color: string): void {
  const a = Math.atan2(to.y - from.y, to.x - from.x);
  const { b, camX, camY, k } = v;
  const [x, y] = [((from.x + Math.cos(a) * 1.5) * TILE - camX) * k, ((from.y - 0.3 + Math.sin(a) * 1.3) * TILE - camY) * k];
  b.save();
  b.translate(x, y);
  b.rotate(a);
  b.fillStyle = '#17131f';
  b.beginPath();
  b.moveTo(6 * k, 0);
  b.lineTo(-4 * k, -5 * k);
  b.lineTo(-4 * k, 5 * k);
  b.fill();
  b.fillStyle = color;
  b.beginPath();
  b.moveTo(4 * k, 0);
  b.lineTo(-2.6 * k, -3 * k);
  b.lineTo(-2.6 * k, 3 * k);
  b.fill();
  b.restore();
}

// ── Insecte : cache-cache ──

const BUSHES = 13;
const HIDDEN = 3;
interface Bush extends Pt {
  bug: boolean;
  /** Les secousses à venir (s), et celle en cours. */
  next: number[];
  shake: number;
  kind: number;
}
/** Le vent secoue un fourré une fois, un Chenipan deux : il faut attendre la seconde secousse avant de courir. */
export class Cache extends Game {
  private bushes: Bush[] = [];
  private wait = 0.4;
  private runner: { a: Actor; dx: number; dy: number; t: number }[] = [];
  private turn = 0;

  begin(): void {
    const { field, keeper } = this.s;
    for (let i = 0; i < BUSHES; i++) this.bushes.push({ ...field.spot({ from: [keeper, ...this.bushes], gap: 3, near: keeper, min: 2, max: 10 }), bug: i < HIDDEN, next: [], shake: 0, kind: i });
  }
  step(dt: number, raw: InputSample): void {
    for (const b of this.bushes) {
      b.shake = Math.max(0, b.shake - dt);
      b.next = b.next.map((n) => n - dt);
      if (b.next.length && b.next[0] <= 0) {
        b.next.shift();
        b.shake = 0.24;
        this.burst(b, LEAF, 6, 0.8);
        if (dist(b, this.me) < 12) sfx('cut');
      }
    }
    // Un fourré après l'autre, vrai ou faux ; de plus en plus rapprochés.
    if ((this.wait -= dt) <= 0) {
      this.wait = rand(0.75, 1.05) - 0.3 * clamp(this.t / 50, 0, 1);
      const idle = this.bushes.filter((b) => !b.next.length && b.shake <= 0 && b.bug === (this.turn % 5 === 1 || this.turn % 5 === 3 || this.turn % 5 === 4));
      this.turn++;
      const b = idle.length ? pick(idle) : null;
      if (b) b.next = b.bug ? [0, 0.42] : [0];
    }
    for (const r of this.runner) {
      r.t += dt;
      this.walk(r.a, r.dx * dt, r.dy * dt);
      r.a.veil = clamp((1.1 - r.t) * 3, 0, 1);
    }
    for (const r of this.runner.filter((r) => r.t > 1.1)) this.dismiss(r.a);
    this.runner = this.runner.filter((r) => r.t <= 1.1);
    const near = this.bushes.reduce((a, b) => (dist(b, this.me) < dist(a, this.me) ? b : a));
    const close = dist(near, this.me) < 1.4;
    this.ask = close ? '[E] Fouiller' : '';
    if (!close || !raw.interact) return;
    const out = (id: number) => {
      const a = this.cast(id, { x: near.x, y: near.y + 0.1 });
      const g = Math.atan2(near.y - this.me.y, near.x - this.me.x) + rand(-0.8, 0.8);
      a.playAction(['Hop'], 0);
      this.runner.push({ a, dx: Math.cos(g) * 4.5, dy: Math.sin(g) * 3.4, t: 0 });
    };
    this.burst(near, LEAF, 18, 1.3);
    near.next = [];
    near.shake = 0.3;
    if (!near.bug) {
      // Un Aspicot dormait là.
      if (!this.hurt('#e0b040')) return;
      out(13);
      this.say(near, 'Aspicot !', '#ffb04a');
      return;
    }
    near.bug = false;
    out(10);
    this.gain(near, 1, '#b8f07a');
    const free = this.bushes.filter((b) => !b.bug && b !== near);
    pick(free).bug = true;
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.bushes.map((b) => ({
      y: b.y + 0.1,
      draw: (v: View) => {
        // (Deux arbustes taillés, serrés : des touffes d'herbe se perdaient dans le sous-bois.)
        const s = TOWN_DECOR.bushes[b.kind % 2];
        const dx = b.shake > 0 ? Math.round(Math.sin(b.shake * 60) * 2) : 0;
        shade(v, b.x, b.y, 0.95, 0.25);
        for (const ox of [-0.42, 0.42]) blit(v, this.s.atlas, s, b.x + ox, b.y, dx);
      },
    }));
  }
  glow(v: View): void {
    for (const b of this.bushes) if (b.shake > 0) ring(v, b.x, b.y - 0.2, 1.1 + (0.24 - b.shake) * 2, `rgba(255,255,255,${clamp(b.shake * 4, 0, 0.9)})`, 2);
  }
}

// ── Vol : les plumes ──

interface Plume extends Pt {
  h: number;
  top: number;
  fall: number;
  sway: number;
  gold: boolean;
  lost: number;
}
/** L'ombre dit où elle tombera ; le vent, qui tourne, la déplace, et nous avec. */
export class Plumes extends Game {
  private list: Plume[] = [];
  private wait = 0.3;
  private wind: Pt = { x: 0, y: 0 };
  private aim: Pt = { x: 0, y: 0 };
  private shift = 7;
  private streaks = Array.from({ length: 26 }, () => ({ u: Math.random(), x: Math.random(), y: Math.random(), v: rand(0.7, 1.4) }));

  begin(): void {}
  step(dt: number): void {
    // Le vent tourne toutes les sept secondes ; on l'entend une seconde avant.
    if ((this.shift -= dt) <= 0) {
      this.shift = 7;
      const a = Math.random() * Math.PI * 2;
      const f = rand(1.6, 2.2) + this.t * 0.02;
      this.aim = { x: Math.cos(a) * f, y: Math.sin(a) * f * 0.7 };
      this.s.toast('Le vent tourne !');
      moveSfx('flying', 'gust');
    }
    this.wind.x += (this.aim.x - this.wind.x) * Math.min(1, dt * 1.6);
    this.wind.y += (this.aim.y - this.wind.y) * Math.min(1, dt * 1.6);
    if (this.me.dashT <= 0) this.s.field.slide(this.me, this.wind.x * 0.9 * dt, this.wind.y * 0.9 * dt);
    if ((this.wait -= dt) <= 0) {
      this.wait = 0.95 - 0.35 * clamp(this.t / 40, 0, 1);
      const at = this.s.field.spot({ from: this.list, gap: 3, near: this.me, min: 3, max: 8.5 });
      const top = rand(5.5, 7);
      this.list.push({ ...at, h: top, top, fall: top / (2.5 - 0.6 * clamp(this.t / 40, 0, 1)), sway: Math.random() * 6, gold: Math.random() < 0.12, lost: 0 });
    }
    for (const p of this.list) {
      if (p.lost > 0) {
        p.lost += dt;
        continue;
      }
      p.h -= p.fall * dt;
      this.s.field.slide(p, this.wind.x * 0.55 * dt, this.wind.y * 0.55 * dt);
      if (p.h < 1.7 && dist(p, this.me) < 1.05) {
        p.lost = 9;
        this.gain(this.me, p.gold ? 3 : 1, p.gold ? '#ffd84a' : '#ffffff');
        this.burst(p, p.gold ? ['#ffd84a', '#fff2b0'] : ['#ffffff', '#cfe4ff'], p.gold ? 18 : 8);
        if (p.gold) sfx('pkmnGet');
      } else if (p.h <= 0) [p.h, p.lost] = [0, 0.01];
    }
    this.list = this.list.filter((p) => p.lost < 0.6);
  }
  floor(v: View): void {
    for (const p of this.list) {
      if (p.lost > 0) continue;
      const u = 1 - p.h / p.top;
      shade(v, p.x, p.y, 0.25 + 0.25 * u, 0.18 + 0.3 * u);
      ring(v, p.x, p.y, 0.9, p.gold ? `rgba(255,216,74,${0.3 + 0.6 * u})` : `rgba(255,255,255,${0.2 + 0.6 * u})`, 1, u);
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.list.map((p) => ({
      y: p.y + 0.4,
      draw: (v: View) => {
        const x = p.x + (p.lost ? 0 : Math.sin(this.t * 2.6 + p.sway) * 0.35 * Math.min(1, p.h));
        v.b.filter = p.gold ? 'sepia(1) saturate(4) hue-rotate(5deg)' : 'none';
        drawIcon(v, 'PRETTYWING', x, p.y, p.h, 1, p.lost ? 1 - p.lost / 0.6 : 1);
        v.b.filter = 'none';
      },
    }));
  }
  glow(v: View): void {
    // Des filets d'air, dans le sens du vent.
    const { b, k } = v;
    const { width: W, height: H } = b.canvas;
    const f = Math.hypot(this.wind.x, this.wind.y);
    if (f < 0.3) return;
    const [ux, uy] = [this.wind.x / f, this.wind.y / f];
    b.lineWidth = Math.max(1, k * 0.8);
    for (const s of this.streaks) {
      const d = (this.t * s.v * 0.45 + s.u) % 1;
      const [x, y] = [(((s.x + ux * d) % 1) + 1) % 1, (((s.y + uy * d) % 1) + 1) % 1];
      b.strokeStyle = `rgba(230,244,255,${0.34 * Math.sin(d * Math.PI) * Math.min(1, f / 2)})`;
      b.beginPath();
      b.moveTo(x * W, y * H);
      b.lineTo(x * W - ux * 26 * k, y * H - uy * 26 * k);
      b.stroke();
    }
  }
}
