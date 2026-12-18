import { sfx } from '../audio/audio';
import { loadSheet } from '../assets/pmd';
import { TRIAL_NPCS } from '../data/species';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { TILE, VOLCANIC } from '../world/tiles';
import { trialHud, type TrialHud } from './trialhud';

// ── L'Éruption, l'épreuve du volcan (18 décembre 2026) ───────────────────────────────────────────
// Demande du joueur : « un Pokémon référent pour chaque habitat […] tu lui parles et tu peux lancer une
// épreuve en mini-jeu […] le volcan qui rentre en éruption, un truc stylé ». Première des épreuves des
// habitats : on parle à Chartor, au pied du cône, et le volcan se réveille pour de bon.
//
// Retour du même jour : « tout le terrain s'agrandit, un terrain un peu imaginaire, et le volcan lâche des trucs tout autour.
// Il faut récupérer les braises ; et des fois c'est pas des braises, c'est des pièges ». On se bat donc sur une carte à part
// (world/arena.ts, craterRoom) : l'île pousse sous les pieds, la roche gagne sur la lave, et le volcan est au milieu.
//
// Une minute à tenir, avec trois cœurs. Tout sort du cratère, monte en cloche et retombe sur sa marque (pas de pluie venue de
// nulle part), et se lit à sa couleur :
//   - les braises, en or : on les ramasse avant qu'elles ne refroidissent. Tenir suffit pour gagner, elles font le score ;
//   - les roches, en rouge : elles éclatent en touchant le sol ;
//   - les pièges, en violet : une braise noire, qui se pose là où elles tombent, bat, et saute. Y toucher la fait sauter ;
//   - les failles : une fêlure court au sol, rougit, puis crache sa lave d'un bout à l'autre ;
//   - les bouquets, deux fois : une volée de braises d'un coup, mêlée de pièges ;
//   - les salves, dans les vingt dernières secondes : un anneau de roches se referme autour du joueur.
//
// Rien ici ne touche aux PV du Pokémon : l'épreuve a ses cœurs à elle, et l'on ne tombe pas K.O. au Repaire.
// L'esquive vaut comme en combat (un dash traverse tout), mais main.ts rend au dash sa lenteur de run : au
// rythme du Repaire, quatre fois plus vif, il n'y aurait rien à craindre.

/** Durée de l'épreuve (s), et de ce qui la précède (le grondement, le compte à rebours) et la suit. */
export const ERUPTION_TIME = 60;
const WARN = 4.2;
/** Le temps (s) que met la roche à gagner sur la lave : personne ne bouge. */
const GROW = 2.2;
const FADE = 0.45;
const OUTRO = 3.2;
const HEARTS = 3;
/** Après un coup, le temps (s) où rien ne touche. */
const MERCY = 1.4;
/** Les marques au sol sont des disques vus de biais (CombatFx.drawMark) : même aplatissement pour toucher. */
const FLAT = 0.55;
/** Le cratère, au-dessus du pied du cône (cases) : VOLCANO, 106 px au-dessus de son pied. */
const CRATER_H = 6.6;
/** Ce qui ne vise pas le joueur tombe à moins de NEAR cases de lui : le terrain est grand, le reste ne se verrait pas. */
const NEAR = 10;
const EMBER_LIFE = 7;
/** Un piège : le temps avant qu'il ne saute, et son souffle (cases). */
const TRAP_LIFE = 3.4;
const TRAP_R = 1.9;
const EMBER_REACH = 0.95;
const GRAVITY = 15;
/** L'île est plus large que haute. */
const SQUASH = 0.7;

type Kind = 'rock' | 'ember' | 'trap';
interface Bomb {
  x: number;
  y: number;
  r: number;
  t: number;
  dur: number;
  /** Hauteur de sa cloche au-dessus de la ligne cratère → cible (cases). */
  arc: number;
  spin: number;
  rock: number;
  kind: Kind;
}
interface Crack {
  pts: { x: number; y: number; jag: number; done: boolean }[];
  t: number;
}
interface Ember {
  x: number;
  y: number;
  t: number;
}
/** Une étincelle : sa place au sol, sa hauteur `h` ; des carrés d'un ou deux pixels, rien de dessiné. */
interface Spark {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  t: number;
  life: number;
  s: number;
  c: string;
}

/** Une faille : sa lecture (s), puis le temps entre deux jets, et leur rayon. */
const CRACK_WARN = 1.05;
const CRACK_STEP = 0.07;
const CRACK_R = 0.85;

export interface EruptionResult {
  won: boolean;
  /** Parti avant la fin : ni victoire ni défaite. */
  left: boolean;
  embers: number;
  time: number;
}
export interface EruptionHooks {
  shake(n: number): void;
  toast(text: string, stamp?: string): void;
  /** Le terrain agrandi (craterRoom), et le retour devant Chartor. */
  enter(): WorldMap;
  exit(): void;
  done(r: EruptionResult): void;
}

type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };

/** La couleur de chaque marque au sol. */
const MARK: Record<Kind, string> = { rock: '#ff6a20', ember: '#ffd65a', trap: '#b45aff' };
/** Un piège : du noir au violet vif. */
const DUD = ['#ffd6ff', '#e07aff', '#9a3ad8', '#4a1a6a', '#1c0f26'];
const LAVA = ['#fff0a8', '#ffc24a', '#ff8a2a', '#f0521c', '#b02a10'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Les rochers à lancer : ceux de la planche du joueur (VOLCANIC.rocks), les petits seulement. */
const BOMB_ROCKS = VOLCANIC.rocks.filter((r) => r.rect[2] <= 28);

export class Eruption {
  fade = 0;
  readonly npcs: Actor[] = [];
  private state: 'off' | 'door' | 'warn' | 'on' | 'end' | 'leave' = 'off';
  private t = 0;
  private hearts = HEARTS;
  private embersGot = 0;
  private mercy = 0;
  private won = false;
  private bombs: Bomb[] = [];
  private cracks: Crack[] = [];
  private embers: Ember[] = [];
  private traps: Ember[] = [];
  private sparks: Spark[] = [];
  private nextBomb = 0;
  private nextCrack = 0;
  private nextRing = 0;
  private nextEmber = 0;
  private nextTrap = 0;
  private nextBouquet = 0;
  private gone = false;
  private held = 0;
  private rumble = 0;
  private counted = 4;
  /** La lueur du ciel : 0, l'ordinaire ; 1, l'éruption à son comble. */
  private heat = 0;
  /** Le pied du volcan. */
  private vent = { x: 0, y: 0 };
  private world: WorldMap | null = null;
  /** La fumée du volcan (WorldMap.chimneys), à rendre telle quelle à la fin. */
  private plume: { c: { x: number; y: number; color: string; size?: number }; color: string; size?: number } | null = null;
  private readonly hud: TrialHud;

  constructor(
    parent: HTMLElement,
    private readonly atlas: CanvasImageSource,
    private readonly fx: CombatFx,
    private readonly hooks: EruptionHooks,
  ) {
    this.hud = trialHud(parent, 'L’ÉRUPTION');
  }

  get active(): boolean {
    return this.state !== 'off';
  }
  /** La caméra lève les yeux de quelques cases, en douceur : il faut voir le cratère pour voir venir les bombes. */
  get lift(): number {
    return 2.6 * Math.min(1, this.heat * 1.8);
  }

  /** Sur le terrain agrandi (et non encore devant Chartor). */
  get inside(): boolean {
    return this.world !== null;
  }
  /** Le voile passe, ou la roche pousse : plus rien ne répond. */
  get frozen(): boolean {
    return this.state === 'door' || this.state === 'leave' || (this.state === 'warn' && this.t < GROW);
  }

  start(): void {
    this.stop();
    this.state = 'door';
    this.t = 0;
    this.hearts = HEARTS;
    this.embersGot = 0;
    this.mercy = 0;
    this.counted = 4;
    this.rumble = 0;
    this.won = this.gone = false;
    sfx('quake');
  }

  private arrive(): void {
    const world = this.hooks.enter();
    this.world = world;
    this.vent = { ...world.hub };
    const c = world.chimneys?.[0];
    if (c) this.plume = { c, color: c.color, size: c.size };
    // Chartor regarde, au sud ; c'est à lui qu'on parle pour s'arrêter.
    const a = new Actor(TRIAL_NPCS.fire, world.hub.x, world.hub.y + 10.4);
    a.dir = 4;
    void loadSheet(a.speciesId, ['Idle']).then((s) => {
      a.sheet = s;
      a.setPose(['Idle']);
    });
    this.npcs.push(a);
    this.state = 'warn';
    this.t = 0;
    this.hud.root.hidden = false;
    this.hooks.toast('L’île s’agrandit…');
    this.hooks.shake(0.3);
    sfx('quake');
    this.refresh();
  }

  /** Tout s'arrête net (on quitte le Repaire, la carte est refaite) : sans résultat. */
  stop(): void {
    if (this.plume) {
      this.plume.c.color = this.plume.color;
      this.plume.c.size = this.plume.size;
    }
    this.plume = null;
    this.state = 'off';
    this.world = null;
    this.heat = 0;
    this.bombs = [];
    this.cracks = [];
    this.embers = [];
    this.traps = [];
    this.sparks = [];
    this.npcs.length = 0;
    this.fade = 0;
    this.hud.root.hidden = true;
    this.hud.ask('');
  }

  update(dt: number, input: InputSample, player: Actor, world: WorldMap): void {
    if (this.state === 'off') return;
    if (this.world && world !== this.world) return this.stop();
    this.t += dt;
    if (this.state === 'door' || this.state === 'leave') {
      this.fade = Math.min(1, this.t / FADE);
      if (this.t < FADE) return;
      if (this.state === 'door') return this.arrive();
      const r: EruptionResult = { won: this.won, left: this.gone, embers: this.embersGot, time: this.held };
      this.stop();
      this.hooks.exit();
      this.fade = 1;
      return this.hooks.done(r);
    }
    this.fade = Math.max(0, this.fade - dt / FADE);
    for (const n of this.npcs) {
      n.tickTimers(dt);
      n.animT += dt;
    }
    this.mercy = Math.max(0, this.mercy - dt);
    const { vent } = this;
    const want = this.state === 'warn' ? (this.t / WARN) * 0.5 : this.state === 'on' ? 0.6 + 0.4 * (this.t / ERUPTION_TIME) : Math.max(0, 1 - this.t / OUTRO);
    this.heat += (want - this.heat) * Math.min(1, dt * 4);
    if (this.plume) {
      this.plume.c.size = (this.plume.size ?? 1) * (1 + 0.7 * this.heat);
      this.plume.c.color = this.heat > 0.15 ? '#4a3836' : this.plume.color;
    }
    this.fountain(dt);
    this.fly(dt);

    if (this.state === 'warn') {
      this.tremble(dt, 0.04 + 0.05 * (this.t / WARN));
      if (this.t < GROW) this.spread(dt);
      // Trois, deux, un : sur les trois dernières secondes du grondement.
      const left = Math.ceil(WARN - this.t);
      if (left < this.counted && left > 0 && left <= 3) {
        this.counted = left;
        this.hooks.toast('Le volcan se réveille…', String(left));
        sfx('click');
      }
      if (this.t >= WARN) {
        this.state = 'on';
        this.t = 0;
        this.nextBomb = 2.5;
        this.nextEmber = 0.2;
        this.nextTrap = 7;
        this.nextCrack = 16;
        this.nextBouquet = 20;
        this.nextRing = 40;
        this.hooks.toast('Ramasse l’or, fuis le violet !', `${ERUPTION_TIME} s`);
        this.hooks.shake(0.35);
        sfx('quake');
        this.burst(vent.x, vent.y, CRATER_H, 60, 9);
      }
    } else if (this.state === 'on') {
      const keeper = this.npcs[0];
      const near = Boolean(keeper) && Math.hypot(player.x - keeper.x, player.y - keeper.y) < 1.8;
      this.hud.ask(near ? '[E] Chartor : s’arrêter là' : '');
      if (near && input.interact) return this.finish(false, true);
      this.tremble(dt, 0.05);
      this.throwThings(player);
      this.strike(dt, player);
      this.gather(dt, player);
      if (this.hearts <= 0) return this.finish(false, false);
      if (this.t >= ERUPTION_TIME) return this.finish(true, false);
    } else {
      this.t < OUTRO * 0.6 && this.tremble(dt, 0.03);
      for (const b of this.bombs) b.t += dt;
      this.bombs = this.bombs.filter((b) => b.t < b.dur);
      // Gagné : le bouquet final, qui retombe en étincelles.
      if (this.won && Math.random() < dt * 5) this.burst(vent.x + rand(-1, 1), vent.y, CRATER_H + rand(0, 3), 26, rand(6, 10));
      if (this.t >= (this.gone ? 0 : OUTRO)) {
        this.state = 'leave';
        this.t = 0;
        return;
      }
    }
    this.refresh();
  }

  private finish(won: boolean, left: boolean): void {
    this.held = Math.min(ERUPTION_TIME, this.t);
    this.gone = left;
    this.hud.ask('');
    this.state = 'end';
    this.t = 0;
    this.won = won;
    // (Ce qui vole encore finit sa course sans toucher personne ; les failles se referment.)
    this.cracks = [];
    this.traps = [];
    if (won) {
      // Les braises encore chaudes reviennent au vainqueur.
      this.embersGot += this.embers.length;
      for (const e of this.embers) this.burst(e.x, e.y, 0.2, 8, 4);
      this.hooks.shake(0.5);
      sfx('quake');
      sfx('victory');
      this.hooks.toast('Le volcan se rendort', `${this.embersGot} braise${this.embersGot > 1 ? 's' : ''}`);
    } else if (!left) {
      sfx('faint');
      this.hooks.toast('Le volcan a eu le dernier mot', `${Math.floor(this.held)} s`);
    }
    this.embers = [];
    this.refresh();
  }

  // ── Ce que lance le volcan ──

  /** Où l'on peut tomber : une case du terrain où l'on marche. */
  private open(x: number, y: number): boolean {
    const w = this.world!;
    return w.reachable[Math.floor(y) * w.w + Math.floor(x)] === 1;
  }
  /** Une place au hasard autour du joueur, entre `r0` et `r1` cases ; null si le sort n'en trouve pas. */
  private around(player: Actor, r0: number, r1: number): { x: number; y: number } | null {
    for (let i = 0; i < 14; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(r0, r1);
      const [x, y] = [player.x + Math.cos(a) * r, player.y + Math.sin(a) * r * 0.75];
      if (this.open(x, y)) return { x, y };
    }
    return null;
  }

  private throwThings(player: Actor): void {
    const u = this.t / ERUPTION_TIME;
    // Les dernières roches doivent toucher le sol avant la fin.
    if (this.t > ERUPTION_TIME - 1.6) return;
    const toss = (kind: Kind, r0: number, r1: number, dur: number) => {
      const p = this.around(player, r0, r1);
      if (p) this.bomb(p.x, p.y, kind === 'rock' ? rand(1.15, 1.5) + 0.35 * u : 0.8, dur, kind);
    };
    if (this.t >= this.nextEmber) {
      this.nextEmber = this.t + rand(0.9, 1.5);
      toss('ember', 3, NEAR, rand(1.2, 1.6));
    }
    if (this.t >= this.nextBomb) {
      this.nextBomb = this.t + (1.15 - 0.6 * u) * rand(0.75, 1.25);
      // Une sur deux vise le joueur (un peu à côté, ou devant lui s'il court) ; les autres ferment le terrain.
      const a = (player.dir * Math.PI) / 4;
      const lead = player.moving ? rand(0, 1.6) : 0;
      const [x, y] = [player.x + Math.sin(a) * lead + rand(-0.6, 0.6), player.y + Math.cos(a) * lead + rand(-0.4, 0.4)];
      if (Math.random() < 0.5 && this.open(x, y)) this.bomb(x, y, rand(1.15, 1.5) + 0.35 * u, 1.75 - 0.45 * u, 'rock');
      else toss('rock', 2, NEAR * 0.8, 1.75 - 0.45 * u);
    }
    if (this.t >= this.nextTrap) {
      this.nextTrap = this.t + 4.6 - 2.2 * u;
      // Près d'une braise, s'il y en a une : c'est elle qu'il garde.
      const e = this.embers.length ? pick(this.embers) : null;
      const at = e && { x: e.x + rand(-1.6, 1.6), y: e.y + rand(-1, 1) };
      if (at && this.open(at.x, at.y)) this.bomb(at.x, at.y, 0.8, 1.2, 'trap');
      else toss('trap', 2, 7, 1.3);
    }
    if (this.t >= this.nextBouquet) {
      this.nextBouquet = this.t + 22;
      this.hooks.toast('Le volcan crache !');
      this.hooks.shake(0.3);
      for (let i = 0; i < 9; i++) toss('ember', 2, NEAR * 0.8, 1.3 + i * 0.09);
      for (let i = 0; i < 4; i++) toss('trap', 2, NEAR * 0.7, 1.5 + i * 0.15);
    }
    if (this.t >= this.nextCrack) {
      this.nextCrack = this.t + (this.t > 38 ? 4.2 : 5.6);
      this.crack(player);
      // Sur la fin, elles se croisent.
      if (this.t > 46) this.crack(player);
    }
    if (this.t >= this.nextRing) {
      // La salve : un anneau de roches autour du joueur, un passage laissé ouvert.
      this.nextRing = this.t + 7.5;
      const n = 8;
      const gap = Math.floor(Math.random() * n);
      const turn = rand(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        if (i === gap) continue;
        const a = turn + (i / n) * Math.PI * 2;
        const [x, y] = [player.x + Math.cos(a) * 2.7, player.y + Math.sin(a) * 2.7 * 0.7];
        if (this.open(x, y)) this.bomb(x, y, 1.15, 1.55 + i * 0.04, 'rock');
      }
      if (this.open(player.x, player.y)) this.bomb(player.x, player.y, 1.3, 2, 'rock');
      this.hooks.shake(0.22);
    }
  }

  private bomb(x: number, y: number, r: number, dur: number, kind: Kind): void {
    this.bombs.push({ x, y, r, kind, t: 0, dur, arc: rand(4.5, 7), spin: rand(-9, 9), rock: Math.floor(Math.random() * BOMB_ROCKS.length) });
    sfx('rockSmash', -14);
    const { vent } = this;
    this.burst(vent.x, vent.y, CRATER_H, 7, 5);
  }

  /** Une faille d'un bord à l'autre de l'arène, qui passe sous le joueur ou presque. */
  private crack(player: Actor): void {
    const a = rand(-0.5, 0.5) + (Math.random() < 0.3 ? Math.PI / 2 : 0);
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const [cx, cy] = [player.x + rand(-0.8, 0.8), player.y + rand(-0.8, 0.8)];
    const pts: Crack['pts'] = [];
    for (let s = -8; s <= 8; s += 1.15) {
      const [x, y] = [cx + dx * s, cy + dy * s];
      if (this.open(x, y)) pts.push({ x, y, jag: rand(-0.3, 0.3), done: false });
    }
    if (pts.length < 3) return;
    if (Math.random() < 0.5) pts.reverse();
    this.cracks.push({ pts, t: 0 });
    sfx('rockSmash', -8);
  }

  // ── Ce qui touche ──

  private strike(dt: number, player: Actor): void {
    for (const b of this.bombs) {
      b.t += dt;
      if (b.t < b.dur) continue;
      if (b.kind !== 'rock') {
        // Une braise ou un piège se pose, sans éclat ni mal.
        (b.kind === 'ember' ? this.embers : this.traps).push({ x: b.x, y: b.y, t: 0 });
        this.burst(b.x, b.y, 0.1, 6, 3.5);
        continue;
      }
      this.fx.attackAnim('fire', b.x, b.y, undefined, true);
      sfx('burn', -4);
      this.burst(b.x, b.y, 0.1, 16, 5.5);
      this.hooks.shake(Math.hypot(b.x - player.x, b.y - player.y) < 4 ? 0.14 : 0.07);
      if (Math.hypot(player.x - b.x, (player.y - b.y) / FLAT) < b.r + 0.1) this.hit(player, b.x, b.y);
    }
    this.bombs = this.bombs.filter((b) => b.t < b.dur);
    this.traps = this.traps.filter((m) => {
      m.t += dt;
      // Y toucher le fait sauter tout de suite (un dash passe au travers).
      if (m.t < TRAP_LIFE && (player.dashT > 0 || Math.hypot(player.x - m.x, player.y - m.y) > 0.8)) return true;
      this.fx.attackAnim('fire', m.x, m.y, undefined, true);
      this.burst(m.x, m.y, 0.2, 22, 7);
      this.hooks.shake(0.14);
      sfx('burn', -3);
      if (Math.hypot(player.x - m.x, (player.y - m.y) / FLAT) < TRAP_R) this.hit(player, m.x, m.y);
      return false;
    });
    for (const c of this.cracks) {
      c.t += dt;
      for (const [i, p] of c.pts.entries()) {
        if (p.done || c.t < CRACK_WARN + i * CRACK_STEP) continue;
        p.done = true;
        for (let n = 0; n < 9; n++) this.spark(p.x + rand(-0.35, 0.35), p.y + rand(-0.15, 0.15), 0, rand(-0.6, 0.6), rand(-0.3, 0.3), rand(4, 8.5), rand(0.5, 0.9));
        if (i % 3 === 0) sfx('burn', -8);
        if (Math.hypot(player.x - p.x, (player.y - p.y) / 0.7) < CRACK_R) this.hit(player, p.x, p.y);
      }
    }
    this.cracks = this.cracks.filter((c) => c.t < CRACK_WARN + c.pts.length * CRACK_STEP + 0.5);
  }

  private hit(player: Actor, x: number, y: number): void {
    // Un dash passe au travers, comme en combat.
    if (this.mercy > 0 || player.dashT > 0 || this.hearts <= 0) return;
    this.hearts--;
    this.mercy = MERCY;
    const d = Math.hypot(player.x - x, player.y - y) || 1;
    player.kbVx = ((player.x - x) / d) * 7;
    player.kbVy = ((player.y - y) / d) * 7;
    player.kbT = 0.18;
    player.playAction(['Hurt'], 0);
    this.fx.impact(player.x, player.y - 0.4, '#ff7a2a');
    this.hooks.shake(0.3);
    sfx('hurt');
    this.hud.marks.animate([{ transform: 'scale(1.6) rotate(-8deg)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
  }

  private gather(dt: number, player: Actor): void {
    this.embers = this.embers.filter((e) => {
      e.t += dt;
      if (Math.hypot(player.x - e.x, player.y - e.y) < EMBER_REACH) {
        this.embersGot++;
        this.burst(e.x, e.y, 0.2, 8, 4);
        sfx('coin');
        this.hud.count.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 220 });
        return false;
      }
      return e.t < EMBER_LIFE;
    });
  }

  /** Le joueur clignote, le temps où rien ne le touche (Renderer lit Actor.veil). */
  blink(): number {
    return this.mercy > 0 && Math.floor(this.mercy * 14) % 2 ? 0.45 : 1;
  }

  // ── Les étincelles, le grondement ──

  /** Jusqu'où la roche a gagné, en cases (le rayon de l'île, aplati), et l'étincelle de son bord. */
  private get shore(): number {
    const u = Math.min(1, this.t / GROW);
    return 8 + 18 * u * u * (3 - 2 * u);
  }
  private spread(dt: number): void {
    for (let i = 0; i < 160 * dt; i++) {
      const a = rand(0, Math.PI * 2);
      const r = this.shore;
      this.spark(this.vent.x + Math.cos(a) * r, this.vent.y + Math.sin(a) * r * SQUASH, 0, rand(-1, 1), 0, rand(2, 6), rand(0.4, 0.8));
    }
  }

  private tremble(dt: number, n: number): void {
    this.rumble -= dt;
    if (this.rumble > 0) return;
    this.rumble = rand(1.4, 2.6);
    this.hooks.shake(n * 2.4);
    sfx('quake', -10);
  }

  private spark(x: number, y: number, h: number, vx: number, vy: number, vh: number, life: number): void {
    if (this.sparks.length < 420) this.sparks.push({ x, y, h, vx, vy, vh, t: 0, life, s: Math.random() < 0.35 ? 2 : 1, c: '' });
  }
  private burst(x: number, y: number, h: number, n: number, v: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const out = rand(0, v * 0.5);
      this.spark(x, y, h, Math.cos(a) * out, Math.sin(a) * out * 0.5, rand(v * 0.4, v), rand(0.5, 1.2));
    }
  }
  /** La gerbe du cratère, continue, plus haute à mesure que l'éruption monte. */
  private fountain(dt: number): void {
    const { vent } = this;
    const n = 70 * this.heat * dt;
    for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
      this.spark(vent.x + rand(-0.6, 0.6), vent.y, CRATER_H, rand(-2, 2), rand(-0.4, 0.4), rand(4, 5 + 6 * this.heat), rand(0.8, 1.5));
    }
  }
  private fly(dt: number): void {
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.h = Math.max(0, s.h + s.vh * dt);
      s.vh -= GRAVITY * dt;
    }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
  }

  private refresh(): void {
    const left = this.state === 'on' ? 1 - this.t / ERUPTION_TIME : this.state === 'warn' ? 1 : 0;
    this.hud.bar.style.width = `${Math.max(0, left) * 100}%`;
    const hearts = '♥'.repeat(Math.max(0, this.hearts)) + '♡'.repeat(HEARTS - Math.max(0, this.hearts));
    if (this.hud.marks.textContent !== hearts) this.hud.marks.textContent = hearts;
    const n = `${this.embersGot} braise${this.embersGot > 1 ? 's' : ''}`;
    if (this.hud.count.textContent !== n) this.hud.count.textContent = n;
  }

  // ── Le dessin ──

  extras(): Extra[] {
    if (this.state === 'off') return [];
    const out: Extra[] = [];
    // Au ras du sol : les marques des bombes, et les failles.
    out.push({
      y: -Infinity,
      draw: (b, camX, camY, k) => {
        if (this.state === 'warn' && this.t < GROW) this.drawSea(b, camX, camY, k);
        if (this.state === 'on') {
          for (const m of this.bombs) this.fx.drawMark(b, camX, camY, k, m.x, m.y, m.r, m.t / m.dur, MARK[m.kind], m.kind === 'rock');
          for (const m of this.traps) this.fx.drawMark(b, camX, camY, k, m.x, m.y, TRAP_R, m.t / TRAP_LIFE, MARK.trap, false);
        }
        for (const c of this.cracks) this.drawCrack(b, camX, camY, k, c);
      },
    });
    return out;
  }

  /**
   * Ce qui brûle, par-dessus l'étalonnage (Renderer.lit) : la nuit, à sa place dans le décor, une bombe de lave était un
   * caillou mauve. Le ciel d'abord, puis les braises, les bombes, les étincelles ; et le bord des marques, rallumé.
   */
  drawLit(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    if (this.state === 'off') return;
    this.drawSky(b, time);
    if (this.state === 'on') {
      b.lineWidth = Math.max(1, Math.round(k));
      for (const m of this.bombs) {
        const u = m.t / m.dur;
        b.strokeStyle = m.kind === 'ember' ? `rgba(255,220,110,${0.45 + 0.5 * u})` : m.kind === 'trap' ? `rgba(200,110,255,${0.45 + 0.5 * u})` : `rgba(255,${Math.round(120 - 70 * u)},50,${0.45 + 0.5 * u})`;
        b.beginPath();
        b.ellipse(Math.round((m.x * TILE - camX) * k), Math.round((m.y * TILE - camY) * k), m.r * TILE * k, m.r * TILE * k * FLAT, 0, 0, Math.PI * 2);
        b.stroke();
      }
    }
    for (const c of this.cracks) this.drawCrack(b, camX, camY, k, c, true);
    for (const e of this.embers) this.drawEmber(b, camX, camY, k, e, time);
    for (const m of this.traps) this.drawTrap(b, camX, camY, k, m);
    this.drawSparks(b, camX, camY, k, this.sparks);
    for (const m of this.bombs) this.drawBomb(b, camX, camY, k, m);
  }

  private drawBomb(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, m: Bomb): void {
    const { vent } = this;
    const tones = m.kind === 'trap' ? DUD : LAVA;
    const at = (t: number) => {
      const u = Math.max(0, Math.min(1, t / m.dur));
      const h = CRATER_H * (1 - u) + m.arc * 4 * u * (1 - u);
      const [x, y] = [vent.x + (m.x - vent.x) * u, vent.y + (m.y - vent.y) * u - h];
      return [(x * TILE - camX) * k, (y * TILE - camY) * k] as const;
    };
    b.save();
    b.globalCompositeOperation = 'lighter';
    // Sa traînée : où elle était les trois dixièmes de seconde d'avant.
    for (let i = 24; i >= 1; i--) {
      const [x, y] = at(m.t - i * 0.012);
      const s = Math.round((1 - i / 25) * 9) * k;
      b.globalAlpha = 0.28 * (1 - i / 25);
      b.fillStyle = tones[m.kind === 'ember' ? Math.floor(i / 12) : Math.min(4, 1 + Math.floor(i / 8))];
      b.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
    const [x, y] = at(m.t);
    const r = 20 * k;
    const glow = b.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, m.kind === 'trap' ? 'rgba(200,90,255,0.7)' : 'rgba(255,170,70,0.75)');
    glow.addColorStop(1, m.kind === 'trap' ? 'rgba(120,30,200,0)' : 'rgba(255,90,20,0)');
    b.globalAlpha = 1;
    b.fillStyle = glow;
    b.fillRect(x - r, y - r, r * 2, r * 2);
    b.restore();
    // (Une braise et un piège n'ont pas de rocher : la même boule qu'une fois posés.)
    if (m.kind !== 'rock') return drawCoal(b, Math.round(x), Math.round(y), k, tones);
    const [sx, sy, sw, sh] = BOMB_ROCKS[m.rock].rect;
    b.save();
    b.translate(Math.round(x), Math.round(y));
    // (Par seizièmes de tour : le rocher garde ses pixels, au lieu de se brouiller en tournant.)
    b.rotate(Math.round((m.t * m.spin) / (Math.PI / 8)) * (Math.PI / 8));
    b.drawImage(this.atlas, sx, sy, sw, sh, Math.round((-sw / 2) * k), Math.round((-sh / 2) * k), sw * k, sh * k);
    b.restore();
  }

  /**
   * Une faille : une ligne brisée de pixels qui s'ouvre, rougit, puis se vide. Le noir au sol, sous les Pokémon ; son
   * cœur brûlant (`hot`) après l'étalonnage.
   */
  private drawCrack(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, c: Crack, hot = false): void {
    const open = Math.min(1, c.t / (CRACK_WARN * 0.5));
    const heat = Math.min(1, c.t / CRACK_WARN);
    const n = c.pts.length;
    for (const [i, p] of c.pts.entries()) {
      if (i / n > open) break;
      // La zone qui brûlera, à fuir.
      if (!p.done && !hot) this.fx.drawMark(b, camX, camY, k, p.x, p.y, CRACK_R, heat, '#ff6a20', false);
      const q = c.pts[i + 1];
      // (Elle s'interrompt devant un rocher ou une falaise, au lieu de passer dessus.)
      if (!q || Math.hypot(q.x - p.x, q.y - p.y) > 1.6) continue;
      b.globalAlpha = (p.done ? Math.max(0, 1 - (c.t - CRACK_WARN - i * CRACK_STEP) * 2) : 1) * (hot ? 0.25 + 0.75 * heat : 1);
      b.fillStyle = hot ? LAVA[Math.max(0, 3 - Math.floor(heat * 3))] : '#2a0c04';
      // Un pas par pixel du décor : la ligne est pleine, ses crans viennent de l'écart en dents de scie.
      const STEPS = 20;
      for (let s = 0; s < STEPS; s++) {
        const u = s / STEPS;
        const tooth = ((s >> 1) % 4 === 1 ? 0.1 : (s >> 1) % 4 === 3 ? -0.1 : 0) + Math.sin(u * Math.PI) * p.jag;
        const x = Math.round(((p.x + (q.x - p.x) * u) * TILE - camX) * k);
        const y = Math.round(((p.y + (q.y - p.y) * u + tooth) * TILE - camY) * k);
        if (hot) b.fillRect(x, y, 2 * k, k);
        else b.fillRect(x - k, y - k, 4 * k, 3 * k);
      }
      b.globalAlpha = 1;
    }
  }

  /** Une braise : un éclat de roche de la planche, qui rougeoie et clignote avant de s'éteindre. */
  private drawEmber(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, e: Ember, time: number): void {
    const left = EMBER_LIFE - e.t;
    if (left < 1.6 && Math.floor(left * 9) % 2) return;
    const x = (e.x * TILE - camX) * k;
    const bob = Math.sin(time * 5 + e.x * 3) * 1.5;
    const y = (e.y * TILE - 5 - bob - camY) * k;
    b.save();
    b.globalCompositeOperation = 'lighter';
    const r = (15 + 2 * Math.sin(time * 8)) * k;
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,210,110,0.95)');
    g.addColorStop(0.4, 'rgba(255,130,40,0.5)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, r * 2, r * 2);
    b.restore();
    drawCoal(b, Math.round(x), Math.round(y), k, LAVA);
  }

  /** Un piège : la même boule, en noir et violet, qui bat de plus en plus vite. */
  private drawTrap(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, m: Ember): void {
    const u = m.t / TRAP_LIFE;
    const beat = Math.sin(m.t * (6 + 16 * u)) > 0;
    const [x, y] = [(m.x * TILE - camX) * k, (m.y * TILE - 5 - camY) * k];
    b.save();
    b.globalCompositeOperation = 'lighter';
    const r = (beat ? 20 : 13) * k;
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(190,80,255,${beat ? 0.8 : 0.4})`);
    g.addColorStop(1, 'rgba(110,20,200,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, r * 2, r * 2);
    b.restore();
    drawCoal(b, Math.round(x), Math.round(y), k, beat ? DUD : [DUD[2], DUD[3], DUD[3], DUD[4], DUD[4]]);
  }

  /** La mer de lave que la roche n'a pas encore gagnée (VOLCANIC.lava), case par case, le bord en dents. */
  private drawSea(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const [tx, ty] = VOLCANIC.lava;
    const r = this.shore;
    const [x0, y0] = [Math.floor(camX / TILE), Math.floor(camY / TILE)];
    const s = Math.ceil(TILE * k);
    for (let y = y0; y <= y0 + b.canvas.height / k / TILE + 1; y++)
      for (let x = x0; x <= x0 + b.canvas.width / k / TILE + 1; x++) {
        if (Math.hypot(x + 0.5 - this.vent.x, (y + 0.5 - this.vent.y) / SQUASH) + (((x * 7 + y * 13) % 5) - 2) * 0.35 < r) continue;
        b.drawImage(this.atlas, tx + (((x % 8) + 8) % 8) * TILE, ty + (((y % 8) + 8) % 8) * TILE, TILE, TILE, Math.round((x * TILE - camX) * k), Math.round((y * TILE - camY) * k), s, s);
      }
  }

  private drawSparks(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, list: readonly Spark[]): void {
    for (const s of list) {
      const u = s.t / s.life;
      b.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      b.fillStyle = LAVA[Math.min(4, Math.floor(u * 5))];
      b.fillRect(Math.round((s.x * TILE - camX) * k), Math.round(((s.y - s.h) * TILE - camY) * k), s.s * k, s.s * k);
    }
    b.globalAlpha = 1;
  }

  /** Le ciel rougit sur les bords et la cendre tombe ; le milieu de l'écran reste net, c'est là qu'on lit les marques. */
  private drawSky(b: CanvasRenderingContext2D, time: number): void {
    const { width: W, height: H } = b.canvas;
    const a = this.heat * (0.42 + 0.05 * Math.sin(time * 3.1));
    if (a <= 0.01) return;
    const g = b.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.68);
    g.addColorStop(0, 'rgba(90,14,4,0)');
    g.addColorStop(1, `rgba(90,14,4,${a})`);
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
    const px = Math.max(1, Math.round(H / 260));
    for (let i = 0; i < 46; i++) {
      const v = 0.05 + (i % 7) * 0.012;
      const y = ((time * v + i * 0.618) % 1) * H;
      const x = ((i * 0.377 + Math.sin(time * 0.6 + i) * 0.02 + time * 0.01) % 1) * W;
      b.globalAlpha = this.heat * 0.7;
      b.fillStyle = i % 4 ? '#5a4c4a' : pick(LAVA);
      b.fillRect(Math.round(x), Math.round(y), px, px);
    }
    b.globalAlpha = 1;
  }
}

/** Une boule de braise, au grain du décor : un bord sombre, un cœur vif. */
function drawCoal(b: CanvasRenderingContext2D, px: number, py: number, k: number, tones: readonly string[]): void {
  b.fillStyle = tones[3];
  b.fillRect(px - 3 * k, py - 2 * k, 6 * k, 4 * k);
  b.fillRect(px - 2 * k, py - 3 * k, 4 * k, 6 * k);
  b.fillStyle = tones[1];
  b.fillRect(px - 2 * k, py - 2 * k, 4 * k, 4 * k);
  b.fillStyle = tones[0];
  b.fillRect(px - k, py - k, 2 * k, 2 * k);
}
