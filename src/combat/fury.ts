import { moveSfx, sfx } from '../audio/audio';
import type { Actor } from '../entities/actor';
import { typeColor, type CombatFx } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { STALAGMITES, TILE, type StoneKind } from '../world/tiles';
import type { AreaShape } from './combat';
import { calculateDamage } from './damage';

// ── La fureur du gardien (8 décembre 2026) ─────────────────────────────────────────────────────
// Retour du joueur : « dans la tour, je veux que des bouts de sol se détruisent, des rochers qui
// volent et qui m'envoient des dégâts, des attaques vraiment puissantes qui fassent vraiment combat
// de boss ; de l'eau qui tombe du ciel, le sol qui se remplit d'eau, des typhons, des tornades, à
// esquiver ». Pendant tout le combat contre le gardien d'un étage (tant que son arène tient,
// Combat.arena), l'arène elle-même attaque, en plus du gardien :
//
//   - l'éboulement : des rochers tombent du ciel, sur chaque membre de l'équipe et au hasard ;
//   - le sol cède : des plaques se fissurent, puis s'effondrent en trous pour un temps ; qui y met
//     le pied tombe pour de bon (Actor.fall : il disparaît au fond, perd une part de ses PV et
//     remonte au bord ; retour du même jour, « c'est pas une chute, c'est juste tu peux plus y
//     aller ; ou tu tombes ») ; un dash passe par-dessus ;
//   - les pics (même retour : « des pics à des endroits, des pièges, qui peuvent être détruits si on
//     tape dessus ») : des stalagmites qui jaillissent du sol, en cycle ; trois à la fermeture de
//     l'arène, d'autres plantés par le gardien près de l'équipe ; deux coups les brisent (d'abord des
//     plaques de métal dessinées à la main ; puis, « parmi les sprites, il y a des trucs que tu peux
//     récupérer pour créer les pièges », les stalagmites des grottes d'Essentials, à la roche de
//     l'étage) ;
//   - les rochers lancés : arrachés au bord de l'arène, ils filent tout droit à travers ;
//   - le typhon : deux colonnes qui chassent l'équipe et aspirent qui passe près, à l'élément du
//     gardien (tornade de feu de Sulfura, blizzard d'Artikodin, ouragan de Rayquaza) ;
//   - et la signature du gardien : la grêle d'Artikodin, la foudre d'Électhor qui suit le Pokémon
//     joué, la pluie de feu de Sulfura et d'Ho-Oh (le sol brûle où elle tombe), le Draco-Météore de
//     Rayquaza, et le déluge d'un gardien Eau ou Psy (la pluie, puis l'arène se remplit d'eau, sauf
//     trois îlots où courir ; c'était celui de Lugia, avant que Rayquaza ne prenne le sommet).
//
// Tout s'annonce au sol avant de frapper (la marque des zones de champion, Combat.enemyArea) : le
// dash l'esquive, et une esquive parfaite y compte. Les dégâts suivent les stats du gardien et le
// type du danger, comme ses propres attaques (8 à 21 PV par coup sur Pikachu niveau 30, sa grande
// attaque bien plus). Puissances baissées d'un quart environ après l'essai sur ce Pikachu immobile :
// un éclair d'Électhor (niveau 21) emportait 40 % de ses PV malgré la résistance, un rocher lancé
// 62 %, un rocher tombé d'Artikodin 56 %. Plus il perd de PV, plus les dangers se suivent ; sous
// la moitié, il entre en fureur et un danger sur trois vient en double. Écart voulu avec les jeux,
// où le terrain ne bouge pas : c'est l'esprit de Poké Arena 2D (arène fermée, boss qui saturent
// l'écran), demandé pour la tour seulement. Seule l'équipe du joueur les subit.

/** Premier danger : tant de secondes après que l'arène s'est posée (le gardien vient d'arriver). */
const FURY_FIRST = 4;
/** Entre deux dangers (s) : à pleine vie du gardien, puis à la fin. */
const FURY_GAP_FULL = 7;
const FURY_GAP_LOW = 4.5;
/** Sous cette part de PV, le gardien entre en fureur : un danger sur FURY_DOUBLE vient en double. */
const FURY_RAGE = 0.5;
const FURY_DOUBLE = 3;
/** La règle FURIE (meta/temple.ts, TOWER_RULES) : en fureur dès le début, et les dangers se suivent à ce facteur près. */
const FURY_RULE_GAP = 0.75;

/** Éboulement : un rocher sur chaque membre, ROCK_RANDOM au hasard ; rayon, préavis, écart entre deux, puissance (Roche, physique). */
const ROCK_RANDOM = 3;
const ROCK_R = 1.2;
const ROCK_DELAY = 1.3;
const ROCK_STAGGER = 0.2;
const ROCK_POWER = 50;

/** Le sol cède : plaques (une sous le Pokémon joué), fissures (s), trou ouvert (s), rayon, puissance de l'effondrement (Sol, physique). */
const HOLES = 3;
const HOLES_MAX = 7;
const CRACK_TIME = 1.6;
const HOLE_TIME = 10;
const HOLE_R_MIN = 1.5;
const HOLE_R_MAX = 2.1;
const COLLAPSE_POWER = 45;
/**
 * Tomber dans un trou (Actor.fall) : FALL_TIME s à disparaître au fond, puis remonté au bord, à
 * FALL_RIM case du trou, du côté d'où l'on venait, avec FALL_SHARE de ses PV max en moins (sans
 * esquive). Avant, on en était seulement rejeté (10 % des PV) : ça ne se lisait pas comme une chute.
 */
const FALL_TIME = 0.6;
const FALL_SHARE = 0.15;
const FALL_RIM = 0.9;

/**
 * Les pics : posés à la fermeture de l'arène (SPIKES_START), plantés par le gardien (SPIKES_N, près
 * de l'équipe), SPIKES_MAX à la fois. Un cycle : rentrés SPIKE_DOWN s (leurs pointes affleurent), qui
 * tremblent et sortent à moitié SPIKE_WARN s (le préavis), dressés SPIKE_UP s ; qui est dessus,
 * dressés, prend un coup (Roche, Glace pour les stalagmites de glace ; physique, esquivable au dash)
 * et en est repoussé. SPIKE_HP coups de l'équipe les brisent : au premier, une des trois stalagmites
 * (celle de devant à droite) tombe en éboulis ; au second, toutes, et leurs éboulis restent RUBBLE_TIME s au sol.
 */
const SPIKES_START = 3;
const SPIKES_N = 3;
const SPIKES_MAX = 9;
const SPIKE_R = 0.8;
const SPIKE_DOWN = 1.7;
const SPIKE_WARN = 0.7;
const SPIKE_UP = 1.1;
const SPIKE_CYCLE = SPIKE_DOWN + SPIKE_WARN + SPIKE_UP;
const SPIKE_POWER = 45;
const SPIKE_EVERY = 0.8;
const SPIKE_PUSH = 7;
const SPIKE_HP = 2;
/** Plantés : à cette distance d'un membre (cases), pas sous ses pieds ; leur premier préavis tombe vite. */
const SPIKE_NEAR = 2.2;
const RUBBLE_TIME = 1.6;
/**
 * Les éboulis d'un rocher tombé (9 décembre 2026, A-FAIRE : « pas fait : des débris qui restent au
 * sol ») : les mêmes pierres que les pics brisés, à la roche de l'étage, posées à l'impact et
 * effacées en ROCK_RUBBLE s. Du décor seulement : on y marche.
 */
const ROCK_RUBBLE = 6;
/** La roche des stalagmites, selon l'étage de la tour (le biome de sa carte) ; grise ailleurs. */
const STONE_OF: Partial<Record<string, StoneKind>> = { glace: 'ice', prairie: 'moss', volcan: 'brown', automne: 'brown' };
/** Leur type : la glace pique en Glace, la roche en Roche (c'étaient des pointes d'Acier). */
const STONE_TYPE: Record<StoneKind, string> = { brown: 'rock', ice: 'ice', moss: 'rock', grey: 'rock' };

/**
 * L'atlas (assets/atlas.ts) où sont recopiées les stalagmites des grottes d'Essentials
 * (STALAGMITES) : main.ts le donne au démarrage. Sans lui, les pics ne se dessinent pas.
 */
let atlas: CanvasImageSource | null = null;
export function useFuryAtlas(img: CanvasImageSource): void {
  atlas = img;
}

/**
 * Rochers lancés : combien, distance de la cible où ils se soulèvent (cases : à l'écran, pas au bord
 * de l'arène, qu'on ne voit pas du centre), préavis du premier, écart entre deux, demi-largeur de la
 * bande, puissance (Roche, physique).
 */
const HURL_N = 3;
const HURL_FROM = 6.5;
const HURL_DELAY = 1.5;
const HURL_STAGGER = 0.35;
const HURL_HALF = 0.75;
const HURL_POWER = 55;

/** Typhon : combien, durée de vie (s), formation (s, sans danger), vitesse (cases/s, le Pokémon joué en fait 9,4), virage (rad/s). */
const TWISTER_N = 2;
const TWISTER_TIME = 9;
const TWISTER_FORM = 0.9;
const TWISTER_SPEED = 3.2;
const TWISTER_TURN = 1.6;
/** Prise (cases), aspiration (rayon, cases/s au centre), coup (toutes les TWISTER_EVERY s, puissance spéciale), éjection (cases/s). */
const TWISTER_R = 1;
const TWISTER_PULL_R = 3.5;
const TWISTER_PULL = 2.2;
const TWISTER_EVERY = 0.8;
const TWISTER_POWER = 35;
const TWISTER_PUSH = 10;

/** Grêle (Artikodin) : grêlons, rayon, préavis, écart, puissance (Glace, spéciale). */
const HAIL_N = 12;
const HAIL_R = 0.9;
const HAIL_DELAY = 0.9;
const HAIL_STAGGER = 0.12;
const HAIL_POWER = 35;

/** Foudre (Électhor) : éclairs l'un après l'autre sur le Pokémon joué, écart (s), rayon, préavis, puissance (Électrik, spéciale). */
const BOLT_N = 5;
const BOLT_EVERY = 0.45;
const BOLT_R = 1.3;
const BOLT_DELAY = 0.8;
const BOLT_POWER = 50;

/** Pluie de feu (Sulfura, Ho-Oh) : boules, rayon, préavis, écart, puissance (Feu, spéciale) ; le sol brûle ensuite (s, rayon, part des PV par FIRE_EVERY s). */
const METEOR_N = 6;
const METEOR_R = 1.4;
const METEOR_DELAY = 1.3;
const METEOR_STAGGER = 0.2;
const METEOR_POWER = 55;
const FIRE_TIME = 5;
const FIRE_R = 1.1;
const FIRE_SHARE = 0.04;
const FIRE_EVERY = 0.5;

/** Draco-Météore (Rayquaza) : combien, rayon, préavis, écart entre deux, puissance (Dragon, spéciale). */
const DRACO_N = 7;
const DRACO_R = 1.5;
const DRACO_DELAY = 1.4;
const DRACO_STAGGER = 0.18;
const DRACO_POWER = 60;

/** Déluge (un gardien Eau ou Psy) : préavis (la pluie, l'eau qui monte), îlots sûrs (nombre, rayon), puissance (Eau, spéciale), décrue (s). */
const FLOOD_DELAY = 2.8;
const FLOOD_ISLANDS = 3;
const FLOOD_ISLAND_R = 1.7;
const FLOOD_POWER = 80;
const FLOOD_RECEDE = 1.5;

type Kind = 'rocks' | 'collapse' | 'hurl' | 'twister' | 'spikes' | 'hail' | 'thunder' | 'meteor' | 'draco' | 'flood';

/** La signature selon le premier type du gardien qui en a une (Psy : le gardien des mers, le déluge). */
const SIGNATURE: Record<string, Kind> = { ice: 'hail', electric: 'thunder', fire: 'meteor', dragon: 'draco', water: 'flood', psychic: 'flood' };
/** L'élément du typhon, d'après les types du gardien (Psy : la trombe ; Dragon : l'ouragan de Rayquaza). */
const TWISTER_TYPE: Record<string, string> = { fire: 'fire', ice: 'ice', electric: 'electric', dragon: 'dragon', water: 'water', psychic: 'water' };
/** Ce que le gardien crie en lançant un danger. */
const CALL: Record<Kind, string> = {
  rocks: 'Éboulement !',
  collapse: 'Le sol cède !',
  hurl: 'Rochers !',
  twister: 'Typhon !',
  spikes: 'Pics !',
  hail: 'Grêle !',
  thunder: 'Foudre !',
  meteor: 'Pluie de feu !',
  draco: 'Draco-Météore !',
  flood: 'Déluge !',
};
const TWISTER_CALL: Record<string, string> = { fire: 'Tornade de feu !', ice: 'Blizzard !', electric: 'Typhon d’orage !', dragon: 'Ouragan !', water: 'Trombe !' };

/** Ce que la fureur demande au combat (Combat la construit). */
export interface FuryHost {
  readonly fx: CombatFx;
  random(): number;
  /** Une zone annoncée du gardien (Combat.enemyArea), au type et à la classe donnés ; `hidden` : la fureur dessine sa marque elle-même. */
  area(boss: Actor, shape: AreaShape, x: number, y: number, power: number, delay: number, type: string, cls: 'physical' | 'special', hidden?: boolean): void;
  hitPlayer(m: Actor, damage: number, fromX: number, fromY: number, type: string): void;
  /** Une part des PV max, sans esquive (une chute, le sol en feu). */
  burn(m: Actor, share: number): void;
  addShake(n: number): void;
  notify(text: string): void;
  callout(e: Actor, text: string): void;
}

/** Une plaque du sol : fissurée, puis trou ; ou un sol en feu. `t` : temps depuis son état. */
interface Patch {
  kind: 'crack' | 'hole' | 'fire';
  x: number;
  y: number;
  r: number;
  t: number;
  seed: number;
}

interface Twister {
  x: number;
  y: number;
  /** Cap (rad). */
  dir: number;
  t: number;
  type: string;
  seed: number;
}

/** Un piège à pics : `t` court sur SPIKE_CYCLE (décalé à la pose), `hit` le flash d'un coup reçu. */
interface Spike {
  x: number;
  y: number;
  t: number;
  hp: number;
  hit: number;
  born: number;
  seed: number;
  stone: StoneKind;
}

interface Flood {
  x: number;
  y: number;
  r: number;
  safe: { x: number; y: number; r: number }[];
  t: number;
}

export class GuardianFury {
  private patches: Patch[] = [];
  private twisters: Twister[] = [];
  private flood: Flood | null = null;
  private spikes: Spike[] = [];
  /** Les éboulis des pics brisés et des rochers tombés, qui s'effacent en `life` s. */
  private rubble: { x: number; y: number; stone: StoneKind; t: number; life: number }[] = [];
  /** Ceux qui tombent dans un trou (Actor.fall), à remonter même si l'arène s'efface entre-temps. */
  private fallers: Actor[] = [];
  /** Ce qui part plus tard (les éclairs à la suite, le sol qui prend feu à l'impact). */
  private pending: { at: number; run: () => void }[] = [];
  private clock = 0;
  private next = FURY_FIRST;
  private last: Kind | null = null;
  private count = 0;
  private furious = false;
  /** Facteur de l'attente entre deux dangers : FURY_RULE_GAP sous la règle FURIE, 1 sinon. */
  private gapMult = 1;
  /** Prochain coup de chaque danger qui use, par membre. */
  private readonly cd = new Map<string, number>();

  constructor(private readonly host: FuryHost) {}

  reset(): void {
    for (const m of this.fallers) this.landFall(m, false);
    this.fallers = [];
    this.patches = [];
    this.twisters = [];
    this.spikes = [];
    this.rubble = [];
    this.flood = null;
    this.pending = [];
    this.clock = 0;
    this.next = FURY_FIRST;
    this.last = null;
    this.count = 0;
    this.furious = false;
    this.gapMult = 1;
    this.cd.clear();
  }

  /** La règle FURIE : le gardien qui vient d'arriver est en fureur tout de suite (sans l'annoncer : la règle l'a dit). */
  rage(): void {
    this.furious = true;
    this.gapMult = FURY_RULE_GAP;
  }

  /** Quelque chose est-il en cours (pour savoir s'il faut tout effacer) ? */
  private get busy(): boolean {
    return this.patches.length > 0 || this.twisters.length > 0 || this.spikes.length > 0 || this.fallers.length > 0 || !!this.flood || this.pending.length > 0 || this.clock > 0;
  }

  /**
   * Un pas : `arena` et `boss` nuls, tout s'efface (le gardien est tombé, ou on a quitté l'étage).
   * `paused` (un choc des rayons) : aucun nouveau danger ne part, ceux en cours continuent.
   */
  update(dt: number, arena: { x: number; y: number; r: number } | null, boss: Actor | null, team: readonly Actor[], world: WorldMap, paused: boolean): void {
    if (!arena || !boss?.pokemon) {
      if (this.busy) this.reset();
      return;
    }
    // L'arène vient de se fermer : ses premiers pics.
    if (this.clock === 0) this.plantSpikes(arena, world, [], SPIKES_START, 0);
    this.clock += dt;
    const due = this.pending.filter((p) => p.at <= this.clock);
    if (due.length) {
      this.pending = this.pending.filter((p) => p.at > this.clock);
      for (const p of due) p.run();
    }
    const mon = boss.pokemon;
    const ratio = mon.maxHp > 0 ? mon.hp / mon.maxHp : 1;
    if (!this.furious && ratio <= FURY_RAGE) {
      this.furious = true;
      this.host.notify(`${mon.name} entre en fureur !`);
      this.host.addShake(0.25);
      sfx('ability');
      this.next = Math.min(this.next, 1);
    }
    if (!paused) {
      this.next -= dt;
      if (this.next <= 0) {
        this.count++;
        const twice = this.furious && this.count % FURY_DOUBLE === 0;
        const first = this.pick(boss);
        this.launch(first, boss, arena, team, world);
        if (twice) this.launch(this.pick(boss, first), boss, arena, team, world);
        this.next = (FURY_GAP_LOW + (FURY_GAP_FULL - FURY_GAP_LOW) * ratio) * this.gapMult;
      }
    }
    this.updatePatches(dt, team, arena, world);
    this.updateSpikes(dt, arena, boss, team);
    this.updateTwisters(dt, arena, boss, team, world);
    if (this.flood) {
      this.flood.t += dt;
      if (this.flood.t >= FLOOD_DELAY + FLOOD_RECEDE) this.flood = null;
    }
  }

  /** Un danger au hasard parmi ceux du gardien : la signature deux fois plus souvent, jamais deux fois de suite. */
  private pick(boss: Actor, not?: Kind): Kind {
    const pool: Kind[] = ['rocks', 'collapse', 'hurl'];
    if (!this.twisters.length) pool.push('twister');
    if (this.spikes.length + SPIKES_N <= SPIKES_MAX) pool.push('spikes');
    if (this.patches.filter((p) => p.kind !== 'fire').length + HOLES > HOLES_MAX) pool.splice(pool.indexOf('collapse'), 1);
    const sig = boss.pokemon!.types.map((t) => SIGNATURE[t]).find(Boolean);
    if (sig && !(sig === 'flood' && this.flood)) pool.push(sig, sig);
    const ok = pool.filter((k) => k !== this.last && k !== not);
    const list = ok.length ? ok : pool;
    return list[Math.floor(this.host.random() * list.length)];
  }

  private launch(kind: Kind, boss: Actor, arena: { x: number; y: number; r: number }, team: readonly Actor[], world: WorldMap): void {
    this.last = kind;
    const alive = team.filter((m) => m.pokemon && !m.pokemon.fainted && m.deathT < 0);
    const lead = alive[0] ?? null;
    let call = CALL[kind];
    switch (kind) {
      case 'rocks':
        this.rocks(boss, arena, alive, world);
        break;
      case 'collapse':
        this.collapse(boss, arena, lead, world);
        break;
      case 'hurl':
        this.hurl(boss, arena, alive);
        break;
      case 'twister': {
        const type = boss.pokemon!.types.map((t) => TWISTER_TYPE[t]).find(Boolean) ?? 'flying';
        call = TWISTER_CALL[type] ?? call;
        this.spawnTwisters(arena, type);
        break;
      }
      case 'spikes':
        this.plantSpikes(arena, world, alive, SPIKES_N, SPIKE_DOWN - 0.5);
        break;
      case 'hail':
        this.hail(boss, arena, alive, world);
        break;
      case 'thunder':
        this.thunder(boss, lead);
        break;
      case 'meteor':
        this.meteors(boss, arena, alive, world);
        break;
      case 'draco':
        this.draco(boss, arena, alive, world);
        break;
      case 'flood':
        this.deluge(boss, arena, world);
        break;
    }
    this.host.callout(boss, call);
    this.host.addShake(0.08);
  }

  /** Un point au hasard dans l'arène, sur un sol praticable, à `margin` du bord ; null après quelques essais. */
  private spot(arena: { x: number; y: number; r: number }, world: WorldMap, margin = 1.5, away: readonly { x: number; y: number }[] = [], gap = 0): { x: number; y: number } | null {
    for (let k = 0; k < 30; k++) {
      const a = this.host.random() * Math.PI * 2;
      const d = Math.sqrt(this.host.random()) * Math.max(0.5, arena.r - margin);
      const x = arena.x + Math.cos(a) * d;
      const y = arena.y + Math.sin(a) * d;
      if (!walkable(world, x, y) || away.some((p) => Math.hypot(p.x - x, p.y - y) < gap)) continue;
      return { x, y };
    }
    return null;
  }

  private rocks(boss: Actor, arena: { x: number; y: number; r: number }, alive: readonly Actor[], world: WorldMap): void {
    const at: { x: number; y: number }[] = alive.map((m) => ({ x: m.x, y: m.y }));
    for (let i = 0; i < ROCK_RANDOM; i++) {
      const p = this.spot(arena, world, 1.5, at, 2.5);
      if (p) at.push(p);
    }
    at.forEach((p, i) => {
      const delay = ROCK_DELAY + i * ROCK_STAGGER;
      this.host.area(boss, { kind: 'circle', r: ROCK_R }, p.x, p.y, ROCK_POWER, delay, 'rock', 'physical');
      this.host.fx.fall('rock', p.x, p.y, delay, ROCK_R);
      // À l'impact, ses éboulis restent au sol (ROCK_RUBBLE).
      const stone = STONE_OF[world.biome.id] ?? 'grey';
      this.pending.push({ at: this.clock + delay, run: () => this.rubble.push({ x: p.x, y: p.y, stone, t: 0, life: ROCK_RUBBLE }) });
    });
    sfx('quake', -4);
  }

  private collapse(boss: Actor, arena: { x: number; y: number; r: number }, lead: Actor | null, world: WorldMap): void {
    const taken: { x: number; y: number }[] = this.patches.map((p) => ({ x: p.x, y: p.y }));
    const at: { x: number; y: number }[] = [];
    if (lead) {
      const a = this.host.random() * Math.PI * 2;
      const p = { x: lead.x + Math.cos(a) * 0.6, y: lead.y + Math.sin(a) * 0.6 };
      if (walkable(world, p.x, p.y)) at.push(p);
    }
    while (at.length < HOLES) {
      const p = this.spot(arena, world, 2, [...taken, ...at], 4);
      if (!p) break;
      at.push(p);
    }
    for (const p of at) {
      const r = HOLE_R_MIN + this.host.random() * (HOLE_R_MAX - HOLE_R_MIN);
      this.patches.push({ kind: 'crack', x: p.x, y: p.y, r, t: 0, seed: this.host.random() * 1000 });
      this.host.area(boss, { kind: 'circle', r }, p.x, p.y, COLLAPSE_POWER, CRACK_TIME, 'ground', 'physical', true);
    }
    sfx('quake', -2);
  }

  private hurl(boss: Actor, arena: { x: number; y: number; r: number }, alive: readonly Actor[]): void {
    if (!alive.length) return;
    const aura = typeColor(boss.pokemon!.types.includes('psychic') ? 'psychic' : boss.pokemon!.types[0]);
    const a0 = this.host.random() * Math.PI * 2;
    for (let i = 0; i < HURL_N; i++) {
      // En éventail autour de sa cible (le Pokémon joué d'abord), à HURL_FROM cases, dans l'arène.
      const target = alive[i % alive.length];
      const a = a0 + (i * Math.PI * 2) / HURL_N;
      let x = target.x + Math.cos(a) * HURL_FROM;
      let y = target.y + Math.sin(a) * HURL_FROM;
      const out = Math.hypot(x - arena.x, y - arena.y);
      if (out > arena.r - 1) {
        x = arena.x + ((x - arena.x) / out) * (arena.r - 1);
        y = arena.y + ((y - arena.y) / out) * (arena.r - 1);
      }
      const d = Math.hypot(target.x - x, target.y - y) || 1;
      const dx = (target.x - x) / d;
      const dy = (target.y - y) / d;
      // Il traverse toute l'arène : jusqu'à la sortie du cercle (corde depuis le point de départ).
      const len = Math.max(d + 2, chord(arena, x, y, dx, dy));
      const delay = HURL_DELAY + i * HURL_STAGGER;
      this.host.area(boss, { kind: 'line', len, halfW: HURL_HALF, dx, dy }, x, y, HURL_POWER, delay, 'rock', 'physical');
      this.host.fx.hurl(x, y, dx, dy, len, delay, aura);
    }
    sfx('rockSmash', -4);
  }

  private spawnTwisters(arena: { x: number; y: number; r: number }, type: string): void {
    const a0 = this.host.random() * Math.PI * 2;
    for (let i = 0; i < TWISTER_N; i++) {
      const a = a0 + (i * Math.PI * 2) / TWISTER_N;
      const x = arena.x + Math.cos(a) * (arena.r - 2);
      const y = arena.y + Math.sin(a) * (arena.r - 2);
      this.twisters.push({ x, y, dir: a + Math.PI, t: 0, type, seed: this.host.random() * 100 });
    }
    sfx('dash', -2, 0.6);
  }

  private hail(boss: Actor, arena: { x: number; y: number; r: number }, alive: readonly Actor[], world: WorldMap): void {
    const at: { x: number; y: number }[] = alive.slice(0, 3).map((m) => ({ x: m.x, y: m.y }));
    while (at.length < HAIL_N) {
      const p = this.spot(arena, world, 1, at, 1.5);
      if (!p) break;
      at.push(p);
    }
    // Mélangés : les grêlons visés ne tombent pas tous les premiers.
    for (let i = at.length - 1; i > 0; i--) {
      const j = Math.floor(this.host.random() * (i + 1));
      [at[i], at[j]] = [at[j], at[i]];
    }
    at.forEach((p, i) => {
      const delay = HAIL_DELAY + i * HAIL_STAGGER;
      this.host.area(boss, { kind: 'circle', r: HAIL_R }, p.x, p.y, HAIL_POWER, delay, 'ice', 'special');
      this.host.fx.fall('hail', p.x, p.y, delay, HAIL_R);
    });
  }

  private thunder(boss: Actor, lead: Actor | null): void {
    if (!lead) return;
    for (let i = 0; i < BOLT_N; i++) {
      // Chaque éclair se pose là où est le Pokémon joué à ce moment-là : il faut bouger sans cesse.
      this.pending.push({
        at: this.clock + i * BOLT_EVERY,
        run: () => {
          if (!lead.pokemon || lead.pokemon.fainted || lead.deathT >= 0 || !boss.pokemon || boss.deathT >= 0) return;
          this.host.area(boss, { kind: 'circle', r: BOLT_R }, lead.x, lead.y, BOLT_POWER, BOLT_DELAY, 'electric', 'special');
          this.host.fx.bolt(lead.x, lead.y, BOLT_DELAY);
        },
      });
    }
  }

  private meteors(boss: Actor, arena: { x: number; y: number; r: number }, alive: readonly Actor[], world: WorldMap): void {
    const at: { x: number; y: number }[] = alive.slice(0, 2).map((m) => ({ x: m.x, y: m.y }));
    while (at.length < METEOR_N) {
      const p = this.spot(arena, world, 1.5, at, 3);
      if (!p) break;
      at.push(p);
    }
    at.forEach((p, i) => {
      const delay = METEOR_DELAY + i * METEOR_STAGGER;
      this.host.area(boss, { kind: 'circle', r: METEOR_R }, p.x, p.y, METEOR_POWER, delay, 'fire', 'special');
      this.host.fx.fall('meteor', p.x, p.y, delay, METEOR_R);
      // Là où elle tombe, le sol brûle un moment.
      this.pending.push({
        at: this.clock + delay,
        run: () => this.patches.push({ kind: 'fire', x: p.x, y: p.y, r: FIRE_R, t: 0, seed: this.host.random() * 1000 }),
      });
    });
  }

  /** Le Draco-Météore de Rayquaza : des boules d'énergie draconique, sur l'équipe et tout autour. */
  private draco(boss: Actor, arena: { x: number; y: number; r: number }, alive: readonly Actor[], world: WorldMap): void {
    const at: { x: number; y: number }[] = alive.slice(0, 2).map((m) => ({ x: m.x, y: m.y }));
    while (at.length < DRACO_N) {
      const p = this.spot(arena, world, 1.5, at, 3);
      if (!p) break;
      at.push(p);
    }
    at.forEach((p, i) => {
      const delay = DRACO_DELAY + i * DRACO_STAGGER;
      this.host.area(boss, { kind: 'circle', r: DRACO_R }, p.x, p.y, DRACO_POWER, delay, 'dragon', 'special');
      this.host.fx.fall('draco', p.x, p.y, delay, DRACO_R);
    });
    moveSfx('dragon', 'draco-meteor', -4);
  }

  /**
   * `n` pièges à pics : près des membres de `near` (à SPIKE_NEAR, pas sous leurs pieds), sinon au
   * hasard dans l'arène ; `t0` : où ils en sont de leur cycle (tous ensemble, pour qu'on les lise).
   */
  private plantSpikes(arena: { x: number; y: number; r: number }, world: WorldMap, near: readonly Actor[], n: number, t0: number): void {
    const taken: { x: number; y: number }[] = [...this.spikes, ...this.patches, ...near.map((m) => ({ x: m.x, y: m.y }))];
    for (let i = 0; i < n && this.spikes.length < SPIKES_MAX; i++) {
      let p: { x: number; y: number } | null = null;
      const m = near[i % Math.max(1, near.length)];
      for (let k = 0; m && k < 12 && !p; k++) {
        const a = this.host.random() * Math.PI * 2;
        const x = m.x + Math.cos(a) * SPIKE_NEAR;
        const y = m.y + Math.sin(a) * SPIKE_NEAR;
        if (walkable(world, x, y) && Math.hypot(x - arena.x, y - arena.y) < arena.r - 1.5 && !taken.some((q) => Math.hypot(q.x - x, q.y - y) < 2)) p = { x, y };
      }
      p ??= this.spot(arena, world, 2.5, taken, 3);
      if (!p) continue;
      taken.push(p);
      this.spikes.push({ ...p, t: t0, hp: SPIKE_HP, hit: 0, born: 0, seed: this.host.random() * 100, stone: STONE_OF[world.biome.id] ?? 'grey' });
      this.host.fx.poof(p.x, p.y);
    }
    sfx('rockSmash', -6, 1.3);
  }

  /** Le cycle des pics : rentrés, qui pointent, dressés (et alors ils piquent). Ceux que l'arène rattrape s'effritent. */
  private updateSpikes(dt: number, arena: { x: number; y: number; r: number }, boss: Actor, team: readonly Actor[]): void {
    for (const r of this.rubble) r.t += dt;
    this.rubble = this.rubble.filter((r) => r.t < r.life);
    for (const sp of this.spikes) {
      const was = spikePhase(sp.t);
      sp.t += dt;
      sp.born += dt;
      sp.hit = Math.max(0, sp.hit - dt);
      if (Math.hypot(sp.x - arena.x, sp.y - arena.y) > arena.r - 0.6) sp.hp = 0;
      const now = spikePhase(sp.t);
      if (now !== 'up') continue;
      if (was !== 'up' && Math.hypot(team[0]?.x - sp.x, team[0]?.y - sp.y) < 9) sfx('cut', -10, 1.4);
      for (const m of team) {
        const mon = m.pokemon;
        if (!mon || mon.fainted || m.deathT >= 0 || m.evolve || m.remote || m.fall) continue;
        const dx = m.x - sp.x;
        const dy = m.y - sp.y;
        const d = Math.hypot(dx, dy);
        if (d > SPIKE_R + 0.15 || !this.ready(m, 'spike', SPIKE_EVERY)) continue;
        const dodged = m.dashT > 0 || m.protectT > 0;
        const type = STONE_TYPE[sp.stone];
        const res = calculateDamage(boss.pokemon!, mon, SPIKE_POWER, type, 'physical', () => this.host.random());
        this.host.hitPlayer(m, res.damage, sp.x, sp.y, type);
        if (dodged) continue;
        const [ux, uy] = d > 0.05 ? [dx / d, dy / d] : [Math.cos(sp.seed), Math.sin(sp.seed)];
        m.kbVx = ux * SPIKE_PUSH;
        m.kbVy = uy * SPIKE_PUSH;
        m.kbT = 0.2;
      }
    }
    for (const sp of this.spikes) if (sp.hp <= 0) this.crumble(sp);
    this.spikes = this.spikes.filter((sp) => sp.hp > 0);
  }

  private crumble(sp: Spike): void {
    this.host.fx.poof(sp.x, sp.y);
    this.host.fx.impact(sp.x, sp.y, sp.stone === 'ice' ? '#d8f4ff' : '#c8b8a0');
    this.rubble.push({ x: sp.x, y: sp.y, stone: sp.stone, t: 0, life: RUBBLE_TIME });
    sfx('rockSmash', -4);
  }

  /**
   * Un coup de l'équipe (Combat : l'arc au contact, le tir, le rayon, le souffle, la pluie) : chaque
   * pic que `covers` couvre perd un point (les `max` premiers selon `order`) ; à 0, il se brise.
   * Rend le nombre de pics touchés.
   */
  smash(covers: (x: number, y: number) => boolean, max = Infinity, order?: (x: number, y: number) => number): number {
    let n = 0;
    const hit = this.spikes.filter((sp) => sp.hp > 0 && covers(sp.x, sp.y));
    if (order) hit.sort((a, c) => order(a.x, a.y) - order(c.x, c.y));
    for (const sp of hit.slice(0, max)) {
      n++;
      sp.hp--;
      sp.hit = 0.15;
      this.host.fx.impact(sp.x, sp.y, sp.stone === 'ice' ? '#e8f8ff' : '#e8dcc8');
      if (sp.hp <= 0) {
        this.crumble(sp);
        this.host.fx.number('debuff', sp.x, sp.y - 0.4, 0, 'Brisé !', '#c8d4e0');
      } else sfx('rockSmash', -10, 1.5);
    }
    if (n) this.spikes = this.spikes.filter((sp) => sp.hp > 0);
    return n;
  }

  /** Le pic le plus proche de (x, y) à moins de `reach` (la visée d'un coup qui n'a pas d'ennemi à portée). */
  nearSpike(x: number, y: number, reach: number): { x: number; y: number } | null {
    let best: Spike | null = null;
    let bd = reach;
    for (const sp of this.spikes) {
      const d = Math.hypot(sp.x - x, sp.y - y);
      if (d <= bd) [best, bd] = [sp, d];
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  private deluge(boss: Actor, arena: { x: number; y: number; r: number }, world: WorldMap): void {
    const safe: { x: number; y: number; r: number }[] = [];
    for (let k = 0; k < 60 && safe.length < FLOOD_ISLANDS; k++) {
      const a = this.host.random() * Math.PI * 2;
      const d = arena.r * (0.25 + this.host.random() * 0.45);
      const x = arena.x + Math.cos(a) * d;
      const y = arena.y + Math.sin(a) * d;
      if (!walkable(world, x, y) || safe.some((z) => Math.hypot(z.x - x, z.y - y) < 4)) continue;
      safe.push({ x, y, r: FLOOD_ISLAND_R });
    }
    const r = arena.r + 1;
    this.host.area(boss, { kind: 'field', r, safe }, arena.x, arena.y, FLOOD_POWER, FLOOD_DELAY, 'water', 'special', true);
    this.host.fx.rain(arena.x, arena.y, r, FLOOD_DELAY);
    this.flood = { x: arena.x, y: arena.y, r, safe, t: 0 };
  }

  /** Fissures qui cèdent, trous qui avalent, sol qui brûle. */
  private updatePatches(dt: number, team: readonly Actor[], arena: { x: number; y: number; r: number }, world: WorldMap): void {
    for (const m of this.fallers) {
      const f = m.fall;
      if (!f) continue;
      f.t += dt;
      // Glissé vers le fond pendant qu'il rapetisse (renderer, Actor.fall).
      const pull = Math.min(1, dt * 7);
      m.x += (f.x - m.x) * pull;
      m.y += (f.y - m.y) * pull;
      if (f.t >= f.dur) this.landFall(m, true);
    }
    this.fallers = this.fallers.filter((m) => m.fall);
    for (const p of this.patches) {
      p.t += dt;
      if (p.kind === 'crack' && p.t >= CRACK_TIME) {
        p.kind = 'hole';
        p.t = 0;
        this.host.fx.impact(p.x, p.y, '#8a7660');
        this.host.addShake(0.12);
        sfx('rockSmash', -2);
      }
    }
    this.patches = this.patches.filter((p) => p.t < (p.kind === 'hole' ? HOLE_TIME : p.kind === 'fire' ? FIRE_TIME : Infinity));
    for (const m of team) {
      const mon = m.pokemon;
      if (!mon || mon.fainted || m.deathT >= 0 || m.evolve || m.remote) continue;
      for (const p of this.patches) {
        if (p.kind === 'crack') continue;
        const dx = m.x - p.x;
        const dy = m.y - p.y;
        const d = Math.hypot(dx, dy);
        if (p.kind === 'hole') {
          // Un dash passe par-dessus ; le bord pardonne un peu (le centre du corps doit y entrer).
          if (m.dashT > 0 || m.fall || d > p.r - 0.25) continue;
          // Il remontera du côté d'où il venait.
          const [ux, uy] = d > 0.05 ? [dx / d, dy / d] : [Math.cos(p.seed), Math.sin(p.seed)];
          const back = this.rim(p, ux, uy, arena, world);
          m.fall = { t: 0, dur: FALL_TIME, x: p.x, y: p.y, backX: back.x, backY: back.y };
          m.kbT = 0;
          this.fallers.push(m);
          this.host.fx.number('debuff', m.x, m.y - 0.4, 0, 'Chute !', '#d8b878');
          sfx('dash', -2, 0.55);
          break;
        } else if (d <= p.r && m.dashT <= 0 && !mon.types.includes('fire') && this.ready(m, 'fire', FIRE_EVERY)) {
          this.host.burn(m, FIRE_SHARE);
        }
      }
    }
  }

  /** Un point sûr au bord du trou `p`, dans le sens (ux, uy) d'abord, puis de plus en plus de biais ; dans l'arène. */
  private rim(p: Patch, ux: number, uy: number, arena: { x: number; y: number; r: number }, world: WorldMap): { x: number; y: number } {
    const a0 = Math.atan2(uy, ux);
    for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const x = p.x + Math.cos(a0 + da) * (p.r + FALL_RIM);
      const y = p.y + Math.sin(a0 + da) * (p.r + FALL_RIM);
      const inHole = this.patches.some((q) => q !== p && q.kind === 'hole' && Math.hypot(q.x - x, q.y - y) < q.r + 0.3);
      if (walkable(world, x, y) && !inHole && Math.hypot(x - arena.x, y - arena.y) < arena.r - 0.8) return { x, y };
    }
    return { x: arena.x, y: arena.y };
  }

  /** Le bout de la chute : remonté au bord (`hurt` : avec ses PV en moins ; sinon l'arène s'est effacée). */
  private landFall(m: Actor, hurt: boolean): void {
    const f = m.fall;
    if (!f) return;
    m.fall = null;
    m.x = m.prevX = f.backX;
    m.y = m.prevY = f.backY;
    this.host.fx.poof(m.x, m.y);
    if (hurt) this.host.burn(m, FALL_SHARE);
  }

  /** Le coup d'un danger qui use peut-il repartir sur `m` ? (Une attente par membre et par danger.) */
  private ready(m: Actor, what: string, every: number): boolean {
    const key = `${what}:${memberId(m)}`;
    const at = this.cd.get(key) ?? -Infinity;
    if (this.clock < at) return false;
    this.cd.set(key, this.clock + every);
    return true;
  }

  private updateTwisters(dt: number, arena: { x: number; y: number; r: number }, boss: Actor, team: readonly Actor[], world: WorldMap): void {
    for (const tw of this.twisters) {
      tw.t += dt;
      // Il vire vers le membre le plus proche, sans pouvoir tourner sec : on le déborde en courant.
      const prey = nearest(team, tw.x, tw.y);
      if (prey) {
        const want = Math.atan2(prey.y - tw.y, prey.x - tw.x);
        let turn = want - tw.dir;
        while (turn > Math.PI) turn -= Math.PI * 2;
        while (turn < -Math.PI) turn += Math.PI * 2;
        tw.dir += Math.max(-TWISTER_TURN * dt, Math.min(TWISTER_TURN * dt, turn));
      }
      const speed = tw.t < TWISTER_FORM ? TWISTER_SPEED * 0.3 : TWISTER_SPEED;
      tw.x += Math.cos(tw.dir) * speed * dt;
      tw.y += Math.sin(tw.dir) * speed * dt;
      const d = Math.hypot(tw.x - arena.x, tw.y - arena.y);
      const max = arena.r - 1;
      if (d > max) {
        tw.x = arena.x + ((tw.x - arena.x) / d) * max;
        tw.y = arena.y + ((tw.y - arena.y) / d) * max;
        tw.dir += Math.PI / 2;
      }
      if (tw.t < TWISTER_FORM) continue;
      for (const m of team) {
        const mon = m.pokemon;
        if (!mon || mon.fainted || m.deathT >= 0 || m.evolve || m.remote || m.kbT > 0) continue;
        const dx = m.x - tw.x;
        const dy = m.y - tw.y;
        const dist = Math.hypot(dx, dy);
        if (dist > TWISTER_PULL_R) continue;
        // Aspiré vers le centre, d'autant plus qu'il est près ; un dash ne se laisse pas prendre.
        if (m.dashT <= 0 && dist > 0.05) {
          const pull = TWISTER_PULL * (1 - dist / TWISTER_PULL_R) * dt;
          m.nudge(world, (-dx / dist) * pull, (-dy / dist) * pull);
        }
        if (dist > TWISTER_R + 0.3 || !this.ready(m, 'twister', TWISTER_EVERY)) continue;
        const dodged = m.dashT > 0 || m.protectT > 0;
        const res = calculateDamage(boss.pokemon!, mon, TWISTER_POWER, tw.type, 'special', () => this.host.random());
        this.host.hitPlayer(m, res.damage, tw.x, tw.y, tw.type);
        if (dodged) continue;
        // Il tourne avec la colonne, puis il est recraché de biais.
        const ang = Math.atan2(dy, dx) + 0.9;
        m.kbVx = Math.cos(ang) * TWISTER_PUSH;
        m.kbVy = Math.sin(ang) * TWISTER_PUSH;
        m.kbT = 0.3;
      }
    }
    this.twisters = this.twisters.filter((tw) => tw.t < TWISTER_TIME);
  }

  /** D'où fuir en (x, y) (les compagnons, Combat.threatAt) : une fissure, un trou, du feu, des pics qui sortent, un typhon ; null si rien. */
  threatAt(x: number, y: number): { x: number; y: number } | null {
    for (const p of this.patches) if (Math.hypot(x - p.x, y - p.y) <= p.r + 0.4) return { x: p.x, y: p.y };
    for (const sp of this.spikes) if (spikePhase(sp.t) !== 'down' && Math.hypot(x - sp.x, y - sp.y) <= SPIKE_R + 0.6) return { x: sp.x, y: sp.y };
    for (const tw of this.twisters) if (Math.hypot(x - tw.x, y - tw.y) <= TWISTER_PULL_R * 0.8) return { x: tw.x, y: tw.y };
    return null;
  }

  /** Au sol, sous les Pokémon : fissures, trous, feu, et l'eau du déluge. */
  drawGround(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const X = (x: number) => (x * TILE - camX) * k;
    const Y = (y: number) => (y * TILE - camY) * k;
    const S = TILE * k;
    if (this.flood) drawFlood(b, this.flood, X, Y, S, k);
    for (const p of this.patches) {
      const cx = X(p.x);
      const cy = Y(p.y);
      const R = p.r * S;
      if (p.kind === 'crack') drawCrack(b, cx, cy, R, p.t / CRACK_TIME, p.seed, k);
      else if (p.kind === 'hole') drawHole(b, cx, cy, R, p.t, HOLE_TIME, p.seed, k);
      else drawFire(b, cx, cy, R, p.t, FIRE_TIME, p.seed, k);
    }
    // Les éboulis des pics brisés, qui s'effacent.
    for (const r of this.rubble) {
      const a = Math.min(1, (r.life - r.t) / 0.5);
      for (const [ox, oy] of STALAG_AT) drawStone(b, X(r.x) + ox * SPIKE_R * S, Y(r.y) + oy * SPIKE_R * S, k, STALAGMITES[r.stone].rubble, a);
    }
  }

  /** Les typhons, triés avec les Pokémon (main.ts, runExtras). */
  extras(time: number): { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void }[] {
    const spikes = this.spikes.map((sp) => ({
        y: sp.y * TILE,
        draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawSpikes(b, (sp.x * TILE - camX) * k, (sp.y * TILE - camY) * k, SPIKE_R * TILE * k, k, sp),
      }));
    return [...spikes, ...this.twisters.map((tw) => ({
      y: tw.y * TILE,
      draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => {
        const form = Math.min(1, tw.t / TWISTER_FORM);
        const fade = Math.min(1, (TWISTER_TIME - tw.t) / 0.6);
        drawTwister(b, (tw.x * TILE - camX) * k, (tw.y * TILE - camY) * k, k, time + tw.seed, form * fade, tw.type);
      },
    }))];
  }
}

/** Un numéro par membre de l'équipe, pour les attentes de GuardianFury.ready. */
const ids = new WeakMap<Actor, number>();
let nextId = 1;
function memberId(m: Actor): number {
  let id = ids.get(m);
  if (!id) ids.set(m, (id = nextId++));
  return id;
}

function walkable(world: WorldMap, x: number, y: number): boolean {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 1 || cy < 1 || cx >= world.w - 1 || cy >= world.h - 1) return false;
  const i = cy * world.w + cx;
  return !world.blocked[i] && !world.water[i];
}

function nearest(team: readonly Actor[], x: number, y: number): Actor | null {
  let best: Actor | null = null;
  let bd = Infinity;
  for (const m of team) {
    if (!m.pokemon || m.pokemon.fainted || m.deathT >= 0) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < bd) [best, bd] = [m, d];
  }
  return best;
}

/** Longueur de la corde du cercle depuis (x, y), dans le sens (dx, dy). */
function chord(c: { x: number; y: number; r: number }, x: number, y: number, dx: number, dy: number): number {
  const ox = x - c.x;
  const oy = y - c.y;
  const bq = ox * dx + oy * dy;
  const cq = ox * ox + oy * oy - c.r * c.r;
  const disc = bq * bq - cq;
  return disc > 0 ? Math.max(0, -bq + Math.sqrt(disc)) : 0;
}

/** Des fissures qui partent du centre et gagnent le bord, de plus en plus noires, puis le liseré qui clignote. */
function drawCrack(b: CanvasRenderingContext2D, cx: number, cy: number, R: number, u: number, seed: number, k: number): void {
  b.fillStyle = `rgba(40, 26, 16, ${0.12 + 0.25 * u})`;
  b.beginPath();
  b.arc(cx, cy, R, 0, Math.PI * 2);
  b.fill();
  b.strokeStyle = `rgba(20, 12, 6, ${0.5 + 0.5 * u})`;
  b.lineWidth = Math.max(1, k * (1 + u));
  b.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    let a = seed + i * 0.9;
    let x = cx;
    let y = cy;
    b.beginPath();
    b.moveTo(x, y);
    const steps = 4;
    for (let j = 1; j <= steps; j++) {
      if (j / steps > Math.min(1, u * 1.4)) break;
      a += Math.sin(seed * 7 + i * 3 + j * 5) * 0.6;
      x += Math.cos(a) * (R / steps);
      y += Math.sin(a) * (R / steps);
      b.lineTo(x, y);
    }
    b.stroke();
  }
  const blink = u > 0.6 && Math.floor(u * 18) % 2 === 0;
  b.lineWidth = Math.max(1, Math.round(k * 1.5));
  b.strokeStyle = blink ? 'rgba(255,240,220,0.95)' : 'rgba(255,56,38,0.85)';
  b.beginPath();
  b.arc(cx, cy, R, 0, Math.PI * 2);
  b.stroke();
}

/** Un trou : un bord de pierres, un fond noir ; il s'ouvre d'un coup et se comble à la fin. */
export function drawHole(b: CanvasRenderingContext2D, cx: number, cy: number, R: number, t: number, life: number, seed: number, k: number): void {
  const open = Math.min(1, t / 0.15) * Math.min(1, (life - t) / 0.8);
  const r = R * open;
  if (r <= 1) return;
  b.fillStyle = '#4a3a2c';
  b.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = r * (1.02 + 0.06 * Math.sin(seed + i * 2.7));
    i ? b.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : b.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  b.fill();
  const g = b.createRadialGradient(cx, cy - r * 0.15, 0, cx, cy, r * 0.92);
  g.addColorStop(0, '#000000');
  g.addColorStop(0.7, '#0a0610');
  g.addColorStop(1, '#2a1e18');
  b.fillStyle = g;
  b.beginPath();
  b.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
  b.fill();
  // La paroi du haut, éclairée : on voit que c'est profond.
  b.strokeStyle = 'rgba(150, 120, 90, 0.7)';
  b.lineWidth = Math.max(1, k * 1.5);
  b.beginPath();
  b.arc(cx, cy, r * 0.9, Math.PI * 1.1, Math.PI * 1.9);
  b.stroke();
}

/** Le sol en feu : des flammes qui dansent sur une tache rougeoyante, qui baisse avant de s'éteindre. */
function drawFire(b: CanvasRenderingContext2D, cx: number, cy: number, R: number, t: number, life: number, seed: number, k: number): void {
  const a = Math.min(1, t / 0.2) * Math.min(1, (life - t) / 0.8);
  const g = b.createRadialGradient(cx, cy, 0, cx, cy, R);
  g.addColorStop(0, `rgba(255, 200, 80, ${0.55 * a})`);
  g.addColorStop(0.6, `rgba(255, 90, 30, ${0.4 * a})`);
  g.addColorStop(1, 'rgba(120, 20, 0, 0)');
  b.fillStyle = g;
  b.beginPath();
  b.arc(cx, cy, R, 0, Math.PI * 2);
  b.fill();
  for (let i = 0; i < 9; i++) {
    const ang = seed + i * 2.4;
    const d = R * 0.7 * ((i * 0.37) % 1);
    const fx = cx + Math.cos(ang) * d;
    const fy = cy + Math.sin(ang) * d * 0.7;
    const h = (4 + 3 * Math.sin(t * 9 + i * 1.7)) * k * a;
    b.fillStyle = i % 3 ? `rgba(255, 140, 40, ${0.85 * a})` : `rgba(255, 230, 120, ${0.9 * a})`;
    b.beginPath();
    b.moveTo(fx - 1.5 * k, fy);
    b.lineTo(fx, fy - h);
    b.lineTo(fx + 1.5 * k, fy);
    b.closePath();
    b.fill();
  }
}

/** Le déluge : l'eau monte sur toute l'arène, sauf les îlots (liseré vert, comme la grande attaque de l'as), puis se retire. */
function drawFlood(b: CanvasRenderingContext2D, f: Flood, X: (x: number) => number, Y: (y: number) => number, S: number, k: number): void {
  const rising = f.t < FLOOD_DELAY;
  const u = rising ? f.t / FLOOD_DELAY : 1 - (f.t - FLOOD_DELAY) / FLOOD_RECEDE;
  const cx = X(f.x);
  const cy = Y(f.y);
  b.save();
  b.beginPath();
  b.arc(cx, cy, f.r * S, 0, Math.PI * 2);
  for (const z of f.safe) {
    b.moveTo(X(z.x) + z.r * S, Y(z.y));
    b.arc(X(z.x), Y(z.y), z.r * S, 0, Math.PI * 2, true);
  }
  // (Un bleu franc : moins saturé, sur le sol brun de l'Automne, l'eau virait au gris.)
  b.fillStyle = `rgba(25, 105, 230, ${0.15 + 0.5 * u})`;
  b.fill();
  b.clip();
  // Des vaguelettes qui glissent sur l'eau.
  b.strokeStyle = `rgba(210, 240, 255, ${0.55 * u})`;
  b.lineWidth = Math.max(1, k * 1.5);
  for (let i = 0; i < 60; i++) {
    const a = i * 2.39;
    const d = ((i * 0.31) % 1) * f.r * S;
    const x = cx + Math.cos(a) * d + Math.sin(f.t * 2 + i) * 4 * k;
    const y = cy + Math.sin(a) * d;
    b.beginPath();
    b.moveTo(x - 5 * k, y);
    b.quadraticCurveTo(x, y - 2 * k, x + 5 * k, y);
    b.stroke();
  }
  b.restore();
  if (!rising) return;
  b.lineWidth = Math.max(1, Math.round(k * 1.5));
  b.strokeStyle = `rgba(120,255,140,${0.6 + 0.35 * Math.sin(u * 30)})`;
  for (const z of f.safe) {
    b.beginPath();
    b.arc(X(z.x), Y(z.y), z.r * S, 0, Math.PI * 2);
    b.stroke();
  }
  const blink = u > 0.75 && Math.floor(u * 20) % 2 === 0;
  b.strokeStyle = blink ? 'rgba(255,240,220,0.95)' : 'rgba(255,56,38,0.85)';
  b.beginPath();
  b.arc(cx, cy, f.r * S, 0, Math.PI * 2);
  b.stroke();
}

/** Les couleurs d'un typhon selon son élément : anneaux, débris. */
const TWISTER_LOOK: Record<string, { ring: [number, number, number]; bits: string[] }> = {
  flying: { ring: [220, 228, 238], bits: ['#8a7660', '#b8a890'] },
  fire: { ring: [255, 130, 50], bits: ['#ffd060', '#ff6a20'] },
  ice: { ring: [210, 240, 255], bits: ['#ffffff', '#a8e0ff'] },
  electric: { ring: [190, 190, 210], bits: ['#fff27a', '#ffffff'] },
  water: { ring: [110, 180, 255], bits: ['#e8f8ff', '#6fb8ff'] },
  dragon: { ring: [150, 235, 200], bits: ['#e8fff4', '#5ad8a0'] },
};

/** Une colonne qui tourne (comme les tourbillons de sable de run/hazards.ts, en plus grand) : arcs, et débris qui montent. */
export function drawTwister(b: CanvasRenderingContext2D, cx: number, cy: number, k: number, t: number, a: number, type: string): void {
  if (a <= 0) return;
  const look = TWISTER_LOOK[type] ?? TWISTER_LOOK.flying;
  const [r0, g0, b0] = look.ring;
  const H = 70 * a;
  const W = 24;
  b.fillStyle = `rgba(30, 30, 40, ${0.35 * a})`;
  b.beginPath();
  b.ellipse(Math.round(cx), Math.round(cy), 20 * k, 7 * k, 0, 0, Math.PI * 2);
  b.fill();
  // Le corps : un entonnoir voilé, plus large en haut, qui ondule.
  b.fillStyle = `rgba(${r0}, ${g0}, ${b0}, ${0.22 * a})`;
  b.beginPath();
  const sw = (h: number) => Math.sin(t * 2.2 + h * 3) * 6 * k;
  b.moveTo(cx - 5 * k + sw(0), cy - 2 * k);
  for (let i = 1; i <= 8; i++) {
    const h = i / 8;
    b.lineTo(cx - (5 + h * W) * k + sw(h), cy - (2 + h * H) * k);
  }
  for (let i = 8; i >= 0; i--) {
    const h = i / 8;
    b.lineTo(cx + (5 + h * W) * k + sw(h), cy - (2 + h * H) * k);
  }
  b.closePath();
  b.fill();
  b.lineWidth = Math.max(1, k * 2.5);
  for (let i = 0; i < 12; i++) {
    const h = i / 11;
    const rx = (5 + h * W) * k * (0.6 + 0.4 * a);
    const y = cy - (2 + h * H) * k;
    const a0 = t * (9 - h * 3) + i;
    b.strokeStyle = `rgba(${r0 - i * 5}, ${g0 - i * 5}, ${b0 - i * 3}, ${(0.95 - h * 0.3) * a})`;
    b.beginPath();
    b.ellipse(Math.round(cx + sw(h)), Math.round(y), rx, rx * 0.3, 0, a0, a0 + Math.PI * 1.4);
    b.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const u = (t * 0.9 + i * 0.137) % 1;
    const ang = t * 7 + i * 2.1;
    const r = (5 + u * W) * k;
    b.fillStyle = look.bits[i % look.bits.length];
    b.globalAlpha = a * (1 - u * 0.5);
    const w = Math.max(1, k * (i % 4 === 0 ? 3 : 1.6));
    b.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy - u * H * k), w, w);
  }
  b.globalAlpha = 1;
  // L'orage du typhon d'Électhor : un arc qui claque de temps en temps.
  if (type === 'electric' && Math.sin(t * 13) > 0.85) {
    b.strokeStyle = 'rgba(255, 242, 122, 0.95)';
    b.lineWidth = Math.max(1, k * 1.5);
    b.beginPath();
    b.moveTo(cx - 6 * k, cy - H * 0.8 * k);
    b.lineTo(cx + 3 * k, cy - H * 0.55 * k);
    b.lineTo(cx - 2 * k, cy - H * 0.4 * k);
    b.lineTo(cx + 7 * k, cy - H * 0.15 * k);
    b.stroke();
  }
}

/** Où en est un pic de son cycle (SPIKE_DOWN, SPIKE_WARN, SPIKE_UP). */
function spikePhase(t: number): 'down' | 'warn' | 'up' {
  const u = ((t % SPIKE_CYCLE) + SPIKE_CYCLE) % SPIKE_CYCLE;
  return u < SPIKE_DOWN ? 'down' : u < SPIKE_DOWN + SPIKE_WARN ? 'warn' : 'up';
}

/** Hauteur des pointes, 0..1 : elles dépassent un peu au préavis, jaillissent, puis rentrent. */
function spikeRise(t: number): number {
  const u = ((t % SPIKE_CYCLE) + SPIKE_CYCLE) % SPIKE_CYCLE;
  if (u < SPIKE_DOWN) return 0;
  if (u < SPIKE_DOWN + SPIKE_WARN) return 0.22 + 0.04 * Math.sin(u * 40);
  const v = u - SPIKE_DOWN - SPIKE_WARN;
  return Math.min(1, v / 0.07) * Math.min(1, (SPIKE_UP - v) / 0.15);
}

/**
 * Les trois stalagmites d'un piège (en part de SPIKE_R, au pied de chacune) : une derrière, deux
 * devant. Elles se chevauchent un peu : un massif d'environ deux cases de large.
 */
const STALAG_AT: readonly [number, number][] = [
  [0, -0.3],
  [-0.5, 0.25],
  [0.5, 0.25],
];
/** La stalagmite dans l'atlas (pointe et corps, 16 × 32) : sa première rangée peinte, et sa hauteur. */
const STALAG_TOP = 11;
const STALAG_H = 21;

/**
 * Ce qui dépasse du sol, 0..1 : rentrées, les pointes affleurent (on voit où est le piège) ; au
 * préavis, elles sortent à moitié en tremblant ; puis elles jaillissent, et rentrent. Un piège qu'on
 * vient de planter sort de terre en 0,3 s.
 */
function spikeShow(sp: Spike): number {
  const u = ((sp.t % SPIKE_CYCLE) + SPIKE_CYCLE) % SPIKE_CYCLE;
  const grow = Math.min(1, sp.born / 0.3);
  let v = SPIKE_REST;
  if (u >= SPIKE_DOWN + SPIKE_WARN) v = SPIKE_REST + (1 - SPIKE_REST) * spikeRise(sp.t);
  else if (u >= SPIKE_DOWN) v = SPIKE_REST + 0.2 * Math.min(1, (u - SPIKE_DOWN) / 0.15);
  return v * grow;
}
/** Ce qui dépasse d'une stalagmite rentrée : assez pour qu'on voie le piège, même sur la glace. */
const SPIKE_REST = 0.38;

/** Une case de l'atlas posée au sol (pied en (gx, gy), pixels du tampon), d'opacité `a` : les éboulis. */
function drawStone(b: CanvasRenderingContext2D, gx: number, gy: number, k: number, tile: readonly [number, number], a: number): void {
  if (!atlas || a <= 0) return;
  b.globalAlpha = a;
  b.drawImage(atlas, tile[0] * TILE, tile[1] * TILE, TILE, TILE, Math.round(gx - (TILE / 2) * k), Math.round(gy - (TILE - 2) * k), TILE * k, TILE * k);
  b.globalAlpha = 1;
}

/**
 * Une stalagmite qui sort du sol (pied en (gx, gy)) : on n'en voit que le haut, sur `show` de sa
 * hauteur. `flash` 0..1 : le coup qu'elle vient de prendre l'éclaire ; `jitter` (px) : elle tremble.
 */
function drawStalagmite(b: CanvasRenderingContext2D, gx: number, gy: number, k: number, stone: StoneKind, show: number, flash: number, jitter: number): void {
  if (!atlas || show <= 0) return;
  // Le trou d'où elle sort : une ombre au pied, plus large quand elle est rentrée.
  b.fillStyle = 'rgba(12, 14, 24, 0.38)';
  b.beginPath();
  b.ellipse(gx, gy - k, (5 + 2 * (1 - show)) * k, 2.2 * k, 0, 0, Math.PI * 2);
  b.fill();
  const [c, r] = STALAGMITES[stone].tip;
  const h = Math.max(1, Math.round(STALAG_H * show));
  const dx = Math.round(gx - (TILE / 2) * k + jitter);
  const dy = Math.round(gy - h * k);
  b.drawImage(atlas, c * TILE, r * TILE + STALAG_TOP, TILE, h, dx, dy, TILE * k, h * k);
  if (flash <= 0) return;
  b.save();
  b.globalCompositeOperation = 'lighter';
  b.globalAlpha = Math.min(1, flash) * 0.8;
  b.drawImage(atlas, c * TILE, r * TILE + STALAG_TOP, TILE, h, dx, dy, TILE * k, h * k);
  b.restore();
}

/**
 * Un piège à pics, trié avec les Pokémon : ses trois stalagmites (Caves.png d'Essentials, à la roche
 * de l'étage). Fêlé (il a pris un coup), celle de devant à droite est déjà tombée en éboulis.
 */
function drawSpikes(b: CanvasRenderingContext2D, cx: number, cy: number, R: number, k: number, sp: Spike): void {
  const show = spikeShow(sp);
  const warn = spikePhase(sp.t) === 'warn';
  const flash = sp.hit > 0 ? sp.hit / 0.15 : 0;
  STALAG_AT.forEach(([ox, oy], i) => {
    const gx = cx + ox * R;
    const gy = cy + oy * R;
    if (i === 2 && sp.hp < SPIKE_HP) {
      drawStone(b, gx, gy, k, STALAGMITES[sp.stone].rubble, 1);
      return;
    }
    drawStalagmite(b, gx, gy, k, sp.stone, show, flash, warn ? Math.sin(sp.t * 60 + i * 2.1) * 0.8 * k : 0);
  });
}
