import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import { drawDaylight, drawPointer, drawTalk } from '../render/marker';
import type { WorldMap } from '../world/generate';
import { clamp, dist, type Extra, type Pt, type View } from './trials/kit';

// Les lieux du vallon qu'on visite à pied (22 décembre 2026, suite du quatrième retour du joueur) : la grotte de la Mine de
// fer (« tu rentres dans la grotte et après t'as plein d'endroits où tu choisis un peu où tu peux faire la fouille ») et les
// huttes du village de la forêt (« qu'on puisse rentrer dans les petites huttes, des Pokémon qui dorment, un petit décor,
// comme si c'était des maisons »). Ni chronomètre, ni cœurs, ni règle : on entre, on regarde, on parle, on ressort par le
// paillasson. La salle, elle, vient de world/trialrooms.ts, et le Repaire se range et se recompose comme pour un jeu.

const FADE = 0.35;
const EXIT_R = 0.85;

/** Un habitant, là où il se tient. */
export interface Folk extends Pt {
  id: number;
  dir?: number;
  /** Il dort (sur un lit : `perch`, sa hauteur en px). */
  sleeps?: boolean;
  perch?: number;
  name: string;
  /** Ce qu'il dit quand on lui parle ([E]) ; rien : on le laisse dormir. */
  says?: string;
}
/** Ce qu'on peut faire quelque part dans la salle. */
export interface VisitSpot extends Pt {
  r: number;
  label: string;
  act(): void;
}
export interface VisitPlan {
  title: string;
  room: WorldMap;
  music: 'grotte' | 'camp';
  exit: Pt;
  /** Une grotte : le bout du couloir, et sa demi-largeur, où entre le jour. */
  day?: Pt & { half: number };
  folk: readonly Folk[];
  /** Relu à chaque pas : un filon fouillé n'en est plus un. */
  spots?(): readonly VisitSpot[];
  things?(time: number): { y: number; draw(v: View): void }[];
}
export interface VisitHooks {
  enter(plan: VisitPlan): void;
  exit(): void;
  talk(f: Folk): void;
}

export class Visit {
  fade = 0;
  readonly npcs: Actor[] = [];
  private phase: 'off' | 'door' | 'in' | 'leave' = 'off';
  private t = 0;
  private make: (() => VisitPlan) | null = null;
  private plan: VisitPlan | null = null;
  private folk: { f: Folk; a: Actor }[] = [];
  private readonly prompt: HTMLElement;
  private readonly hint: HTMLElement;

  constructor(parent: HTMLElement, private readonly hooks: VisitHooks) {
    this.prompt = document.createElement('div');
    this.prompt.className = 'shop-prompt da-paper';
    this.prompt.hidden = true;
    this.hint = document.createElement('div');
    this.hint.className = 'shop-hint';
    this.prompt.append(this.hint);
    parent.append(this.prompt);
  }

  get active(): boolean {
    return this.phase !== 'off';
  }
  get inside(): string | null {
    return this.plan?.title ?? null;
  }
  get frozen(): boolean {
    return this.phase === 'door' || this.phase === 'leave';
  }
  private ask(text: string): void {
    this.prompt.hidden = !text;
    if (text && this.hint.textContent !== text) this.hint.textContent = text;
  }

  start(make: () => VisitPlan): void {
    if (this.active) return;
    this.make = make;
    this.phase = 'door';
    this.t = 0;
    sfx('doorEnter');
  }
  /** Tout s'arrête net (on part en run). */
  stop(): void {
    this.phase = 'off';
    this.plan = this.make = null;
    this.npcs.length = this.folk.length = 0;
    this.fade = 0;
    this.ask('');
  }

  update(dt: number, raw: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.plan && this.plan.room !== world) return this.stop();
    this.t += dt;
    if (this.frozen) {
      this.fade = clamp(this.t / FADE, 0, 1);
      if (this.t < FADE) return;
      if (this.phase === 'leave') {
        this.stop();
        this.hooks.exit();
        this.fade = 1;
        return;
      }
      this.plan = this.make!();
      this.hooks.enter(this.plan);
      for (const f of this.plan.folk) this.cast(f);
      this.phase = 'in';
      return;
    }
    this.fade = Math.max(0, this.fade - dt / FADE);
    for (const n of this.npcs) {
      n.prevX = n.x;
      n.prevY = n.y;
      n.tickTimers(dt);
      n.animT += dt;
    }
    const plan = this.plan!;
    if (dist(player, plan.exit) < EXIT_R) {
      this.ask('');
      this.phase = 'leave';
      this.t = 0;
      sfx('doorEnter');
      return;
    }
    const near = this.near(player);
    this.ask(near ? `[E] ${near.label}` : dist(player, plan.exit) < 2 ? 'Encore un pas : tu ressors' : '');
    if (near && raw.interact) near.act();
  }
  /** Ce qu'on a sous la main : le plus proche des filons et des habitants. */
  private near(player: Pt): VisitSpot | null {
    let best: VisitSpot | null = null;
    let bd = Infinity;
    const all: VisitSpot[] = [...(this.plan?.spots?.() ?? [])];
    for (const { f } of this.folk) all.push({ x: f.x, y: f.y, r: 1.6, label: f.says ? `Parler à ${f.name}` : `Regarder ${f.name} dormir`, act: () => this.hooks.talk(f) });
    for (const s of all) {
      const d = dist(player, s);
      if (d < s.r && d < bd) [best, bd] = [s, d];
    }
    return best;
  }
  private cast(f: Folk): void {
    const a = new Actor(f.id, f.x, f.y);
    a.dir = f.dir ?? 0;
    a.perch = f.perch ?? 0;
    void loadSheet(f.id, ['Idle', 'Hop', 'Sleep']).then((s) => {
      a.sheet = s;
      a.setPose(f.sleeps ? ['Sleep', 'Idle'] : ['Idle']);
    });
    this.npcs.push(a);
    this.folk.push({ f, a });
  }

  extras(player: Pt, time: number): Extra[] {
    const p = this.plan;
    if (!p || this.phase === 'off') return [];
    return [
      ...(p.things?.(time) ?? []).map((t) => ({ y: t.y * 16, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => t.draw({ b, camX, camY, k }) })),
      ...(p.day ? [{ y: -Infinity, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawDaylight(b, camX, camY, k, p.day!.x, p.day!.y, p.day!.half) }] : []),
      { y: Infinity, draw: (b, camX, camY, k) => drawPointer(b, camX, camY, k, p.exit.x, p.exit.y - 0.9, time, '#ffe27a') },
      // Une bulle sur qui a quelque chose à dire (« on sait pas à qui parler »).
      ...this.folk
        .filter(({ f }) => f.says && dist(f, player) > 1.6)
        .map(({ f, a }) => ({ y: Infinity, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawTalk(b, camX, camY, k, f.x, f.y - (a.sheet ? (a.sheet.footRow + 1 - a.sheet.topRow) / 16 : 1.4) - 0.3, time) })),
    ];
  }
}
