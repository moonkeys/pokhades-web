import { loadSheet } from '../assets/pmd';
import { sfx } from '../audio/audio';
import { TRIAL_NPCS } from '../data/species';
import { TRIAL_SHEETS, type HabitatGame, type TrialSheet } from '../data/trials';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx } from '../render/combatfx';
import { drawGate } from './ghosttrial';
import { drawDaylight, drawPointer } from '../render/marker';
import type { WorldMap } from '../world/generate';
import { SKY_DECK } from '../world/trialrooms';
import { Field, clamp, dist, type Extra, type Game, type Pt, type Stage } from './trials/kit';
import { Bal, Enigme, Rochers, Voleurs } from './trials/minds';
import { Ballons, Cache, Potager, Troupeau } from './trials/meadows';
import { Course, type RaceResult } from './trials/race';
import { Aimant, Couleurs, Glace } from './trials/works';
import { Envol } from './trials/gusts';
import { Relais } from './trials/plant';
import { Ciel } from './trials/sky';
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
//    arche), la Centrale (par sa porte, 21 décembre 2026 : « j'aimerais juste qu'on rentre dans la centrale »),
//    et le ciel de Drattak, qui nous y emporte lui-même. On en ressort par le bout du couloir d'arrivée, une flèche dessus (21 décembre 2026, quatrième retour : « je
//    voudrais juste sortir mais je peux pas sortir », « c'est pas très clair pour sortir ») ; et le référent, qu'on vient
//    voir, redit la règle et propose de remonter (« quand on parle au Pokémon qui est dans la salle, il faudrait pouvoir lui
//    parler pour revoir les règles, pour pouvoir sortir aussi »).
//  - Une fin nette (« il n'y a pas de fin, c'est bizarre, c'est des objectifs ») : le compte y est, c'est gagné. Plus vite,
//    mieux ça paie. À court de temps ou de cœurs, c'est perdu.

const READY = 1.7;
const OVER = 1.3;
/** La course : le temps de voir les autres arriver, avant le fondu (« tout disparaît d'un coup, c'est un peu dommage »). */
const OVER_TOUR = 3;
const FADE = 0.45;
/** La sortie d'une salle : au bout du couloir, à tant de cases sous l'arrivée ; et à quelle distance on la prend. */
const EXIT_DROP = 2.6;
const EXIT_R = 0.85;
/**
 * Drattak nous emporte (22 décembre 2026, quatrième retour du joueur : « il t'emporte dans le ciel […] tu le prends, il
 * t'emporte et tu commences le jeu comme ça ») : il vient au-dessus de nous (`GRAB`, s), puis monte (`RISE`) ; là-haut, il
 * nous descend sur la plateforme (`SET`). `HOLD` : de combien de px il vole au-dessus de nous.
 */
// (Plus lents, 22 décembre 2026 : « on voit pas le Drattak qui t'envoie ». Sa planche se chargeait pendant qu'il nous posait.)
const GRAB = 0.9;
const RISE = 1.5;
const SET = 2;
/** Ce qu'il prend en l'air avant de se mettre en garde. */
const PERCH = 0.7;
const HOLD = 24;
const DUEL_POSES = ['Idle', 'Hop', 'Walk', 'Charge', 'Attack', 'Hurt', 'Shoot'];
/** Le temps qu'on peut passer hors de son habitat avant que le jeu s'arrête. */
const AWAY = 1.6;

/**
 * Une règle, jusqu'où elle s'étend autour du référent (cases), et où elle se joue : sur place, ou dans sa salle (`room`) ;
 * `water` : de l'eau où nager ; `tour` : on sort de l'habitat, c'est la règle qui dit quand on est perdu (la course).
 */
const GAMES: Record<HabitatGame, { make: new (s: Stage) => Game; reach: number; water?: boolean; room?: boolean; tour?: boolean }> = {
  normal: { make: Troupeau, reach: 20 },
  grass: { make: Potager, reach: 14 },
  water: { make: Ballons, reach: 26, water: true },
  bug: { make: Cache, reach: 16 },
  flying: { make: Envol, reach: 24 },
  steel: { make: Aimant, reach: 15 },
  electric: { make: Relais, reach: 40, room: true },
  poison: { make: Couleurs, reach: 15 },
  ground: { make: Course, reach: 26, tour: true },
  ice: { make: Glace, reach: 24 },
  dark: { make: Voleurs, reach: 40, room: true },
  fairy: { make: Bal, reach: 10 },
  dragon: { make: Ciel, reach: 40, room: true },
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
  /** La course : le circuit, la place, le temps. */
  race?: RaceResult;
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
  /** Dans une salle, on parle au référent : sa fiche, de quoi continuer ou remonter (HabitatTrial.leave). */
  talk(type: HabitatGame): void;
  enter(type: HabitatGame): WorldMap;
  exit(): void;
  done(r: HabitatResult): void;
}

type Phase = 'off' | 'lift' | 'door' | 'ready' | 'play' | 'over' | 'leave';

export class HabitatTrial {
  fade = 0;
  /** Le jour qui se lève sur l'habitat le temps du jeu (Renderer.dawn), de 0 à 1. */
  light = 0;
  readonly npcs: Actor[] = [];
  private phase: Phase = 'off';
  private t = 0;
  private type: HabitatGame = 'normal';
  private sheet: TrialSheet = TRIAL_SHEETS.normal;
  private option = '';
  private world: WorldMap | null = null;
  private game: Game | null = null;
  private stage: Stage | null = null;
  private home: Pt = { x: 0, y: 0 };
  /** La sortie d'une salle, au bout du couloir d'arrivée. */
  private exit: Pt | null = null;
  /** Le temps passé hors de son habitat. */
  private away = 0;
  private won = false;
  private gone = false;
  private tick = 0;
  private swam: boolean | null = null;
  /** Où l'on se retrouve en remontant, si ce n'est pas là où l'on est entré (devant les marches de la tombe). */
  private back: Pt | null = null;
  /** Le dragon du vallon qui nous emporte, et d'où il est parti. */
  private carrier: { a: Actor; from: Pt; at: Pt } | null = null;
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
  /** On court par tout le Repaire : la caméra garde son recul, même au camp. */
  get touring(): boolean {
    // (Pas encore pendant le fondu du départ : les habitants quittent la piste une fois l'écran noir.)
    return this.active && this.phase !== 'door' && !!GAMES[this.type].tour;
  }
  get playing(): HabitatGame | null {
    return this.active ? this.type : null;
  }
  /** Dans une salle à part. */
  get inside(): boolean {
    return this.active && !!GAMES[this.type].room && this.world !== null;
  }
  get frozen(): boolean {
    return this.phase === 'lift' || this.phase === 'door' || this.phase === 'leave' || this.phase === 'ready' || (this.phase === 'play' && !!this.game?.still);
  }
  private get hud(): TrialHud {
    let h = this.huds.get(this.type);
    if (!h) {
      this.huds.set(this.type, (h = trialHud(this.parent, this.sheet.hud)));
      h.root.classList.add('timeless');
    }
    return h;
  }

  /** `option` : ce qu'on a choisi sur la fiche (un circuit), et ce qu'il change à la règle. */
  start(type: HabitatGame, player: Actor, world: WorldMap, option = '', change: Partial<TrialSheet> = {}): void {
    this.stop();
    this.type = type;
    this.sheet = { ...TRIAL_SHEETS[type], ...change };
    this.option = option;
    this.won = this.gone = false;
    this.t = 0;
    if (GAMES[type].room) {
      const dragon = type === 'dragon' ? this.hooks.keeper(type) : null;
      if (dragon) {
        this.carrier = { a: dragon, from: { x: dragon.x, y: dragon.y }, at: { x: player.x, y: player.y } };
        this.phase = 'lift';
        dragon.playAction(['Hop', 'Idle'], 0);
        void loadSheet(TRIAL_NPCS.dragon, DUEL_POSES).catch(() => {});
        this.hooks.toast('Accroche-toi !');
        sfx('ability');
        return;
      }
      this.phase = 'door';
      // (La tombe : on n'y saute plus, on descend son escalier. On remonte devant ses marches.)
      const hole = type === 'psychic' ? this.hooks.hole() : null;
      if (hole) this.back = { x: hole.x, y: hole.y + 1.2 };
      sfx('doorEnter');
      return;
    }
    const keeper = this.hooks.keeper(type);
    if (!keeper) return;
    if (GAMES[type].tour) {
      this.phase = 'door';
      return;
    }
    this.open(world, keeper, player);
  }

  /** Le terrain est prêt : la règle, et l'on pose les choses. */
  private open(world: WorldMap, keeper: Actor, player: Actor): void {
    const g = GAMES[this.type];
    this.world = world;
    this.home = { x: keeper.x, y: keeper.y };
    this.exit = g.room ? this.type === 'dragon' ? { ...SKY_DECK.jetty } : { x: player.x, y: player.y + EXIT_DROP } : null;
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
      option: this.option,
      zone: this.hooks.zone,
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
    this.hooks.toast(this.sheet.rule, g.room ? 'La flèche, en bas : la sortie' : g.tour ? 'Suis les chevrons' : 'Sors de l’habitat pour arrêter');
    this.hooks.music(true);
    this.refresh();
    sfx('statUp');
  }

  /** Tout s'arrête net : sans résultat. */
  stop(): void {
    this.game?.end();
    this.setDown();
    if (this.stage && this.type === 'dragon') this.hold(this.stage.player, 0);
    this.back = null;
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
  /** Tenu dans ses griffes, à `h` px du sol. */
  private hold(player: Actor, h: number): void {
    player.perch = h;
    player.aloft = h > 0;
    if (h > 0) player.dir = 0;
  }
  /** Le dragon du vallon retourne à son nid. */
  private setDown(): void {
    const c = this.carrier;
    if (!c) return;
    [c.a.x, c.a.y, c.a.prevX, c.a.prevY] = [c.from.x, c.from.y, c.from.x, c.from.y];
    c.a.perch = 0;
    c.a.aloft = false;
    this.carrier = null;
  }
  /** Il vient nous prendre, et monte. (`t` court encore pendant le fondu : il ne s'arrête pas en l'air.) */
  private lift(player: Actor, t: number): void {
    const { a, from, at } = this.carrier!;
    // (Deux Pokémon l'un sur l'autre se repoussent : on glissait vers le nid, et l'on y revenait.)
    [player.x, player.y, player.prevX, player.prevY] = [at.x, at.y, at.x, at.y];
    const u = clamp(t / GRAB, 0, 1);
    const s = u * u * (3 - 2 * u);
    a.x = a.prevX = from.x + (player.x - from.x) * s;
    a.y = a.prevY = from.y + (player.y + 0.05 - from.y) * s;
    const h = 170 * Math.max(0, (t - GRAB) / RISE) ** 2;
    a.aloft = true;
    a.moving = true;
    a.dir = 0;
    a.perch = HOLD * s + h;
    this.hold(player, h);
  }
  /** Le Repaire n'est plus là (on part en run) : la musique n'est plus la nôtre non plus. */
  abort(): void {
    this.stop();
  }
  /** On remonte de son plein gré (la fiche du référent, dans sa salle). */
  leave(): void {
    if (this.phase !== 'play' || !this.stage) return;
    this.gone = this.stage.score < this.sheet.goal;
    this.conclude();
  }

  /** Chaque pas, jeu ou pas : le ciel suit (le jour sur place ; les salles ont leur nuit). */
  sky(dt: number): void {
    // (Et pendant que Drattak nous emporte : de nuit, on ne le voyait pas venir.)
    const to = this.active && this.phase !== 'door' && (!GAMES[this.type].room || this.phase === 'lift') ? 0.9 : 0;
    this.light += clamp(to - this.light, -dt * 1.6, dt * 1.6);
  }

  update(dt: number, raw: InputSample, player: Actor, world: WorldMap): void {
    if (this.phase === 'off') return;
    if (this.world && world !== this.world) return this.stop();
    this.t += dt;
    if (this.phase === 'lift') {
      this.lift(player, this.t);
      if (this.t < GRAB + RISE) return;
      this.phase = 'door';
      this.t = 0;
      return;
    }
    if (this.phase === 'door' && this.carrier) this.lift(player, GRAB + RISE + this.t);
    if (this.phase === 'door' || this.phase === 'leave') {
      this.fade = clamp(this.t / FADE, 0, 1);
      if (this.t < FADE) return;
      if (this.phase === 'door' && GAMES[this.type].tour) {
        const keeper = this.hooks.keeper(this.type);
        return keeper ? this.open(world, keeper, player) : this.stop();
      }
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
      // Il nous pose au milieu des ruines.
      if (this.type === 'dragon') {
        const h = 110 * clamp(1 - this.t / SET, 0, 1) ** 1.6;
        this.hold(player, h);
        const d = stage.keeper;
        // Il nous lâche, et reprend de la hauteur.
        const up = clamp((this.t - SET) / PERCH, 0, 1);
        [d.x, d.y, d.aloft, d.perch] = [player.x, player.y + 0.05 - up * 1.2, true, HOLD + h + up * 14];
        d.moving = true;
      }
      // (Trois tops, puis l'on part.)
      const ready = this.type === 'dragon' ? SET + PERCH : READY;
      const n = Math.floor((this.t / ready) * 3);
      if (n > this.tick) sfx('click');
      this.tick = n;
      if (this.t < ready) return;
      this.phase = 'play';
      this.t = 0;
      this.hooks.toast('C’est parti !');
      sfx('confirm');
      return;
    }
    if (this.phase === 'over') {
      game.drift(dt);
      const { tour, room } = GAMES[this.type];
      if (this.t < (tour && !this.gone ? OVER_TOUR : OVER)) return;
      if (!room && !tour) return this.finish();
      this.phase = 'leave';
      this.t = 0;
      return;
    }
    // Sur place : sortir de son habitat, c'est arrêter (un instant de grâce : on y revient en courant après un mouton).
    // (Ce qui n'est à aucun habitat, la plage, la mer, la lisière, compte encore tant qu'on reste à portée.)
    const z = this.hooks.zone(player.x, player.y);
    const out = !this.exit && !GAMES[this.type].tour && z !== this.type && (z !== null || dist(player, this.home) > GAMES[this.type].reach);
    this.away = out ? this.away + dt : 0;
    if (this.away > AWAY) {
      this.gone = stage.score < this.sheet.goal;
      return this.conclude();
    }
    // Remonter d'une salle : on descend le couloir jusqu'à la flèche. (On arrive deux pas et demi au-dessus : on ne la prend
    // pas sans le vouloir.)
    const ex = this.exit;
    const near = ex ? dist(player, ex) : Infinity;
    if (near < EXIT_R) {
      this.gone = stage.score < this.sheet.goal;
      return this.conclude();
    }
    // Dans sa salle, le référent répond : la règle, et de quoi remonter. (Sur place, [E] sert au jeu à côté de lui : on
    // lançait un ballon et l'on quittait.)
    if (ex && !game.mute && raw.interact && dist(player, stage.keeper) < 1.7) {
      this.hooks.talk(this.type);
      return;
    }
    this.hud.ask(near < 2.4 ? 'Encore un pas : tu remontes au vallon' : out ? 'Tu sors de l’habitat : reviens, ou tu arrêtes' : ex && !game.mute && dist(player, stage.keeper) < 1.7 ? `[E] Parler à ${this.sheet.who}` : game.ask);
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
    this.hooks.toast(this.game?.verdict ?? (this.won ? 'Réussi !' : s.hearts <= 0 && this.sheet.hearts > 0 ? 'Raté…' : 'Temps écoulé'));
    sfx(this.won ? 'victory' : 'defeat');
  }
  private finish(): void {
    const s = this.stage!;
      // Plus il restait de temps, mieux ça paie ; chaque cœur perdu en retire un peu.
    const lost = this.sheet.hearts ? (this.sheet.hearts - Math.max(0, s.hearts)) / this.sheet.hearts : 0;
    const r: HabitatResult = { type: this.type, won: this.won, left: this.gone, score: s.score, time: this.sheet.time - Math.max(0, s.left), quality: clamp((s.left / this.sheet.time) * 1.6 - lost * 0.3, 0, 1) };
    const race = this.game instanceof Course ? this.game.result : null;
    // (Une course paie à la place : tout en tête, un peu moins au deuxième et au troisième rang.)
    if (race) [r.race, r.quality, r.time] = [race, [1, 0.6, 0.3][race.place - 1] ?? 0, race.time];
    const { room, tour } = GAMES[this.type];
    const { player } = s;
    this.stop();
    if (tour) {
      // On rouvre les yeux au bord de la ligne, à côté de Libégon, tourné vers lui.
      if (race) {
        [player.x, player.y] = [this.home.x - 1.5, this.home.y + 0.5];
        [player.prevX, player.prevY, player.dir] = [player.x, player.y, 2];
      }
      this.fade = 1;
    }
    if (room) {
      this.hooks.exit();
      this.fade = 1;
    }
    this.hooks.music(false);
    this.hooks.done(r);
  }

  private arrive(player: Actor): void {
    // On remonte devant les marches, pas dessus (main.ts note la porte de retour là où l'on se tient).
    this.setDown();
    const f = this.back;
    if (f) [player.x, player.y, player.prevX, player.prevY] = [f.x, f.y, f.x, f.y];
    this.back = null;
    const world = this.hooks.enter(this.type);
    const a = new Actor(TRIAL_NPCS[this.type], world.hub.x, world.hub.y);
    a.dir = 0;
    void loadSheet(a.speciesId, DUEL_POSES).then((s) => {
      a.sheet = s;
      a.setPose(['Idle']);
    });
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
    hud.count.textContent = g.count ?? `${Math.min(s.score, sheet.goal)}/${sheet.goal} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }

  // ── Le dessin ──

  extras(): Extra[] {
    const g = this.game;
    if (!g) return [];
    // (Le noir de Noctali : on en ressort par son arche, le tourbillon violet. La tombe et la grotte : par leur couloir. Une
    // flèche sur chaque sortie.)
    const ex = this.exit;
    const time = performance.now() / 1000;
    return [
      ...(ex && this.type === 'dark' ? [{ y: ex.y * 16 - 4, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawGate(b, camX, camY, k, { x: ex.x, y: ex.y + 0.4 }, 1, 0, time, ['#f6e4ff', '#c08aff', '#6a3ac8', '#2e1658', '#1a0c34']) }] : []),
      ...(ex && (this.type === 'psychic' || this.type === 'rock') ? [{ y: -Infinity, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawDaylight(b, camX, camY, k, ex.x, Math.ceil(ex.y), this.type === 'rock' ? 2.5 : 2) }] : []),
      ...(ex ? [{ y: Infinity, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawPointer(b, camX, camY, k, ex.x, ex.y - 1.4, time, '#ffe27a') }] : []),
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
