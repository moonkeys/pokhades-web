import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { TRIAL_NPCS } from '../data/species';
import { TRIAL_SHEETS, type HabitatGame, type TrialSheet } from '../data/trials';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import { typeColor, type CombatFx } from '../render/combatfx';
import { drawPortal } from '../render/portal';
import type { WorldMap } from '../world/generate';
import { Field, clamp, dist, type Extra, type Game, type Pt, type Stage } from './trials/kit';
import { Bal, Enigme, Rochers, Voleurs } from './trials/minds';
import { Ballons, Cache, Plumes, Potager, Troupeau } from './trials/meadows';
import { Aimant, Couleurs, Glace, Panne, Tresor } from './trials/works';
import { Oeufs } from './trials/eggs';
import { trialHud, type TrialHud } from './trialhud';

// Le déroulé commun des jeux d'habitat (18 décembre 2026, demande du joueur : « le jeu pour les autres types »). Les trois
// premières épreuves ont chacune leur moteur ; quinze de plus auraient fait quinze fois le même chronomètre. Ici : la règle
// annoncée, le départ, l'heure, les cœurs, le score, la fin ; le jeu lui-même est une règle à part (run/trials/).
//
//  - Tous se jouent « de l'autre côté » (21 décembre 2026, retour du joueur : « faudrait que tous les espaces soient plus
//    grands pour jouer », « n'hésite pas à faire des trucs qu'on doit rentrer dans ») : on passe chez le référent, dans un
//    grand terrain de son biome (world/trialrooms.ts, fieldRoom). La tombe des Psy et la grotte de Grolem ont leur salle.
//  - Une fin nette (« il n'y a pas de fin, c'est bizarre, c'est des objectifs ») : le compte y est, c'est gagné, on rentre.
//    Plus vite, mieux ça paie. À court de temps ou de cœurs, c'est perdu.
//  - On rentre quand on veut par le passage d'arrivée (on s'y tient un instant).
//  - On y entre à pied (21 décembre 2026, deuxième retour : « j'aime pas le fait de se téléporter comme ça », « tu parles au
//    Pokémon, il ouvre le portail, et t'as juste à rentrer dedans ») : le référent ouvre un passage dans son habitat (main.ts,
//    `gates`), on marche dedans. Le même passage attend à l'arrivée, derrière soi : on y repasse pour rentrer (« je peux pas
//    quitter le jeu »). Un fondu au noir, court, comme les portes des salles : le cercle de couleur n'a pas plu.

const READY = 1.7;
const OVER = 1.3;
const FADE = 0.45;
const DROP = 0.6;
/** Le temps qu'il faut rester dans le passage du retour. */
const HOME = 0.9;

/** Une règle, et ce qu'il lui faut : de l'eau où nager. */
const GAMES: Record<HabitatGame, { make: new (s: Stage) => Game; water?: boolean }> = {
  normal: { make: Troupeau },
  grass: { make: Potager },
  water: { make: Ballons, water: true },
  bug: { make: Cache },
  flying: { make: Plumes },
  steel: { make: Aimant },
  electric: { make: Panne },
  poison: { make: Couleurs },
  ground: { make: Tresor },
  ice: { make: Glace },
  dark: { make: Voleurs },
  fairy: { make: Bal },
  dragon: { make: Oeufs },
  psychic: { make: Enigme },
  rock: { make: Rochers },
};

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
  readonly npcs: Actor[] = [];
  private phase: Phase = 'off';
  private t = 0;
  private type: HabitatGame = 'normal';
  private sheet: TrialSheet = TRIAL_SHEETS.normal;
  private world: WorldMap | null = null;
  private game: Game | null = null;
  private stage: Stage | null = null;
  private home: Pt = { x: 0, y: 0 };
  /** Le passage du retour, là où l'on arrive ; il ne s'arme qu'une fois qu'on s'en est écarté. */
  private exit: (Pt & { armed: boolean; t: number }) | null = null;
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
    return this.active && this.world !== null;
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

  start(type: HabitatGame, player: Actor): void {
    this.stop();
    this.type = type;
    this.sheet = TRIAL_SHEETS[type];
    this.won = this.gone = false;
    this.t = 0;
    this.phase = 'door';
    // La tombe : on saute dans le trou (Actor.fall : il rapetisse vers le fond). Ailleurs, le cercle se referme sur soi.
    const hole = type === 'psychic' ? this.hooks.hole() : null;
    if (hole) [this.faller, player.fall] = [player, { t: 0, dur: DROP, x: hole.x, y: hole.y - 0.5, backX: player.x, backY: player.y }];
    sfx(hole ? 'flee' : 'ability');
  }

  /** Le terrain est prêt : la règle, et l'on pose les choses. */
  private open(world: WorldMap, keeper: Actor, player: Actor): void {
    const g = GAMES[this.type];
    this.world = world;
    this.home = { x: keeper.x, y: keeper.y };
    this.exit = { x: player.x, y: player.y + 0.1, armed: false, t: 0 };
    const ok = g.water ? (_x: number, _y: number, i: number) => world.water[i] === 1 && !world.blocked[i] : (_x: number, _y: number, i: number) => !world.blocked[i] && !world.water[i];
    this.stage = {
      sheet: this.sheet,
      world,
      // (La course se nage au large, devant la plage, pas dans le lagon.)
      field: new Field(world, g.water ? { x: this.home.x, y: this.home.y - 6 } : this.home, 40, ok),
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
    this.hooks.toast(this.sheet.rule, 'Le passage, derrière toi, ramène au vallon');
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
      this.phase = 'leave';
      this.t = 0;
      return;
    }
    // Repasser le portail : on rentre, sans rien. (Il faut s'y tenir un instant : en courant après un ballon, on y passait
    // sans le vouloir.)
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
    this.hud.ask(home ? 'Reste dans le passage pour rentrer au vallon' : game.ask);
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
    this.stop();
    this.hooks.exit();
    this.fade = 1;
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
    const ex = this.exit;
    const color = typeColor(this.type);
    const time = performance.now() / 1000;
    return [
      ...(ex ? [{ y: -Infinity, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawPortal(b, camX, camY, k, ex.x, ex.y, this.phase === 'play' || this.phase === 'ready' ? 1 : 0.4, color, time) }] : []),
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
