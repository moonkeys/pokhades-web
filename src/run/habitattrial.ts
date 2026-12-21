import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { TRIAL_NPCS } from '../data/species';
import { TRIAL_SHEETS, type HabitatGame, type TrialSheet } from '../data/trials';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { Field, clamp, dist, type Extra, type Game, type Pt, type Stage } from './trials/kit';
import { Bal, Enigme, Rochers, Soleil } from './trials/minds';
import { Bouees, Cache, Plumes, Potager, Troupeau } from './trials/meadows';
import { Aimant, Couleurs, Glace, Panne, Tresor } from './trials/works';
import { Oeufs } from './trials/eggs';
import { trialHud, type TrialHud } from './trialhud';

// Le déroulé commun des jeux d'habitat (18 décembre 2026, demande du joueur : « le jeu pour les autres types »). Les trois
// premières épreuves ont chacune leur moteur ; quinze de plus auraient fait quinze fois le même chronomètre. Ici : la règle
// annoncée, le départ, l'heure, les cœurs, le score, la fin ; le jeu lui-même est une règle à part (run/trials/).
//
//  - Treize se jouent sur place, dans l'habitat tel qu'il est, autour du référent : la carte ne change pas, rien n'est
//    à charger. Deux ont leur salle (world/trialrooms.ts) : la tombe du Sanctuaire, « un trou qui descend vers une tombe »,
//    et la grotte de l'Éboulis.
//  - On a gagné dès que le compte y est, mais on joue jusqu'au bout de l'heure : tout ce qui dépasse paie mieux.
//  - Parler au référent arrête tout. S'en aller trop loin aussi.

const READY = 1.7;
const OVER = 1.1;
const FADE = 0.45;
const DROP = 0.6;

/** Une règle, jusqu'où elle s'étend autour du référent (cases), et où elle se joue : sur place, ou dans sa salle. */
const GAMES: Record<HabitatGame, { make: new (s: Stage) => Game; reach: number; water?: boolean; room?: boolean; day?: number }> = {
  normal: { make: Troupeau, reach: 15 },
  grass: { make: Potager, reach: 12 },
  water: { make: Bouees, reach: 26, water: true },
  bug: { make: Cache, reach: 13 },
  flying: { make: Plumes, reach: 14 },
  steel: { make: Aimant, reach: 13 },
  electric: { make: Panne, reach: 15 },
  poison: { make: Couleurs, reach: 13 },
  ground: { make: Tresor, reach: 26 },
  ice: { make: Glace, reach: 22 },
  dark: { make: Soleil, reach: 15, day: 0.45 },
  fairy: { make: Bal, reach: 8 },
  dragon: { make: Oeufs, reach: 16 },
  psychic: { make: Enigme, reach: 30, room: true },
  rock: { make: Rochers, reach: 30, room: true },
};

export interface HabitatResult {
  type: HabitatGame;
  won: boolean;
  left: boolean;
  score: number;
  /** Ce que vaut la paie, de 0 (tout juste) à 1. */
  quality: number;
}
export interface HabitatTrialHooks {
  toast(text: string, stamp?: string): void;
  shake(n: number): void;
  /** Le référent de l'habitat, tel que le Repaire l'a posé. */
  keeper(type: HabitatGame): Actor | null;
  /** Le trou du Sanctuaire. */
  hole(): Pt | null;
  /** L'habitat d'une case. */
  zone(x: number, y: number): string | null;
  /** La musique du jeu, et retour au calme. */
  music(on: boolean): void;
  enter(type: HabitatGame): WorldMap;
  exit(): void;
  done(r: HabitatResult): void;
}

type Phase = 'off' | 'door' | 'ready' | 'play' | 'over' | 'leave';

export class HabitatTrial {
  fade = 0;
  /** Le jour se lève le temps du jeu (Renderer.dawn), puis la nuit revient. */
  light = 0;
  readonly npcs: Actor[] = [];
  private phase: Phase = 'off';
  private t = 0;
  private type: HabitatGame = 'normal';
  private sheet: TrialSheet = TRIAL_SHEETS.normal;
  private world: WorldMap | null = null;
  private game: Game | null = null;
  private stage: Stage | null = null;
  private home: Pt = { x: 0, y: 0 };
  private won = false;
  private gone = false;
  /** Le compte y est : on l'a dit une fois. */
  private told = false;
  private tick = 0;
  private swam: boolean | null = null;
  /** Le joueur, tant qu'il tombe dans le trou. */
  private faller: Actor | null = null;
  private readonly huds = new Map<HabitatGame, TrialHud>();

  constructor(
    private readonly parent: HTMLElement,
    private readonly atlas: HTMLCanvasElement,
    private readonly fx: CombatFx,
    private readonly hooks: HabitatTrialHooks,
  ) {}

  get active(): boolean {
    return this.phase !== 'off';
  }
  get playing(): HabitatGame | null {
    return this.active ? this.type : null;
  }
  /** Dans une salle à part. */
  get inside(): boolean {
    return this.active && !!GAMES[this.type].room && this.world !== null;
  }
  get frozen(): boolean {
    return this.phase === 'door' || this.phase === 'leave' || this.phase === 'ready' || (this.phase === 'play' && !!this.game?.still);
  }
  private get hud(): TrialHud {
    let h = this.huds.get(this.type);
    if (!h) this.huds.set(this.type, (h = trialHud(this.parent, this.sheet.hud)));
    return h;
  }

  start(type: HabitatGame, player: Actor, world: WorldMap): void {
    this.stop();
    this.type = type;
    this.sheet = TRIAL_SHEETS[type];
    this.won = this.gone = this.told = false;
    this.t = 0;
    if (GAMES[type].room) {
      this.phase = 'door';
      // La tombe : on saute dans le trou (Actor.fall : il rapetisse vers le fond).
      const hole = type === 'psychic' ? this.hooks.hole() : null;
      if (hole) [this.faller, player.fall] = [player, { t: 0, dur: DROP, x: hole.x, y: hole.y - 0.5, backX: player.x, backY: player.y }];
      sfx(hole ? 'flee' : 'ability');
      return;
    }
    const keeper = this.hooks.keeper(type);
    if (!keeper) return;
    this.open(world, keeper, player);
  }

  /** Le terrain est prêt : la règle, et l'on pose les choses. */
  private open(world: WorldMap, keeper: Actor, player: Actor): void {
    const g = GAMES[this.type];
    this.world = world;
    this.home = { x: keeper.x, y: keeper.y };
    const ok = g.room
      ? (_x: number, _y: number, i: number) => !world.blocked[i]
      : g.water
        ? (_x: number, _y: number, i: number) => world.water[i] === 1 && !world.blocked[i]
        : (x: number, y: number, i: number) => world.reachable[i] === 1 && !world.blocked[i] && !world.water[i] && this.hooks.zone(x, y) === this.type;
    this.stage = {
      sheet: this.sheet,
      world,
      // (La course se nage au large, devant la plage, pas dans le lagon.)
      field: new Field(world, g.water ? { x: this.home.x, y: this.home.y + 8 } : this.home, g.reach, ok),
      keeper,
      player,
      atlas: this.atlas,
      fx: this.fx,
      npcs: this.npcs,
      left: this.sheet.time,
      score: 0,
      hearts: this.sheet.hearts,
      toast: this.hooks.toast,
      shake: this.hooks.shake,
    };
    if (g.water) {
      this.swam = player.canSwim;
      player.canSwim = true;
    }
    this.game = new g.make(this.stage);
    this.game.begin();
    this.phase = 'ready';
    this.t = 0;
    this.tick = 0;
    this.hud.root.hidden = false;
    this.hooks.toast(this.sheet.rule);
    this.hooks.music(true);
    this.refresh();
    sfx('statUp');
  }

  /** Tout s'arrête net : sans résultat. */
  stop(): void {
    this.game?.end();
    if (this.faller) this.faller.fall = null;
    this.faller = null;
    if (this.swam !== null && this.stage) this.stage.player.canSwim = this.swam;
    this.swam = null;
    this.phase = 'off';
    this.game = null;
    this.stage = null;
    this.world = null;
    this.fade = 0;
    this.npcs.length = 0;
    for (const h of this.huds.values()) {
      h.root.hidden = true;
      h.ask('');
    }
  }
  /** Le Repaire n'est plus là (on part en run) : la musique n'est plus la nôtre non plus. */
  abort(): void {
    this.stop();
  }

  /** Chaque pas, jeu ou pas : le ciel suit. */
  sky(dt: number): void {
    const g = GAMES[this.type];
    const to = this.active && this.phase !== 'door' && !g.room ? (g.day ?? 0.9) : 0;
    this.light += clamp(to - this.light, -dt * 1.6, dt * 1.6);
  }
  update(dt: number, raw: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.world && world !== this.world) return this.stop();
    this.t += dt;
    if (this.phase === 'door' || this.phase === 'leave') {
      const f = this.phase === 'door' ? player.fall : null;
      if (f) {
        f.t += dt;
        player.x += (f.x - player.x) * Math.min(1, dt * 12);
        player.y += (f.y - player.y) * Math.min(1, dt * 12);
      }
      const wait = f ? DROP : 0;
      this.fade = clamp((this.t - wait) / FADE, 0, 1);
      if (this.t < FADE + wait) return;
      if (this.phase === 'door') return this.arrive(player);
      return this.finish();
    }
    this.fade = Math.max(0, this.fade - dt / FADE);
    for (const n of this.npcs) {
      n.tickTimers(dt);
      n.animT += dt;
    }
    const { game, stage } = this;
    if (!game || !stage) return;
    if (this.phase === 'ready') {
      game.drift(dt);
      // (Trois tops, puis l'on part.)
      const n = Math.floor((this.t / READY) * 3);
      if (n > this.tick) sfx('click');
      this.tick = n;
      if (this.t < READY) return;
      this.phase = 'play';
      this.t = 0;
      this.hooks.toast('C’est parti !');
      sfx('confirm');
      return;
    }
    if (this.phase === 'over') {
      game.drift(dt);
      if (this.t < OVER) return;
      if (!GAMES[this.type].room) return this.finish();
      this.phase = 'leave';
      this.t = 0;
      return;
    }
    // Parler au référent : on s'arrête là. (Pas pendant le bal : on y danse à côté de lui.)
    // (Si [E] sert aussi au jeu, il faut venir tout contre lui, et pas dans les premières secondes : on part de là.)
    const busy = game.ask.startsWith('[E]');
    const near = !game.still && this.t > (busy ? 5 : 1.5) && dist(player, stage.keeper) < (busy ? 1.1 : 1.5);
    this.hud.ask(near ? '[E] S’arrêter là' : game.ask);
    if ((near && raw.interact) || dist(player, this.home) > 46) {
      this.gone = stage.score < this.sheet.goal;
      return this.conclude();
    }
    game.tick(dt, raw);
    stage.left -= dt;
    // Les cinq dernières secondes s'entendent.
    const s = Math.ceil(stage.left);
    if (s !== this.tick && s <= 5 && s > 0) sfx('click');
    this.tick = s;
    if (!this.told && stage.score >= this.sheet.goal) {
      this.told = true;
      if (!game.over) this.hooks.toast('Gagné ! Continue…');
      sfx('statUp');
    }
    this.refresh();
    if (stage.left <= 0 || game.over || (this.sheet.hearts > 0 && stage.hearts <= 0)) this.conclude();
  }

  private conclude(): void {
    const s = this.stage!;
    this.won = s.score >= this.sheet.goal;
    this.phase = 'over';
    this.t = 0;
    this.hud.ask('');
    this.refresh();
    if (this.gone) return;
    this.hooks.toast(this.won ? 'Réussi !' : s.hearts <= 0 && this.sheet.hearts > 0 ? 'Raté…' : 'Temps écoulé');
    sfx(this.won ? 'victory' : 'defeat');
  }
  private finish(): void {
    const s = this.stage!;
    const { goal, top } = this.sheet;
    const r: HabitatResult = { type: this.type, won: this.won, left: this.gone, score: s.score, quality: clamp((s.score - goal) / (top - goal), 0, 1) };
    const room = !!GAMES[this.type].room;
    this.stop();
    if (room) {
      this.hooks.exit();
      this.fade = 1;
    }
    this.hooks.music(false);
    this.hooks.done(r);
  }

  private arrive(player: Actor): void {
    // On remonte au bord du trou, pas en son fond (main.ts note la porte de retour là où l'on se tient).
    const f = this.faller?.fall;
    if (f) [player.x, player.y, player.prevX, player.prevY] = [f.backX, f.backY, f.backX, f.backY];
    const world = this.hooks.enter(this.type);
    const a = new Actor(TRIAL_NPCS[this.type], world.hub.x, world.hub.y);
    a.dir = 0;
    void loadSheet(a.speciesId, ['Idle', 'Hop']).then((s) => {
      a.sheet = s;
      a.setPose(['Idle']);
    });
    if (this.faller) this.faller.fall = null;
    this.faller = null;
    this.npcs.push(a);
    this.open(world, a, player);
  }

  private refresh(): void {
    const { stage: s, game: g } = this;
    if (!s || !g) return;
    const { sheet, hud } = this;
    hud.marks.textContent = g.marks ?? '♥'.repeat(Math.max(0, s.hearts)) + '♡'.repeat(sheet.hearts - Math.max(0, s.hearts));
    hud.count.textContent = s.score >= sheet.goal ? `${s.score} ${sheet.unit[s.score > 1 ? 1 : 0]}` : `${s.score}/${sheet.goal}`;
    hud.bar.style.width = `${clamp(s.left / sheet.time, 0, 1) * 100}%`;
  }

  // ── Le dessin ──

  extras(): Extra[] {
    const g = this.game;
    if (!g) return [];
    return [
      { y: -Infinity, draw: (b, camX, camY, k) => g.floor({ b, camX, camY, k }) },
      ...g.things().map((t) => ({ y: t.y * 16, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => t.draw({ b, camX, camY, k }) })),
    ];
  }
  drawLit(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    if (!this.game) return;
    const v = { b, camX, camY, k };
    this.game.glow(v);
    this.game.drawSparks(v);
  }
}
