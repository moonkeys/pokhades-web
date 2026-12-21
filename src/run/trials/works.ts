import { moveSfx, sfx } from '../../audio/audio';
import type { InputSample } from '../../input/input';
import { CAMP_PROPS, LAMP, PROPS, TILE } from '../../world/tiles';
import { blit, clamp, dist, drawIcon, Game, pick, rand, ring, shade, tinted, type Pt, type View } from './kit';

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

// ── Électrik : les verrous ──

const COLS = 5;
const ROWS_E = 3;
const BOLT = ['#fffbe0', '#ffe85a', '#ffc21a'];
interface Box extends Pt {
  /** Fouillée pendant cet essai : rien dedans. */
  seen: boolean;
  /** Là, et qu'on peut l'approcher (sur place, une case du rang peut tomber sur un bâtiment : elle n'est pas posée). */
  ok: boolean;
}
/**
 * Les verrous de la Centrale (21 décembre 2026, troisième retour du joueur : un « jeu avec des casse-têtes » pour la Centrale,
 * à la place de la panne, où l'on courait d'une borne à l'autre). Le casse-tête de l'arène Électrik de Carmin, dans le
 * premier jeu : quinze bornes en rang, deux interrupteurs cachés dedans. On fouille ([E]) ; le premier trouvé, le second est
 * forcément juste à côté (au-dessus, en dessous, à gauche ou à droite). Le bon : le courant passe, une lampe s'allume. Le
 * mauvais : bzzt, les deux verrous se referment, et le premier interrupteur a changé de place. Trois lampes à allumer.
 */
export class Verrous extends Game {
  private boxes: Box[] = [];
  private lamps: Pt[] = [];
  private first = 0;
  private second = 0;
  private found = false;
  private zaps: { a: Pt; b: Pt; t: number }[] = [];
  private swing = 0;

  begin(): void {
    const { field, keeper } = this.s;
    const at = field.spot({ near: keeper, min: 4, max: 9, roomy: 6.5 });
    const [sx, sy] = [2.6, 2.4];
    for (let r = 0; r < ROWS_E; r++)
      for (let c = 0; c < COLS; c++) {
        const [x, y] = [at.x + (c - (COLS - 1) / 2) * sx, at.y + (r - (ROWS_E - 1) / 2) * sy];
        this.boxes.push({ x, y, seen: false, ok: field.has(x, y) && field.has(x, y + 1) });
      }
    for (let i = 0; i < 3; i++) this.lamps.push({ x: at.x + (i - 1) * sx * 1.5, y: at.y - sy * 1.5 - 1.2 });
    this.hide();
  }
  /** Les deux interrupteurs, ailleurs : le premier n'importe où, le second contre lui. */
  private next(i: number): number[] {
    const [c, r] = [i % COLS, Math.floor(i / COLS)];
    return [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS_E).map(([x, y]) => y * COLS + x).filter((n) => this.boxes[n].ok);
  }
  private hide(): void {
    const old = this.first;
    const can = this.boxes.map((_, i) => i).filter((i) => this.boxes[i].ok && this.next(i).length && (i !== old || this.boxes.length < 3));
    this.first = pick(can.length ? can : [0]);
    this.second = pick(this.next(this.first).length ? this.next(this.first) : [this.first]);
    this.found = false;
    for (const b of this.boxes) b.seen = false;
  }
  step(dt: number, raw: InputSample): void {
    this.swing = Math.max(0, this.swing - dt);
    for (const z of this.zaps) z.t += dt;
    this.zaps = this.zaps.filter((z) => z.t < 0.45);
    const i = this.boxes.map((b, n) => [b.ok ? dist(b, this.me) : Infinity, n] as const).filter(([d]) => d < 1.3).sort((p, q) => p[0] - q[0])[0]?.[1];
    const box = i === undefined ? null : this.boxes[i];
    this.ask = !box ? (this.found ? 'Le second est contre le premier' : 'Fouille les bornes : deux interrupteurs y sont cachés') : this.found && i === this.first ? 'Celui-là est ouvert' : box.seen ? 'Déjà fouillée' : '[E] Fouiller la borne';
    if (!box || i === undefined || !(raw.interact || raw.move >= 0) || this.swing > 0) return;
    this.swing = 0.35;
    if (this.found && i === this.first) return;
    if (!this.found) {
      if (i !== this.first) {
        box.seen = true;
        this.say(box, 'Rien…', '#c8c8d8');
        sfx('click');
        return;
      }
      this.found = true;
      this.say(box, 'Clic !', '#ffe85a');
      this.burst({ x: box.x, y: box.y - 0.6 }, BOLT, 14);
      this.s.toast('Un interrupteur ! Le second est juste à côté de lui');
      sfx('confirm');
      return;
    }
    const a = this.boxes[this.first];
    if (i === this.second) {
      // Le courant passe : une lampe s'allume.
      this.zaps.push({ a, b: box, t: 0 });
      this.gain(this.lamps[Math.min(this.lamps.length - 1, this.s.score)], 1, '#ffe85a');
      this.burst({ x: box.x, y: box.y - 0.6 }, BOLT, 20, 1.3);
      this.s.shake(0.15);
      moveSfx('electric', 'thunderbolt');
      if (this.s.score < this.s.sheet.goal) this.s.toast('Le courant passe ! Les interrupteurs se cachent ailleurs');
      this.hide();
      return;
    }
    // Le mauvais : tout se referme, et le premier change de place.
    this.zaps.push({ a, b: box, t: 0 });
    this.late(3, box);
    this.s.shake(0.1);
    moveSfx('electric', 'thunder-shock');
    this.s.toast('Bzzt ! Les verrous se referment… et l’interrupteur a bougé');
    this.hide();
  }
  things(): { y: number; draw(v: View): void }[] {
    return [
      ...this.boxes.filter((p) => p.ok).map((p) => ({
        y: p.y,
        draw: (v: View) => {
          shade(v, p.x, p.y, 0.9, 0.25);
          blit(v, this.s.atlas, CAMP_PROPS.pc, p.x, p.y, this.found && p === this.boxes[this.first] ? Math.round(Math.sin(this.t * 30)) : 0);
          // (Fouillée, vide : un rond gris au pied, pour ne pas y revenir.)
          if (p.seen) ring(v, p.x, p.y + 0.1, 0.6, 'rgba(150,150,170,0.85)', 1);
        },
      })),
      ...this.lamps.map((l) => ({ y: l.y, draw: (v: View) => blit(v, this.s.atlas, LAMP, l.x, l.y) })),
    ];
  }
  glow(v: View): void {
    const { b, camX, camY, k } = v;
    // Les lampes allumées : une par circuit fermé.
    this.lamps.forEach((l, n) => {
      if (n >= this.s.score) return;
      const g = b.createRadialGradient((l.x * TILE - camX) * k, ((l.y - 2.4) * TILE - camY) * k, 0, (l.x * TILE - camX) * k, ((l.y - 2.4) * TILE - camY) * k, 2.2 * TILE * k);
      g.addColorStop(0, 'rgba(255,240,150,0.75)');
      g.addColorStop(1, 'rgba(255,240,150,0)');
      b.fillStyle = g;
      b.fillRect(((l.x - 2.2) * TILE - camX) * k, ((l.y - 4.6) * TILE - camY) * k, 4.4 * TILE * k, 4.4 * TILE * k);
    });
    if (this.found) {
      const p = this.boxes[this.first];
      ring(v, p.x, p.y, 1.1 + 0.2 * ((this.t * 2) % 1), `rgba(255,232,90,${1 - ((this.t * 2) % 1)})`, 2);
    }
    for (const z of this.zaps) {
      for (const [w, s] of [[5, 'rgba(255,210,40,0.55)'], [2, '#fffbe0']] as const) {
        b.strokeStyle = s;
        b.lineWidth = w * k;
        b.beginPath();
        const n = 8;
        for (let i = 0; i <= n; i++) {
          const j = i === 0 || i === n ? 0 : 0.4;
          const [x, y] = [z.a.x + ((z.b.x - z.a.x) * i) / n + rand(-j, j), z.a.y - 0.8 + ((z.b.y - z.a.y) * i) / n + rand(-j, j)];
          if (i) b.lineTo((x * TILE - camX) * k, (y * TILE - camY) * k);
          else b.moveTo((x * TILE - camX) * k, (y * TILE - camY) * k);
        }
        b.stroke();
      }
    }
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

// ── Sol : le trésor ──

const HEAT = [
  { d: 1.3, word: 'Tu brûles !', color: '255,70,40', every: 0.16 },
  { d: 3.2, word: 'Très chaud', color: '255,140,50', every: 0.3 },
  { d: 6, word: 'Chaud', color: '255,205,80', every: 0.5 },
  { d: 10, word: 'Tiède', color: '190,230,170', every: 0.8 },
  { d: Infinity, word: 'Froid', color: '110,180,255', every: 1.2 },
] as const;
const LOOT = ['RELICCOPPER', 'STARPIECE', 'PEARL', 'RELICCROWN'] as const;
/** Rien n'est visible : on cherche à l'oreille et à la couleur de ses pas. */
export class Tresor extends Game {
  private at: Pt = { x: 0, y: 0 };
  private beat = 0;
  private waves: (Pt & { t: number; c: string; r: number })[] = [];
  private level = -1;
  private holes: (Pt & { t: number; loot: string | null })[] = [];

  begin(): void {
    this.bury();
  }
  private bury(): void {
    // (Jamais aux pieds du référent : y creuser, ce serait lui dire qu'on s'arrête.)
    this.at = this.s.field.spot({ from: [...this.holes, this.s.keeper], gap: 4, near: this.me, min: 7, max: 15, roomy: 0.8 });
    this.level = -1;
  }
  step(dt: number, raw: InputSample): void {
    const d = dist(this.at, this.me);
    const i = HEAT.findIndex((h) => d < h.d);
    const h = HEAT[i];
    if (i !== this.level) {
      this.level = i;
      this.say(this.me, h.word, `rgb(${h.color})`);
    }
    if ((this.beat -= dt) <= 0) {
      this.beat = h.every;
      this.waves.push({ x: this.me.x, y: this.me.y, t: 0, c: h.color, r: 1.2 + i * 0.35 });
      sfx('click');
    }
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter((w) => w.t < 0.7);
    for (const o of this.holes) o.t += dt;
    this.ask = '[E] Creuser';
    if (!raw.interact) return;
    this.me.playAction(['Strike', 'Attack'], 0);
    this.burst(this.me, ['#e8cc90', '#c8a468', '#fff0c8'], 16, 1.2);
    const found = i === 0;
    const loot = found ? pick(LOOT) : null;
    this.holes.push({ x: found ? this.at.x : this.me.x, y: found ? this.at.y : this.me.y, t: 0, loot });
    if (this.holes.length > 14) this.holes.shift();
    if (!found) return this.late(3, this.me);
    this.gain(this.at);
    sfx('loot');
    this.bury();
  }
  floor(v: View): void {
    const { b, camX, camY, k } = v;
    for (const o of this.holes) {
      for (const [r, c] of [[0.62, '#e2c487'], [0.5, '#8a6a3e'], [0.36, '#4c3820']] as const) {
        b.fillStyle = c;
        b.beginPath();
        b.ellipse((o.x * TILE - camX) * k, (o.y * TILE - camY) * k, r * TILE * k, r * 0.55 * TILE * k, 0, 0, Math.PI * 2);
        b.fill();
      }
    }
    for (const w of this.waves) ring(v, w.x, w.y, w.r * (0.3 + (w.t / 0.7) * 1.1), `rgba(${w.c},${0.9 * (1 - w.t / 0.7)})`, 2);
  }
  things(): { y: number; draw(v: View): void }[] {
    return this.holes
      .filter((o) => o.loot && o.t < 1.1)
      .map((o) => ({ y: o.y + 0.5, draw: (v: View) => drawIcon(v, o.loot!, o.x, o.y, 0.4 + Math.sin(Math.min(1, o.t * 2) * Math.PI * 0.5) * 1.1, 1, clamp((1.1 - o.t) * 4, 0, 1)) }));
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
export class Glace extends Game {
  private cracks = new Map<number, Crack>();
  private gems: (Pt & { age: number })[] = [];
  private last = -1;
  private safe: Pt = { x: 0, y: 0 };
  private ice: Pt[] = [];

  begin(): void {
    const { world } = this.s;
    this.ice = this.s.field.cells.filter((c) => world.ice?.[Math.floor(c.y) * world.w + Math.floor(c.x)]);
    this.safe = { x: this.me.x, y: this.me.y };
    for (let i = 0; i < 8; i++) this.seed();
  }
  private seed(): void {
    let best = pick(this.ice);
    let far = -1;
    for (let i = 0; i < 24; i++) {
      const c = pick(this.ice);
      const d = Math.min(3, ...this.gems.map((g) => dist(g, c))) - Math.max(0, dist(c, this.s.keeper) - 16) * 0.5 + (dist(c, this.me) < 3 ? -3 : 0);
      if (d > far) [best, far] = [c, d];
    }
    this.gems.push({ ...best, age: 0 });
  }
  step(dt: number): void {
    const { world } = this.s;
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
      if (dist(g, this.me) > 1.05) continue;
      this.gems.splice(this.gems.indexOf(g), 1);
      this.gain(g, 1, '#bff0ff');
      this.burst(g, ['#ffffff', '#bff0ff', '#7fd0ff'], 10);
      this.seed();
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
    return this.gems.map((g) => ({ y: g.y, draw: (v: View) => drawIcon(v, 'NEVERMELTICE', g.x, g.y, 0.15 + 0.08 * Math.sin(this.t * 3 + g.x), 0.85, Math.min(1, g.age * 3)) }));
  }
}
