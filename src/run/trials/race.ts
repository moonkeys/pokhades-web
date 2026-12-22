import { loadImage, loadSheet } from '../../assets/pmd';
import { moveSfx, sfx } from '../../audio/audio';
import type { Actor } from '../../entities/actor';
import { dirFromVector } from '../../entities/actor';
import type { InputSample } from '../../input/input';
import { ESSENTIALS_SHEETS, TILE, VALLEY_ART } from '../../world/tiles';
import { pixelMon } from '../../ui/rewardicons';
import { CIRCUITS, drawTrack, START, trackOf, type Circuit, type Track } from '../circuits';
import { blit, clamp, dist, drawIcon, Game, pick, rand, ring, type Pt, type View } from './kit';

// La course de Libégon (22 décembre 2026, demande du joueur : « j'aimerais bien avoir un jeu de course […] tu vas faire le tour
// de tout le biome, et t'as des boosts à des endroits pour aller plus vite […] t'as pas le droit de nager, juste de courir. Tu
// peux taper certains Pokémon pour les mettre KO, et eux aussi peuvent te taper […] encore plus que KO, c'est ralentir. Avec
// plein de bonus »). Elle remplace la fouille du désert (« là je suis pas fan »). Le tracé vient de run/circuits.ts.
//
// Tout le monde court pour de bon (Actor.updatePlayer) : les escaliers, les arbres et les autres comptent pour les rivaux comme
// pour nous. L'avance de chacun, c'est son point du tracé le plus proche, cherché à deux pas du dernier : couper à travers
// champs ne rapporte rien, il faut reprendre la piste là où on l'a quittée.
//
// Deuxième passe, le même jour, après son essai (« on voit pas les autres Pokémon », « le truc de boost, c'est pas top le
// design », « plus d'objets », « il faut que tous les autres Pokémon disparaissent ») : les habitants quittent la piste
// (main.ts, campers), et ceux qui la traversaient n'existent plus ; chaque rival a sa couleur, au sol, sur sa tête, sur le
// plan, au classement, et au bord de l'écran quand il en sort ; le peloton reste groupé jusqu'au dernier tiers ; les plaques
// sont les panneaux à flèches des arènes d'Essentials ; neuf objets au lieu de cinq, l'aspiration et le départ lancé.
//
// Troisième passe, le même jour (« c'est trop dur », « l'inertie, on peut améliorer beaucoup », « tout disparaît d'un coup »,
// « qu'est-ce qu'on gagne ? », « il faudrait une ligne de départ ») : on court avec de l'élan (Actor.glide) ; les rivaux sont
// moins vifs et frappent moins ; les boosts s'enchaînent ; des Baies à ramasser ; le portique reste dressé, course ou pas.

/** Les rivaux : l'espèce, son nom, son allure (part de la nôtre), son humeur (0 sage, 1 bagarreur), sa couleur. */
const RIVALS = [
  { id: 78, name: 'Galopa', pace: 1.07, temper: 0.15, color: '#ff8a3a' },
  { id: 59, name: 'Arcanin', pace: 1.045, temper: 0.45, color: '#ff4a4a' },
  { id: 310, name: 'Élecsprint', pace: 1.02, temper: 0.55, color: '#4ac8ff' },
  { id: 128, name: 'Tauros', pace: 0.985, temper: 1, color: '#c98a52' },
  { id: 111, name: 'Rhinocorne', pace: 0.95, temper: 0.7, color: '#b48aff' },
] as const;
/** Leurs planches, chargées dès la fiche : sans ça, la grille de départ était vide le temps des trois tops. */
export const warmRace = (): void => {
  for (const r of RIVALS) void loadSheet(r.id, ['Idle', 'Walk', 'Hurt', 'Attack', 'Sleep']).catch(() => {});
};
/** La couleur du nôtre. */
const GOLD = '#ffd23a';
/** Un coup, un piège, un choc : à l'arrêt un instant, puis à petite allure ; ensuite, un répit. */
const STUN = 0.35;
const SLOW = 1;
const SLOWED = 0.62;
const SAFE = 3.6;
const HIT = 1.75;
const PAD = { gear: 1.7, t: 1 } as const;
/** Deux boosts coup sur coup s'ajoutent : le temps qu'a le suivant pour compter (s), ce que chacun ajoute, et combien au plus. */
const CHAIN = { t: 2.6, gear: 0.09, max: 4 } as const;
/** Un piège finit par s'enfoncer dans le sable (s). */
const TRAP_LIFE = 25;
const TURBO = { gear: 1.75, t: 1.9 } as const;
const STAR = { gear: 1.35, t: 3.5 } as const;
const SHIELD = 9;
/** Le ballon : en l'air, rien ne nous touche ; la tempête : ce qu'elle ralentit, et combien de temps. */
const FLOAT = 4;
const STORM = 2.4;
/** L'aspiration : collé derrière un autre (cases), ce temps-là (s), et l'élan qu'on y gagne. */
const DRAFT = { reach: 3.8, t: 0.9, gear: 1.4, last: 0.9 } as const;
/** Le départ lancé : appuyer juste au top (s). */
const JUMP = 0.45;
/** Vitesse de la boule de fer (cases/s), et jusqu'où elle roule. */
const BALL = 21;
const BALL_REACH = 60;
const WAVE = 26;
/** Loin de la piste (cases), et le temps qu'on peut y rester (s). */
const LOST = 7.5;
const GONE = 12;

type Item = 'turbo' | 'bouclier' | 'piege' | 'onde' | 'etoile' | 'boule' | 'ballon' | 'tempete' | 'echange';
const ITEMS: Record<Item, { icon: string; label: string; does: string }> = {
  turbo: { icon: 'XSPEED', label: 'Turbo', does: 'une grosse accélération' },
  bouclier: { icon: 'XDEFENSE', label: 'Bouclier', does: 'arrête le prochain coup' },
  piege: { icon: 'STICKYBARB', label: 'Pièges', does: 'trois derrière toi : qui marche dessus ralentit' },
  onde: { icon: 'MAGNET', label: 'Onde', does: 'part ralentir celui de devant' },
  etoile: { icon: 'STARPIECE', label: 'Étoile', does: 'plus vite, et rien ne t’arrête' },
  boule: { icon: 'IRONBALL', label: 'Boule de fer', does: 'roule droit devant et renverse' },
  ballon: { icon: 'AIRBALLOON', label: 'Ballon', does: 'tu passes au-dessus de tout' },
  tempete: { icon: 'SMOOTHROCK', label: 'Tempête', does: 'ralentit tous ceux de devant' },
  echange: { icon: 'REDCARD', label: 'Carton rouge', does: 'échange ta place avec celui de devant' },
};
/** La légende de la fiche (ui/trialcard.ts) : « t'as mis un carton rouge, je sais pas à quoi ça sert ». */
export const RACE_ITEMS: readonly { icon: string; name: string; desc: string }[] = Object.values(ITEMS).map((i) => ({ icon: i.icon, name: i.label, desc: i.does }));

interface Runner {
  a: Actor;
  id: number;
  name: string;
  color: string;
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
  /** Combien de boosts à la suite, et ce qu'il reste pour enchaîner. */
  chain: number;
  chainT: number;
  shield: number;
  star: number;
  float: number;
  /** Pris dans la tempête. */
  dust: number;
  /** Depuis quand il est dans l'aspiration d'un autre. */
  draft: number;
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
/** Ce qu'il reste d'une course finie : le circuit, la place, le temps. */
export interface RaceResult {
  circuit: string;
  place: number;
  time: number;
  /** Les Baies ramassées sur la piste. */
  coins: number;
}

export class Course extends Game {
  mute = true;
  result: RaceResult | null = null;
  private circuit: Circuit = CIRCUITS[0];
  private track: Track = { pts: [], room: [] };
  private runners: Runner[] = [];
  private pads: { i: number; x: number; y: number; way: Pt; hot: number }[] = [];
  private boxes: (Pt & { off: number })[] = [];
  private coins: (Pt & { got: boolean })[] = [];
  private purse = 0;
  private traps: (Pt & { by: Runner; age: number })[] = [];
  private waves: { i: number; by: Runner; to: Runner }[] = [];
  private balls: { i: number; from: number; by: Runner; lane: number }[] = [];
  private clock = 0;
  private lost = 0;
  private lap = 0;
  private place = 0;
  private lead = 0;
  private swam = false;
  private map: HTMLCanvasElement | null = null;
  private board: { root: HTMLElement; rows: Map<Runner, { el: HTMLElement; gap: HTMLElement; item: HTMLImageElement }> } | null = null;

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
    player.glide = { vx: 0, vy: 0, ax: 0, ay: 0 };
    // La grille : trois rangs de deux, derrière la ligne ; nous au dernier rang (il y a du monde à doubler).
    const slots = [[2, -1.1], [2, 1.1], [4, -1.1], [4, 1.1], [6, -1.1], [6, 1.1]] as const;
    const runner = (a: Actor, me: boolean, slot: number, o: { id: number; name: string; pace: number; temper: number; color: string }): Runner => {
      const [back, lane] = slots[slot];
      const p = this.pt(0);
      const at = { x: p.x + lane, y: p.y + back };
      const from = me ? { x: a.x, y: a.y } : at;
      if (!me) [a.x, a.y, a.prevX, a.prevY] = [at.x, at.y, at.x, at.y];
      a.dir = 4;
      return { a, me, id: o.id, name: o.name, color: o.color, pace: o.pace, temper: o.temper, at: -back, lane, laneT: 1, stun: 0, slow: 0, safe: 0, boost: 0, gear: 1, chain: 0, chainT: 0, shield: 0, star: 0, float: 0, dust: 0, draft: 0, item: null, heldT: 0, swing: 0, windup: null, stuck: 0, done: 0, from };
    };
    RIVALS.forEach((r, i) => {
      const a = this.cast(r.id, this.pt(0), 4, ['Walk', 'Sleep']);
      this.runners.push(runner(a, false, i, r));
    });
    this.runners.push(runner(player, true, 5, { id: player.speciesId, name: 'Toi', pace: 1, temper: 0, color: GOLD }));
    keeper.dir = 0;
    this.furnish();
    this.rank();
    this.refresh();
  }
  /** Les panneaux à flèches et les Poké Balls à bonus. */
  private furnish(): void {
    let [pad, box, coin] = [14, 22, 30];
    for (let i = 10; i < this.n - 8; i++) {
      const [a, b] = [this.along(i), this.along(i + 6)];
      const straight = a.x * b.x + a.y * b.y > 0.86;
      const room = this.roomAt(i);
      // (Droit sur une des quatre directions, à peu de chose près : un panneau de cases ne se pose pas de travers.)
      if (i >= pad && room >= 1 && straight && Math.max(Math.abs(a.x), Math.abs(a.y)) > 0.9) {
        const q = this.side(i, room > 1 ? pick([-1, 0, 1]) : 0);
        const way = Math.abs(a.x) > Math.abs(a.y) ? { x: Math.sign(a.x), y: 0 } : { x: 0, y: Math.sign(a.y) };
        this.pads.push({ i, ...this.fit(q, way), way, hot: 0 });
        pad = i + 24;
      } else if (i >= box && room >= 2) {
        for (const lane of [-1.6, 0, 1.6]) this.boxes.push({ ...this.side(i, lane), off: 0 });
        box = i + 30;
      } else if (i >= coin && straight) {
        // Un rang de quatre Baies, sur une file : de quoi choisir sa ligne.
        const lane = room > 1 ? pick([-1.2, 0, 1.2]) : 0;
        for (const k of [0, 2, 4, 6]) this.coins.push({ ...this.side(i + k, lane), got: false });
        coin = i + Math.max(26, Math.round(this.n / 9));
      }
    }
    // (Deux Poké Balls au même endroit, quand le chemin est étroit : une seule.)
    this.boxes = this.boxes.filter((p, i) => this.boxes.findIndex((q) => dist(p, q) < 0.9) === i);
  }

  /** Calé sur les cases, et toutes libres : sinon le point lui-même. */
  private fit(p: Pt, way: Pt): Pt {
    const q = { x: Math.floor(p.x) + (way.x ? 0 : 0.5), y: Math.floor(p.y) + (way.y ? 0 : 0.5) };
    return this.open(q) ? q : p;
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
    // (On a fini, pas eux : ils arrivent l'un après l'autre, le classement suit.)
    if (!this.result) return;
    this.clock += dt;
    for (const r of this.runners) {
      if (r.me) {
        r.a.gear = 1;
        continue;
      }
      this.feel(r, dt);
      this.run(r, dt);
      this.follow(r);
    }
  }

  step(dt: number, raw: InputSample): void {
    this.clock += dt;
    for (const p of this.pads) p.hot = Math.max(0, p.hot - dt * 2);
    for (const b of this.boxes) b.off = Math.max(0, b.off - dt);
    for (const t of this.traps) t.age += dt;
    if (this.traps[0]?.age > TRAP_LIFE) this.traps.shift();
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
    for (const k of ['stun', 'slow', 'safe', 'boost', 'shield', 'star', 'swing', 'float', 'dust', 'chainT'] as const) r[k] = Math.max(0, r[k] - dt);
    if (r.stun > 0) r.a.gear = 0;
    else {
      let g = r.pace;
      if (r.boost > 0) g *= r.gear;
      else if (r.star > 0) g *= STAR.gear;
      else if (r.slow > 0) g *= SLOWED;
      else if (r.dust > 0) g *= 0.72;
      // (Un Ronflex doit pouvoir gagner ; mais un Pokémon rapide, ça se sent : « faire en sorte que la vitesse du Pokémon » compte.
      // Les rivaux n'en suivent plus qu'un tiers.)
      if (!r.me) g *= this.band(r) * (1 + ((this.me.pokemon?.speedMult ?? 1) - 1) * 0.35);
      r.a.gear = g;
    }
    // Le ballon l'emporte à une demi-case du sol, et le repose à la fin.
    if (r.me || r.float > 0 || r.a.perch > 0) {
      const h = r.float > 0 ? Math.min(1, r.float * 3, (FLOAT - r.float) * 4) : 0;
      r.a.perch = h * (12 + Math.sin(this.t * 5) * 2);
      r.a.aloft = h > 0;
    }
    this.pull(r, dt);
    if (r.dust > 0 && Math.random() < dt * 22) this.burst(r.a, ['#e8d098', '#c8a868', '#fff0c8'], 1, 0.8);
    if (r.star > 0 && Math.random() < dt * 24) this.burst(r.a, ['#ffe27a', '#ff9ad8', '#8ae0ff', '#ffffff'], 1, 0.7);
    if (r.boost > 0 && Math.random() < dt * 30) this.burst(r.a, ['#ffffff', '#ffd24a', '#ff8a3a'], 1, 0.5);
  }
  /** Les rivaux restent à portée : un peu plus vite loin derrière nous, un peu moins loin devant. */
  private band(r: Runner): number {
    const me = this.runners.find((q) => q.me)!;
    // (Groupés : « on voit pas les autres Pokémon », ils filaient hors de l'écran dès le premier virage. Le dernier tiers est
    // à qui court le mieux.)
    const late = me.at > this.n * (this.circuit.laps - 0.35);
    return late ? clamp(1 - (r.at - me.at) * 0.007, 0.84, 1.1) : clamp(1 - (r.at - me.at - 2) * 0.015, 0.74, 1.18);
  }

  /** L'aspiration : à courir dans le dos d'un autre, on prend son élan pour le doubler. */
  private pull(r: Runner, dt: number): void {
    const d = this.along(r.at);
    const on = this.runners.some((q) => {
      if (q === r || q.done || q.at <= r.at) return false;
      const [dx, dy, far] = [q.a.x - r.a.x, q.a.y - r.a.y, dist(q.a, r.a)];
      return far > 0.7 && far < DRAFT.reach && (dx * d.x + dy * d.y) / far > 0.88;
    });
    if (!on || r.boost > 0 || r.stun > 0 || r.slow > 0 || this.clock < 2) {
      r.draft = Math.max(0, r.draft - dt * 2);
      return;
    }
    if ((r.draft += dt * (r.me ? 1 : 0.5)) < DRAFT.t) return;
    r.draft = 0;
    this.kick(r, DRAFT.last, DRAFT.gear);
    if (!r.me) return;
    this.say(r.a, 'Aspiration !', '#8ae0ff');
    moveSfx('flying', 'gust');
  }

  /** Un boost ; coup sur coup, ils s'ajoutent (« faire en sorte que la vitesse se stack »). */
  private kick(r: Runner, t: number, gear: number): void {
    r.chain = r.chainT > 0 ? Math.min(CHAIN.max, r.chain + 1) : 0;
    [r.boost, r.gear, r.chainT] = [t, gear + r.chain * CHAIN.gear, t + CHAIN.t];
    if (r.me && r.chain) this.say(r.a, `Élan ×${r.chain + 1}`, '#ffd23a');
  }

  private mine(r: Runner, dt: number, raw: InputSample): void {
    // Le sens de la piste redresse un peu notre course, tant qu'on y est.
    const g = r.a.glide;
    if (g) {
      const to = this.pt(r.at + 4);
      const d = Math.max(0.01, dist(r.a, to));
      const on = dist(r.a, this.pt(r.at)) < 3;
      [g.ax, g.ay] = on ? [(to.x - r.a.x) / d, (to.y - r.a.y) / d] : [0, 0];
    }
    // Le départ lancé : une touche juste au top.
    if (this.clock < JUMP && (raw.move >= 0 || raw.interact || raw.dash) && r.boost <= 0) {
      this.kick(r, TURBO.t * 0.7, TURBO.gear);
      this.say(r.a, 'Départ lancé !', '#ffe27a');
      moveSfx('fire', 'flame-charge');
      return;
    }
    if (r.item) r.heldT += dt;
    if (r.stun > 0) this.ask = '';
    else if (this.lost > 0.4) this.ask = 'Un raccourci ne compte pas : reprends la piste là où tu l’as quittée, suis la flèche';
    else this.ask = r.item ? `[E] ${ITEMS[r.item].label} : ${ITEMS[r.item].does}` : 'Attaque ou dash : bouscule un rival · colle-toi derrière lui : aspiration';
    if (r.stun > 0) return;
    if (raw.interact && r.item) this.use(r);
    else if ((raw.move >= 0 || raw.interact) && r.swing <= 0) {
      r.swing = 0.6;
      this.me.playAction(['Attack', 'Strike'], 0);
      const foe = this.reach(r);
      if (foe) this.hurtRunner(foe, r);
      moveSfx('normal', 'tackle');
    }
    // (Un dash à travers quelqu'un compte pour un coup.)
    if (r.a.dashT > 0) {
      const foe = this.runners.find((q) => q !== r && q.safe <= 0 && !q.done && dist(q.a, r.a) < 1);
      if (foe) this.hurtRunner(foe, r);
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
  private hurtRunner(r: Runner, by: Runner | null): void {
    if (r.safe > 0 || r.star > 0 || r.float > 0 || r.done) return;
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
    if (r.a.glide) [r.a.glide.vx, r.a.glide.vy] = [r.a.glide.vx * 0.25, r.a.glide.vy * 0.25];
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
    r.item = pick<Item>(p === 1 ? ['bouclier', 'piege', 'piege', 'ballon', 'turbo'] : p >= 5 ? ['turbo', 'etoile', 'tempete', 'echange', 'boule', 'onde'] : ['turbo', 'bouclier', 'piege', 'onde', 'boule', 'ballon', 'tempete']);
    r.heldT = 0;
    if (!r.me) return;
    sfx('loot');
    this.say(r.a, ITEMS[r.item].label, '#ffe27a');
  }
  /** Celui qui le précède. */
  private ahead(r: Runner): Runner | undefined {
    return this.runners.filter((q) => q !== r && !q.done && q.at > r.at).sort((p, q) => p.at - q.at)[0];
  }
  private use(r: Runner): void {
    const it = r.item!;
    r.item = null;
    if (it === 'turbo') {
      this.kick(r, TURBO.t, TURBO.gear);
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
      // Trois en travers de la piste, là où il y a la place.
      // (Un rival n'en pose qu'un : « il y a des obstacles partout ».)
      for (const k of r.me ? [0, -1.5, 1.5] : [0]) {
        const q = { x: p.x - d.y * k, y: p.y + d.x * k };
        if (this.open(q)) this.traps.push({ ...q, by: r, age: 0 });
        else if (!k) this.traps.push({ x: r.a.x, y: r.a.y, by: r, age: 0 });
      }
      while (this.traps.length > 10) this.traps.shift();
    } else if (it === 'ballon') {
      r.float = FLOAT;
      [r.boost, r.gear] = [FLOAT * 0.6, 1.25];
      r.slow = 0;
      if (r.me) moveSfx('flying', 'gust');
    } else if (it === 'boule') {
      this.balls.push({ i: r.at + 1, from: r.at, by: r, lane: 0 });
      if (r.me) moveSfx('rock', 'rock-throw');
    } else if (it === 'tempete') {
      for (const q of this.runners) {
        if (q.at <= r.at || q.done || q.star > 0) continue;
        q.dust = STORM;
        this.burst(q.a, ['#e8d098', '#c8a868', '#fff0c8'], 18, 1.3);
        if (q.me) this.s.toast(`${r.name} lève une tempête !`);
      }
      moveSfx('ground', 'sand-attack');
    } else if (it === 'echange') {
      const to = this.ahead(r);
      if (!to || to.at - r.at > 45) [r.boost, r.gear] = [TURBO.t, TURBO.gear];
      else {
        for (const [p, q] of [[r, to], [to, r]] as const) this.burst(q.a, ['#ff6a5a', '#ffffff'], 16, 1.2), (p.safe = Math.max(p.safe, 1));
        const [x, y, at] = [r.a.x, r.a.y, r.at];
        [r.a.x, r.a.y, r.at] = [to.a.x, to.a.y, to.at];
        [to.a.x, to.a.y, to.at] = [x, y, at];
        for (const q of [r, to]) [q.a.prevX, q.a.prevY] = [q.a.x, q.a.y];
        if (to.me) this.s.toast(`${r.name} t’a pris ta place !`);
        moveSfx('psychic', 'teleport');
      }
    } else {
      const to = this.ahead(r);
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
    if (!foe || foe.safe > 0 || Math.random() > dt * (0.3 + r.temper) * (foe.me ? 0.6 : 1)) return;
    // (Il l'annonce : un « ! », le temps de s'écarter ou de frapper le premier.)
    r.windup = { t: 0.55, on: foe };
    r.swing = 7 - r.temper * 2;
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
    this.result = { circuit: this.circuit.id, place, time: this.clock, coins: this.purse };
    this.verdict = place === 1 ? 'Victoire !' : `${place}e place`;
    if (place <= 3) this.s.score = this.s.sheet.goal;
    this.over = true;
    this.burst(r.a, ['#ffe27a', '#ffffff', '#ff8a3a', '#8ae0ff'], 40, 2);
  }
  /** Ce qu'il y a sous ses pieds. */
  private touch(r: Runner): void {
    if (r.done) return;
    for (const p of this.pads) {
      if (Math.abs(p.x - r.a.x) > (p.way.x ? 2 : 1.5) || Math.abs(p.y - 0.2 - r.a.y) > (p.way.y ? 2 : 1.5) || r.boost > PAD.t * 0.7 || r.float > 0) continue;
      this.kick(r, PAD.t, PAD.gear);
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
    if (r.me)
      for (const c of this.coins) {
        if (c.got || dist(c, r.a) > 0.95) continue;
        c.got = true;
        this.purse++;
        this.burst(c, ['#7ab8ff', '#ffffff'], 5, 0.7);
        sfx('coin');
      }
    if (r.float > 0) return;
    const trap = this.traps.find((t) => (t.by !== r || t.age > 1.5) && dist(t, r.a) < 0.75);
    if (trap) {
      this.traps.splice(this.traps.indexOf(trap), 1);
      this.hurtRunner(r, trap.by);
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
    // La boule de fer roule sur la piste, et prend le premier qu'elle rencontre.
    for (const o of [...this.balls]) {
      o.i += BALL * dt;
      const p = this.pt(o.i);
      if (Math.random() < dt * 40) this.burst(p, ['#c8a868', '#8a8a9a', '#ffffff'], 1, 0.6);
      const foe = this.runners.find((q) => q !== o.by && !q.done && dist(q.a, p) < 1.05);
      if (!foe && o.i - o.from < BALL_REACH) continue;
      this.balls.splice(this.balls.indexOf(o), 1);
      this.burst(p, ['#8a8a9a', '#ffffff', '#ffd24a'], 16);
      if (foe) this.hurtRunner(foe, o.by);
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
    player.glide = null;
    player.perch = 0;
    player.canSwim = this.swam;
    player.aloft = false;
    this.map?.remove();
    this.map = null;
    this.board?.root.remove();
    this.board = null;
  }

  // ── Le dessin ──

  floor(v: View): void {
    const { b, camX, camY, k } = v;
    const px = (p: Pt) => [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k] as const;
    const me = this.runners.find((r) => r.me);
    if (!me) return;
    startLine(v);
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
    for (const p of this.pads) if (dist(p, this.me) < 32) drawPad(v, p, this.t);
    for (const r of this.runners) {
      // Chacun son disque de couleur : on sait qui est qui d'un coup d'œil.
      disc(v, r.a, r.color, r.me ? 0.72 : 0.64);
      if (r.draft > 0.15 && r.me) ring(v, r.a.x, r.a.y, 0.95, '#8ae0ff', 1, clamp(r.draft / DRAFT.t, 0, 1));
      if (r.windup?.on.me) ring(v, r.a.x, r.a.y, HIT, 'rgba(255,80,60,0.85)', 1, 1 - r.windup.t / 0.55);
    }
  }
  things(): { y: number; draw(v: View): void }[] {
    if (!this.n) return [];
    const shown = (p: Pt) => dist(p, this.me) < 30;
    return [
      { y: START.y + 0.4, draw: (v) => startGate(v, this.s.atlas, this.me) },
      ...this.coins.filter((p) => !p.got && shown(p)).map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'ORANBERRY', p.x, p.y, 0.1 + 0.08 * Math.sin(this.t * 4 + p.y), 0.75) })),
      ...this.boxes.filter((p) => p.off <= 0 && shown(p)).map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'POKEBALL', p.x, p.y, 0.18 + 0.1 * Math.sin(this.t * 4 + p.x), 0.9) })),
      ...this.traps.filter(shown).map((p) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'STICKYBARB', p.x, p.y, 0, 0.85) })),
      ...this.balls.map((o) => ({ p: this.pt(o.i), o })).filter(({ p }) => shown(p)).map(({ p }) => ({ y: p.y, draw: (v: View) => drawIcon(v, 'IRONBALL', p.x, p.y, 0.1 + 0.18 * Math.abs(Math.sin(this.t * 16)), 1.2) })),
      ...this.runners.filter((r) => r.float > 0).map((r) => ({ y: r.a.y - 0.01, draw: (v: View) => drawIcon(v, 'AIRBALLOON', r.a.x, r.a.y, 1.9 + r.a.perch / TILE, 1.3) })),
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
    if (me?.dust) this.haze(v, me.dust);
    for (const r of this.runners) if (!r.me && !r.done) this.tag(v, r);
    this.plan();
    this.ranks();
  }
  /** Le repère d'un rival : une flèche à sa couleur sur sa tête ; hors de l'écran, son portrait au bord, du côté où il est. */
  private tag(v: View, r: Runner): void {
    const { b, camX, camY, k } = v;
    const sh = r.a.sheet;
    const high = sh ? sh.footRow + 1 - sh.topRow : 24;
    const [x, y] = [(r.a.x * TILE - camX) * k, (r.a.y * TILE - high - r.a.perch - camY) * k];
    const [w, h] = [b.canvas.width, b.canvas.height];
    const m = 15 * k;
    if (x > 0 && x < w && y > -4 * k && y < h) {
      const top = y - (r.item ? 15 : 4) * k + Math.sin(this.t * 6 + r.id) * k;
      for (const [s, c] of [[6, '#17131f'], [4, r.color]] as const) {
        b.fillStyle = c;
        b.beginPath();
        b.moveTo(x - s * k, top - s * 1.1 * k - (s === 4 ? k : 0));
        b.lineTo(x + s * k, top - s * 1.1 * k - (s === 4 ? k : 0));
        b.lineTo(x, top + (s === 6 ? 1.6 : 0) * k);
        b.fill();
      }
      return;
    }
    // (Seulement ceux qui sont proches : loin, le classement et le plan suffisent.)
    if (!sh || dist(r.a, this.me) > 34) return;
    // (Hors du bandeau, du classement et du plan.)
    const [cx, cy] = [clamp(x, w * 0.27, w - m), clamp(y, h * 0.24, h * 0.8)];
    b.fillStyle = '#17131f';
    b.beginPath();
    b.arc(cx, cy, 12.5 * k, 0, Math.PI * 2);
    b.fill();
    b.fillStyle = r.color;
    b.beginPath();
    b.arc(cx, cy, 11 * k, 0, Math.PI * 2);
    b.fill();
    b.save();
    b.beginPath();
    b.arc(cx, cy, 9.5 * k, 0, Math.PI * 2);
    b.fillStyle = '#f4ecd8';
    b.fill();
    b.clip();
    const half = Math.ceil(Math.max(sh.bodyWidth, sh.footRow + 1 - sh.topRow) / 2) + 1;
    b.drawImage(sh.image, Math.round(sh.centerCol) - half, Math.round((sh.topRow + sh.footRow + 1) / 2) - half, half * 2, half * 2, cx - 10 * k, cy - 10 * k, 20 * k, 20 * k);
    b.restore();
  }
  /** Dans la tempête : du sable qui file en travers de l'écran. */
  private haze(v: View, left: number): void {
    const { b, k } = v;
    const [w, h] = [b.canvas.width, b.canvas.height];
    const a = Math.min(1, left * 2);
    b.fillStyle = `rgba(214,178,108,${0.3 * a})`;
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const u = (this.t * (1.1 + (i % 5) * 0.25) + i * 0.317) % 1.2;
      b.fillStyle = i % 3 ? `rgba(255,240,200,${0.55 * a})` : `rgba(168,128,72,${0.6 * a})`;
      b.fillRect(Math.round(w * (1.1 - u)), Math.round(h * ((i * 0.618) % 1) + u * 40), (14 + (i % 4) * 8) * k, k);
    }
  }
  /** Le classement en direct, à gauche : la place, le portrait, le nom, l'écart, ce qu'il tient. */
  private ranks(): void {
    if (!this.board) {
      const root = document.createElement('div');
      root.className = 'race-board';
      const rows = new Map<Runner, { el: HTMLElement; gap: HTMLElement; item: HTMLImageElement }>();
      for (const r of this.runners) {
        const el = document.createElement('div');
        el.className = `row${r.me ? ' me' : ''}`;
        el.style.setProperty('--c', r.color);
        const name = document.createElement('b');
        name.textContent = r.name;
        const gap = document.createElement('i');
        const item = document.createElement('img');
        item.hidden = true;
        el.append(pixelMon(r.id), name, gap, item);
        root.append(el);
        rows.set(r, { el, gap, item });
      }
      document.body.append(root);
      this.board = { root, rows };
    }
    const order = this.order();
    const me = order.find((r) => r.me)!;
    for (const [i, r] of order.entries()) {
      const { el, gap, item } = this.board.rows.get(r)!;
      el.style.order = String(i);
      el.dataset.n = String(i + 1);
      const far = Math.round(r.at - me.at);
      const text = r.me ? '' : r.done ? 'arrivé' : `${far > 0 ? '+' : ''}${far}`;
      if (gap.textContent !== text) gap.textContent = text;
      item.hidden = !r.item;
      const src = r.item ? `/game/assets/essentials/items/${ITEMS[r.item].icon}.png` : '';
      if (src && item.getAttribute('src') !== src) item.src = src;
    }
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
      g.fillStyle = r.color;
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#17131f';
      g.stroke();
    }
  }
}

/** La ligne de départ : trois rangs de damier, bordés de blanc. Elle est là même quand on ne court pas. */
export function startLine({ b, camX, camY, k }: View): void {
  const [x, y] = [Math.round(((START.x - 3) * TILE - camX) * k), Math.round(((START.y - 0.5) * TILE - camY) * k)];
  const c = (TILE / 2) * k;
  b.fillStyle = 'rgba(255,255,255,0.88)';
  b.fillRect(x, y - 2 * k, 12 * c, 3 * c + 4 * k);
  b.fillStyle = 'rgba(24,20,32,0.88)';
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) b.fillRect(x + i * c, y + j * c, c, c);
}
/** Le portique, dessus ; il s'efface quand on est derrière lui (« là, le portail, il gêne »). */
export function startGate(v: View, atlas: CanvasImageSource, me: Pt): void {
  const behind = Math.abs(me.x - START.x) < 3.4 && me.y < START.y + 0.6 && me.y > START.y - 3.8;
  v.b.globalAlpha = behind ? 0.35 : 1;
  blit(v, atlas, VALLEY_ART.gate, START.x, START.y + 0.4, 0, 1.5);
  v.b.globalAlpha = 1;
}

/** Un disque de couleur sous les pieds, cerclé de sombre. */
function disc(v: View, p: Pt, color: string, r: number): void {
  const { b, camX, camY, k } = v;
  const [x, y] = [(p.x * TILE - camX) * k, (p.y * TILE - camY) * k];
  for (const [s, c, a] of [[r + 0.1, '#17131f', 0.7], [r, color, 0.85], [r - 0.2, '#ffffff', 0.25]] as const) {
    b.globalAlpha = a;
    b.fillStyle = c;
    b.beginPath();
    b.ellipse(x, y, s * TILE * k, s * TILE * k * 0.55, 0, 0, Math.PI * 2);
    b.fill();
  }
  b.globalAlpha = 1;
}
/**
 * Un panneau d'élan : les cases à flèches vertes des arènes d'Essentials (Gyms interior.png, colonne 7, rangées 66 à 69 :
 * gauche, droite, haut, bas), trois de large, quatre de long, repeintes en or sur plaque sombre ; une vague de lumière y
 * court dans le sens de la piste.
 */
let gym: HTMLCanvasElement | null = null;
let asked = false;
function drawPad(v: View, p: { x: number; y: number; way: Pt; hot: number }, t: number): void {
  if (!asked) {
    asked = true;
    void loadImage(ESSENTIALS_SHEETS.gym).then((img) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [32, 128];
      const g = c.getContext('2d')!;
      g.drawImage(img, 224, 66 * 32, 32, 128, 0, 0, 32, 128);
      const d = g.getImageData(0, 0, 32, 128);
      for (let i = 0; i < d.data.length; i += 4) {
        const [r, v2, bl] = [d.data[i], d.data[i + 1], d.data[i + 2]];
        const arrow = v2 > r + 24 && v2 >= bl;
        const u = (r + v2 + bl) / 765;
        [d.data[i], d.data[i + 1], d.data[i + 2]] = arrow ? [255, 120 + 120 * u, 30 + 60 * u] : [26 + 44 * u, 22 + 38 * u, 44 + 60 * u];
      }
      g.putImageData(d, 0, 0);
      gym = c;
    }, () => {});
  }
  if (!gym) return;
  const { b, camX, camY, k } = v;
  const { way } = p;
  const row = way.x < 0 ? 0 : way.x > 0 ? 1 : way.y < 0 ? 2 : 3;
  const s = TILE * k;
  const at = (x: number, y: number) => [Math.round((x * TILE - camX) * k), Math.round((y * TILE - camY) * k)] as const;
  const [hx, hy] = way.x ? [2, 1.5] : [1.5, 2];
  const [x0, y0] = at(p.x - hx, p.y - hy);
  b.fillStyle = '#17131f';
  b.fillRect(x0 - 2 * k, y0 - 2 * k, hx * 2 * s + 4 * k, hy * 2 * s + 4 * k);
  b.fillStyle = p.hot ? '#ffffff' : '#ffd23a';
  b.fillRect(x0 - k, y0 - k, hx * 2 * s + 2 * k, hy * 2 * s + 2 * k);
  for (let j = 0; j < hy * 2; j++)
    for (let i = 0; i < hx * 2; i++) {
      const [x, y] = [x0 + i * s, y0 + j * s];
      b.drawImage(gym, 0, row * 32, 32, 32, x, y, s, s);
      // La vague : de l'entrée à la sortie du panneau.
      const n = way.x > 0 ? i : way.x < 0 ? hx * 2 - 1 - i : way.y > 0 ? j : hy * 2 - 1 - j;
      const u = (((t * 5 - n) % 4) + 4) % 4;
      const glow = Math.max(p.hot, u < 1.4 ? 1 - u / 1.4 : 0);
      if (glow <= 0.05) continue;
      b.globalCompositeOperation = 'lighter';
      b.globalAlpha = 0.85 * glow;
      b.drawImage(gym, 0, row * 32, 32, 32, x, y, s, s);
      b.globalAlpha = 1;
      b.globalCompositeOperation = 'source-over';
    }
}
