import { moveSfx, sfx } from '../../audio/audio';
import type { InputSample } from '../../input/input';
import { PROPS, TILE } from '../../world/tiles';
import { clamp, dist, drawIcon, essObject, Game, pick, rand, ring, shade, tinted, type Pt, type View } from './kit';

// Les jeux de la matière (18 décembre 2026) : la Mine de fer, la Centrale, le Marais, la Dune, la Banquise.

// ── Acier : l'aimant ──

const FIELD = 5.4;
interface Scrap extends Pt {
  vx: number;
  vy: number;
  bad: boolean;
  seed: number;
  age: number;
}
/**
 * Une seule touche, deux états : attirer (tout, le bon comme le mauvais), repousser. Les piquants dérivent vers nous, les
 * lingots non : on ne peut ni tout aspirer, ni rester fermé.
 */
export class Aimant extends Game {
  private list: Scrap[] = [];
  private pull = true;
  private wait = 0;

  begin(): void {
    for (let i = 0; i < 6; i++) this.toss(i % 3 === 2);
  }
  private toss(bad: boolean): void {
    const at = this.s.field.spot({ near: this.me, min: 6.5, max: 12 });
    const a = Math.atan2(this.me.y - at.y, this.me.x - at.x) + rand(-0.7, 0.7);
    const v = bad ? 1.5 : 0.8;
    this.list.push({ ...at, vx: Math.cos(a) * v, vy: Math.sin(a) * v, bad, seed: Math.random() * 9, age: 0 });
  }
  step(dt: number, raw: InputSample): void {
    this.ask = this.pull ? '[E] Repousser' : '[E] Attirer';
    if (raw.interact) {
      this.pull = !this.pull;
      moveSfx('steel', 'metal-sound');
      this.burst(this.me, this.pull ? ['#6fc4ff', '#d8f0ff'] : ['#ff7a6a', '#ffd8d0'], 12);
    }
    if ((this.wait -= dt) <= 0 && this.list.length < 16) {
      this.wait = 0.75 - 0.3 * clamp(this.t / 45, 0, 1);
      this.toss(Math.random() < 0.36 + 0.1 * clamp(this.t / 45, 0, 1));
    }
    for (const p of this.list) {
      p.age += dt;
      const d = Math.max(0.2, dist(p, this.me));
      const [ux, uy] = [(this.me.x - p.x) / d, (this.me.y - p.y) / d];
      if (d < FIELD) {
        const f = (this.pull ? 17 : -24) * (1 - (d / FIELD) * 0.6);
        p.vx += ux * f * dt;
        p.vy += uy * f * dt;
      } else if (p.bad) {
        // Ils cherchent le champ, de loin.
        p.vx += ux * 1.5 * dt;
        p.vy += uy * 1.5 * dt;
      }
      const v = Math.hypot(p.vx, p.vy);
      const most = d < FIELD ? 9 : p.bad ? 2.4 : 1.2;
      if (v > most) {
        const s = Math.max(most / v, 1 - dt * 5);
        p.vx *= s;
        p.vy *= s;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const p of [...this.list]) {
      const d = dist(p, this.me);
      if (d > 16 || (p.age > 22 && d > FIELD)) this.list.splice(this.list.indexOf(p), 1);
      if (d > 0.75) continue;
      if (!p.bad) {
        this.list.splice(this.list.indexOf(p), 1);
        this.gain(this.me, 1, '#d8ecff');
        this.burst(p, ['#ffffff', '#b8d4ea', '#7f9ab8'], 8);
      } else if (this.hurt()) {
        // Il éclate, et le champ saute : tout repart.
        this.list.splice(this.list.indexOf(p), 1);
        this.burst(p, ['#ffb04a', '#ff5a3a', '#5a5468'], 18, 1.4);
        for (const o of this.list) {
          const od = dist(o, this.me);
          if (od < 6) [o.vx, o.vy] = [((o.x - this.me.x) / (od + 0.1)) * 8, ((o.y - this.me.y) / (od + 0.1)) * 8];
        }
      }
    }
  }
  floor(v: View): void {
    // Les lignes du champ : elles vont vers nous, ou s'en vont.
    const c = this.pull ? '111,196,255' : '255,122,106';
    for (let i = 0; i < 4; i++) {
      const u = (this.t * 0.8 + i / 4) % 1;
      const r = FIELD * (this.pull ? 1 - u : u);
      ring(v, this.me.x, this.me.y, Math.max(0.1, r), `rgba(${c},${0.55 * Math.sin(u * Math.PI)})`);
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.list.map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, p.bad ? 'STICKYBARB' : 'METALCOAT', p.x, p.y, 0.45 + 0.12 * Math.sin(this.t * 3 + p.seed), 0.9, Math.min(1, p.age * 3)) }));
  }
  glow(v: View): void {
    // Un piquant se borde de rouge : de nuit, on les confondrait.
    for (const p of this.list) if (p.bad) ring(v, p.x, p.y, 0.5, 'rgba(255,80,60,0.75)');
  }
}

// ── Poison : la potion ──

type Hue = 'r' | 'b' | 'j';
const HUES: Record<Hue, string> = { r: '#ff4a4a', b: '#4a86ff', j: '#ffd83a' };
const MIXES = [
  { name: 'VIOLET', of: ['r', 'b'], color: '#b45aff' },
  { name: 'ORANGE', of: ['r', 'j'], color: '#ff9a2a' },
  { name: 'VERT', of: ['b', 'j'], color: '#4fd65a' },
] as const;
interface Shroom extends Pt {
  hue: Hue;
  pop: number;
}
interface Puff extends Pt {
  t: number;
}
const PUFF_R = 1.5;
/** On marche dessus pour cueillir : il faut donc aussi contourner les mauvais. Et le marais souffle sous nos pas. */
export class Couleurs extends Game {
  private caps: Shroom[] = [];
  private puffs: Puff[] = [];
  private want = 0;
  private have: Hue | null = null;
  private gas = 3;

  begin(): void {
    this.want = Math.floor(Math.random() * 3);
    for (let i = 0; i < 12; i++) this.grow((['r', 'b', 'j'] as const)[i % 3]);
    this.order();
  }
  private grow(hue: Hue): void {
    const { field, keeper } = this.s;
    this.caps.push({ ...field.spot({ from: [keeper, this.me, ...this.caps], gap: 2.6, near: keeper, min: 2.2, max: 10 }), hue, pop: 1 });
  }
  private order(): void {
    const m = MIXES[this.want];
    this.ask = `${this.s.sheet.who} veut du ${m.name}`;
    this.say(this.s.keeper, `${m.name} !`, m.color);
  }
  step(dt: number): void {
    const m = MIXES[this.want];
    for (const c of [...this.caps]) {
      c.pop = Math.max(0, c.pop - dt * 3);
      if (c.pop > 0 || dist(c, this.me) > 0.78) continue;
      this.caps.splice(this.caps.indexOf(c), 1);
      this.grow(c.hue);
      this.burst(c, [HUES[c.hue], '#ffffff'], 10);
      const right = (m.of as readonly Hue[]).includes(c.hue) && c.hue !== this.have;
      if (!right) {
        // Boum.
        this.have = null;
        this.mercy = 0;
        this.hurt(HUES[c.hue]);
        this.burst(this.me, ['#6a4a7a', '#b45aff', '#2a2030'], 24, 1.6);
        this.s.fx.poof(this.me.x, this.me.y);
        sfx('rockSmash');
        continue;
      }
      if (!this.have) {
        this.have = c.hue;
        moveSfx('poison', 'acid');
        continue;
      }
      this.have = null;
      this.gain(this.me, 1, m.color);
      this.burst(this.me, [m.color, '#ffffff'], 20, 1.3);
      moveSfx('water', 'bubble');
      this.want = (this.want + 1 + Math.floor(Math.random() * 2)) % 3;
      this.order();
    }
    if ((this.gas -= dt) <= 0) {
      this.gas = 2.4 - 1.1 * clamp(this.t / 50, 0, 1);
      const at = { x: this.me.x + rand(-1.5, 1.5), y: this.me.y + rand(-1.2, 1.2) };
      this.puffs.push({ ...at, t: 0 });
    }
    for (const p of this.puffs) {
      const was = p.t;
      p.t += dt;
      if (was < 1.1 && p.t >= 1.1) {
        this.burst(p, ['#b45aff', '#7a4aa0', '#d8a0ff'], 22, 1.3);
        moveSfx('poison', 'smog');
      }
      if (p.t >= 1.1 && p.t < 1.5 && Math.hypot(this.me.x - p.x, (this.me.y - p.y) / 0.6) < PUFF_R) this.hurt('#b45aff');
    }
    this.puffs = this.puffs.filter((p) => p.t < 1.7);
  }
  floor(v: View): void {
    for (const p of this.puffs) if (p.t < 1.1) this.s.fx.drawMark(v.b, v.camX, v.camY, v.k, p.x, p.y, PUFF_R, p.t / 1.1, '#b45aff', true);
  }
  things(): { y: number; draw(v: View): void }[] {
    const s = PROPS.tallMushroom[0];
    return [
      ...this.caps.map((c) => ({
        y: c.y,
        draw: (v: View) => {
          const { b, camX, camY, k } = v;
          const [, , w, h] = s.rect;
          const g = 1 - c.pop * 0.6;
          shade(v, c.x, c.y, 0.4);
          ring(v, c.x, c.y, 0.6, HUES[c.hue]);
          b.drawImage(tinted(this.s.atlas, s, HUES[c.hue]), Math.round((c.x * TILE - (w * g) / 2 - camX) * k), Math.round((c.y * TILE - s.foot * g - camY) * k), Math.ceil(w * g * k), Math.ceil(h * g * k));
        },
      })),
      // Les nuages, une fois sortis.
      ...this.puffs
        .filter((p) => p.t >= 1.1)
        .map((p) => ({
          y: p.y + 1,
          draw: (v: View) => {
            const u = (p.t - 1.1) / 0.6;
            for (let i = 0; i < 6; i++) {
              const a = i * 1.05 + p.x;
              v.b.fillStyle = `rgba(${i % 2 ? '180,90,255' : '122,74,160'},${0.5 * (1 - u)})`;
              v.b.beginPath();
              v.b.arc(((p.x + Math.cos(a) * 0.9 * (0.5 + u)) * TILE - v.camX) * v.k, ((p.y - 0.3 - u * 0.7 + Math.sin(a) * 0.45) * TILE - v.camY) * v.k, (0.5 + 0.35 * u) * TILE * v.k, 0, Math.PI * 2);
              v.b.fill();
            }
          },
        })),
    ];
  }
  glow(v: View): void {
    // Ce qu'il veut, au-dessus de sa tête ; ce qu'on a, au-dessus de la nôtre.
    const m = MIXES[this.want];
    const { b, camX, camY, k } = v;
    const orb = (at: Pt, dx: number, h: number, r: number, color: string) => {
      const [x, y] = [(at.x * TILE + dx - camX) * k, ((at.y - h) * TILE - camY) * k];
      b.fillStyle = '#17131f';
      b.beginPath();
      b.arc(x, y, (r + 1.5) * k, 0, Math.PI * 2);
      b.fill();
      b.fillStyle = color;
      b.beginPath();
      b.arc(x, y, r * k, 0, Math.PI * 2);
      b.fill();
      b.fillStyle = 'rgba(255,255,255,0.7)';
      b.fillRect(x - r * 0.5 * k, y - r * 0.6 * k, 2 * k, 2 * k);
    };
    const up = 2.6 + 0.08 * Math.sin(this.t * 3);
    orb(this.s.keeper, 0, up, 7, m.color);
    // La demande nous suit : on n'a pas à revenir la lire. Deux demi-tons à réunir, le premier rempli quand on l'a.
    orb(this.me, 0, 2.5, 4.5, m.color);
    if (this.have) orb(this.me, 10, 2.2, 3, HUES[this.have]);
  }
}

// ── Glace : la glace qui craque ──

/** Une fente se referme au bout de… (s) ; un trou aussi. */
const MEND = 6.5;
const HOLE = 3.5;
interface Crack extends Pt {
  n: number;
  t: number;
  seed: number;
}
/**
 * On glisse sans pouvoir tourner (Actor.onIce), et chaque case passée se fend : d'abord un fil, puis une toile, puis plouf.
 * Il faut penser ses lignes pour ne pas se couper la route.
 */
// Un casse-tête, depuis le 22 décembre 2026 (demande du joueur : « pour la patinoire, avec plein de petits morceaux de glace, des
// blocs, un peu casse-tête, pour t'aider à aller chercher les trucs ») : des blocs arrêtent la glissade, et on les pousse. Quatre
// des huit cristaux sont dans une gangue ; un bloc attend sur la même ligne que chacun, il suffit de le trouver et de l'envoyer.
interface Floe extends Pt {
  /** Sa case, et celle d'où il vient. */
  c: number;
  home: number;
  way: Pt | null;
  /** Depuis quand il n'est plus chez lui. */
  away: number;
}
const FLOE_SPEED = 13;
const FLOE_BACK = 7;
export class Glace extends Game {
  private cracks = new Map<number, Crack>();
  private floes: Floe[] = [];
  /** Ce qui barrait déjà, sous les blocs et les gangues : on le rend à la fin. */
  private was = new Map<number, [number, number]>();
  private gems: (Pt & { age: number; c: number; frozen: boolean })[] = [];
  private last = -1;
  private safe: Pt = { x: 0, y: 0 };
  private ice: Pt[] = [];

  begin(): void {
    const { world } = this.s;
    this.ice = this.s.field.cells.filter((c) => world.ice?.[Math.floor(c.y) * world.w + Math.floor(c.x)]);
    this.safe = { x: this.me.x, y: this.me.y };
    essObject('Object boulder');
    this.lay();
  }
  private cell(p: Pt): number {
    return Math.floor(p.y) * this.s.world.w + Math.floor(p.x);
  }
  private at(c: number): Pt {
    const { w } = this.s.world;
    return { x: (c % w) + 0.5, y: Math.floor(c / w) + 0.7 };
  }
  private wall(c: number, on: boolean): void {
    const { world } = this.s;
    if (on) {
      if (!this.was.has(c)) this.was.set(c, [world.blocked[c], world.solid[c]]);
      world.blocked[c] = world.solid[c] = 1;
      return;
    }
    const old = this.was.get(c);
    if (old) [world.blocked[c], world.solid[c]] = old;
    this.was.delete(c);
  }
  /** Les gangues d'abord, chacune avec son bloc en face ; puis des blocs pour s'arrêter, et les cristaux nus. */
  private lay(): void {
    const { w } = this.s.world;
    const near = this.ice.filter((c) => dist(c, this.s.keeper) < 19).map((c) => this.cell(c));
    const ice = new Set(near);
    const used: number[] = [this.cell(this.me)];
    const clear = (c: number, gap: number) => used.every((u) => dist(this.at(u), this.at(c)) >= gap);
    const block = (c: number) => {
      this.floes.push({ ...this.at(c), c, home: c, way: null, away: 0 });
      this.wall(c, true);
      used.push(c);
    };
    const gem = (c: number, frozen: boolean) => {
      this.gems.push({ ...this.at(c), age: 0, c, frozen });
      if (frozen) this.wall(c, true);
      used.push(c);
    };
    const lanes: number[] = [];
    for (let tries = 0; tries < 900 && this.gems.length < 4; tries++) {
      const c = pick(near);
      const step = pick([1, -1, w, -w]);
      const far = 4 + Math.floor(Math.random() * 4);
      const from = c - step * far;
      // (Tout droit, rien entre les deux, et de quoi prendre son élan derrière le bloc.)
      const lane = Array.from({ length: far + 3 }, (_, k) => c - step * k);
      if (!lane.every((q) => ice.has(q) && !lanes.includes(q) && !used.includes(q)) || !clear(c, 4) || !clear(from, 3)) continue;
      lanes.push(...lane);
      gem(c, true);
      block(from);
    }
    for (let tries = 0, n = 0; tries < 400 && n < 7; tries++) {
      const c = pick(near);
      if (lanes.includes(c) || !clear(c, 3)) continue;
      block(c);
      n++;
    }
    for (let tries = 0; tries < 900 && this.gems.length < this.s.sheet.goal; tries++) {
      const c = pick(near);
      if (!used.includes(c) && clear(c, tries < 500 ? 3 : 1)) gem(c, false);
    }
  }
  /** Le bloc qu'on a devant soi. */
  private facing(): { f: Floe; way: Pt } | null {
    for (const f of this.floes) {
      if (f.way) continue;
      const [dx, dy] = [f.x - this.me.x, f.y - 0.2 - (this.me.y - 0.25)];
      if (Math.hypot(dx, dy) > 1.5 || Math.min(Math.abs(dx), Math.abs(dy)) > 0.75) continue;
      return { f, way: Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) } };
    }
    return null;
  }
  private shove(f: Floe, way: Pt): void {
    f.way = way;
    this.wall(f.c, false);
    this.me.playAction(['Attack', 'Strike'], 0);
    moveSfx('normal', 'tackle');
  }
  /** Les blocs lancés filent jusqu'au premier obstacle ; une gangue y casse, et le bloc avec. */
  private slide(dt: number): void {
    const { world } = this.s;
    for (const f of [...this.floes]) {
      if (!f.way) {
        f.away = f.c === f.home ? 0 : f.away + dt;
        if (f.away < FLOE_BACK || dist(this.at(f.home), this.me) < 1.6) continue;
        this.burst(f, ['#ffffff', '#bff0ff'], 10);
        this.wall(f.c, false);
        [f.c, f.away] = [f.home, 0];
        Object.assign(f, this.at(f.home));
        this.wall(f.c, true);
        this.burst(f, ['#ffffff', '#bff0ff'], 10);
        continue;
      }
      const next = f.c + f.way.x + f.way.y * world.w;
      const hit = this.gems.find((g) => g.frozen && g.c === next);
      if (hit || world.blocked[next] || !world.ice?.[next]) {
        if (hit) {
          hit.frozen = false;
          this.wall(hit.c, false);
          this.burst(hit, ['#ffffff', '#bff0ff', '#7fd0ff'], 26, 1.6);
          this.s.shake(0.15);
          moveSfx('ice', 'ice-shard');
          this.floes.splice(this.floes.indexOf(f), 1);
          this.burst(f, ['#ffffff', '#bff0ff'], 14, 1.2);
          continue;
        }
        f.way = null;
        Object.assign(f, this.at(f.c));
        this.wall(f.c, true);
        sfx('hit');
        continue;
      }
      f.x += f.way.x * FLOE_SPEED * dt;
      f.y += f.way.y * FLOE_SPEED * dt;
      const to = this.at(next);
      if ((f.x - to.x) * f.way.x >= 0 && (f.y - to.y) * f.way.y >= 0) f.c = next;
    }
  }
  step(dt: number, raw: InputSample): void {
    const { world } = this.s;
    const front = this.facing();
    this.ask = front ? '[E] ou attaque : pousser le bloc' : '';
    if (front && (raw.interact || raw.move >= 0 || raw.dash)) this.shove(front.f, front.way);
    this.slide(dt);
    for (const [i, c] of this.cracks) {
      c.t += dt;
      if (c.t > (c.n >= 3 ? HOLE : MEND)) this.cracks.delete(i);
    }
    for (const g of this.gems) g.age += dt;
    this.reap();
    const [cx, cy] = [Math.floor(this.me.x), Math.floor(this.me.y - 0.25)];
    const i = cy * world.w + cx;
    const on = !!world.ice?.[i];
    if (!on) this.safe = { x: this.me.x, y: this.me.y };
    if (i !== this.last) {
      this.last = i;
      const c = this.cracks.get(i);
      // (Tout juste repêché, on ne fend plus rien : le temps de se relancer.)
      if (this.mercy > 0) return;
      if (on && c && c.n >= 3 && this.me.dashT <= 0) this.sink(c);
      else if (on && this.me.dashT <= 0) {
        const n = (c?.n ?? 0) + 1;
        const at = { x: cx + 0.5, y: cy + 0.5 };
        this.cracks.set(i, { ...at, n, t: 0, seed: c?.seed ?? Math.random() * 99 });
        if (n === 2) sfx('cut');
        if (n >= 3) this.sink(this.cracks.get(i)!);
      }
    }
  }
  private reap(): void {
    for (const g of [...this.gems]) {
      if (g.frozen || dist(g, this.me) > 1.05) continue;
      this.gems.splice(this.gems.indexOf(g), 1);
      this.gain(g, 1, '#bff0ff');
      this.burst(g, ['#ffffff', '#bff0ff', '#7fd0ff'], 10);
    }
  }
  private sink(c: Crack): void {
    // Le reste du lac se referme d'un coup : on repart sur une glace neuve, un trou en moins à éviter.
    this.cracks.clear();
    this.cracks.set(Math.floor(c.y) * this.s.world.w + Math.floor(c.x), { ...c, n: 3, t: 0 });
    this.burst(c, ['#e8fbff', '#9fe0ff', '#4fb0f0'], 24, 1.6);
    moveSfx('water', 'bubble');
    this.hurt('#7fd0ff');
    // Repêché au dernier sol ferme.
    this.s.fx.poof(this.safe.x, this.safe.y);
    const p = this.me;
    p.x = p.prevX = this.safe.x;
    p.y = p.prevY = this.safe.y;
    p.slideDx = p.slideDy = 0;
    this.last = -1;
  }
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (const c of this.cracks.values()) {
      const [x, y] = [(c.x * TILE - camX) * k, (c.y * TILE - camY) * k];
      if (c.n >= 3) {
        const u = clamp((HOLE - c.t) * 2, 0, 1);
        b.fillStyle = `rgba(230,248,255,${u})`;
        b.fillRect(x - 8 * k, y - 8 * k, 16 * k, 16 * k);
        b.fillStyle = `rgba(24,70,128,${u})`;
        b.fillRect(x - 6 * k, y - 6 * k, 12 * k, 12 * k);
        continue;
      }
      const a = clamp((MEND - c.t) / 2.5, 0, 1);
      // Un fil bleu ; puis la case entière pâlit, étoilée de noir : la prochaine fois, elle cède.
      if (c.n === 2) {
        b.fillStyle = `rgba(255,255,255,${0.5 * a})`;
        b.fillRect(x - 8 * k, y - 8 * k, 16 * k, 16 * k);
      }
      b.strokeStyle = c.n === 1 ? `rgba(40,90,160,${0.6 * a})` : `rgba(14,34,74,${0.9 * a})`;
      b.lineWidth = Math.max(1, k * (c.n === 1 ? 0.7 : 1.1));
      b.beginPath();
      // Une fêlure en dents de scie, d'un bord à l'autre ; à la seconde, deux rameaux en partent.
      const jag = (i: number) => (((c.seed * 7.3 * (i + 1)) % 5) - 2.5) * k;
      const y1 = y + jag(1);
      const y2 = y + jag(2);
      b.moveTo(x - 8 * k, y + jag(0));
      b.lineTo(x - 3 * k, y1);
      b.lineTo(x + 1 * k, y2);
      b.lineTo(x + 8 * k, y + jag(3));
      if (c.n === 2) {
        b.moveTo(x - 3 * k, y1);
        b.lineTo(x - 5 * k, y1 - 3 * k);
        b.lineTo(x - 4 * k, y - 7 * k);
        b.moveTo(x + 1 * k, y2);
        b.lineTo(x + 2 * k, y2 - 4 * k);
        b.moveTo(x + 4 * k, y2);
        b.lineTo(x + 6 * k, y + 7 * k);
      }
      b.stroke();
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    return [
      ...this.gems.map((g) => ({
        y: g.y,
        draw: (v: View) => {
          // (La gangue, puis le cristal dessus, qui luit : on le prenait pour un bloc de plus.)
          if (g.frozen) {
            drawFloe(v, g.x, g.y, 1.5, 0.8);
            ring(v, g.x, g.y - 0.35, 0.75 + 0.06 * Math.sin(this.t * 4 + g.x), '#ffffff', 1);
          }
          drawIcon(v, 'NEVERMELTICE', g.x, g.y, g.frozen ? 0.18 : 0.15 + 0.08 * Math.sin(this.t * 3 + g.x), g.frozen ? 0.7 : 0.85, Math.min(1, g.age * 3));
        },
      })),
      ...this.floes.map((f) => ({ y: f.y, draw: (v: View) => drawFloe(v, f.x, f.y, 1.1, 1) })),
    ];
  }
  end(): void {
    for (const c of [...this.was.keys()]) this.wall(c, false);
  }
}

/** Un bloc de glace : le rocher à pousser d'Essentials (Object boulder), repeint du blanc au bleu. */
let floe: HTMLCanvasElement | null = null;
function drawFloe(v: View, x: number, y: number, size: number, alpha: number): void {
  if (!floe) {
    const img = essObject('Object boulder');
    if (!img) return;
    floe = document.createElement('canvas');
    floe.width = floe.height = 32;
    const g = floe.getContext('2d')!;
    g.drawImage(img, 0, 0, 32, 32, 0, 0, 32, 32);
    const d = g.getImageData(0, 0, 32, 32);
    for (let i = 0; i < d.data.length; i += 4) {
      const u = clamp(((d.data[i] + d.data[i + 1] + d.data[i + 2]) / 765) * 1.5 - 0.1, 0, 1);
      [d.data[i], d.data[i + 1], d.data[i + 2]] = [40 + 208 * u, 98 + 152 * u, 168 + 87 * u];
    }
    g.putImageData(d, 0, 0);
  }
  const { b, camX, camY, k } = v;
  const s = Math.round(size * TILE * k);
  b.globalAlpha = alpha;
  b.drawImage(floe, Math.round((x * TILE - camX) * k - s / 2), Math.round((y * TILE - camY) * k - s * 0.86), s, s);
  b.globalAlpha = 1;
}
