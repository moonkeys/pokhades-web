import { moveSfx, sfx } from '../../audio/audio';
import { dirFromVector, type Actor } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { CAVE, PROPS, TILE, VALLEY_ART } from '../../world/tiles';
import { ROCK_ROOM, SLABS } from '../../world/trialrooms';
import { blit, clamp, dist, drawObject, essObject, Game, heart, pick, rand, ring, shade, type Pt, type View } from './kit';
import { drawPointer } from '../../render/marker';

// Les jeux de tête et de nerfs (18 décembre 2026) : la Falaise des Ténèbres, la Fontaine, la tombe du Sanctuaire, la
// grotte de l'Éboulis.

// ── Ténèbres : les voleurs ──

const THIEF = 215;
const GUARD = 262;
const THIEVES = 6;
// (Plus lents, plus las, plus faciles à saisir, 21 décembre 2026, quatrième retour du joueur : « impossible à attraper, les
// Farfuret », « le jeu est un peu impossible à faire ». Ils filaient presque aussi vite que nous, esquivaient chaque dash et
// s'effaçaient en moins de deux secondes.)
/** La lueur autour de soi (cases) : hors d'elle, on ne voit que des yeux. */
const LIGHT = 6.2;
/** Un Farfuret qui nous voit fuit à ce pas (le joueur en fait 9,4), s'essouffle, et s'efface dans l'ombre au bout de `SLIP` s. */
const RUN = 6.6;
const TIRED = 4.2;
const SLIP = 3.6;
/** Un dash qui arrive : une fois sur trois, il fait un pas de côté ; puis il lui faut `DODGE` s pour recommencer. */
const DODGE = 4;
/** Acculé (plus de place devant lui) : il reste sonné, à prendre. */
const DAZE = 1.1;
interface Thief {
  a: Actor;
  to: Pt;
  wait: number;
  /** Depuis quand il fuit. */
  fled: number;
  /** Prêt à esquiver quand ça tombe à zéro. */
  dodge: number;
  /** Sonné, acculé : il ne bouge plus. */
  daze: number;
  caught: boolean;
}
interface Guard {
  a: Actor;
  /** Sa ronde : deux bouts, et où il en est. */
  path: [Pt, Pt];
  u: number;
  dir: number;
  /** Il nous a flairé : il charge, jusqu'à… */
  hunt: number;
  /** Après une morsure, il retourne à sa ronde un moment. */
  rest: number;
}
/**
 * De l'autre côté de l'arche de Noctali (21 décembre 2026, refait : « le truc des gemmes, c'est pas très agréable », « on
 * peut trouver un meilleur jeu ») : une forêt dans le noir, une lueur autour de soi. Des Farfuret lui ont volé ses gemmes ;
 * ils se baladent, on ne voit que leurs yeux. Qui entre dans la lueur fuit, puis se fond dans l'ombre ailleurs : il faut
 * l'acculer, ou le rattraper d'un dash. Deux Grahyèna font leur ronde, et chargent qui passe trop près.
 */
export class Voleurs extends Game {
  private thieves: Thief[] = [];
  private guards: Guard[] = [];

  begin(): void {
    const { field, keeper } = this.s;
    for (let i = 0; i < THIEVES; i++) {
      const at = field.spot({ from: [keeper, this.me, ...this.thieves.map((t) => t.a)], gap: 6, near: keeper, min: 6, max: 16 });
      this.thieves.push({ a: this.cast(THIEF, at, pick([0, 2, 4, 6])), to: at, wait: rand(0, 2), fled: 0, dodge: 0, daze: 0, caught: false });
    }
    for (let i = 0; i < 2; i++) {
      const a = field.spot({ from: [keeper, this.me, ...this.guards.map((g) => g.path[0])], gap: 8, near: keeper, min: 6, max: 13 });
      const b = field.spot({ near: a, min: 7, max: 11 });
      this.guards.push({ a: this.cast(GUARD, a), path: [a, b], u: Math.random(), dir: 1, hunt: 0, rest: 0 });
    }
  }
  step(dt: number): void {
    const { field } = this.s;
    for (const t of this.thieves) {
      if (t.caught) continue;
      const a = t.a;
      const d = dist(a, this.me);
      t.dodge = Math.max(0, t.dodge - dt);
      t.daze = Math.max(0, t.daze - dt);
      // Un dash qui fonce sur lui : un pas de côté, en travers (une fois sur trois, toutes les DODGE s au plus).
      if (this.me.dashT > 0 && d < 2.4 && t.dodge <= 0 && t.daze <= 0) {
        t.dodge = DODGE;
        if (Math.random() > 0.34) continue;
        const [ux, uy] = [(a.x - this.me.x) / Math.max(d, 0.01), (a.y - this.me.y) / Math.max(d, 0.01)];
        const side = Math.random() < 0.5 ? 1 : -1;
        this.s.field.slide(a, -uy * side * 1.9, ux * side * 1.9);
        a.playAction(['Hop'], 0);
        this.say(a, 'Raté !', '#c8a0ff');
        continue;
      }
      // Pris : au contact, un peu plus large d'un dash.
      if (d < (this.me.dashT > 0 ? 1.35 : 1.0)) {
        t.caught = true;
        a.playAction(['Hurt'], 0);
        this.burst(a, ['#c8a0ff', '#ffffff', '#5a3aa0'], 16, 1.2);
        this.s.fx.poof(a.x, a.y);
        this.dismiss(a);
        this.gain(a, 1, '#d8c0ff');
        sfx('loot');
        continue;
      }
      if (t.daze > 0) {
        a.moving = false;
        continue;
      }
      if (d < LIGHT) {
        // Vu : il file droit devant lui, en crochet. Trop longtemps traqué, il s'efface et reparaît loin.
        if ((t.fled += dt) > SLIP) {
          this.s.fx.poof(a.x, a.y);
          const to = field.spot({ from: [this.me], gap: 11, near: this.me, min: 11, max: 20 });
          [a.x, a.y, a.prevX, a.prevY] = [to.x, to.y, to.x, to.y];
          t.to = to;
          t.fled = 0;
          moveSfx('dark', 'feint-attack');
          continue;
        }
        const want = Math.atan2(a.y - this.me.y, a.x - this.me.x) + Math.sin(this.t * 4 + a.x * 3) * 0.6;
        let best = want;
        let off = Infinity;
        for (let i = 0; i < 16; i++) {
          const g = want + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 8;
          const o = Math.abs(((g - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (o < off && field.has(a.x + Math.cos(g) * 0.9, a.y + Math.sin(g) * 0.9)) [best, off] = [g, o];
        }
        // (Au début il file ; au bout d'une seconde, il s'essouffle.)
        const pace = t.fled < 1 ? RUN : TIRED;
        // Plus de place devant lui (rien de libre à moins d'un quart de tour) : acculé, il reste sonné.
        if (off > Math.PI / 2.2 || this.walk(a, Math.cos(best) * pace * dt, Math.sin(best) * pace * dt)) {
          t.daze = DAZE;
          this.say(a, '@_@', '#c8a0ff');
        }
        t.to = { x: a.x, y: a.y };
        continue;
      }
      t.fled = Math.max(0, t.fled - dt * 0.5);
      // Dans le noir, il se balade : quelques pas, une pause, ailleurs.
      if ((t.wait -= dt) > 0) {
        a.moving = false;
        continue;
      }
      const dd = dist(a, t.to);
      if (dd < 0.3 || this.walk(a, ((t.to.x - a.x) / dd) * 2.2 * dt, ((t.to.y - a.y) / dd) * 2.2 * dt)) {
        a.moving = false;
        t.wait = rand(0.4, 1.8);
        const to = { x: a.x + rand(-5, 5), y: a.y + rand(-4, 4) };
        if (field.has(to.x, to.y)) t.to = to;
      }
    }
    for (const g of this.guards) {
      const a = g.a;
      const d = dist(a, this.me);
      g.rest = Math.max(0, g.rest - dt);
      if (d < 3.6 && g.hunt <= 0 && g.rest <= 0) {
        g.hunt = 2.4;
        this.say(a, '!', '#ff5a5a');
        moveSfx('dark', 'bite');
      }
      if (g.hunt > 0) {
        g.hunt -= dt;
        this.walk(a, ((this.me.x - a.x) / Math.max(d, 0.01)) * 6.8 * dt, ((this.me.y - a.y) / Math.max(d, 0.01)) * 6.8 * dt);
        if (d < 0.85 && this.hurt('#ff5a5a')) {
          g.hunt = 0;
          g.rest = 3;
          a.playAction(['Attack'], 0);
          // (Il nous repousse un peu : on repart.)
          const [ux, uy] = [(this.me.x - a.x) / Math.max(d, 0.01), (this.me.y - a.y) / Math.max(d, 0.01)];
          this.me.kbVx = ux * 9;
          this.me.kbVy = uy * 9;
          this.me.kbT = 0.18;
        }
        continue;
      }
      // Sa ronde, d'un bout à l'autre.
      const [p, q] = g.path;
      const span = Math.max(1, dist(p, q));
      g.u += (dt * g.dir * 2.4) / span;
      if (g.u > 1 || g.u < 0) g.dir = -g.dir;
      g.u = clamp(g.u, 0, 1);
      const to = { x: p.x + (q.x - p.x) * g.u, y: p.y + (q.y - p.y) * g.u };
      this.walk(a, to.x - a.x, to.y - a.y);
    }
    if (this.thieves.every((t) => t.caught)) this.over = true;
  }
  glow(v: View): void {
    // Le noir, sauf autour de soi ; puis ce qui y perce : les yeux, violets chez les voleurs, rouges chez les gardes.
    const { b, camX, camY, k } = v;
    const [W, H] = [b.canvas.width, b.canvas.height];
    const [px, py] = [(this.me.x * TILE - camX) * k, ((this.me.y - 0.5) * TILE - camY) * k];
    const r = LIGHT * TILE * k * (1 + 0.03 * Math.sin(this.t * 2.3));
    const g = b.createRadialGradient(px, py, r * 0.55, px, py, r);
    g.addColorStop(0, 'rgba(6,4,14,0)');
    g.addColorStop(1, 'rgba(6,4,14,0.94)');
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
    b.fillStyle = 'rgba(6,4,14,0.94)';
    b.beginPath();
    b.rect(0, 0, W, H);
    b.arc(px, py, r, 0, Math.PI * 2, true);
    b.fill();
    const eyes = (a: Actor, c: string) => {
      if (dist(a, this.me) < LIGHT * 0.8) return;
      const blink = Math.sin(this.t * 2 + a.x * 5) > 0.96;
      if (blink) return;
      const [ex, ey] = [(a.x * TILE - camX) * k, ((a.y - 0.75) * TILE - camY) * k];
      // (Deux yeux de trois pixels, et leur halo : on les repère de loin.)
      b.fillStyle = c.replace('rgb', 'rgba').replace(')', ',0.22)');
      b.fillRect(Math.round(ex - 7 * k), Math.round(ey - 4 * k), Math.ceil(14 * k), Math.ceil(8 * k));
      b.fillStyle = c;
      for (const s of [-1, 1]) b.fillRect(Math.round(ex + s * 3.5 * k - 1.5 * k), Math.round(ey - 1.5 * k), Math.ceil(3 * k), Math.ceil(3 * k));
    };
    for (const t of this.thieves) if (!t.caught) eyes(t.a, 'rgb(224,176,255)');
    for (const gd of this.guards) eyes(gd.a, gd.hunt > 0 ? 'rgb(255,48,48)' : 'rgb(255,138,106)');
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
    this.marks = '♥♥♥';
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
      this.say(this.me, 'Raté', '#b8a8c8');
      this.run = 0;
      // (Plus difficile, 21 décembre 2026 : un cœur manqué coûte un cœur.)
      this.hurt('#ff6ab0');
    }
    this.notes = this.notes.filter((n) => !n.gone || this.t < n.at + 0.6);
    const h = Math.max(0, this.s.hearts);
    this.marks = '♥'.repeat(h) + '♡'.repeat(this.s.sheet.hearts - h) + (this.run >= 3 ? ` ♪×${this.run}` : '');
    // Mélodelfe mène la danse.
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
      // Un pas dans le vide, quand rien n'arrive par là : un cœur aussi.
      this.run = 0;
      sfx('click');
      if (this.notes.some((n) => !n.gone && n.at - this.t < 0.6)) this.hurt('#ff6ab0');
      return;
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
/**
 * On pousse, on ne tire pas. Les salles se suivent, un rocher de plus toutes les deux.
 * (21 décembre 2026, quatrième retour du joueur : « je comprends pas ce qu'il faut faire, il faudrait pouvoir comprendre sans
 * lire », « t'as pas pris les gros sprites de rochers […] les rochers que tu peux bouger avec Force », « c'est une vraie
 * énigme, faut un peu réfléchir, c'est cool », « c'est bien de pas pouvoir le tirer vers soi ». Les rochers sont ceux de
 * Force, d'Essentials ; une flèche sautille sur chaque dalle vide ; un rocher coincé dans un coin le dit, et la salle se remet
 * en place d'un [E].)
 */
export class Rochers extends Game {
  private level!: Level;
  private blocks: Block[] = [];
  private depth = 0;
  private press = 0;
  private done = 0;
  /** Les dalles prises dans la salle. */
  private set = 0;
  /** Un rocher hors de sa dalle est coincé dans un coin : plus moyen de le sortir. */
  private stuck = false;

  begin(): void {
    essObject('Object boulder');
    this.next();
  }
  private get origin(): Pt {
    const { hub } = this.s.world;
    return { x: hub.x + ROCK_ROOM.x, y: hub.y + ROCK_ROOM.y };
  }
  private next(): void {
    this.level = makeLevel(Math.min(4, 1 + Math.ceil(this.depth / 2) + (this.depth ? 0 : 1)));
    this.depth++;
    this.reset();
  }
  private reset(): void {
    this.blocks = this.level.blocks.map((i) => ({ c: i % C, r: Math.floor(i / C), from: { x: i % C, y: Math.floor(i / C) }, u: 1 }));
    this.set = 0;
    this.marks = `0/${this.level.goals.length} dalles`;
    this.done = 0;
    this.stuck = false;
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
    this.ask = this.stuck ? 'Coincé ! [E] remet la salle en place' : 'Pousse les rochers sur les dalles · [E] recommencer';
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
    // (Coincé : contre deux bords qui se touchent, murs, piles de pierres ou bords de la salle, et pas sur sa dalle.)
    const wallAt = (c: number, r: number) => c < 0 || r < 0 || c >= C || r >= R || this.level.walls[r * C + c];
    const was0 = this.stuck;
    this.stuck = this.blocks.some((b) => !this.level.goals.includes(b.r * C + b.c) && (wallAt(b.c - 1, b.r) || wallAt(b.c + 1, b.r)) && (wallAt(b.c, b.r - 1) || wallAt(b.c, b.r + 1)));
    if (this.stuck && !was0) {
      this.say(this.mid(c2, r2), 'Coincé !', '#ff9a7a');
      sfx('buzzer');
    }
    const was = this.set;
    this.set = set;
    this.marks = `${set}/${this.level.goals.length} dalles`;
    if (set > was) {
      sfx('statUp');
      this.burst(this.mid(c2, r2), ['#ffe27a', '#ffffff'], 16);
    }
    if (set < this.level.goals.length) return;
    this.done = 0.01;
    this.gain(this.me, 1, '#ffe27a');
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
      // (Le rocher de Force d'Essentials, deux cases de large ; l'ancien, tant que sa planche charge.)
      out.push({ y: p.y + 0.9, draw: (v) => (shade(v, p.x, p.y + 0.75, 1.05), essObject('Object boulder') ? drawObject(v, 'Object boulder', 0, 0, p.x, p.y + 1.05, 2) : blit(v, this.s.atlas, PROPS.boulder[0], p.x, p.y + 0.98)) });
    }
    return out;
  }
  glow(v: View): void {
    for (const [n, i] of this.level.goals.entries()) {
      const p = this.mid(i % C, Math.floor(i / C));
      if (this.blocks.some((b) => b.r * C + b.c === i)) continue;
      ring(v, p.x, p.y, 0.9 + 0.1 * Math.sin(this.t * 3), 'rgba(255,214,90,0.5)');
      // Une flèche sur chaque dalle vide : c'est là qu'un rocher doit aller.
      drawPointer(v.b, v.camX, v.camY, v.k, p.x, p.y - 1.1, this.t + n * 0.4, '#ffe27a', 0.9);
    }
  }
}
