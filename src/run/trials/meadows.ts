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
/** Le bélier : Moumouflon, l'évolution de Moumouton. Puis le chien de berger : Mastouffe. */
const RAM = 832;
const DOG = 508;
const FLOCK = 6;
/** L'enclos qu'on bâtit quand l'habitat n'en a pas : sept cases sur cinq, au nord du référent, ouvert de trois cases au sud. */
const PEN = { w: 7, h: 5, gate: 3, up: 7 } as const;
/** Ils fuient qui approche à moins de `SCARE` cases, à ce pas ; le joueur en fait 9,4. Un dash les affole plus loin. */
const SCARE = 3.2;
const FLEE = 6.4;
const STROLL = 1.5;
/** Assommé, il dort tant de secondes (moins à chaque palier), puis se relève et file. */
const KO = 7;
const HIT = 1.35;
/** Porté, il se débat : il saute du dos au bout de tant de secondes (moins à chaque palier). */
const GRIP = 9;
/** Le bélier : il vise (s), fonce à ce pas, puis reste étourdi (s). */
const AIM = 0.75;
const CHARGE = 11.5;
const DAZE = 1.4;
/** Le chien : son pas (le joueur fait 9,4 ; chargé, un peu moins). */
const HOUND = 6.2;

interface Sheep {
  a: Actor;
  /** Où il flâne ; il y va, s'arrête, repart ailleurs. */
  to: Pt;
  wait: number;
  panic: number;
  /** Rentré : il ne ressort plus. */
  home: boolean;
  /** Assommé : les secondes de sommeil qui restent (0 : debout). */
  ko: number;
  /** Le prochain « Bêê ! » (il ne bêle pas à chaque pas). */
  bleat: number;
}
/** Ceux qui défendent le troupeau : le bélier qui charge, le chien qui mord et réveille les assommés. */
interface Guard {
  a: Actor;
  kind: 'ram' | 'dog';
  state: 'roam' | 'aim' | 'charge' | 'daze' | 'ko';
  t: number;
  /** La charge : sa direction. */
  vx: number;
  vy: number;
  to: Pt;
  /** Coups reçus : deux, et il tombe K.O. */
  hits: number;
}
/**
 * Le troupeau (18 décembre 2026 ; refait le 21 : « impossible à jouer ») : Moumouton se baladent dans le pré ; on les rentre à
 * l'enclos. Un mouton fuit droit devant soi : on peut le pousser. Ou bien on l'assomme (« tu tapes le mouton, il est KO,
 * sprite du KO, et après tu peux le porter avec ton Pokémon ») : une attaque ou un dash l'endort (sa pose Sleep de PMD) ;
 * [E] le charge sur son dos ; on le pose en entrant dans l'enclos.
 *
 * Sur place, au pré clos de la ferme (21 décembre 2026, troisième retour : « le jeu soit sur la zone de gauche que tu as
 * améliorée ») : l'enclos est celui du décor (Stage.pen), sa porte à l'est. Et ça se corse au fil des moutons (« au fur et à
 * mesure, les moutons qui nous attaquent, ou les évolutions de moutons, un Pokémon berger qui nous attaque… en fonction des
 * niveaux ; là, t'as juste à courir, il y a très peu de réactions du mouton ») :
 *  - les moutons bêlent quand on approche, se débattent sur le dos (on n'a que quelques secondes), dorment moins longtemps ;
 *  - au deuxième rentré, Moumouflon arrive : il vise, puis charge en ligne droite ; touché, un cœur, et l'on lâche son
 *    mouton. Après sa charge, il reste étourdi : c'est le moment de l'assommer ;
 *  - au quatrième, Mastouffe, le chien de berger : il court après qui porte un mouton, mord, et réveille les assommés.
 */
export class Troupeau extends Game {
  private flock: Sheep[] = [];
  private guards: Guard[] = [];
  /** Le coin nord-ouest de l'enclos (cases entières), sa taille. */
  private pen: { x: number; y: number; w: number; h: number } = { x: 0, y: 0, w: PEN.w, h: PEN.h };
  /** Sa porte, où l'on vise. */
  private gate: Pt = { x: 0, y: 0 };
  /** Les barrières qu'on a posées (l'enclos bâti) ; rien quand l'habitat a le sien. */
  private fence: number[] = [];
  /** Le palier : 0, puis 1 (le bélier), puis 2 (le chien). */
  private level = 0;

  begin(): void {
    const { field, keeper, world, pen } = this.s;
    if (pen) {
      this.pen = { x: pen.x, y: pen.y, w: pen.w, h: pen.h };
      this.gate = { ...pen.gate };
    } else this.build();
    void world;
    for (let i = 0; i < FLOCK; i++) {
      let at = field.spot({ from: [this.gate, keeper, this.me, ...this.flock.map((f) => f.a)], gap: 4, near: this.gate, min: 8, max: 20 });
      // (Pas dans l'enclos, ni au potager de baies, derrière sa barrière, au nord de la bergerie.)
      const bad = (p: Pt) => this.inside(p) || (!!pen && p.y < this.pen.y);
      for (let k = 0; k < 12 && bad(at); k++) at = field.spot({ from: [this.gate, keeper, this.me], gap: 4, near: this.gate, min: 8, max: 22 });
      this.flock.push({ a: this.cast(SHEEP, at, pick([0, 2, 4, 6]), ['Sleep']), to: at, wait: rand(0, 2), panic: 0, home: false, ko: 0, bleat: rand(0, 2) });
    }
  }
  /** L'enclos de barrières blanches, bâti au nord du référent (l'ancien terrain, ou un habitat sans pré clos). */
  private build(): void {
    const { field, keeper, world } = this.s;
    this.pen = { x: Math.floor(keeper.x) - Math.floor(PEN.w / 2), y: Math.floor(keeper.y) - PEN.up - PEN.h, w: PEN.w, h: PEN.h };
    const { x: x0, y: y0 } = this.pen;
    this.gate = { x: x0 + PEN.w / 2, y: y0 + PEN.h - 0.4 };
    for (let x = x0; x < x0 + PEN.w; x++)
      for (let y = y0; y < y0 + PEN.h; y++) {
        const edge = x === x0 || x === x0 + PEN.w - 1 || y === y0 || y === y0 + PEN.h - 1;
        const gate = y === y0 + PEN.h - 1 && Math.abs(x - (x0 + (PEN.w - 1) / 2)) <= (PEN.gate - 1) / 2;
        const i = y * world.w + x;
        if (edge && !gate) {
          this.fence.push(i);
          world.blocked[i] = 1;
          field.cut(i);
        } else field.add(i);
      }
  }
  end(): void {
    for (const i of this.fence) this.s.world.blocked[i] = 0;
  }
  private get mid(): Pt {
    return { x: this.pen.x + this.pen.w / 2, y: this.pen.y + this.pen.h / 2 };
  }
  private inside(p: Pt): boolean {
    return p.x > this.pen.x + 1 && p.x < this.pen.x + this.pen.w - 1 && p.y > this.pen.y + 1.2 && p.y < this.pen.y + this.pen.h - 0.6;
  }
  /** Celui qu'on porte, et ce qu'il tiendra encore sur le dos. */
  private held: Sheep | null = null;
  private grip = 0;
  /** Le coup part une fois par pression (une attaque, [E]). */
  private swing = 0;
  private knock(f: Sheep): void {
    f.ko = KO - this.level * 1.5;
    f.panic = 0;
    f.a.moving = false;
    f.a.setPose(['Sleep', 'Hurt']);
    f.a.flash = { color: '#ffffff', t: 0.2, dur: 0.2, alpha: 0.9 };
    this.burst({ x: f.a.x, y: f.a.y - 0.6 }, ['#ffe27a', '#ffffff', '#ffd040'], 10, 0.7);
    this.say(f.a, 'K.O. !', '#ffe27a');
    this.s.shake(0.12);
    sfx('hit');
  }
  private wake(f: Sheep): void {
    f.ko = 0;
    f.a.perch = 0;
    f.a.setPose(['Idle']);
    f.panic = 0.9;
    this.say(f.a, 'Bêê !');
  }
  /** On lâche celui qu'on porte : il tombe, encore K.O. un instant (ou réveillé, s'il s'est débattu). */
  private drop(awake: boolean): void {
    const h = this.held;
    if (!h) return;
    this.held = null;
    h.a.perch = 0;
    h.a.y += 0.4;
    if (awake) this.wake(h);
    else h.ko = 1.5;
  }
  /** Un palier de plus : quelqu'un vient défendre le troupeau. */
  private arrive(kind: Guard['kind']): void {
    const at = this.s.field.spot({ from: [this.me, this.gate], gap: 7, near: this.me, min: 9, max: 16 });
    const a = this.cast(kind === 'ram' ? RAM : DOG, at, 0, ['Sleep', 'Walk']);
    this.guards.push({ a, kind, state: 'roam', t: rand(1, 2), vx: 0, vy: 0, to: at, hits: 0 });
    this.burst(at, ['#ffffff', '#f4ecd8', '#d8ccb0'], 14);
    this.s.toast(kind === 'ram' ? 'Moumouflon défend le troupeau : gare à sa charge !' : 'Mastouffe, le chien de berger, arrive !', kind === 'ram' ? 'LE BÉLIER' : 'LE BERGER');
    sfx('alert');
  }
  step(dt: number, raw: InputSample): void {
    const { field } = this.s;
    const dashing = this.me.dashT > 0;
    const scare = dashing ? SCARE * 1.8 : SCARE;
    this.swing = Math.max(0, this.swing - dt);
    const press = (raw.move >= 0 || raw.interact) && this.swing <= 0;
    // Les paliers, au fil des moutons rentrés.
    const level = this.s.score >= 4 ? 2 : this.s.score >= 2 ? 1 : 0;
    if (level > this.level) {
      this.level = level;
      this.arrive(level === 1 ? 'ram' : 'dog');
    }
    // Porté : sur le dos du joueur, il se débat ; en entrant dans l'enclos (ou contre sa porte), on le pose.
    const h = this.held;
    if (h) {
      [h.a.x, h.a.y, h.a.prevX, h.a.prevY] = [this.me.x, this.me.y + 0.05, this.me.prevX, this.me.prevY + 0.05];
      h.a.perch = 15;
      h.a.dir = this.me.dir;
      h.ko = KO;
      this.grip -= dt;
      // (Il gigote, à la fin.)
      if (this.grip < 2.5) h.a.x += Math.sin(this.t * 40) * 0.08;
      if (this.inside(this.me) || dist(this.me, this.gate) < 1.4) {
        this.held = null;
        h.a.perch = 0;
        h.a.x = clamp(this.me.x, this.pen.x + 1.5, this.pen.x + this.pen.w - 1.5);
        h.a.y = clamp(this.me.y, this.pen.y + 1.6, this.pen.y + this.pen.h - 1);
        h.ko = 1.2;
      } else if (this.grip <= 0) {
        this.drop(true);
        sfx('flee');
      } else if (press) {
        this.swing = 0.3;
        this.drop(false);
        sfx('click');
      }
    }
    const guard = this.guards.filter((g) => g.state !== 'ko' && dist(g.a, this.me) < HIT + 0.2).sort((p, q) => dist(p.a, this.me) - dist(q.a, this.me))[0];
    const near = this.held ? null : this.flock.filter((f) => !f.home && dist(f.a, this.me) < HIT).sort((p, q) => dist(p.a, this.me) - dist(q.a, this.me))[0];
    this.ask = this.held ? 'Porte-le dans l’enclos, vite : il se débat · [E] le poser' : near ? (near.ko > 0 ? '[E] Le porter' : '[E] ou attaque : l’assommer') : guard ? 'Attaque : assomme-le' : '';
    if (guard && press && !near) {
      this.swing = 0.3;
      this.me.playAction(['Attack'], 0);
      this.strike(guard);
    } else if (near && press) {
      this.swing = 0.3;
      if (near.ko > 0) {
        this.held = near;
        this.grip = GRIP - this.level * 2;
        sfx('confirm');
      } else {
        this.me.playAction(['Attack'], 0);
        this.knock(near);
      }
    }
    this.herd(dt, dashing, scare);
    for (const g of this.guards) this.defend(g, dt, dashing);
    void field;
  }
  /** Les moutons : ils broutent, fuient, dorment, bêlent. */
  private herd(dt: number, dashing: boolean, scare: number): void {
    const { field } = this.s;
    const flee = FLEE * (1 + this.level * 0.12);
    for (const f of this.flock) {
      const a = f.a;
      const d = dist(a, this.me);
      if (f === this.held) continue;
      f.bleat -= dt;
      if (f.ko > 0) {
        // (Un dash ne réveille pas : il dort, on le ramasse.)
        if ((f.ko -= dt) <= 0) this.wake(f);
        else {
          a.moving = false;
          if (!f.home && this.inside(a)) this.enter(f);
          continue;
        }
      }
      // Un dash en plein dedans : assommé.
      if (dashing && !f.home && d < 1) {
        this.knock(f);
        continue;
      }
      f.panic = Math.max(0, f.panic - dt);
      if (d < scare && !f.home) {
        if (f.panic <= 0 && f.bleat <= 0) {
          this.say(a, 'Bêê !');
          f.bleat = rand(2.5, 4);
        }
        f.panic = dashing ? 0.9 : 0.4;
      }
      if (f.panic > 0) {
        // Droit devant soi, un peu de travers, un peu vers les autres ; contre un bord, la direction libre la plus proche.
        const u = Math.max(0.01, d);
        let [vx, vy] = [(a.x - this.me.x) / u, (a.y - this.me.y) / u];
        for (const o of this.flock) {
          if (o === f || o.home) continue;
          const od = dist(o.a, a);
          if (od < 0.9) [vx, vy] = [vx + (a.x - o.a.x) * 0.9, vy + (a.y - o.a.y) * 0.9];
          else if (od < 5) [vx, vy] = [vx + ((o.a.x - a.x) / od) * 0.2, vy + ((o.a.y - a.y) / od) * 0.2];
        }
        const want = Math.atan2(vy, vx) + Math.sin(this.t * 3 + a.x) * 0.25;
        let best = want;
        let off = Infinity;
        for (let i = 0; i < 16; i++) {
          const g = want + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 8;
          const o = Math.abs(((g - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (o < off && field.has(a.x + Math.cos(g) * 0.9, a.y + Math.sin(g) * 0.9)) [best, off] = [g, o];
        }
        const pace = flee * (d < 1.6 ? 1.2 : 1);
        this.walk(a, Math.cos(best) * pace * dt, Math.sin(best) * pace * dt);
        f.to = { x: a.x, y: a.y };
        f.wait = rand(0.3, 1.2);
      } else if ((f.wait -= dt) < 0) {
        // Il se balade au hasard : quelques pas, une pause à brouter, ailleurs. (Rentré, il tourne dans l'enclos.)
        const dd = dist(a, f.to);
        if (dd < 0.3 || this.walk(a, ((f.to.x - a.x) / dd) * STROLL * dt, ((f.to.y - a.y) / dd) * STROLL * dt)) {
          a.moving = false;
          f.wait = rand(0.6, 2.4);
          const to = { x: a.x + rand(-4, 4), y: a.y + rand(-3, 3) };
          if (f.home ? this.inside(to) : field.has(to.x, to.y) && !this.inside(to)) f.to = to;
        }
      } else a.moving = false;
      if (!f.home && this.inside(a)) this.enter(f);
    }
  }
  /** Un coup sur un gardien : étourdi, il tombe du premier ; sinon, au deuxième. */
  private strike(g: Guard): void {
    g.hits++;
    g.a.flash = { color: '#ffffff', t: 0.2, dur: 0.2, alpha: 0.9 };
    sfx('hit');
    if (g.state !== 'daze' && g.hits < 2) {
      g.a.playAction(['Hurt'], 0);
      this.say(g.a, 'Grr !', '#ff9a7a');
      return;
    }
    g.state = 'ko';
    g.t = 4.5;
    g.hits = 0;
    g.a.moving = false;
    g.a.setPose(['Sleep', 'Hurt']);
    this.burst({ x: g.a.x, y: g.a.y - 0.6 }, ['#ffe27a', '#ffffff', '#ffd040'], 12, 0.8);
    this.say(g.a, 'K.O. !', '#ffe27a');
    this.s.shake(0.15);
  }
  /** Touché par un gardien : un cœur, et l'on lâche son mouton. */
  private bitten(g: Guard): void {
    if (!this.hurt()) return;
    this.say(this.me, g.kind === 'ram' ? 'Bam !' : 'Ouaf !', '#ff8a6a');
    if (this.held) this.drop(false);
    const d = Math.max(0.01, dist(g.a, this.me));
    this.s.field.slide(this.me, ((this.me.x - g.a.x) / d) * 1.2, ((this.me.y - g.a.y) / d) * 1.2);
  }
  private defend(g: Guard, dt: number, dashing: boolean): void {
    const a = g.a;
    const d = dist(a, this.me);
    g.t -= dt;
    if (g.state === 'ko') {
      a.moving = false;
      if (g.t <= 0) {
        g.state = 'roam';
        g.t = 1.5;
        a.setPose(['Idle']);
      }
      return;
    }
    // Un dash en plein dedans, pendant qu'il est étourdi : à terre.
    if (dashing && d < 1 && g.state === 'daze') return this.strike(g);
    if (g.kind === 'ram') {
      if (g.state === 'aim') {
        a.moving = false;
        a.dir = dirFromVector(this.me.x - a.x, this.me.y - a.y);
        if (g.t <= 0) {
          g.state = 'charge';
          g.t = 0.9;
          const u = Math.max(0.01, d);
          [g.vx, g.vy] = [(this.me.x - a.x) / u, (this.me.y - a.y) / u];
          sfx('dash');
        }
        return;
      }
      if (g.state === 'charge') {
        const bump = this.walk(a, g.vx * CHARGE * dt, g.vy * CHARGE * dt);
        if (d < 0.85) this.bitten(g);
        // Un mouton sur son chemin est bousculé, rien de plus.
        if (bump || g.t <= 0) {
          g.state = 'daze';
          g.t = DAZE;
          a.moving = false;
          a.playAction(['Hurt'], 0);
          this.say(a, '@_@', '#ffe27a');
          if (bump) this.s.shake(0.1);
        }
        return;
      }
      if (g.state === 'daze') {
        a.moving = false;
        if (g.t <= 0) [g.state, g.t] = ['roam', rand(1.2, 2.4)];
        return;
      }
      // Il broute près du troupeau ; on approche à moins de sept cases, il baisse la tête et vise.
      if (d < 7 && g.t <= 0) {
        g.state = 'aim';
        g.t = AIM;
        a.flash = { color: '#ff5a3a', t: AIM, dur: AIM, alpha: 0.5 };
        this.say(a, '!', '#ff5a3a');
        return;
      }
      this.wander(g, dt, 2);
      return;
    }
    // Le chien : il court après qui porte un mouton ; sinon, il va réveiller les assommés.
    if (g.state === 'daze') g.state = 'roam';
    const sleeper = this.flock.filter((f) => f !== this.held && !f.home && f.ko > 0).sort((p, q) => dist(p.a, a) - dist(q.a, a))[0];
    const target: Pt | null = this.held ? this.me : sleeper ? sleeper.a : null;
    if (!target) return this.wander(g, dt, 2.4);
    const td = Math.max(0.01, dist(a, target));
    this.walk(a, ((target.x - a.x) / td) * HOUND * dt, ((target.y - a.y) / td) * HOUND * dt);
    if (this.held && d < 0.8) this.bitten(g);
    else if (sleeper && !this.held && td < 0.8) {
      this.wake(sleeper);
      this.say(a, 'Ouaf !', '#ffe27a');
      a.playAction(['Hop'], 0);
    }
  }
  /** Un gardien qui flâne près du troupeau. */
  private wander(g: Guard, dt: number, pace: number): void {
    const a = g.a;
    const dd = dist(a, g.to);
    if (dd < 0.3 || this.walk(a, ((g.to.x - a.x) / dd) * pace * dt, ((g.to.y - a.y) / dd) * pace * dt)) {
      a.moving = false;
      const herd = this.flock.filter((f) => !f.home);
      const c = herd.length ? pick(herd).a : this.me;
      const to = { x: c.x + rand(-3, 3), y: c.y + rand(-2, 2) };
      if (this.s.field.has(to.x, to.y) && !this.inside(to)) g.to = to;
    }
  }
  private enter(f: Sheep): void {
    const a = f.a;
    f.home = true;
    f.panic = 0;
    // (Il allait ailleurs, dehors peut-être : désormais, il ne flâne que dans l'enclos.)
    f.to = { ...this.mid };
    if (f.ko <= 0) a.playAction(['Hop'], 0);
    this.burst(a, ['#ffffff', '#f4ecd8', '#d8ccb0'], 10);
    this.gain(a);
  }
  floor(v: View): void {
    // De la paille au sol de l'enclos bâti : on le voit d'un coup d'œil. (Le pré clos de la ferme a ses meules.)
    if (!this.fence.length) return;
    const { b, camX, camY, k } = v;
    b.fillStyle = 'rgba(236,196,92,0.42)';
    b.fillRect(Math.round(((this.pen.x + 1) * TILE - camX) * k), Math.round(((this.pen.y + 1) * TILE - camY) * k), Math.round((this.pen.w - 2) * TILE * k), Math.round((this.pen.h - 2) * TILE * k));
  }
  things(): { y: number; draw(v: View): void }[] {
    const [c, r] = FENCES.white.origin;
    const W = this.s.world.w;
    return this.fence.map((i) => {
      const [x, y] = [i % W, Math.floor(i / W)];
      const col = x === this.pen.x ? 0 : x === this.pen.x + this.pen.w - 1 ? 2 : 1;
      const row = y === this.pen.y ? 0 : y === this.pen.y + this.pen.h - 1 ? 2 : 1;
      return { y: y + 1, draw: (v: View) => this.tile(v, [c + col, r + row], x + 0.5, y + 0.5) };
    });
  }
  glow(v: View): void {
    // La porte : un rond qui brille, et une flèche quand on ne la voit pas.
    const { x: gx, y: gy } = this.gate;
    ring(v, gx, gy, 1.5 + 0.1 * Math.sin(this.t * 4), 'rgba(255,236,160,0.7)', 2);
    if (dist({ x: gx, y: gy }, this.me) > 9) point(v, this.me, { x: gx, y: gy }, '#ffe27a');
    // Ce qu'il tiendra encore sur le dos.
    if (this.held) gauge(v, this.me.x, this.me.y - 2.3, clamp(this.grip / (GRIP - this.level * 2), 0, 1), this.grip < 2.5 ? '#ff6a4a' : '#ffe27a');
    // Le bélier qui vise : un rond rouge à ses pieds, qui se resserre.
    for (const g of this.guards) if (g.state === 'aim') ring(v, g.a.x, g.a.y, 0.6 + (g.t / AIM) * 1.2, 'rgba(255,90,58,0.85)', 2);
  }
  private tile(v: View, [c, r]: Tile, x: number, y: number): void {
    v.b.drawImage(this.s.atlas, c * TILE, r * TILE, TILE, TILE, Math.round((x * TILE - 8 - v.camX) * v.k), Math.round((y * TILE - 8 - v.camY) * v.k), Math.ceil(TILE * v.k), Math.ceil(TILE * v.k));
  }
}

// ── Plante : le potager ──

const THIEF_WEED = 43;
const ROWS = 3;
/** Un Mystherbe qui sort de terre mange la récolte au bout de tant de secondes (de 2,5 à 1,5 à mesure). */
const MUNCH = 2.5;
const PULL = 1.4;
interface Crop extends Pt {
  /** Le Mystherbe sorti là, et depuis combien de temps il mange. */
  weed: Actor | null;
  munch: number;
  /** Mangée : elle repousse dans… */
  rest: number;
  pop: number;
  kind: number;
}
/**
 * Les Mystherbe au potager (21 décembre 2026, deuxième retour du joueur : « le potager, c'est pas top du tout, je comprends
 * pas le jeu », à propos du jeu d'arrosage). Plus de tonneau ni de soif : neuf plants en carré, et des Mystherbe qui sortent
 * de terre pour les manger. On court, on tire (une attaque, [E] ou un dash dessus) ; s'il a le temps de finir, le plant est
 * mangé, un cœur. Ils sortent de plus en plus vite, jusqu'à quatre à la fois. Ça se comprend d'un coup d'œil.
 */
export class Potager extends Game {
  private crops: Crop[] = [];
  private next = 1.2;
  private swing = 0;

  begin(): void {
    const { keeper, field } = this.s;
    // Le carré, au-dessus du référent ; trois cases entre deux plants.
    const at = field.spot({ near: { x: keeper.x, y: keeper.y - 5 }, min: 0, max: 3, roomy: 4.5 });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < ROWS; c++) this.crops.push({ x: at.x + (c - 1) * 3, y: at.y + (r - 1) * 2.6, weed: null, munch: 0, rest: 0, pop: 0, kind: (r + c) % 3 });
  }
  private pull(c: Crop): void {
    const w = c.weed!;
    c.weed = null;
    w.playAction(['Hurt'], 0);
    this.burst(c, ['#6a4a2a', '#8a6a40', ...LEAF], 14, 1.1);
    this.gain(c, 1, '#9fe870');
    sfx('hit');
    // (Il file hors du potager, et s'efface.)
    const run = { a: w, t: 0.5, vx: rand(-1, 1) * 6, vy: -4 };
    this.fleeing.push(run);
  }
  private fleeing: { a: Actor; t: number; vx: number; vy: number }[] = [];
  step(dt: number, raw: InputSample): void {
    this.swing = Math.max(0, this.swing - dt);
    const press = (raw.move >= 0 || raw.interact) && this.swing <= 0;
    const dashing = this.me.dashT > 0;
    // De 1,4 s entre deux sorties à 0,25 s ; jusqu'à quatre à la fois.
    const ramp = clamp(this.t / 30, 0, 1);
    const munch = MUNCH - ramp;
    const out = this.crops.filter((c) => c.weed).length;
    if ((this.next -= dt) <= 0 && out < 2 + Math.floor(ramp * 2.5)) {
      const free = this.crops.filter((c) => !c.weed && c.rest <= 0 && dist(c, this.me) > 1.6);
      if (free.length) {
        const c = pick(free);
        c.weed = this.cast(THIEF_WEED, c, 0);
        c.munch = 0;
        c.weed.playAction(['Hop'], 0);
        this.burst(c, ['#6a4a2a', '#8a6a40'], 8, 0.7);
      }
      this.next = rand(0.5, 1.4) * (1 - ramp * 0.5);
    }
    const near = this.crops.filter((c) => c.weed && dist(c, this.me) < PULL).sort((p, q) => dist(p, this.me) - dist(q, this.me))[0];
    this.ask = near ? '[E] ou attaque : arrache-le !' : 'Cours aux Mystherbe avant qu’ils mangent';
    if (near && press) {
      this.swing = 0.2;
      this.me.playAction(['Attack'], 0);
      this.pull(near);
    }
    for (const c of this.crops) {
      c.pop = Math.max(0, c.pop - dt * 3);
      if (c.rest > 0) {
        if ((c.rest -= dt) <= 0) c.pop = 1;
        continue;
      }
      if (!c.weed) continue;
      if (dashing && dist(c, this.me) < 0.9) {
        this.pull(c);
        continue;
      }
      c.munch += dt;
      c.weed.animT += dt;
      if (c.munch >= munch) {
        // Mangé : le plant disparaît, et repousse plus tard.
        this.dismiss(c.weed);
        c.weed = null;
        c.rest = 4;
        this.mercy = 0;
        this.hurt('#9fe870');
        this.burst(c, LEAF, 12);
      }
    }
    for (const f of this.fleeing) {
      f.t -= dt;
      f.a.x += f.vx * dt;
      f.a.y += f.vy * dt;
      f.a.moving = true;
      f.a.dir = dirFromVector(f.vx, f.vy);
      if (f.t <= 0) this.dismiss(f.a);
    }
    this.fleeing = this.fleeing.filter((f) => f.t > 0);
  }
  floor(v: View): void {
    // La terre retournée sous chaque plant.
    const { b, camX, camY, k } = v;
    for (const c of this.crops)
      for (const [r, col] of [[0.9, '#5a3a24'], [0.75, '#7a5232']] as const) {
        b.fillStyle = col;
        b.beginPath();
        b.ellipse((c.x * TILE - camX) * k, ((c.y - 0.05) * TILE - camY) * k, r * TILE * k, r * 0.55 * TILE * k, 0, 0, Math.PI * 2);
        b.fill();
      }
  }
  things(): { y: number; draw(v: View): void }[] {
    const g = CAMP_PROPS.garden;
    const { atlas } = this.s;
    return this.crops
      .filter((c) => c.rest <= 0 && !c.weed)
      .map((c) => ({ y: c.y, draw: (v: View) => blit(v, atlas, g.blooms[c.kind], c.x, c.y - c.pop * 0.25) }));
  }
  glow(v: View): void {
    // Celui qui va finir de manger : un cercle qui se resserre.
    const munch = MUNCH - clamp(this.t / 30, 0, 1);
    for (const c of this.crops) {
      if (!c.weed) continue;
      const u = c.munch / munch;
      ring(v, c.x, c.y, 1.2 - u * 0.7, u > 0.65 ? 'rgba(255,90,58,0.95)' : 'rgba(255,236,160,0.85)', 2);
      gauge(v, c.x, c.y - 1.5, 1 - u, u > 0.65 ? '#ff5a3a' : '#9fe870');
    }
  }
}

// ── Eau : les ballons ──

const HOOP = 1.05;
const JELLY = 72;
const BALL = 0.42;
/** Le lancer : sa vitesse (cases/s), sa hauteur de départ, la gravité ; il retombe au bout d'environ 0,8 s. */
const THROW = 10.5;
const LIFT = 0.9;
const LOB = 5.2;
const G = 13;
interface Ball extends Pt {
  vx: number;
  vy: number;
  /** En l'air : sa hauteur (cases) et sa vitesse verticale. */
  h: number;
  vh: number;
  spin: number;
  /** Il vient de passer : il disparaît, et revient. */
  gone: number;
  /** Lancé, il compte s'il passe le cerceau avant de toucher l'eau. */
  fly: boolean;
}
/**
 * Des ballons dans les cerceaux (21 décembre 2026, refait : « juste courir dans les ronds, c'est nul », « faire un truc où
 * tu lances des ballons dans les cerceaux »). Refait encore le soir même (« c'est injouable, c'est injouable ») : on ne
 * pousse plus un ballon en nageant (on ne savait jamais où il partait). On nage jusqu'à lui, on le prend en le touchant ;
 * on vise en nageant, une ligne de points montre où il ira ; une attaque, [E] ou un dash le lance en cloche. Passé dans le
 * cerceau, c'est un point, et le cerceau va ailleurs. Un Tentacool qui touche celui qui porte lui fait lâcher le ballon.
 */
export class Ballons extends Game {
  private balls: Ball[] = [];
  private hoop: Pt & { pop: number; to: Pt } = { x: 0, y: 0, pop: 0, to: { x: 0, y: 0 } };
  private jellies: { a: Actor; from: Pt; to: Pt; u: number; v: number }[] = [];
  private last: Pt = { x: 0, y: 0 };
  private held: Ball | null = null;
  /** Où l'on vise : le dernier sens de nage. */
  private aim: Pt = { x: 0, y: -1 };
  /** Un ballon lancé ne se reprend pas tout de suite. */
  private cool = 0;

  begin(): void {
    const { field } = this.s;
    this.last = { x: this.me.x, y: this.me.y };
    for (let i = 0; i < 3; i++) this.balls.push({ ...field.spot({ from: [this.me, ...this.balls], gap: 4, near: this.me, min: 2, max: 9, roomy: 1 }), vx: 0, vy: 0, h: 0, vh: 0, spin: 0, gone: 0, fly: false });
    this.move();
    for (let i = 0; i < 3; i++) {
      const from = field.spot({ from: [this.hoop, this.me, ...this.jellies.map((j) => j.from)], gap: 5 });
      const to = field.spot({ near: from, min: 4, max: 8 });
      const a = this.cast(JELLY, from);
      a.canSwim = a.swimming = true;
      a.swimBlend = 1;
      this.jellies.push({ a, from, to, u: Math.random(), v: 1 });
    }
  }
  /** Le cerceau va ailleurs : loin des ballons, pas collé à la berge, à portée de lancer du nageur. */
  private move(): void {
    const at = this.s.field.spot({ from: [this.hoop, this.me, ...this.balls], gap: 4, near: this.me, min: 4, max: 11, roomy: 1.6 });
    this.hoop = { ...at, pop: 0, to: at };
  }
  private drop(b: Ball): void {
    if (this.held === b) this.held = null;
    b.h = 0;
    b.vh = 0;
  }
  step(dt: number, raw: InputSample): void {
    const { field } = this.s;
    const [mvx, mvy] = [(this.me.x - this.last.x) / Math.max(dt, 1e-3), (this.me.y - this.last.y) / Math.max(dt, 1e-3)];
    this.last = { x: this.me.x, y: this.me.y };
    const sp = Math.hypot(mvx, mvy);
    if (sp > 1) this.aim = { x: mvx / sp, y: mvy / sp };
    this.cool = Math.max(0, this.cool - dt);
    this.hoop.pop = Math.min(1, this.hoop.pop + dt * 3);
    // Passé quatre ballons, le cerceau dérive, doucement (21 décembre 2026 : « un peu plus de difficulté »).
    const h = this.hoop;
    const drift = this.s.score < 4 ? 0 : 0.5 + 0.08 * this.s.score;
    const hd = dist(h, h.to);
    if (hd < 0.2) h.to = this.s.field.spot({ near: h, min: 2, max: 4, roomy: 1.6 });
    else if (drift) [h.x, h.y] = [h.x + ((h.to.x - h.x) / hd) * drift * dt, h.y + ((h.to.y - h.y) / hd) * drift * dt];
    for (const j of this.jellies) {
      const span = Math.max(1, dist(j.from, j.to));
      j.u += (dt * j.v * 1.6) / span;
      if (j.u > 1 || j.u < 0) j.v = -Math.sign(j.u - 0.5);
      j.u = clamp(j.u, 0, 1);
      j.a.x = j.from.x + (j.to.x - j.from.x) * j.u;
      j.a.y = j.from.y + (j.to.y - j.from.y) * j.u;
      j.a.dir = dirFromVector((j.to.x - j.from.x) * j.v, (j.to.y - j.from.y) * j.v);
      j.a.moving = true;
      if (this.mercy <= 0 && dist(j.a, this.me) < 0.85) {
        this.mercy = 1.6;
        this.me.flash = { color: '#b07aff', t: 0.25, dur: 0.25, alpha: 0.8 };
        this.me.playAction(['Hurt'], 0);
        this.s.shake(0.15);
        this.late(3, this.me);
        moveSfx('poison', 'poison-sting');
        // (Piqué, on lâche : le ballon tombe à côté.)
        const b = this.held;
        if (b) {
          this.drop(b);
          [b.vx, b.vy] = [(this.me.x - j.a.x) * 3, (this.me.y - j.a.y) * 3];
          this.cool = 0.8;
        }
      }
    }
    // Lancer : une attaque, [E] ou un dash, dans le sens où l'on nage.
    const b0 = this.held;
    if (b0 && (raw.move >= 0 || raw.interact || raw.dash)) {
      this.held = null;
      [b0.x, b0.y] = [this.me.x + this.aim.x * 0.4, this.me.y + this.aim.y * 0.4];
      [b0.vx, b0.vy, b0.h, b0.vh] = [this.aim.x * THROW, this.aim.y * THROW, LIFT, LOB];
      b0.fly = true;
      this.cool = 0.5;
      this.me.playAction(['Attack'], 0);
      moveSfx('water', 'bubble');
    }
    this.ask = this.held ? 'Nage pour viser · [E], attaque ou dash : lancer' : 'Nage jusqu’à un ballon pour le prendre';
    for (const b of this.balls) {
      if (b.gone > 0) {
        if ((b.gone -= dt) <= 0) Object.assign(b, field.spot({ from: [this.hoop, this.me, ...this.balls], gap: 4, near: this.me, min: 3, max: 9, roomy: 1 }), { vx: 0, vy: 0, h: 0, vh: 0, fly: false });
        continue;
      }
      if (b === this.held) {
        [b.x, b.y, b.h] = [this.me.x, this.me.y + 0.02, 1.15];
        b.spin += dt * 2;
        continue;
      }
      // On le prend en le touchant, s'il est à l'eau (ou presque retombé).
      if (!this.held && this.cool <= 0 && b.h < 0.5 && dist(b, this.me) < 0.9) {
        this.held = b;
        b.fly = false;
        sfx('click');
        continue;
      }
      for (const j of this.jellies)
        if (b.h < 1.2 && dist(j.a, b) < 0.8) {
          const a = Math.random() * Math.PI * 2;
          [b.vx, b.vy] = [Math.cos(a) * 5, Math.sin(a) * 5];
          b.fly = false;
          this.burst(b, ['#c88aff', '#ffffff'], 6);
        }
      // En l'air, il file droit ; à l'eau, il ralentit vite. Il rebondit sur la berge.
      const [px, py] = [b.x, b.y];
      if (b.h > 0 || b.vh > 0) {
        b.vh -= G * dt;
        b.h = Math.max(0, b.h + b.vh * dt);
        if (b.h <= 0) {
          b.vh = 0;
          b.fly = false;
          [b.vx, b.vy] = [b.vx * 0.35, b.vy * 0.35];
          this.burst(b, WATER, 6, 0.6);
        }
      } else {
        const f = Math.exp(-dt * 2.4);
        [b.vx, b.vy] = [b.vx * f, b.vy * f];
      }
      if (!field.has(b.x + b.vx * dt, b.y)) b.vx = -b.vx * 0.6;
      if (!field.has(b.x, b.y + b.vy * dt)) b.vy = -b.vy * 0.6;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += Math.hypot(b.vx, b.vy) * dt * 3;
      // Dans le cerceau : lancé, il passe près de son milieu.
      if (b.fly && segDist(this.hoop, { x: px, y: py }, b) < HOOP * 0.75) {
        this.gain(this.hoop, 1, '#7fe0ff');
        this.burst(this.hoop, WATER, 22, 1.4);
        this.burst(this.hoop, ['#ff5a4a', '#ffffff'], 10, 1);
        this.s.shake(0.1);
        b.gone = 1;
        b.fly = false;
        this.move();
      }
    }
  }
  floor(v: View): void {
    for (const b of this.balls) if (b.gone <= 0) shade(v, b.x, b.y + 0.15, 0.4 * (1 - Math.min(0.6, b.h / 3)), 0.25);
  }
  /** La ligne de visée : où il retombera, point par point (par-dessus l'eau). */
  private sight(v: View): void {
    if (!this.held) return;
    const { b, camX, camY, k } = v;
    const fall = (LOB + Math.sqrt(LOB * LOB + 2 * G * LIFT)) / G;
    for (let i = 1; i <= 9; i++) {
      const u = (i / 9) * fall;
      const [x, y] = [this.me.x + this.aim.x * THROW * u, this.me.y + this.aim.y * THROW * u];
      b.fillStyle = i === 9 ? 'rgba(255,236,160,0.95)' : 'rgba(255,255,255,0.75)';
      const s = i === 9 ? 3 : 2;
      b.fillRect(Math.round((x * TILE - camX) * k - s * k * 0.5), Math.round((y * TILE - camY) * k - s * k * 0.5), Math.ceil(s * k), Math.ceil(s * k));
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    const out: { y: number; draw(v: View): void }[] = this.balls
      .filter((b) => b.gone <= 0)
      .map((b) => ({ y: b.y + (b === this.held ? 0.05 : 0), draw: (v: View) => drawBall(v, b.x, b.y - 0.25 - b.h + (b.h ? 0 : Math.sin(this.t * 4 + b.x) * 0.04), b.spin) }));
    // Le cerceau, debout sur l'eau : le fond derrière les ballons, le devant par-dessus.
    const h = this.hoop;
    const s = 0.4 + 0.6 * (1 - (1 - h.pop) ** 3);
    out.push({ y: h.y - 0.01, draw: (v) => hoop(v, h.x, h.y, s, true, this.t) });
    out.push({ y: h.y + 0.01, draw: (v) => hoop(v, h.x, h.y, s, false, this.t) });
    return out;
  }
  glow(v: View): void {
    this.sight(v);
    const h = this.hoop;
    ring(v, h.x, h.y, HOOP + 0.3 + 0.3 * ((this.t * 1.2) % 1), `rgba(255,240,170,${0.7 * (1 - ((this.t * 1.2) % 1))})`);
    if (dist(h, this.me) > 7) point(v, this.me, h, '#ffe27a');
    // Sans ballon : une flèche vers le plus proche.
    if (!this.held) {
      const near = this.balls.filter((b) => b.gone <= 0).sort((p, q) => dist(p, this.me) - dist(q, this.me))[0];
      if (near && dist(near, this.me) > 6) point(v, this.me, near, '#ffffff');
    }
  }
}
/** La distance d'un point à un segment. */
function segDist(p: Pt, a: Pt, b: Pt): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const l = dx * dx + dy * dy;
  const u = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0;
  return Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y);
}
/** Un ballon de plage, en pixels : trois quartiers de couleur qui tournent. */
function drawBall(v: View, x: number, y: number, spin: number): void {
  const { b, camX, camY, k } = v;
  const [cx, cy, r] = [(x * TILE - camX) * k, (y * TILE - camY) * k, BALL * TILE * k];
  b.fillStyle = '#1c2034';
  b.beginPath();
  b.arc(cx, cy, r + k, 0, Math.PI * 2);
  b.fill();
  const cols = ['#ff4a4a', '#ffffff', '#3a8aff', '#ffffff', '#ffd23a', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    b.fillStyle = cols[i];
    b.beginPath();
    b.moveTo(cx, cy);
    b.arc(cx, cy, r, spin + (i * Math.PI) / 3, spin + ((i + 1) * Math.PI) / 3);
    b.fill();
  }
  b.fillStyle = 'rgba(255,255,255,0.75)';
  b.fillRect(Math.round(cx - r * 0.45), Math.round(cy - r * 0.6), Math.ceil(r * 0.35), Math.ceil(r * 0.3));
}
/** Le cerceau rouge et blanc, debout : une moitié (le fond ou le devant), sur son flotteur. */
function hoop(v: View, x: number, y: number, s: number, back: boolean, t: number): void {
  const { b, camX, camY, k } = v;
  const bob = Math.sin(t * 2.5) * 0.06;
  const [cx, cy] = [(x * TILE - camX) * k, ((y - 1.05 * s + bob) * TILE - camY) * k];
  const [rx, ry] = [HOOP * 0.55 * TILE * k * s, HOOP * TILE * k * s];
  const from = back ? Math.PI : 0;
  for (const [w, c] of [[5, '#1c2034'], [3, '#ff4a4a']] as const) {
    b.strokeStyle = c;
    b.lineWidth = w * k * 0.6;
    b.beginPath();
    b.ellipse(cx, cy, rx, ry, 0, from - Math.PI / 2, from + Math.PI / 2);
    b.stroke();
  }
  // Ses bandes blanches.
  b.strokeStyle = '#ffffff';
  b.lineWidth = 3 * k * 0.6;
  b.setLineDash([4 * k, 5 * k]);
  b.beginPath();
  b.ellipse(cx, cy, rx, ry, 0, from - Math.PI / 2, from + Math.PI / 2);
  b.stroke();
  b.setLineDash([]);
  if (!back) return;
  // Le flotteur, à la surface.
  b.fillStyle = '#1c2034';
  b.fillRect(Math.round(cx - 4 * k), Math.round(cy + ry - k), Math.ceil(8 * k), Math.ceil(4 * k));
  b.fillStyle = '#ffd23a';
  b.fillRect(Math.round(cx - 3 * k), Math.round(cy + ry), Math.ceil(6 * k), Math.ceil(2 * k));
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
