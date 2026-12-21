import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { TRIAL_NPCS } from '../data/species';
import { TRIAL_SHEETS, type HabitatGame, type TrialSheet } from '../data/trials';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import { drawGate } from './ghosttrial';
import type { WorldMap } from '../world/generate';
import { Field, clamp, dist, type Extra, type Game, type Pt, type Stage } from './trials/kit';
import { Bal, Enigme, Rochers, Voleurs } from './trials/minds';
import { Ballons, Cache, Plumes, Potager, Troupeau } from './trials/meadows';
import { Aimant, Couleurs, Glace, Tresor, Verrous } from './trials/works';
import { Oeufs } from './trials/eggs';
import { trialHud, type TrialHud } from './trialhud';

// Le déroulé commun des jeux d'habitat (18 décembre 2026, demande du joueur : « le jeu pour les autres types »). Les trois
// premières épreuves ont chacune leur moteur ; quinze de plus auraient fait quinze fois le même chronomètre. Ici : la règle
// annoncée, le départ, l'heure, les cœurs, le score, la fin ; le jeu lui-même est une règle à part (run/trials/).
//
//  - Sur place, dans l'habitat (21 décembre 2026, troisième retour du joueur : « je veux pas me téléporter dans un autre
//    endroit, c'est pas l'intérêt du jeu, pour l'immersion », « ouvre le passage, je veux pas ça, c'est trop chelou ») : le
//    jeu se joue là où se tient le référent, dans sa zone du vallon (`zone`), et le jour s'y lève le temps du jeu (`light`,
//    Renderer.dawn) : la nuit du Repaire cachait tout. On arrête en sortant de l'habitat.
//  - Ceux qui ont une vraie entrée gardent leur salle (« à part certains biomes où ça se convient bien parce qu'il y a un
//    portail ») : la tombe sous le trou de Mentali, la grotte de Grolem (on entre dans sa bouche), le noir de Noctali (sous son
//    arche). On en ressort par où l'on est arrivé : on s'y tient un instant.
//  - Une fin nette (« il n'y a pas de fin, c'est bizarre, c'est des objectifs ») : le compte y est, c'est gagné. Plus vite,
//    mieux ça paie. À court de temps ou de cœurs, c'est perdu.

const READY = 1.7;
const OVER = 1.3;
const FADE = 0.45;
const DROP = 0.6;
/** Le temps qu'il faut rester à l'entrée d'une salle pour en remonter. */
const HOME = 0.9;
/** Le temps qu'on peut passer hors de son habitat avant que le jeu s'arrête. */
const AWAY = 1.6;

/**
 * Une règle, jusqu'où elle s'étend autour du référent (cases), et où elle se joue : sur place, ou dans sa salle (`room`) ;
 * `water` : de l'eau où nager.
 */
const GAMES: Record<HabitatGame, { make: new (s: Stage) => Game; reach: number; water?: boolean; room?: boolean }> = {
  normal: { make: Troupeau, reach: 20 },
  grass: { make: Potager, reach: 14 },
  water: { make: Ballons, reach: 26, water: true },
  bug: { make: Cache, reach: 16 },
  flying: { make: Plumes, reach: 16 },
  steel: { make: Aimant, reach: 15 },
  electric: { make: Verrous, reach: 16 },
  poison: { make: Couleurs, reach: 15 },
  ground: { make: Tresor, reach: 26 },
  ice: { make: Glace, reach: 24 },
  dark: { make: Voleurs, reach: 40, room: true },
  fairy: { make: Bal, reach: 10 },
  dragon: { make: Oeufs, reach: 18 },
  psychic: { make: Enigme, reach: 40, room: true },
  rock: { make: Rochers, reach: 40, room: true },
};
/** Ceux qui se jouent dans leur salle, derrière une vraie entrée. */
export const inRoom = (type: HabitatGame): boolean => !!GAMES[type].room;

export interface HabitatResult {
  type: HabitatGame;
  won: boolean;
  left: boolean;
  score: number;
  /** Le temps mis (s). */
  time: number;
  /** Ce que vaut la paie, de 0 (tout juste) à 1. */
  quality: number;
}
export interface HabitatTrialHooks {
  toast(text: string, stamp?: string): void;
  shake(n: number): void;
  /** Le référent de l'habitat, tel que le Repaire l'a posé. */
  keeper(type: HabitatGame): Actor | null;
  /** L'habitat d'une case du vallon. */
  zone(x: number, y: number): string | null;
  /** Le Sanctuaire : où l'on mène le troupeau (le pré clos de la ferme). */
  pen(type: HabitatGame): { x: number; y: number; w: number; h: number; gate: { x: number; y: number } } | null;
  /** Le trou du Sanctuaire. */
  hole(): Pt | null;
  /** La musique du jeu, et retour au calme. */
  music(on: boolean): void;
  enter(type: HabitatGame): WorldMap;
  exit(): void;
  done(r: HabitatResult): void;
}

type Phase = 'off' | 'door' | 'ready' | 'play' | 'over' | 'leave';

export class HabitatTrial {
  fade = 0;
  /** Le jour qui se lève sur l'habitat le temps du jeu (Renderer.dawn), de 0 à 1. */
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
  /** L'entrée d'une salle, là où l'on arrive : on y remonte ; elle ne s'arme qu'une fois qu'on s'en est écarté. */
  private exit: (Pt & { armed: boolean; t: number }) | null = null;
  /** Le temps passé hors de son habitat. */
  private away = 0;
  private won = false;
  private gone = false;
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
    if (!h) {
      this.huds.set(this.type, (h = trialHud(this.parent, this.sheet.hud)));
      h.root.classList.add('timeless');
    }
    return h;
  }

  start(type: HabitatGame, player: Actor, world: WorldMap): void {
    this.stop();
    this.type = type;
    this.sheet = TRIAL_SHEETS[type];
    this.won = this.gone = false;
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
    this.exit = g.room ? { x: player.x, y: player.y + 0.1, armed: false, t: 0 } : null;
    this.away = 0;
    // (Sur place : le jeu ne déborde pas de son habitat, ni sur ce qu'on ne peut pas atteindre. Le Lagon et la Banquise
    // débordent sur la mer et la plage, qui ne sont à personne.)
    const shore = g.water || this.type === 'ice';
    const mine = (x: number, y: number, i: number) => {
      if (g.room) return true;
      const z = this.hooks.zone(x, y);
      return world.reachable[i] === 1 && (z === this.type || (shore && z === null));
    };
    const ok = g.water ? (x: number, y: number, i: number) => world.water[i] === 1 && !world.blocked[i] && mine(x, y, i) : (x: number, y: number, i: number) => !world.blocked[i] && !world.water[i] && mine(x, y, i);
    this.stage = {
      sheet: this.sheet,
      world,
      field: new Field(world, this.home, g.reach, ok),
      pen: this.hooks.pen(this.type),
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
    this.hooks.toast(this.sheet.rule, g.room ? 'Reviens à l’entrée pour remonter' : 'Sors de l’habitat pour arrêter');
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
    this.exit = null;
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

  /** Chaque pas, jeu ou pas : le ciel suit (le jour sur place ; les salles ont leur nuit). */
  sky(dt: number): void {
    const to = this.active && this.phase !== 'door' && !GAMES[this.type].room ? 0.9 : 0;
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
    // (Le dessin glisse de prevX à x : sans ce report, un Pokémon du jeu qui court se dessinait à mi-chemin de son départ.)
    for (const n of this.npcs) {
      n.prevX = n.x;
      n.prevY = n.y;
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
    // Sur place : sortir de son habitat, c'est arrêter (un instant de grâce : on y revient en courant après un mouton).
    // (Ce qui n'est à aucun habitat, la plage, la mer, la lisière, compte encore tant qu'on reste à portée.)
    const z = this.hooks.zone(player.x, player.y);
    const out = !this.exit && z !== this.type && (z !== null || dist(player, this.home) > GAMES[this.type].reach);
    this.away = out ? this.away + dt : 0;
    if (this.away > AWAY) {
      this.gone = stage.score < this.sheet.goal;
      return this.conclude();
    }
    // Remonter d'une salle : on s'arrête à l'entrée un instant. (En courant, on y passait sans le vouloir.)
    const ex = this.exit;
    let home = false;
    if (ex) {
      const d = dist(player, ex);
      if (d > 1.6) ex.armed = true;
      home = ex.armed && d < 0.7;
      ex.t = home ? ex.t + dt : 0;
      if (ex.t > HOME) {
        this.gone = stage.score < this.sheet.goal;
        return this.conclude();
      }
    }
    // (On ne s'arrête plus en parlant au référent, 21 décembre 2026 : [E] sert à jouer, et l'on quittait en lançant un ballon
    // à côté de lui. On rentre par le passage.)
    this.hud.ask(home ? 'Reste là pour remonter au vallon' : out ? 'Tu sors de l’habitat : reviens, ou tu arrêtes' : game.ask);
    game.tick(dt, raw);
    stage.left -= dt;
    // Les cinq dernières secondes s'entendent.
    const s = Math.ceil(stage.left);
    if (s !== this.tick && s <= 5 && s > 0) sfx('click');
    this.tick = s;
    this.refresh();
    if (stage.score >= this.sheet.goal || stage.left <= 0 || game.over || (this.sheet.hearts > 0 && stage.hearts <= 0)) this.conclude();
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
      // Plus il restait de temps, mieux ça paie ; chaque cœur perdu en retire un peu.
    const lost = this.sheet.hearts ? (this.sheet.hearts - Math.max(0, s.hearts)) / this.sheet.hearts : 0;
    const r: HabitatResult = { type: this.type, won: this.won, left: this.gone, score: s.score, time: this.sheet.time - Math.max(0, s.left), quality: clamp((s.left / this.sheet.time) * 1.6 - lost * 0.3, 0, 1) };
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
    // (Pas de jauge : « pas obligé d'avoir la barre de progression ». Le compte, et les secondes qui restent.)
    const sec = Math.max(0, Math.ceil(s.left));
    hud.count.textContent = `${Math.min(s.score, sheet.goal)}/${sheet.goal} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }

  // ── Le dessin ──

  extras(): Extra[] {
    const g = this.game;
    if (!g) return [];
    // (Le noir de Noctali : on en ressort par son arche, le tourbillon violet. La tombe et la grotte : par leur couloir.)
    const ex = this.type === 'dark' ? this.exit : null;
    const time = performance.now() / 1000;
    return [
      ...(ex ? [{ y: ex.y * 16 - 4, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawGate(b, camX, camY, k, { x: ex.x, y: ex.y + 0.4 }, 1, 0, time, ['#f6e4ff', '#c08aff', '#6a3ac8', '#2e1658', '#1a0c34']) }] : []),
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
