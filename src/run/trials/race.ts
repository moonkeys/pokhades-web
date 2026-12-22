import { loadSheet } from '../../assets/pmd';
import { moveSfx, sfx } from '../../audio/audio';
import type { Actor } from '../../entities/actor';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import type { PokeType } from '../../meta/habitats';
import { TILE, VALLEY_ART } from '../../world/tiles';
import { CIRCUITS, drawTrack, trackOf, type Circuit, type Track } from '../circuits';
import { blit, clamp, dist, drawIcon, Game, pick, rand, ring, type Pt, type View } from './kit';

// La course de Libégon (22 décembre 2026, demande du joueur : « j'aimerais bien avoir un jeu de course […] tu vas faire le tour
// de tout le biome, et t'as des boosts à des endroits pour aller plus vite […] t'as pas le droit de nager, juste de courir. Tu
// peux taper certains Pokémon pour les mettre KO, et eux aussi peuvent te taper […] encore plus que KO, c'est ralentir. Avec
// plein de bonus »). Elle remplace la fouille du désert (« là je suis pas fan »). Le tracé vient de run/circuits.ts.
//
// Tout le monde court pour de bon (Actor.updatePlayer) : les escaliers, les arbres et les autres comptent pour les rivaux comme
// pour nous. L'avance de chacun, c'est son point du tracé le plus proche, cherché à deux pas du dernier : couper à travers
// champs ne rapporte rien, il faut reprendre la piste là où on l'a quittée.

/** Les rivaux : l'espèce, son nom, son allure (part de la nôtre), son humeur (0 sage, 1 bagarreur). */
const RIVALS = [
  { id: 78, name: 'Galopa', pace: 1.14, temper: 0.15 },
  { id: 59, name: 'Arcanin', pace: 1.11, temper: 0.45 },
  { id: 310, name: 'Élecsprint', pace: 1.09, temper: 0.55 },
  { id: 128, name: 'Tauros', pace: 1.05, temper: 1 },
  { id: 111, name: 'Rhinocorne', pace: 1.02, temper: 0.7 },
] as const;
/** Leurs planches, chargées dès la fiche : sans ça, la grille de départ était vide le temps des trois tops. */
export const warmRace = (): void => {
  for (const r of RIVALS) void loadSheet(r.id, ['Idle', 'Walk', 'Hurt', 'Attack', 'Sleep']).catch(() => {});
};
/** Ceux qui traversent la piste, selon l'habitat ; sans habitat, le camp. */
const LOCALS: Partial<Record<PokeType | 'camp', readonly number[]>> = {
  ground: [27, 328], ghost: [92], dark: [261], normal: [831, 263], bug: [10], grass: [43], electric: [100], steel: [304], rock: [74],
  fairy: [35], psychic: [63], dragon: [371], fire: [218], poison: [109], water: [54], flying: [16], camp: [52, 263, 16],
};

/** Un coup, un piège, un choc : à l'arrêt un instant, puis à petite allure ; ensuite, un répit. */
const STUN = 0.5;
const SLOW = 1.4;
const SLOWED = 0.52;
const SAFE = 2.6;
const HIT = 1.75;
const PAD = { gear: 1.7, t: 1 } as const;
const TURBO = { gear: 1.75, t: 1.9 } as const;
const STAR = { gear: 1.35, t: 3.5 } as const;
const SHIELD = 9;
const WAVE = 26;
/** Loin de la piste (cases), et le temps qu'on peut y rester (s). */
const LOST = 7.5;
const GONE = 12;

type Item = 'turbo' | 'bouclier' | 'piege' | 'onde' | 'etoile';
const ITEMS: Record<Item, { icon: string; label: string }> = {
  turbo: { icon: 'XSPEED', label: 'Turbo' },
  bouclier: { icon: 'XDEFENSE', label: 'Bouclier' },
  piege: { icon: 'STICKYBARB', label: 'Piège, derrière toi' },
  onde: { icon: 'MAGNET', label: 'Onde, sur celui de devant' },
  etoile: { icon: 'STARPIECE', label: 'Étoile' },
};

interface Runner {
  a: Actor;
  name: string;
  me: boolean;
  pace: number;
  temper: number;
  /** Son point du tracé, tours compris (négatif : derrière la ligne, au départ). */
  at: number;
  lane: number;
  laneT: number;
  stun: number;
  slow: number;
  safe: number;
  boost: number;
  gear: number;
  shield: number;
  star: number;
  item: Item | null;
  /** Depuis quand il tient son bonus (un rival attend un peu avant de s'en servir). */
  heldT: number;
  swing: number;
  /** Un rival arme son coup : ce qu'il reste, et sur qui. */
  windup: { t: number; on: Runner } | null;
  stuck: number;
  /** Son temps à l'arrivée ; 0 : il court. */
  done: number;
  from: Pt;
}
interface Local {
  a: Actor;
  mid: Pt;
  way: Pt;
  half: number;
  u: number;
  v: number;
  out: number;
}

/** Ce qu'il reste d'une course finie : le circuit, la place, le temps. */
export interface RaceResult {
  circuit: string;
  place: number;
  time: number;
}

export class Course extends Game {
  mute = true;
  result: RaceResult | null = null;
  private circuit: Circuit = CIRCUITS[0];
  private track: Track = { pts: [], room: [] };
  private runners: Runner[] = [];
  private pads: { i: number; x: number; y: number; dir: number; hot: number }[] = [];
  private boxes: (Pt & { off: number })[] = [];
  private traps: (Pt & { by: Runner; age: number })[] = [];
  private waves: { i: number; by: Runner; to: Runner }[] = [];
  private locals: Local[] = [];
  private clock = 0;
  private lost = 0;
  private lap = 0;
  private place = 0;
  private lead = 0;
  private swam = false;
  private map: HTMLCanvasElement | null = null;

  private get n(): number {
    return this.track.pts.length;
  }
  private pt(i: number): Pt {
    return this.track.pts[((Math.floor(i) % this.n) + this.n) % this.n];
  }
  private roomAt(i: number): number {
    return this.track.room[((Math.floor(i) % this.n) + this.n) % this.n];
  }
  /** Le sens de la piste en un point. */
  private along(i: number): Pt {
    const [a, b] = [this.pt(i - 1), this.pt(i + 2)];
    const d = Math.max(0.01, dist(a, b));
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  }
  private open(p: Pt): boolean {
    const { world: w } = this.s;
    const i = Math.floor(p.y - 0.25) * w.w + Math.floor(p.x);
    return !w.blocked[i] && !w.water[i];
  }
  /** Un point de côté : `lane` cases à droite du sens de la course, ou au milieu si c'est barré. */
  private side(i: number, lane: number): Pt {
    const [p, d] = [this.pt(i), this.along(i)];
    for (const k of [lane, lane / 2]) {
      const q = { x: p.x - d.y * k, y: p.y + d.x * k };
      if (this.open(q)) return q;
    }
    return p;
  }

  begin(): void {
    const { world, player, keeper } = this.s;
    this.circuit = CIRCUITS.find((c) => c.id === this.s.option) ?? CIRCUITS[0];
    const track = trackOf(world, this.circuit);
    if (!track) {
      this.over = true;
      return;
    }
    this.track = track;
    this.swam = player.canSwim;
    player.canSwim = false;
    // La grille : trois rangs de deux, derrière la ligne ; nous au dernier rang (il y a du monde à doubler).
    const slots = [[2, -1.1], [2, 1.1], [4, -1.1], [4, 1.1], [6, -1.1], [6, 1.1]] as const;
    const runner = (a: Actor, me: boolean, slot: number, o: { name: string; pace: number; temper: number }): Runner => {
      const [back, lane] = slots[slot];
      const p = this.pt(0);
      const at = { x: p.x + lane, y: p.y + back };
      const from = me ? { x: a.x, y: a.y } : at;
      if (!me) [a.x, a.y, a.prevX, a.prevY] = [at.x, at.y, at.x, at.y];
      a.dir = 4;
      return { a, me, name: o.name, pace: o.pace, temper: o.temper, at: -back, lane, laneT: 1, stun: 0, slow: 0, safe: 0, boost: 0, gear: 1, shield: 0, star: 0, item: null, heldT: 0, swing: 0, windup: null, stuck: 0, done: 0, from };
    };
    RIVALS.forEach((r, i) => {
      const a = this.cast(r.id, this.pt(0), 4, ['Walk', 'Sleep']);
      this.runners.push(runner(a, false, i, r));
    });
    this.runners.push(runner(player, true, 5, { name: 'Toi', pace: 1, temper: 0 }));
    keeper.dir = 0;
    this.furnish();
    this.rank();
    this.refresh();
  }
  /** Les plaques de vent, les Poké Balls à bonus, et ceux du coin qui traversent. */
  private furnish(): void {
    let [pad, box, local] = [14, 24, 34];
    for (let i = 10; i < this.n - 8; i++) {
      const [a, b] = [this.along(i), this.along(i + 6)];
      const straight = a.x * b.x + a.y * b.y > 0.86;
      const room = this.roomAt(i);
      if (i >= pad && room >= 1 && straight) {
        const q = this.side(i, room > 1 ? pick([-1, 0, 1]) : 0);
        this.pads.push({ i, ...q, dir: Math.atan2(a.y, a.x), hot: 0 });
        pad = i + 30;
      } else if (i >= box && room >= 2) {
        for (const lane of [-1.6, 0, 1.6]) this.boxes.push({ ...this.side(i, lane), off: 0 });
        box = i + 40;
      } else if (i >= local && room >= 2 && this.locals.length < 12) {
        const p = this.pt(i);
        const zone = this.s.zone(p.x, p.y) as PokeType | null;
        const ids = LOCALS[zone ?? 'camp'] ?? LOCALS.camp!;
        const act = this.cast(pick(ids), p, 0, ['Walk', 'Sleep']);
        this.locals.push({ a: act, mid: p, way: { x: -a.y, y: a.x }, half: Math.min(2.6, room), u: rand(-1, 1), v: Math.random() < 0.5 ? 1 : -1, out: 0 });
        local = i + 36;
      }
    }
    // (Deux Poké Balls au même endroit, quand le chemin est étroit : une seule.)
    this.boxes = this.boxes.filter((p, i) => this.boxes.findIndex((q) => dist(p, q) < 0.9) === i);
  }

  /** Pendant les trois tops, on gagne sa place sur la grille ; à la fin, les autres finissent leur course. */
  drift(dt: number): void {
    super.drift(dt);
    if (this.clock === 0) {
      this.lead += dt;
      const u = clamp(this.lead / 0.8, 0, 1);
      const me = this.runners.find((r) => r.me);
      if (!me || this.lead > 1.6) return;
      const p = this.pt(0);
      const to = { x: p.x + 1.1, y: p.y + 6 };
      const s = u * u * (3 - 2 * u);
      [me.a.prevX, me.a.prevY] = [me.a.x, me.a.y];
      me.a.x = me.from.x + (to.x - me.from.x) * s;
      me.a.y = me.from.y + (to.y - me.from.y) * s;
      me.a.perch = Math.sin(u * Math.PI) * 22;
      if (u >= 1) [me.a.prevX, me.a.prevY, me.a.dir] = [to.x, to.y, 4];
      return;
    }
    if (this.result) for (const r of this.runners) if (!r.me) this.run(r, dt);
  }

  step(dt: number, raw: InputSample): void {
    this.clock += dt;
    for (const p of this.pads) p.hot = Math.max(0, p.hot - dt * 2);
    for (const b of this.boxes) b.off = Math.max(0, b.off - dt);
    for (const t of this.traps) t.age += dt;
    this.stroll2(dt);
    for (const r of this.runners) {
      this.feel(r, dt);
      if (r.me) this.mine(r, dt, raw);
      else this.run(r, dt);
      this.follow(r);
      this.touch(r);
    }
    this.roll(dt);
    this.rank();
    this.refresh();
  }

  /** Les états qui passent, et l'allure qu'ils donnent. */
  private feel(r: Runner, dt: number): void {
    for (const k of ['stun', 'slow', 'safe', 'boost', 'shield', 'star', 'swing'] as const) r[k] = Math.max(0, r[k] - dt);
    if (r.stun > 0) r.a.gear = 0;
    else {
      let g = r.pace;
      if (r.boost > 0) g *= r.gear;
      else if (r.star > 0) g *= STAR.gear;
      else if (r.slow > 0) g *= SLOWED;
      // (Un Ronflex doit pouvoir gagner, et un Pikachu ne pas s'ennuyer : les rivaux suivent en partie la vitesse du nôtre.)
      if (!r.me) g *= this.band(r) * (1 + ((this.me.pokemon?.speedMult ?? 1) - 1) * 0.7);
      r.a.gear = g;
    }
    if (r.star > 0 && Math.random() < dt * 24) this.burst(r.a, ['#ffe27a', '#ff9ad8', '#8ae0ff', '#ffffff'], 1, 0.7);
    if (r.boost > 0 && Math.random() < dt * 30) this.burst(r.a, ['#ffffff', '#ffd24a', '#ff8a3a'], 1, 0.5);
  }
  /** Les rivaux restent à portée : un peu plus vite loin derrière nous, un peu moins loin devant. */
  private band(r: Runner): number {
    const me = this.runners.find((q) => q.me)!;
    return clamp(1 - (r.at - me.at) * 0.006, 0.86, 1.2);
  }

  private mine(r: Runner, dt: number, raw: InputSample): void {
    if (r.item) r.heldT += dt;
    if (r.stun > 0) this.ask = '';
    else if (this.lost > 0.4) this.ask = 'Hors piste : suis la flèche, reprends où tu l’as quittée';
    else this.ask = r.item ? `[E] ${ITEMS[r.item].label} · attaque : frapper` : 'Attaque ou dash : bouscule un rival';
    if (r.stun > 0) return;
    if (raw.interact && r.item) this.use(r);
    else if ((raw.move >= 0 || raw.interact) && r.swing <= 0) {
      r.swing = 0.6;
      this.me.playAction(['Attack', 'Strike'], 0);
      const foe = this.reach(r);
      if (foe) this.hurtRunner(foe, r);
      else this.bump(r);
      moveSfx('normal', 'tackle');
    }
    // (Un dash à travers quelqu'un compte pour un coup.)
    if (r.a.dashT > 0) {
      const foe = this.runners.find((q) => q !== r && q.safe <= 0 && !q.done && dist(q.a, r.a) < 1);
      if (foe) this.hurtRunner(foe, r);
      this.bump(r, 1);
    }
    const off = dist(r.a, this.pt(r.at));
    this.lost = off > LOST ? this.lost + dt : 0;
    if (this.lost <= GONE) return;
    this.verdict = 'Hors course';
    this.over = true;
  }
  /** Le plus proche à portée de coup, celui de devant d'abord. */
  private reach(r: Runner): Runner | null {
    const l = this.runners.filter((q) => q !== r && !q.done && dist(q.a, r.a) < HIT);
    return l.sort((p, q) => dist(p.a, r.a) - (p.at > r.at ? 0.5 : 0) - dist(q.a, r.a) + (q.at > r.at ? 0.5 : 0))[0] ?? null;
  }
  /** Assommer un de ceux qui traversent : il dort, et laisse un bonus à qui n'en a pas. */
  private bump(r: Runner, d = HIT): void {
    const l = this.locals.find((l) => l.out <= 0 && dist(l.a, r.a) < d);
    if (!l) return;
    l.out = 9;
    l.a.setPose(['Sleep', 'Laying']);
    l.a.moving = false;
    this.burst(l.a, ['#ffffff', '#ffe27a'], 14);
    this.say(l.a, 'K.O.', '#ffe27a');
    if (!r.item) this.grant(r);
  }
  private hurtRunner(r: Runner, by: Runner | null): void {
    if (r.safe > 0 || r.star > 0 || r.done) return;
    r.safe = SAFE;
    if (r.shield > 0) {
      r.shield = 0;
      this.burst(r.a, ['#8ae0ff', '#ffffff'], 18, 1.2);
      this.say(r.a, 'Bloqué !', '#8ae0ff');
      return;
    }
    r.stun = STUN;
    r.slow = STUN + SLOW;
    r.boost = 0;
    r.windup = null;
    r.a.dashT = 0;
    r.a.playAction(['Hurt'], 0);
    r.a.flash = { color: '#ffffff', t: 0.2, dur: 0.2, alpha: 0.9 };
    this.burst(r.a, ['#ffffff', '#ffd24a', '#ff8a3a'], 16, 1.2);
    if (r.me) {
      this.s.shake(0.2);
      sfx('hurt');
    } else if (by?.me) {
      this.say(r.a, 'Ralenti !', '#ffe27a');
      sfx('coin');
    }
  }

  private grant(r: Runner): void {
    // Derrière, on touche plus souvent ce qui rattrape ; en tête, de quoi se défendre.
    const p = this.placeOf(r);
    r.item = pick<Item>(p === 1 ? ['bouclier', 'piege', 'piege', 'turbo'] : p >= 5 ? ['turbo', 'turbo', 'onde', 'etoile'] : ['turbo', 'bouclier', 'piege', 'onde', 'onde']);
    r.heldT = 0;
    if (!r.me) return;
    sfx('loot');
    this.say(r.a, ITEMS[r.item].label.split(',')[0], '#ffe27a');
  }
  private use(r: Runner): void {
    const it = r.item!;
    r.item = null;
    if (it === 'turbo') {
      [r.boost, r.gear] = [TURBO.t, TURBO.gear];
      r.slow = 0;
      if (r.me) moveSfx('fire', 'flame-charge');
    } else if (it === 'bouclier') r.shield = SHIELD;
    else if (it === 'etoile') {
      r.star = STAR.t;
      r.slow = 0;
      if (r.me) sfx('statUp');
    } else if (it === 'piege') {
      const d = this.along(r.at);
      const p = { x: r.a.x - d.x * 1.3, y: r.a.y - d.y * 1.3 };
      this.traps.push({ ...(this.open(p) ? p : { x: r.a.x, y: r.a.y }), by: r, age: 0 });
      if (this.traps.length > 14) this.traps.shift();
    } else {
      const to = this.runners.filter((q) => q !== r && !q.done && q.at > r.at).sort((p, q) => p.at - q.at)[0];
      if (!to) {
        // Personne devant : elle balaie autour de nous.
        for (const q of this.runners) if (q !== r && dist(q.a, r.a) < 4) this.hurtRunner(q, r);
        this.burst(r.a, ['#8ae0ff', '#ffffff'], 26, 2);
      } else this.waves.push({ i: r.at, by: r, to });
      if (r.me || to?.me) moveSfx('electric', 'electro-ball');
    }
    if (r.me && it !== 'turbo' && it !== 'etoile') sfx('confirm');
  }

  /** Un rival : il suit la piste sur sa file, frappe s'il en a envie, se sert de ce qu'il ramasse. */
  private run(r: Runner, dt: number): void {
    const { a } = r;
    if ((r.laneT -= dt) <= 0) {
      r.laneT = rand(1.4, 3.6);
      r.lane = rand(-1.3, 1.3);
    }
    // (Dans un passage étroit, un escalier, il vise juste devant lui : plus loin, il coupait le coin et restait contre le mur.)
    const tight = [0, 1, 2, 3].some((k) => this.roomAt(r.at + k) < 1);
    const ahead = tight ? 1.5 : 3 + (r.boost > 0 ? 1 : 0);
    let lane = r.stuck > 0.5 || tight ? 0 : r.lane;
    // Il s'écarte d'un piège qu'il voit, une fois sur deux (selon la file où il est).
    const trap = this.traps.find((t) => t.by !== r && dist(t, a) < 3.2);
    if (trap && r.temper < 0.6 && !tight) lane = lane > 0 ? -1.2 : 1.2;
    const to = r.stuck > 0.5 ? this.pt(r.at + 2) : this.side(r.at + ahead, lane);
    const d = Math.max(0.01, dist(a, to));
    const [x, y] = [a.x, a.y];
    a.updatePlayer(dt, { mx: (to.x - a.x) / d, my: (to.y - a.y) / d, dash: false, move: -1, interact: false, ult: false, swap: false }, this.s.world);
    // (habitattrial.ts fait déjà avancer les images des Pokémon du jeu : sans ce retrait, il courait deux fois trop vite.)
    a.animT -= dt;
    r.stuck = r.stun <= 0 && Math.hypot(a.x - x, a.y - y) < 1.5 * dt ? r.stuck + dt : Math.max(0, r.stuck - dt * 2);
    if (r.stuck > 2) {
      // Coincé pour de bon (un habitant dans un passage) : il saute l'obstacle.
      const p = this.pt(r.at + 2);
      [a.x, a.y] = [p.x, p.y];
      a.playAction(['Hop'], 0);
      r.stuck = 0;
    }
    if (r.done || r.stun > 0) return;
    if (r.item && (r.heldT += dt) > 1.2 + r.pace) {
      const chased = this.runners.some((q) => q !== r && q.at < r.at && r.at - q.at < 7);
      if (r.item !== 'piege' || chased || r.heldT > 6) this.use(r);
    }
    if (r.windup) {
      r.windup.t -= dt;
      if (r.windup.t > 0) return;
      const foe = r.windup.on;
      r.windup = null;
      a.playAction(['Attack', 'Strike'], 0);
      if (dist(foe.a, a) < HIT - 0.1) this.hurtRunner(foe, r);
      return;
    }
    if (r.swing > 0 || this.clock < 3) return;
    const foe = this.reach(r);
    if (!foe || foe.safe > 0 || Math.random() > dt * (0.5 + r.temper * 1.6)) return;
    // (Il l'annonce : un « ! », le temps de s'écarter ou de frapper le premier.)
    r.windup = { t: 0.42, on: foe };
    r.swing = 5 - r.temper * 2;
    a.dir = dirFromVector(foe.a.x - a.x, foe.a.y - a.y);
    if (!foe.me) return;
    this.say(a, '!', '#ff6a4a');
    sfx('alert');
  }

  /** Son point du tracé, à quelques pas du dernier. */
  private follow(r: Runner): void {
    let [best, bd] = [r.at, Infinity];
    for (let i = r.at - 3; i <= r.at + 9; i++) {
      const d = dist(this.pt(i), r.a);
      if (d < bd) [best, bd] = [i, d];
    }
    if (bd > LOST) return;
    r.at = best;
    if (r.done || r.at < this.n * this.circuit.laps) return;
    r.done = this.clock;
    if (!r.me) return;
    const place = this.runners.filter((q) => q.done && q !== r).length + 1;
    this.result = { circuit: this.circuit.id, place, time: this.clock };
    this.verdict = place === 1 ? 'Victoire !' : `${place}e place`;
    if (place <= 3) this.s.score = this.s.sheet.goal;
    this.over = true;
    this.burst(r.a, ['#ffe27a', '#ffffff', '#ff8a3a', '#8ae0ff'], 40, 2);
  }
  /** Ce qu'il y a sous ses pieds. */
  private touch(r: Runner): void {
    if (r.done) return;
    for (const p of this.pads) {
      if (dist(p, r.a) > 1.15 || r.boost > PAD.t * 0.7) continue;
      [r.boost, r.gear] = [PAD.t, PAD.gear];
      r.slow = 0;
      p.hot = 1;
      if (r.me) moveSfx('flying', 'gust');
    }
    if (!r.item)
      for (const b of this.boxes) {
        if (b.off > 0 || dist(b, r.a) > 0.95) continue;
        b.off = 5;
        this.burst(b, ['#ff5a4a', '#ffffff'], 10);
        this.grant(r);
        break;
      }
    const trap = this.traps.find((t) => (t.by !== r || t.age > 1.5) && dist(t, r.a) < 0.75);
    if (trap) {
      this.traps.splice(this.traps.indexOf(trap), 1);
      this.hurtRunner(r, trap.by);
    }
    if (r.safe > 0) return;
    const l = this.locals.find((l) => l.out <= 0 && dist(l.a, r.a) < 0.75);
    if (!l) return;
    if (r.star > 0 || r.boost > 0) this.bump(r, 1);
    else {
      // Rentrer dans un passant : on trébuche, moins longtemps qu'un coup.
      r.safe = 1.4;
      r.slow = Math.max(r.slow, 0.9);
      l.a.playAction(['Hop'], 0);
      if (r.me) this.say(r.a, 'Oups !', '#ffd0a0');
    }
  }
  /** Ceux du coin vont et viennent en travers de la piste. */
  private stroll2(dt: number): void {
    for (const l of this.locals) {
      if (l.out > 0) {
        if ((l.out -= dt) <= 0) l.a.setPose(['Idle']);
        continue;
      }
      const u = l.u + (l.v * 1.7 * dt) / l.half;
      const p = { x: l.mid.x + l.way.x * u * l.half, y: l.mid.y + l.way.y * u * l.half };
      if (Math.abs(u) > 1 || !this.open(p)) {
        l.v = -l.v;
        continue;
      }
      l.u = u;
      [l.a.x, l.a.y] = [p.x, p.y];
      l.a.dir = dirFromVector(l.way.x * l.v, l.way.y * l.v);
      l.a.moving = true;
    }
  }
  /** Les ondes filent le long de la piste, jusqu'à leur cible. */
  private roll(dt: number): void {
    for (const w of [...this.waves]) {
      w.i += WAVE * dt;
      this.burst(this.pt(w.i), ['#8ae0ff', '#ffffff', '#fff27a'], 2, 0.6);
      if (w.i < w.to.at && !w.to.done) continue;
      this.waves.splice(this.waves.indexOf(w), 1);
      this.hurtRunner(w.to, w.by);
    }
  }

  private order(): Runner[] {
    return [...this.runners].sort((p, q) => (p.done && q.done ? p.done - q.done : p.done ? -1 : q.done ? 1 : q.at - p.at));
  }
  private placeOf(r: Runner): number {
    return this.order().indexOf(r) + 1;
  }
  private rank(): void {
    const me = this.runners.find((r) => r.me)!;
    const place = this.placeOf(me);
    if (this.place && place < this.place && this.clock > 2) sfx('statUp');
    this.place = place;
    const lap = clamp(Math.floor(me.at / this.n), 0, this.circuit.laps - 1);
    if (lap > this.lap) this.s.toast(lap === this.circuit.laps - 1 ? 'Dernier tour !' : `Tour ${lap + 1}`);
    this.lap = lap;
  }
  private refresh(): void {
    const s = Math.floor(this.clock);
    this.marks = `${this.place}${this.place === 1 ? 'er' : 'e'} / ${this.runners.length}`;
    this.count = `TOUR ${this.lap + 1}/${this.circuit.laps} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  end(): void {
    const { player } = this.s;
    player.gear = 1;
    player.perch = 0;
    player.canSwim = this.swam;
    this.map?.remove();
    this.map = null;
  }

  // ── Le dessin ──

  floor(v: View): void {
    const { b, camX, camY, k } = v;
    const px = (p: Pt) => [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k] as const;
    const me = this.runners.find((r) => r.me);
    if (!me) return;
    // La ligne : deux rangs de damier.
    const line = this.pt(0);
    const [lx, ly] = px({ x: line.x - 3, y: line.y - 0.25 });
    const c = (TILE / 2) * k;
    for (let i = 0; i < 12; i++)
      for (const j of [0, 1]) {
        b.fillStyle = (i + j) % 2 ? 'rgba(24,20,32,0.8)' : 'rgba(255,255,255,0.88)';
        b.fillRect(Math.round(lx + i * c), Math.round(ly + j * c), Math.ceil(c), Math.ceil(c));
      }
    // Des chevrons disent où va la piste, devant nous.
    const chevron = (p: Pt, a: number, size: number, color: string) => {
      const [x, y] = px(p);
      b.save();
      b.translate(x, y);
      b.rotate(a);
      // (Liseré sombre dessous : sur le sable clair, un trait blanc seul ne se voyait pas à pleine vitesse.)
      b.lineCap = 'round';
      for (const [w, c] of [[4.5, 'rgba(24,18,30,0.4)'], [2.5, color]] as const) {
        b.strokeStyle = c;
        b.lineWidth = w * k;
        b.beginPath();
        b.moveTo(-size * k, -size * k);
        b.lineTo(0, 0);
        b.lineTo(-size * k, size * k);
        b.stroke();
      }
      b.restore();
    };
    const first = Math.ceil((me.at + 2) / 4) * 4;
    for (let i = first; i < first + 32; i += 4) {
      const d = this.along(i);
      chevron(this.pt(i), Math.atan2(d.y, d.x), 6, 'rgba(255,255,255,0.92)');
    }
    for (const p of this.pads) {
      const [x, y] = px(p);
      b.fillStyle = p.hot ? '#fff0a0' : '#f0a020';
      b.beginPath();
      b.ellipse(x, y, 1.25 * TILE * k, 0.8 * TILE * k, 0, 0, Math.PI * 2);
      b.fill();
      ring(v, p.x, p.y, 1.25 + p.hot * 0.4, '#5a2e10', 1.5, 1);
      ring(v, p.x, p.y, 1.02, '#ffe89a', 1, 1);
      for (const j of [0, 1, 2]) {
        const u = ((this.t * 2 + j / 3) % 1) * 1.5 - 0.5;
        chevron({ x: p.x + Math.cos(p.dir) * u, y: p.y + Math.sin(p.dir) * u }, p.dir, 6, '#fffbe0');
      }
    }
    for (const r of this.runners) {
      if (r.me) ring(v, r.a.x, r.a.y, 0.62, 'rgba(255,226,122,0.95)', 1);
      if (r.windup?.on.me) ring(v, r.a.x, r.a.y, HIT, 'rgba(255,80,60,0.85)', 1, 1 - r.windup.t / 0.42);
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    if (!this.n) return [];
    const line = this.pt(0);
    // Le portique de bois du jeu, sur la ligne : on passe dessous.
    const gate = VALLEY_ART.gate;
    const shown = (p: Pt) => dist(p, this.me) < 30;
    return [
      { y: line.y + 0.4, draw: (v) => blit(v, this.s.atlas, gate, line.x, line.y + 0.4, 0, 1.5) },
      ...this.boxes.filter((p) => p.off <= 0 && shown(p)).map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'POKEBALL', p.x, p.y, 0.18 + 0.1 * Math.sin(this.t * 4 + p.x), 0.9) })),
      ...this.traps.filter(shown).map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'STICKYBARB', p.x, p.y, 0, 0.85) })),
      // Ce qu'on tient, au-dessus de la tête.
      ...this.runners.filter((r) => r.item).map((r) => ({ y: r.a.y + 0.02, draw: (v: View) => drawIcon(v, ITEMS[r.item!].icon, r.a.x, r.a.y + 0.01, 1.75 + (r.me ? 0.08 * Math.sin(this.t * 5) : 0), r.me ? 0.9 : 0.6) })),
    ];
  }
  glow(v: View): void {
    for (const r of this.runners) {
      if (r.shield > 0 && (r.shield > 2 || Math.floor(r.shield * 8) % 2)) {
        for (const h of [0.1, 0.6, 1.1]) ring(v, r.a.x, r.a.y - h, 0.85 - Math.abs(h - 0.6) * 0.4, 'rgba(138,224,255,0.75)', 1);
      }
      if (r.stun > 0) ring(v, r.a.x, r.a.y - 1.3, 0.4 + 0.06 * Math.sin(this.t * 20), '#ffe27a', 1);
    }
    for (const w of this.waves) {
      const p = this.pt(w.i);
      ring(v, p.x, p.y - 0.3, 0.6 + 0.2 * Math.sin(this.t * 30), '#8ae0ff', 2);
    }
    const me = this.runners.find((r) => r.me);
    if (me && this.lost > 0.2) this.arrow(v, this.pt(me.at + 2));
    this.plan();
  }
  private arrow(v: View, to: Pt): void {
    const { b, camX, camY, k } = v;
    const a = Math.atan2(to.y - this.me.y, to.x - this.me.x);
    b.save();
    b.translate(((this.me.x + Math.cos(a) * 1.7) * TILE - camX) * k, ((this.me.y - 0.4 + Math.sin(a) * 1.7) * TILE - camY) * k);
    b.rotate(a);
    for (const [s, c] of [[9, '#17131f'], [6, '#ffe27a']] as const) {
      b.fillStyle = c;
      b.beginPath();
      b.moveTo(s * k, 0);
      b.lineTo(-s * 0.6 * k, -s * 0.8 * k);
      b.lineTo(-s * 0.6 * k, s * 0.8 * k);
      b.fill();
    }
    b.restore();
  }
  /** Le petit plan, dans le coin : la piste, les rivaux, et nous en jaune. */
  private plan(): void {
    const { world } = this.s;
    if (!this.map) {
      this.map = document.createElement('canvas');
      this.map.className = 'race-map';
      [this.map.width, this.map.height] = [world.w * 2, 160 * 2];
      document.body.append(this.map);
    }
    const g = this.map.getContext('2d')!;
    g.clearRect(0, 0, this.map.width, this.map.height);
    drawTrack(g, this.track, 2, '#f4ecd8');
    for (const r of [...this.runners].reverse().sort((p) => (p.me ? 1 : -1))) {
      g.beginPath();
      g.arc(r.a.x * 2, r.a.y * 2, r.me ? 8 : 5, 0, Math.PI * 2);
      g.fillStyle = r.me ? '#ffd23a' : '#e8402a';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#17131f';
      g.stroke();
    }
  }
}
