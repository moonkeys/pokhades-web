import { loadInfo, loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { TRIAL_NPCS } from '../data/species';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';
import { drawDummy } from './shop';

// L'épreuve du Tatami (18 décembre 2026, demande du joueur : « par exemple dojo, le dojo s'ouvre avec le combat et
// là tu as des épreuves, t'as un truc à faire »). Mackogneur garde la porte de la salle au toit rouge : on accepte, elle
// s'ouvre, et l'on entre pour de vrai (world/arena.ts, dojoRoom). Trois épreuves à la suite, sans ressortir :
//
//  1. la frappe : DUMMIES mannequins à casser avant la fin du compte. Trois debout à la fois, jamais là où l'on est :
//     c'est le chemin de l'un à l'autre qui coûte, pas les coups ;
//  2. la mêlée : les élèves, trois puis quatre ;
//  3. le maître : Mackogneur quitte le bord du tatami, en Pokémon de champion, son arène autour de lui.
//
// On se bat avec le moteur des runs (Combat, EnemyBrain), pas avec des règles à part : ce qu'on apprend ici sert dehors.
// Entre deux épreuves, on est soigné en entier. Le score est un temps, le chrono ne tournant que pendant les combats.
// À terre, compte épuisé ou reparti par le paillasson : on se retrouve devant la salle, rien de perdu (main.ts).

/** Mannequins à casser, combien debout à la fois, les coups qu'ils encaissent, et le temps donné (s). */
const DUMMIES = 12;
const UP = 3;
const DUMMY_HP = 2;
const DUMMY_TIME = 40;
/** Où ils se dressent, depuis le milieu de la salle (cases) : sur le tatami et autour. */
const SPOTS: readonly [number, number][] = [[-9, -4], [0, -4], [9, -4], [-5, -1], [5, -1], [-10, 1], [10, 1], [-4, 3], [4, 3], [-8, 5], [8, 5]];
/** Les vagues d'élèves : combien, et l'écart de niveau avec celui qui se bat. */
const WAVES: readonly { n: number; lvl: number }[] = [{ n: 3, lvl: 0 }, { n: 4, lvl: 0 }];
/** Férosinge, Machoc, Debugant, Makuhita, Riolu : les petits du type Combat. */
const PUPILS = [56, 66, 236, 296, 447];
const MASTER_LEVELS = 0;
const MASTER_BARS = 2;
/** Il retient ses coups : à pleine force, un seul emportait la moitié des PV d'un Pokémon de base (130 d'Attaque). */
const MASTER_ATK = 0.5;
/** Le fondu de la porte, l'annonce d'une épreuve, et la pause après la victoire (s). */
const FADE = 0.45;
const CALL = 2.2;
const BOW = 2.6;

type Phase = 'off' | 'door' | 'call' | 'dummies' | 'pupils' | 'master' | 'bow' | 'leave';

export interface DojoResult {
  won: boolean;
  /** Reparti par le paillasson : ni victoire ni défaite. */
  left: boolean;
  /** L'épreuve atteinte (0 à 2) et le temps passé à se battre (s). */
  stage: number;
  time: number;
}
export interface DojoTrialHooks {
  toast(text: string, stamp?: string): void;
  /** Voile tombé : la carte devient la salle, le joueur sur le paillasson. Rend la salle. */
  enter(): WorldMap;
  /** Voile tombé : retour au vallon, devant la salle. */
  exit(): void;
  spawn(id: number, dLevel: number, x: number, y: number, bars: number, atk: number): Actor;
  /** L'arène du maître. */
  ring(x: number, y: number): void;
  heal(): void;
  done(r: DojoResult): void;
}

interface Dummy {
  x: number;
  y: number;
  hp: number;
  hitT: number;
}
type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };

const NAMES = ['La frappe', 'La mêlée', 'Le maître'];
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class DojoTrial {
  /** Voile noir de la porte (0 à 1). */
  fade = 0;
  /** Mackogneur, au bord du tatami, jusqu'à son tour. */
  readonly npcs: Actor[] = [];
  private phase: Phase = 'off';
  private t = 0;
  private stage = 0;
  private wave = 0;
  private time = 0;
  private broken = 0;
  private raised = 0;
  private dummies: Dummy[] = [];
  private foes: Actor[] = [];
  private won = false;
  private gone = false;
  /** On a quitté le paillasson depuis l'arrivée : y revenir propose de partir. */
  private strayed = false;
  private room: WorldMap | null = null;
  private readonly hud: HTMLElement;
  private readonly pips: HTMLElement;
  private readonly count: HTMLElement;
  private readonly gauge: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly prompt: HTMLElement;

  constructor(
    parent: HTMLElement,
    private readonly fx: CombatFx,
    private readonly hooks: DojoTrialHooks,
  ) {
    const el = (tag: string, cls: string, to: HTMLElement, text = '') => {
      const e = document.createElement(tag);
      e.className = cls;
      e.textContent = text;
      to.append(e);
      return e;
    };
    this.hud = el('div', 'trial-hud', parent);
    this.hud.hidden = true;
    const who = el('div', 'who', this.hud);
    this.pips = el('span', 'trial-hearts', who);
    el('span', 'da-tape', who, 'LE DOJO');
    this.count = el('span', 'da-stamp', who);
    this.gauge = el('div', 'da-gauge', this.hud);
    this.bar = el('b', '', this.gauge);
    this.prompt = el('div', 'shop-prompt da-paper', parent);
    this.prompt.hidden = true;
    el('div', 'shop-hint', this.prompt, '[E] Quitter le dojo');
  }

  get active(): boolean {
    return this.phase !== 'off';
  }
  /** Dans la salle (et non encore devant sa porte). */
  get inside(): boolean {
    return this.room !== null;
  }
  /** Le voile passe : plus rien ne répond. */
  get frozen(): boolean {
    return this.phase === 'door' || this.phase === 'leave';
  }

  start(): void {
    this.stop();
    this.phase = 'door';
    this.t = 0;
    this.stage = this.wave = this.time = this.broken = this.raised = 0;
    this.won = this.gone = this.strayed = false;
    sfx('doorOpen');
  }

  /** Tout s'arrête net (nouvelle run, autre carte) : sans résultat. */
  stop(): void {
    this.phase = 'off';
    this.room = null;
    this.fade = 0;
    this.npcs.length = 0;
    this.dummies = [];
    this.foes = [];
    this.hud.hidden = true;
    this.prompt.hidden = true;
  }

  /** Le joueur est à terre. */
  lost(): void {
    if (this.phase === 'off' || this.phase === 'leave' || this.phase === 'bow') return;
    this.end(false);
  }

  update(dt: number, input: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.room && world !== this.room) return this.stop();
    this.t += dt;
    if (this.phase === 'door') {
      this.fade = Math.min(1, this.t / FADE);
      if (this.t < FADE) return;
      this.room = this.hooks.enter();
      this.seat(this.room);
      this.hud.hidden = false;
      return this.call(0);
    }
    if (this.phase === 'leave') {
      this.fade = Math.min(1, this.t / FADE);
      if (this.t < FADE) return;
      const r: DojoResult = { won: this.won, left: this.gone, stage: this.stage, time: this.time };
      this.stop();
      this.hooks.exit();
      this.fade = 1;
      return this.hooks.done(r);
    }
    this.fade = Math.max(0, this.fade - dt / FADE);
    for (const d of this.dummies) d.hitT = Math.max(0, d.hitT - dt);
    for (const n of this.npcs) {
      n.tickTimers(dt);
      n.animT += dt;
    }

    // Le paillasson : on en part, si l'on y revient (pas à l'arrivée, qui s'y fait).
    const c = this.hub;
    const onMat = Math.abs(player.x - c.x) < 1.6 && player.y > c.y + 6.1;
    if (!onMat) this.strayed = true;
    const atMat = this.strayed && onMat && this.phase !== 'bow' && player.deathT < 0;
    this.prompt.hidden = !atMat;
    if (atMat && input.interact) {
      this.gone = true;
      return this.end(false);
    }

    if (this.phase === 'call') {
      if (this.t >= CALL) this.begin();
    } else if (this.phase === 'dummies') {
      this.time += dt;
      this.raise(player);
      if (this.broken >= DUMMIES) this.next();
      else if (this.t >= DUMMY_TIME) this.end(false);
    } else if (this.phase === 'pupils') {
      this.time += dt;
      if (this.foes.every((f) => f.deathT >= 0)) {
        if (++this.wave < WAVES.length) this.pupils();
        else this.next();
      }
    } else if (this.phase === 'master') {
      this.time += dt;
      if (this.foes.every((f) => f.deathT >= 0)) {
        this.won = true;
        this.phase = 'bow';
        this.t = 0;
        this.hooks.toast('Le maître s’incline', clock(this.time));
        sfx('victory');
      }
    } else if (this.phase === 'bow' && this.t >= BOW) this.end(true);
    this.refresh();
  }

  /** Un coup porté en (x, y) casse le mannequin le plus proche (Combat.breakables). */
  hit(x: number, y: number, reach: number): { x: number; y: number } | null {
    const d = this.nearest(x, y, reach);
    if (!d) return null;
    d.hp--;
    d.hitT = 0.4;
    this.fx.impact(d.x, d.y - 0.5, '#f0d080');
    sfx('hit');
    if (d.hp <= 0) {
      this.broken++;
      this.dummies.splice(this.dummies.indexOf(d), 1);
      this.block(d, 0);
      this.fx.poof(d.x, d.y - 0.4);
      sfx('rockSmash');
    }
    return { x: d.x, y: d.y - 0.4 };
  }
  near(x: number, y: number, reach: number): { x: number; y: number } | null {
    const d = this.nearest(x, y, reach);
    return d && { x: d.x, y: d.y - 0.4 };
  }
  private nearest(x: number, y: number, reach: number): Dummy | null {
    let best: Dummy | null = null;
    let bd = reach;
    if (this.phase !== 'dummies') return null;
    for (const d of this.dummies) {
      const l = Math.hypot(d.x - x, d.y - 0.4 - y);
      if (l <= bd) {
        bd = l;
        best = d;
      }
    }
    return best;
  }

  extras(): Extra[] {
    return this.dummies.map((d) => ({
      y: d.y * TILE,
      draw: (b, camX, camY, k) => drawDummy(b, Math.round((d.x * TILE - camX) * k), Math.round((d.y * TILE - camY) * k), k, d.hitT),
    }));
  }

  // ── Le déroulé ──

  private get hub(): { x: number; y: number } {
    return this.room!.hub;
  }
  /** Le maître à genoux au fond, entre les deux torches. */
  private seat(room: WorldMap): void {
    const a = new Actor(TRIAL_NPCS.fighting, room.hub.x, room.hub.y - 5.4);
    a.dir = 0;
    void loadInfo(a.speciesId).then((i) => (a.info = i));
    void loadSheet(a.speciesId, ['Idle', 'Attack']).then((s) => {
      a.sheet = s;
      a.setPose(['Idle']);
    });
    this.npcs.push(a);
  }
  private call(stage: number): void {
    this.stage = stage;
    this.phase = 'call';
    this.t = 0;
    this.hooks.heal();
    this.hooks.toast(NAMES[stage], `Épreuve ${stage + 1}/3`);
    sfx('menuOpen');
  }
  private begin(): void {
    this.t = 0;
    if (this.stage === 0) this.phase = 'dummies';
    else if (this.stage === 1) {
      this.phase = 'pupils';
      this.wave = 0;
      this.pupils();
    } else {
      this.phase = 'master';
      const at = this.npcs.pop() ?? this.hub;
      this.foes = [this.hooks.spawn(TRIAL_NPCS.fighting, MASTER_LEVELS, at.x, at.y + 1.4, MASTER_BARS, MASTER_ATK)];
      this.hooks.ring(this.hub.x, this.hub.y);
    }
  }
  private next(): void {
    this.call(this.stage + 1);
  }
  private end(won: boolean): void {
    this.won = won;
    this.phase = 'leave';
    this.t = 0;
    this.prompt.hidden = true;
    sfx('doorExit');
  }

  /** Toujours UP mannequins debout tant qu'il en reste : le suivant se dresse loin du joueur et des autres. */
  private raise(player: Actor): void {
    const c = this.hub;
    while (this.dummies.length < UP && this.raised < DUMMIES) {
      const free = SPOTS.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy + 0.4 })).filter((p) => Math.hypot(p.x - player.x, p.y - player.y) > 3.5 && this.dummies.every((d) => Math.hypot(p.x - d.x, p.y - d.y) > 3));
      if (!free.length) return;
      const p = free[Math.floor(Math.random() * free.length)];
      const d = { ...p, hp: DUMMY_HP, hitT: 0 };
      this.dummies.push(d);
      this.block(d, 1);
      this.raised++;
      this.fx.poof(d.x, d.y - 0.3);
    }
  }
  /** Sa case arrête les pas et les tirs, comme un arbre à baies. */
  private block(d: Dummy, v: 0 | 1): void {
    const w = this.room;
    if (w) w.blocked[Math.floor(d.y - 0.05) * w.w + Math.floor(d.x)] = v;
  }
  private pupils(): void {
    const { n, lvl } = WAVES[this.wave];
    const c = this.hub;
    const ids = [...PUPILS].sort(() => Math.random() - 0.5).slice(0, n);
    this.foes = ids.map((id, i) => {
      const x = c.x + (i - (n - 1) / 2) * 4;
      const y = c.y - 3 + (i % 2) * 0.8;
      this.fx.poof(x, y);
      return this.hooks.spawn(id, lvl, x, y, 1, 1);
    });
    sfx('ballDrop');
  }

  /** Les trois épreuves, le chrono, et ce qui reste de celle en cours (le maître a sa propre barre, Hud.setBoss). */
  private refresh(): void {
    const done = this.won ? 3 : this.stage;
    const set = (e: HTMLElement, s: string) => e.textContent !== s && (e.textContent = s);
    set(this.pips, '●'.repeat(done) + '○'.repeat(3 - done));
    set(this.count, this.phase === 'dummies' ? `${this.broken}/${DUMMIES} · ${Math.max(0, Math.ceil(DUMMY_TIME - this.t))} s` : clock(this.time));
    this.hud.hidden = this.phase === 'master';
    const left = this.phase === 'dummies' ? 1 - this.t / DUMMY_TIME : this.phase === 'pupils' ? this.foes.filter((f) => f.deathT < 0).length / this.foes.length : 1;
    this.bar.style.width = `${Math.max(0, left) * 100}%`;
  }
}
