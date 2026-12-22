import { dirFromVector, type Actor } from '../entities/actor';
import type { WorldMap } from '../world/generate';
import type { AreaShape, Combat } from './combat';
import { typeMultiplier } from './damage';
import type { Move } from './moves';
import { NavAgent } from './nav';
import type { BuffStat } from './pokemon';
import { SIGNATURES } from './signatures';
import { sfx } from '../audio/audio';

// IA d'un sauvage, reprise d'EnemyAI.gd. Distances en cases (= unités Godot).
//
// Un sauvage dort tant qu'on ne l'a pas approché à 9 cases ou frappé, puis
// suit son archétype : il fonce, garde ses distances pour tirer, charge, harcèle
// ou soutient ses voisins. Chaque attaque est annoncée : le Pokémon s'écrase
// et blanchit, un anneau rouge grandit sous lui, puis le coup part — et rate
// si la cible s'est éloignée au-delà de 1,35 × la portée entre-temps.
//
// Écarts voulus avec le jeu (bugs de la version Godot, cf. PORTAGE.md D7) :
// - le finisher qui interrompt une anticipation remet tout à zéro (le jeu
//   laissait la ruée du chargeur armée et le sprite écrasé) ;
// - un recul interrompt la ruée au lieu de la mettre en pause ;
// - un sauvage pas encore provoqué flâne (le prototype en avait besoin pour
//   la DA) au lieu de rester planté ; dans l'herbe haute il reste immobile,
//   pour que l'embuscade tienne.

export type Behavior = 'chaser' | 'kiter' | 'charger' | 'skirmisher' | 'support';

/** EnemyAI.gd:8-10 et constantes d'archétypes. */
const SPEED = 3.4;
const ATTACK_RANGE = 2.8;
const RANGED_RANGE = 6.5;
const ATTACK_COOLDOWN = 1.8;
/**
 * Un sauvage plus vif (retour du 8 décembre 2026, « rendre le gameplay plus nerveux » : on les
 * distançait sans effort, 3,4 cases/s contre 9,4, et ils ne frappaient que toutes les 1,8 s).
 * Il marche à WILD_SPEED et frappe toutes les WILD_COOLDOWN secondes ; son anticipation (WINDUP)
 * ne change pas : on le voit toujours venir. Les Pokémon de champion et les as gardent leur pas et
 * leurs recharges, réglés au banc d'équilibrage.
 */
const WILD_SPEED = 4.3;
const WILD_COOLDOWN = 1.6;
/** Le coup part si la cible est encore à moins de portée × 1,35 à la fin de l'anticipation. */
const RANGE_SLACK = 1.35;
const WINDUP = 0.32;
const AGGRO_RANGE = 9;
const KITE_MIN = 5;
const CHARGE_RANGE = 11;
const CHARGE_WINDUP = 2.2;
const CHARGE_SPEED = 15;
const CHARGE_TIME = 0.35;
const SKIRMISH_RETREAT = 0.9;
const SKIRMISH_RETREAT_DIST = 4.5;
const SUPPORT_RADIUS = 9;
const SUPPORT_KEEPAWAY = 6;
const CHANT_EVERY = 5;
const BUFF_MULT = 1.25;
const BUFF_TIME = 7;
/**
 * Champions et as : ils attaquent plus souvent (recharge ×0,75) et lancent
 * des attaques de zone (Combat.enemyArea). Écart voulu avec le jeu : à quatre
 * Pokémon, un boss qui ne faisait que viser une cible toutes les 1,8 s
 * tombait sans jamais inquiéter l'équipe (retour de test).
 */
/** Recharge d'un Pokémon de champion (×0,75 dans le jeu ; plus vif, retour de test : « plus d'attaques, plus souvent »), de son as. */
const BOSS_COOLDOWN_MULT = 0.7;
const ACE_COOLDOWN_MULT = 0.55;
/** Première zone peu après l'entrée en scène, puis une toutes les AREA_COOLDOWN s. */
const AREA_FIRST = 3.5;
const AREA_COOLDOWN = { wild: 7, champion: 4.8, boss: 3.2 };
/** L'as enragé (dernière barre) : zones deux fois plus fréquentes, coups un quart plus rapprochés. */
const ENRAGED_AREA = 0.5;
const ENRAGED_COOLDOWN = 0.75;
/** Temps entre la pose de la zone et l'impact : plus long qu'un tir (0,45 s), la zone étant bien plus grande. */
const AREA_DELAY = { wild: 0.9, champion: 0.85, boss: 0.75 };
/**
 * De vrais combats contre les sauvages (22 décembre 2026 : « ils ont pas le temps de faire l'attaque »,
 * « que les Pokémon adverses puissent faire des esquives »). Passé la première salle (Actor.fierce), un
 * sauvage lance aussi une zone de temps en temps, un peu moins forte que celle d'un champion, et varie
 * ses attaques. Deux zones de sauvages à la fois au plus : au-delà, on ne lit plus rien.
 */
const WILD_AREA_POWER = 0.8;
const WILD_AREAS = 2;
/**
 * L'esquive d'un ennemi (react) : un pas de côté quand un coup part vers lui. Jamais pendant qu'il
 * prépare une attaque (c'est là qu'il faut frapper), jamais deux de suite, et il riposte aussitôt après.
 */
const DODGE_EVERY = { wild: 3.5, champion: 4.5, boss: 5.5 };
const DODGE_MISSED = 0.7;
const RIPOSTE_AFTER = 0.2;
/** L'as au centre : première prise de centre, durée, et attente entre deux (moins s'il enrage). */
const STANCE_FIRST = 8;
const STANCE_TIME = 4.5;
const STANCE_EVERY = 11;
const STANCE_EVERY_ENRAGED = 7;
/** Bond de l'as : préavis (s) et rayon de l'onde à l'atterrissage. */
const LEAP_TIME = 1.1;
const LEAP_RADIUS = 2.2;
/** Grande attaque de l'as enragé (sa plus forte, sur toute l'arène) : première, intervalle, préavis (s), rayon, zones sûres (nombre, rayon), puissance. */
const ULT_FIRST = 2.5;
const ULT_EVERY = 15;
const ULT_DELAY = 2.2;
const ULT_RADIUS = 11;
const ULT_SAFE = 3;
const ULT_SAFE_R = 1.6;
const ULT_POWER = 1.6;
/**
 * Les figures de l'as au centre selon le type de l'attaque qu'il lance (0 ondes de choc, 1 croix
 * de rayons, 2 cônes, 3 anneaux qui s'éloignent, 4 pluie de frappes).
 */
const STANCE_STYLE: Record<string, number> = {
  fire: 3, dragon: 3, psychic: 3, fairy: 3,
  water: 1, ice: 1, steel: 1, normal: 1,
  electric: 4, flying: 4, ghost: 4, dark: 4,
  ground: 0, rock: 0, fighting: 0,
  grass: 2, bug: 2, poison: 2,
};
/** Puissance d'une zone (× celle de la capacité), et de chaque disque de la pluie. */
const AREA_POWER = 1.25;
const RAIN_POWER = 0.6;
/** Disque autour du lanceur : il faut quelqu'un à moins de SHOCK_TRIGGER pour qu'il le lance. */
const SHOCK_RADIUS = 2.6;
const SHOCK_TRIGGER = 3.2;
const BEAM_LEN = 9;
const BEAM_HALF_WIDTH = 0.6;
const CONE_RADIUS = 5;
const CONE_HALF = (35 * Math.PI) / 180;
const RAIN_RADIUS = 1.1;
/**
 * Forme de zone selon le type de la capacité : le sol et la roche font
 * trembler autour du lanceur, le feu, le poison, les ténèbres… soufflent
 * devant lui ; le reste (électrik, glace, psy, eau, dragon…) part en rayon.
 */
const AREA_OF: Record<string, AreaShape['kind']> = {
  ground: 'circle', rock: 'circle', fighting: 'circle', steel: 'circle',
  fire: 'cone', poison: 'cone', dark: 'cone', flying: 'cone', grass: 'cone', bug: 'cone', ghost: 'cone',
};

/** Herbe : un Pokémon y est invisible à plus de 3,6 cases de l'autre camp. */
export const GRASS_REVEAL_DIST = 3.6;
/** Le joueur reste repérable 2,5 s après avoir attaqué, même dans l'herbe. */
export const GRASS_REVEAL_TIME = 2.5;

/** EnemyAI.setup : une attaque spéciale fait un tireur ; sinon l'espèce décide. */
function pickBehavior(id: number, ranged: Move | null): Behavior {
  if (ranged) return 'kiter';
  // Le jeu prend abs(hash(id)) % 6 ; on prend l'identifiant lui-même, tout aussi fixe par espèce.
  return (['charger', 'skirmisher', 'support', 'chaser', 'chaser', 'chaser'] as const)[id % 6];
}

/** Sur une case d'herbe haute ? */
export function onTallGrass(world: WorldMap, a: Actor): boolean {
  if (!world.biome.tallGrass) return false;
  const cx = Math.floor(a.x);
  const cy = Math.floor(a.y - 0.05);
  // (Les vraies hautes herbes, `hide` : les petites herbes ne cachent plus personne.)
  return cx >= 0 && cy >= 0 && cx < world.w && cy < world.h && world.hide[cy * world.w + cx] === 1;
}

export class EnemyBrain {
  readonly behavior: Behavior;
  /** Attaque spéciale du tireur (sinon il frappe au contact avec sa première capacité). */
  readonly ranged: Move | null;
  aggro = false;
  private wakeDelay = Math.random() * 1.2;
  private attackT = 0;
  /** Prochaine attaque de zone (champions et as). */
  private areaT = AREA_FIRST;
  /** L'anticipation en cours est la pose d'une zone (déjà au sol) : rien à lancer à la fin. */
  private areaCasting = false;
  /** La prochaine zone sera la signature du champion (la première l'est : on la reconnaît d'entrée). */
  private signatureNext = true;
  /**
   * L'as au centre (retour de test du 17 novembre 2026 : « qu'il se mette au milieu… il attaque
   * autour de lui, ou devant ; plusieurs styles de combat ») : `stanceNext` secondes avant sa
   * prochaine prise de centre ; `stance` tant qu'il y est (temps restant, prochaine figure, rang).
   */
  private stanceNext = STANCE_FIRST;
  private stance: { t: number; castT: number; k: number } | null = null;
  /** Prises de centre et bonds alternent : combien il en a fait. */
  private moves = 0;
  /** L'ultime de l'as enragé : secondes avant le prochain. */
  private ultT = ULT_FIRST;
  /** Suites d'une signature (salves de Prémonition, Roulades…), en s restantes. */
  private pending: { t: number; fn: () => void }[] = [];
  /** Anticipation en cours (s restantes), et cible verrouillée pendant ce temps. */
  private windup = 0;
  private windupTarget: Actor | null = null;
  private chargePending = false;
  private chargeT = 0;
  private chargeDx = 0;
  private chargeDy = 0;
  private retreatT = 0;
  private chantCd = 0;
  /** Avant de pouvoir esquiver (encore). */
  private dodgeCd = 0;
  /** A déjà attaqué : il ne se cache plus dans l'herbe. */
  private revealed = false;
  private readonly nav = new NavAgent();
  /** Vitesse de fuite demandée au pas en cours, et celle du pas précédent (détection d'acculement). */
  private fleeing = 0;
  private fled = 0;

  constructor(readonly actor: Actor) {
    const moves = actor.pokemon?.moves ?? [];
    this.ranged = moves.find((m) => m.damageClass === 'special' && m.power > 0) ?? null;
    // Champions et as : poursuivants, sauf tireurs (testé avant, comme EnemyAI.setup). Provoqués d'emblée.
    this.behavior = actor.role !== 'wild' && !this.ranged ? 'chaser' : pickBehavior(actor.speciesId, this.ranged);
    if (actor.role !== 'wild') {
      this.aggro = true;
      this.revealed = true;
    } else this.areaT = 1.5 + Math.random() * 4;
  }

  /**
   * Un coup de `from` part vers lui : il saute de côté, `chance` fois sur une, s'il a les mains libres.
   * Vrai s'il esquive.
   */
  react(from: Actor, chance: number, world: WorldMap): boolean {
    const a = this.actor;
    if (this.dodgeCd > 0 || a.hopT > 0 || a.kbT > 0 || a.intro || a.hidden || a.trapped || a.sharesHp) return false;
    if (this.windup > 0 || this.chargeT > 0 || this.stance || !a.pokemon?.canAct) return false;
    if (Math.random() >= chance) {
      this.dodgeCd = DODGE_MISSED;
      return false;
    }
    const d = Math.hypot(a.x - from.x, a.y - from.y) || 1;
    const nx = (a.x - from.x) / d;
    const ny = (a.y - from.y) / d;
    const side = Math.random() < 0.5 ? 1 : -1;
    // De côté, un peu en arrière ; l'autre côté si la place est prise.
    const k = 1 / Math.hypot(1, 0.35);
    if (![side, -side].some((s) => a.hop(world, (-ny * s + nx * 0.35) * k, (nx * s + ny * 0.35) * k))) return false;
    this.dodgeCd = DODGE_EVERY[a.role];
    this.attackT = Math.min(this.attackT, RIPOSTE_AFTER);
    return true;
  }

  /** Repoussé par un coup final : il revient à la charge sans attendre toute sa recharge. */
  rally(): void {
    this.attackT = Math.min(this.attackT, 0.45);
  }

  /** Anticipation plus longue pour un champion (×1,25) et son as (×1,6). */
  private get windupMult(): number {
    return this.actor.role === 'boss' ? 1.6 : this.actor.role === 'champion' ? 1.25 : 1;
  }

  /** Pas de marche (cases/s) : WILD_SPEED pour un sauvage, SPEED pour un Pokémon de champion. */
  private get pace(): number {
    return this.actor.role === 'wild' ? WILD_SPEED : SPEED;
  }

  /** Recharge entre deux attaques, raccourcie pour un champion et son as. */
  private get cooldown(): number {
    const rage = this.actor.enraged ? ENRAGED_COOLDOWN : 1;
    // (`cooldownMult` : la règle RAPIDE d'un gardien de la tour, Actor.cooldownMult.)
    return (this.actor.role === 'wild' ? WILD_COOLDOWN : ATTACK_COOLDOWN * (this.actor.role === 'boss' ? ACE_COOLDOWN_MULT : BOSS_COOLDOWN_MULT) * rage) * this.actor.cooldownMult;
  }

  /** Portée au contact, raccourcie au dojo (Actor.reachCap). */
  private get melee(): number {
    return Math.min(this.actor.reachCap, ATTACK_RANGE);
  }
  get attackRange(): number {
    return Math.min(this.actor.reachCap, this.ranged ? RANGED_RANGE : ATTACK_RANGE);
  }

  /** Durée totale de l'anticipation en cours (pour le rendu). */
  windupLeft(): number {
    return this.windup;
  }

  /** Repos : plus de provocation (le joueur s'est relevé au départ). */
  calm(): void {
    this.aggro = false;
    this.wakeDelay = Math.random() * 1.2;
    this.cancelWindup();
    this.pending = [];
    this.chargeT = 0;
    this.attackT = 0;
    this.retreatT = 0;
    this.chantCd = 0;
    // Pas de zone ni de signature dès le réveil : le délai d'ouverture repart.
    this.areaT = AREA_FIRST;
    this.signatureNext = true;
    this.nav.reset();
  }

  /** Finisher ou mort : l'anticipation s'arrête net, ruée comprise. */
  cancelWindup(): void {
    this.windup = 0;
    this.windupTarget = null;
    this.chargePending = false;
    this.areaCasting = false;
    this.actor.windup = { t: 0, dur: 0, ring: 1.4 };
  }

  /** Recul : une ruée en cours s'arrête. */
  interrupt(): void {
    this.chargeT = 0;
  }

  provoke(): void {
    this.aggro = true;
  }

  /** `team` : les membres de l'équipe sur le terrain, le Pokémon joué en premier. */
  update(dt: number, team: readonly Actor[], enemies: readonly Actor[], world: WorldMap, combat: Combat): void {
    const a = this.actor;
    const mon = a.pokemon;
    if (!mon || a.deathT >= 0) return;
    mon.tickBuffs(dt);
    this.attackT -= dt;
    this.areaT -= dt;
    this.dodgeCd -= dt;
    // Les suites d'une signature partent même endormi ou repoussé : la figure est lancée.
    if (this.pending.length) {
      for (const p of this.pending) p.t -= dt;
      const due = this.pending.filter((p) => p.t <= 0);
      this.pending = this.pending.filter((p) => p.t > 0);
      for (const p of due) p.fn();
    }
    this.chantCd -= dt;
    this.retreatT -= dt;
    this.fled = this.fleeing * dt;
    this.fleeing = 0;
    this.stop();
    // Entrée en puissance (Combat.bossIntro) : il ne fait rien d'autre.
    if (a.intro) return;

    // Caché dans l'herbe tant qu'il n'a pas attaqué et que personne n'est tout près.
    const dPlayer = Math.min(...team.map((m) => Math.hypot(m.x - a.x, m.y - a.y)));
    a.hidden = !this.revealed && onTallGrass(world, a) && dPlayer >= GRASS_REVEAL_DIST;

    // Endormi ou gelé : tout s'arrête, anticipation comprise (elle reprendra).
    if (!mon.canAct || a.kbT > 0 || a.hopT > 0) return;

    if (this.windup > 0) {
      this.windup -= dt;
      a.windup.t += dt;
      if (this.windup <= 0) this.finishWindup(combat);
      return;
    }

    if (this.chargeT > 0) {
      this.chargeT -= dt;
      a.steerVx = this.chargeDx * CHARGE_SPEED * mon.speedMult;
      a.steerVy = this.chargeDy * CHARGE_SPEED * mon.speedMult;
      const t = this.findTarget(team, combat, world);
      // Arrivé au contact : la ruée s'arrête et le coup part sans nouvelle anticipation.
      if (t && Math.hypot(t.x - a.x, t.y - a.y) <= this.melee * 0.9) {
        this.chargeT = 0;
        this.stop();
        this.doAttack(t, combat);
      }
      return;
    }

    const target = this.findTarget(team, combat, world);
    if (!this.aggro) {
      this.wakeDelay -= dt;
      if (this.wakeDelay <= 0 && target && Math.hypot(target.x - a.x, target.y - a.y) <= AGGRO_RANGE) {
        this.aggro = true;
        // Écart voulu : le « ! » des dresseurs qui vous repèrent (limité à un toutes les 0,5 s).
        sfx('alert');
      }
      else {
        a.wander = !onTallGrass(world, a);
        return;
      }
    }
    a.wander = false;
    // L'as prend le centre de temps en temps, même sans cible : il ne reste jamais planté.
    if (a.role === 'boss') {
      // Sa plus forte attaque, à la dernière barre : toute l'arène, sauf quelques zones sûres.
      if (a.enraged) {
        this.ultT -= dt;
        if (this.ultT <= 0 && !this.stance) return this.ultimate(world, combat);
      }
      if (!this.stance) {
        this.stanceNext -= dt;
        // Une fois sur deux, il bondit sur le membre le plus éloigné au lieu de prendre le centre.
        if (this.stanceNext <= 0 && this.moves++ % 2 === 1 && this.leap(team, world, combat)) return;
        if (this.stanceNext <= 0) this.stance = { t: STANCE_TIME, castT: 0.9, k: 0 };
      }
      if (this.stance) return this.centerStance(dt, team, world, combat);
    }
    if (!target) return;

    if ((a.role !== 'wild' || (a.fierce && combat.wildAreas() < WILD_AREAS)) && this.areaT <= 0 && this.tryArea(target, team, combat)) return;
    const d = Math.hypot(target.x - a.x, target.y - a.y);
    switch (this.supportFallback(enemies)) {
      case 'chaser':
        if (d > this.attackRange) this.approach(target, 1, dt, world);
        else this.holdAndAttack(target);
        break;
      case 'kiter':
        // Acculé (sa fuite ne l'éloigne plus) : il tient sa position et tire. Le jeu
        // le laissait fuir contre le mur sans jamais riposter.
        // Un Pokémon de champion ne recule pas (retour de test du 17 novembre 2026 : « il recule,
        // et après il attaque ») : il tient sa position et tire.
        if (d < KITE_MIN && a.reachCap === Infinity && !this.cornered() && this.actor.role === 'wild') this.flee(target, 0.95);
        else if (d < KITE_MIN) this.holdAndAttack(target);
        else if (d > this.attackRange) this.approach(target, 1, dt, world);
        else this.holdAndAttack(target);
        break;
      case 'charger':
        if (d <= this.melee) this.holdAndAttack(target);
        else if (d < CHARGE_RANGE && this.attackT <= 0) {
          this.chargePending = true;
          this.startWindup(target, CHARGE_WINDUP);
        } else this.approach(target, 0.85, dt, world);
        break;
      case 'skirmisher':
        if (this.retreatT > 0) {
          if (d < SKIRMISH_RETREAT_DIST) this.flee(target, 1.1);
        } else if (d > this.melee) this.approach(target, 1.15, dt, world);
        else this.holdAndAttack(target);
        break;
      case 'support':
        this.support(target, enemies, combat);
        break;
    }
  }

  /**
   * Un soutien sans allié qui se bat à portée se bat comme un poursuivant.
   * Écart voulu avec le jeu : un autre soutien ne compte pas — deux soutiens
   * restés seuls se renforçaient l'un l'autre à l'écart, sans jamais venir, et
   * la salle ne se libérait plus.
   */
  private supportFallback(enemies: readonly Actor[]): Behavior {
    if (this.behavior !== 'support') return this.behavior;
    return this.allies(enemies).some((e) => e.brain?.behavior !== 'support') ? 'support' : 'chaser';
  }

  private allies(enemies: readonly Actor[]): Actor[] {
    const a = this.actor;
    return enemies.filter((e) => e !== a && e.pokemon && e.deathT < 0 && Math.hypot(e.x - a.x, e.y - a.y) <= SUPPORT_RADIUS);
  }

  /**
   * EnemyAI._find_target : le membre de l'équipe qui craint le plus son
   * attaque, à distance égale (efficacité × 44 − distance) ; les immunisés ne
   * sont visés qu'à défaut, au plus près. Jamais un K.O., ni le Pokémon joué
   * caché dans l'herbe (loin, et sans avoir attaqué depuis 2,5 s).
   */
  private findTarget(team: readonly Actor[], combat: Combat, world: WorldMap): Actor | null {
    const a = this.actor;
    const mon = a.pokemon!;
    const type = (this.ranged ?? mon.moves[0])?.type ?? mon.types[0];
    let best: Actor | null = null;
    let bestScore = -Infinity;
    let nearest: Actor | null = null;
    let nearestD = Infinity;
    team.forEach((m, i) => {
      if (!m.pokemon || m.pokemon.fainted || m.deathT >= 0 || m.trapped) return;
      const d = Math.hypot(m.x - a.x, m.y - a.y);
      if (i === 0 && d >= GRASS_REVEAL_DIST && onTallGrass(world, m) && combat.sinceAttack >= GRASS_REVEAL_TIME) return;
      if (d < nearestD) {
        nearest = m;
        nearestD = d;
      }
      const mult = typeMultiplier(type, m.pokemon.types);
      if (mult <= 0) return;
      const score = mult * 44 - d;
      if (score > bestScore) {
        best = m;
        bestScore = score;
      }
    });
    return best ?? nearest;
  }

  private stop(): void {
    this.actor.steerVx = 0;
    this.actor.steerVy = 0;
  }

  private approach(target: Actor, mult: number, dt: number, world: WorldMap): void {
    const a = this.actor;
    const dir = this.nav.direction(dt, world, a.x, a.y, target.x, target.y, a.canSwim);
    const v = this.pace * mult * a.pokemon!.speedMult;
    a.steerVx = dir.x * v;
    a.steerVy = dir.y * v;
  }

  /** A fui au pas précédent sans presque bouger : un obstacle l'en empêche. */
  private cornered(): boolean {
    const a = this.actor;
    if (!this.fled) return false;
    return Math.hypot(a.x - a.prevX, a.y - a.prevY) < this.fled * 0.2;
  }

  /** Fuite en ligne droite (pas d'A*, comme le jeu) ; l'eau l'arrête s'il ne nage pas. */
  private flee(target: Actor, mult: number): void {
    const a = this.actor;
    const len = Math.hypot(a.x - target.x, a.y - target.y) || 1;
    const v = this.pace * mult * a.pokemon!.speedMult;
    this.fleeing = v;
    a.steerVx = ((a.x - target.x) / len) * v;
    a.steerVy = ((a.y - target.y) / len) * v;
  }

  private holdAndAttack(target: Actor): void {
    if (this.attackT <= 0) this.startWindup(target, 1);
  }

  private startWindup(target: Actor, mult: number): void {
    // Il sort de l'herbe dès qu'il prépare son coup : une anticipation invisible ne s'esquive pas.
    this.revealed = true;
    this.actor.hidden = false;
    this.windup = WINDUP * mult * this.windupMult;
    this.windupTarget = target;
    this.actor.windup = { t: 0, dur: this.windup, ring: this.actor.role === 'boss' ? 2.2 : 1.4 };
    this.face(target.x, target.y);
  }

  private finishWindup(combat: Combat): void {
    const a = this.actor;
    const t = this.windupTarget;
    a.windup = { t: 0, dur: 0, ring: 1.4 };
    this.windupTarget = null;
    if (this.areaCasting) {
      // La zone frappe d'elle-même : le lanceur se détend, l'animation part avec elle.
      this.areaCasting = false;
      a.playAction(['Shoot', 'Attack'], 0.4);
      a.flash = { color: '#ffffff', t: 0.1, dur: 0.1, alpha: 0.55 };
      return;
    }
    if (this.chargePending) {
      // Ruée vers la position de la cible à cet instant, sans test de portée.
      this.chargePending = false;
      const tx = t ? t.x : a.x;
      const ty = t ? t.y : a.y + 1;
      const len = Math.hypot(tx - a.x, ty - a.y) || 1;
      this.chargeDx = (tx - a.x) / len;
      this.chargeDy = (ty - a.y) / len;
      this.chargeT = CHARGE_TIME;
      this.attackT = this.cooldown;
      return;
    }
    const alive = t && t.pokemon && !t.pokemon.fainted && t.deathT < 0 && !t.trapped;
    if (!t || !alive || Math.hypot(t.x - a.x, t.y - a.y) > this.attackRange * RANGE_SLACK) {
      // Raté : la cible est sortie de portée. Recharge raccourcie, fente dans le vide.
      this.attackT = this.cooldown * 0.6;
      if (t) this.lunge(t.x, t.y);
      // Sorti d'un dash, au dernier moment : esquive parfaite (Combat.escaped).
      if (t && alive && Math.hypot(t.dashFromX - a.x, t.dashFromY - a.y) <= this.attackRange * RANGE_SLACK) combat.escaped(t);
      return;
    }
    this.doAttack(t, combat);
  }

  /**
   * Attaque de zone d'un champion ou de son as, selon le type de sa capacité
   * (AREA_OF) ; l'as sur ses deux dernières barres fait aussi pleuvoir des
   * disques sous chaque membre. Rend faux si la forme n'atteindrait personne
   * (on réessaiera au pas suivant).
   */
  private tryArea(target: Actor, team: readonly Actor[], combat: Combat): boolean {
    const a = this.actor;
    const mon = a.pokemon!;
    const role = a.role;
    const offense = this.offense();
    const move = offense[Math.floor(Math.random() * offense.length)] ?? this.ranged ?? null;
    const type = move?.type ?? mon.types[0];
    const power = Math.max(40, move?.power ?? 40) * (role === 'wild' ? WILD_AREA_POWER : 1);
    const delay = AREA_DELAY[role];
    const alive = team.filter((m) => m.pokemon && !m.pokemon.fainted && m.deathT < 0);
    const sig = a.signature ? SIGNATURES[a.signature] : undefined;
    if (sig && this.signatureNext) {
      const dur = sig.cast({
        caster: a,
        target,
        alive,
        delay,
        area: (shape, x, y, pow, t) => combat.enemyArea(a, shape, x, y, move, power * pow, t),
        later: (t, fn) => this.pending.push({ t, fn }),
        quake: (t) => this.pending.push({ t, fn: () => sfx('quake') }),
      });
      if (dur !== null) {
        this.castArea(target, dur);
        this.signatureNext = false;
        combat.callout(a, sig.name);
        sfx('ability');
        return true;
      }
      // Hors de portée de sa figure : la zone de son type à la place, la signature attendra.
    }
    if (role === 'boss' && a.barsLeft <= 2 && Math.random() < 0.5) {
      // Pluie : un disque sur chaque membre, deux autour, en cascade.
      let n = 0;
      for (const m of alive) {
        for (let j = 0; j < 3; j++) {
          const ang = Math.random() * Math.PI * 2;
          const off = j === 0 ? 0 : 0.8 + Math.random() * 1.2;
          combat.enemyArea(a, { kind: 'circle', r: RAIN_RADIUS }, m.x + Math.cos(ang) * off, m.y + Math.sin(ang) * off, move, power * RAIN_POWER, delay + n++ * 0.12);
        }
      }
      this.castArea(target, delay);
      return true;
    }
    const d = Math.hypot(target.x - a.x, target.y - a.y);
    const dx = (target.x - a.x) / (d || 1);
    const dy = (target.y - a.y) / (d || 1);
    switch (AREA_OF[type] ?? 'line') {
      case 'circle':
        if (!alive.some((m) => Math.hypot(m.x - a.x, m.y - a.y) <= SHOCK_TRIGGER)) return false;
        combat.enemyArea(a, { kind: 'circle', r: SHOCK_RADIUS }, a.x, a.y, move, power * AREA_POWER, delay);
        break;
      case 'cone':
        if (d > CONE_RADIUS + 0.5) return false;
        combat.enemyArea(a, { kind: 'cone', r: CONE_RADIUS, half: CONE_HALF, dx, dy }, a.x, a.y, move, power * AREA_POWER, delay);
        break;
      case 'line':
        if (d > BEAM_LEN) return false;
        combat.enemyArea(a, { kind: 'line', len: BEAM_LEN, halfW: BEAM_HALF_WIDTH, dx, dy }, a.x, a.y, move, power * AREA_POWER, delay);
        break;
    }
    this.castArea(target, delay);
    return true;
  }

  /**
   * Les attaques offensives de l'as (retour de test du 17 novembre 2026 : « que chaque Pokémon ait
   * vraiment ses attaques à lui ») : ses figures, son bond et sa grande attaque les reprennent, nom
   * et type compris ; à défaut (que des capacités de statut), une attaque de son premier type.
   */
  private offense(): Move[] {
    const mon = this.actor.pokemon!;
    const list = mon.moves.filter((m) => m.power > 0);
    return list.length ? list : this.ranged ? [this.ranged] : [];
  }

  /**
   * L'attaque d'un Pokémon de champion pour ce coup-ci (retour de test du 17 novembre 2026 : « un
   * plus grand choix d'attaques, pour varier et ne pas avoir toujours les mêmes ») : une de ses
   * attaques offensives au hasard, jamais deux fois la même d'affilée ; de loin, seulement celles
   * qui portent (spéciales). Un sauvage de la première salle garde la sienne (null).
   */
  private choose(dist: number): Move | null {
    if (this.actor.role === 'wild' && !this.actor.fierce) return null;
    const near = dist <= this.melee * RANGE_SLACK;
    const ok = this.offense().filter((m) => near || m.damageClass === 'special');
    if (!ok.length) return null;
    let m = ok[Math.floor(Math.random() * ok.length)];
    if (m === this.lastMove && ok.length > 1) m = ok[(ok.indexOf(m) + 1) % ok.length];
    this.lastMove = m;
    return m;
  }
  private lastMove: Move | null = null;

  /** Taille des zones selon la puissance de l'attaque : ×1 à 60 de puissance, jusqu'à ×1,5. */
  private static scale(power: number): number {
    return 1 + Math.max(0, Math.min(0.5, (power - 60) / 120));
  }

  /**
   * Le bond de l'as (retour de test : « il recule, et après il attaque ») : il marque au sol le
   * membre le plus éloigné, se ramasse, disparaît dans les airs et retombe dessus en onde de choc.
   * Faux s'il n'a personne à viser (il prendra le centre à la place).
   */
  private leap(team: readonly Actor[], world: WorldMap, combat: Combat): boolean {
    const a = this.actor;
    const alive = team.filter((m) => m.pokemon && !m.pokemon.fainted && m.deathT < 0);
    const far = alive.reduce<Actor | null>((best, m) => (!best || Math.hypot(m.x - a.x, m.y - a.y) > Math.hypot(best.x - a.x, best.y - a.y) ? m : best), null);
    if (!far) return false;
    const tx = far.x;
    const ty = far.y;
    const c = Math.floor(ty - 0.05) * world.w + Math.floor(tx);
    if (world.blocked[c] || world.water[c]) return false;
    const moves = this.offense();
    const move = moves.find((m) => m.damageClass === 'physical') ?? moves[0] ?? null;
    const power = Math.max(40, move?.power ?? 40) * AREA_POWER;
    combat.enemyArea(a, { kind: 'circle', r: LEAP_RADIUS * EnemyBrain.scale(move?.power ?? 60) }, tx, ty, move, power, LEAP_TIME);
    combat.callout(a, move ? `${move.name} !` : 'Bond !');
    this.face(tx, ty);
    a.playAction(['Charge', 'Attack'], 0.3);
    this.pending.push({ t: 0.3, fn: () => (a.hidden = true) });
    this.pending.push({
      t: LEAP_TIME - 0.05,
      fn: () => {
        a.x = a.prevX = tx;
        a.y = a.prevY = ty;
        a.hidden = false;
        combat.addShake(0.2);
        sfx('quake');
      },
    });
    this.stanceNext = a.enraged ? STANCE_EVERY_ENRAGED : STANCE_EVERY;
    this.attackT = Math.max(this.attackT, LEAP_TIME + 0.4);
    this.windup = LEAP_TIME;
    this.windupTarget = null;
    this.areaCasting = true;
    a.windup = { t: 0, dur: LEAP_TIME, ring: 0 };
    return true;
  }

  /**
   * La grande attaque de l'as enragé (toutes les ULT_EVERY s) : sa plus forte, sur toute l'arène
   * après un long préavis, sauf deux ou trois zones sûres marquées au sol, où il faut courir.
   */
  private ultimate(world: WorldMap, combat: Combat): void {
    const a = this.actor;
    const mon = a.pokemon!;
    // Sa plus forte attaque, à l'échelle de l'arène (retour de test : « pas obligé d'appeler ça
    // ultime ; il y a des attaques qui font ça ») : Séisme, Surf, Blizzard…
    const move = this.offense().reduce<Move | null>((best, m) => (!best || m.power > best.power ? m : best), null);
    const power = Math.max(60, move?.power ?? 60) * ULT_POWER;
    const hub = world.hub;
    const safe: { x: number; y: number; r: number }[] = [];
    for (let tries = 0; tries < 40 && safe.length < ULT_SAFE; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 2.5 + Math.random() * 4;
      const x = hub.x + Math.cos(ang) * r;
      const y = hub.y + Math.sin(ang) * r * 0.8;
      const c = Math.floor(y - 0.05) * world.w + Math.floor(x);
      if (world.blocked[c] || world.water[c] || safe.some((z) => Math.hypot(z.x - x, z.y - y) < 4)) continue;
      safe.push({ x, y, r: ULT_SAFE_R });
    }
    combat.enemyArea(a, { kind: 'field', r: ULT_RADIUS, safe }, hub.x, hub.y, move, power, ULT_DELAY);
    combat.callout(a, move ? `${move.name} !` : `${mon.name} !`);
    combat.addShake(0.15);
    sfx('ability');
    a.playAction(['Charge', 'Rotate', 'Attack'], 0.5);
    this.ultT = ULT_EVERY;
    this.attackT = Math.max(this.attackT, ULT_DELAY + 0.5);
    this.windup = ULT_DELAY;
    this.windupTarget = null;
    this.areaCasting = true;
    a.windup = { t: 0, dur: ULT_DELAY, ring: 0 };
  }

  /**
   * L'as au centre de l'arène : il y court, puis enchaîne des figures autour de lui, annoncées au
   * sol — deux ondes de choc concentriques, une croix de rayons puis sa diagonale, trois cônes qui
   * balaient —, plus vite s'il enrage. Au bout de STANCE_TIME, il reprend la chasse.
   */
  private centerStance(dt: number, team: readonly Actor[], world: WorldMap, combat: Combat): void {
    const a = this.actor;
    const st = this.stance!;
    st.t -= dt;
    if (st.t <= 0) {
      this.stance = null;
      this.stanceNext = a.enraged ? STANCE_EVERY_ENRAGED : STANCE_EVERY;
      return;
    }
    const hub = world.hub;
    const d = Math.hypot(hub.x - a.x, hub.y - a.y);
    if (d > 0.8) {
      const dir = this.nav.direction(dt, world, a.x, a.y, hub.x, hub.y, a.canSwim);
      const v = SPEED * 1.3 * a.pokemon!.speedMult;
      a.steerVx = dir.x * v;
      a.steerVy = dir.y * v;
      return;
    }
    // Qui se colle à lui prend un coup (retour de test : « je l'attaque en boucle, il ne réagit pas »).
    const close = team.find((m) => m.pokemon && !m.pokemon.fainted && m.deathT < 0 && Math.hypot(m.x - a.x, m.y - a.y) <= this.melee);
    if (close && this.attackT <= 0) {
      this.doAttack(close, combat);
      return;
    }
    st.castT -= dt;
    if (st.castT > 0) return;
    const mon = a.pokemon!;
    // À tour de rôle, chacune de ses attaques : son nom au-dessus de lui, sa figure selon son type,
    // ses zones à la taille de sa puissance.
    const moves = this.offense();
    const move = moves.length ? moves[st.k % moves.length] : null;
    const power = Math.max(40, move?.power ?? 40) * AREA_POWER * 0.85;
    const big = EnemyBrain.scale(move?.power ?? 60);
    const delay = AREA_DELAY.boss;
    if (move) combat.callout(a, move.name);
    const alive = team.find((m) => m.pokemon && !m.pokemon.fainted && m.deathT < 0);
    if (alive) this.face(alive.x, alive.y);
    a.playAction(['Charge', 'Attack'], 0.4);
    const ray = (ang: number, t: number) => combat.enemyArea(a, { kind: 'line', len: BEAM_LEN * big, halfW: BEAM_HALF_WIDTH * big, dx: Math.cos(ang), dy: Math.sin(ang) }, a.x, a.y, move, power, t);
    // Le type de l'attaque donne la figure : anneaux de feu, croix d'eau, pluie d'éclairs…
    const style = STANCE_STYLE[move?.type ?? mon.types[0]];
    const pick = style ?? st.k % 3;
    st.k++;
    switch (pick) {
      case 3: {
        // Anneaux qui s'éloignent : trois couronnes l'une après l'autre.
        // (Retour de test : « plus écartées, et plus nombreuses ».) Quatre couronnes, un peu d'écart entre elles.
        for (let i = 0; i < 4; i++) combat.enemyArea(a, { kind: 'ring', r0: i * 2.6 * big + 0.4, r: (i * 2.6 + 2) * big + 0.4 }, a.x, a.y, move, power, delay + i * 0.4);
        break;
      }
      case 4: {
        // Pluie de frappes autour de lui.
        // Quatorze frappes, réparties en couronnes (pas les unes sur les autres) jusqu'à 9 cases.
        for (let i = 0; i < 14; i++) {
          const ang = (i * 2.4) + Math.random() * 0.6;
          const r = (2 + (i / 14) * 7) * big;
          combat.enemyArea(a, { kind: 'circle', r: 1.3 * big }, a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r * 0.8, move, power * 0.8, delay + i * 0.1);
        }
        break;
      }
      case 0:
        // Une onde au centre, puis deux couronnes qui s'éloignent.
        combat.enemyArea(a, { kind: 'circle', r: SHOCK_RADIUS * big }, a.x, a.y, move, power, delay);
        combat.enemyArea(a, { kind: 'ring', r0: SHOCK_RADIUS * 1.5 * big, r: SHOCK_RADIUS * 2.4 * big }, a.x, a.y, move, power * 0.85, delay + 0.5);
        combat.enemyArea(a, { kind: 'ring', r0: SHOCK_RADIUS * 3 * big, r: SHOCK_RADIUS * 3.8 * big }, a.x, a.y, move, power * 0.7, delay + 1);
        break;
      case 1:
        // Croix, diagonale, puis croix décalée : trois salves en étoile.
        for (let i = 0; i < 4; i++) ray((i * Math.PI) / 2, delay);
        for (let i = 0; i < 4; i++) ray((i * Math.PI) / 2 + Math.PI / 4, delay + 0.6);
        for (let i = 0; i < 8; i++) ray((i * Math.PI) / 4 + Math.PI / 8, delay + 1.2);
        break;
      default: {
        const base = Math.random() * Math.PI * 2;
        // Quatre cônes (pas cinq : ils fermeraient le cercle), décalés dans le temps.
        for (let i = 0; i < 4; i++) {
          const ang = base + (i * 2 * Math.PI) / 4;
          combat.enemyArea(a, { kind: 'cone', r: CONE_RADIUS * big, half: CONE_HALF, dx: Math.cos(ang), dy: Math.sin(ang) }, a.x, a.y, move, power, delay + i * 0.35);
        }
      }
    }
    sfx('ability');
    st.castT = a.enraged ? 1.1 : 1.6;
  }

  /** Le lanceur tient la pose (sans anneau : la zone au sol suffit) jusqu'à l'impact. */
  private castArea(target: Actor, delay: number): void {
    const a = this.actor;
    this.areaT = AREA_COOLDOWN[a.role] * (a.role === 'wild' ? 0.8 + Math.random() * 0.5 : 1) * (a.enraged ? ENRAGED_AREA : 1);
    // Une zone de type posée : la suivante sera la signature (tryArea la remet à faux après la sienne).
    this.signatureNext = true;
    this.attackT = Math.max(this.attackT, delay + 0.35);
    this.revealed = true;
    a.hidden = false;
    this.windup = delay;
    this.windupTarget = null;
    this.areaCasting = true;
    a.windup = { t: 0, dur: delay, ring: 0.4 };
    this.face(target.x, target.y);
    a.playAction(['Charge', 'Attack'], 0.4);
  }

  /** EnemyAI._do_attack */
  private doAttack(target: Actor, combat: Combat): void {
    const a = this.actor;
    const mon = a.pokemon!;
    this.attackT = this.cooldown;
    this.revealed = true;
    a.hidden = false;
    this.face(target.x, target.y);
    const pick = this.choose(Math.hypot(target.x - a.x, target.y - a.y));
    if (pick?.damageClass === 'special') {
      combat.enemyShot(a, target, pick);
      a.playAction(['Shoot', 'Charge', 'Attack'], 0.4);
      return;
    }
    if (pick) {
      combat.enemyMelee(a, target, pick.power, pick.type, pick.damageClass, pick.api);
      this.lunge(target.x, target.y);
      a.playAction(['Attack'], 0.4);
      if (this.behavior === 'skirmisher') this.retreatT = SKIRMISH_RETREAT;
      return;
    }
    if (this.ranged) {
      combat.enemyShot(a, target, this.ranged);
      a.playAction(['Shoot', 'Charge', 'Attack'], 0.4);
      return;
    }
    // Mêlée : la première capacité ; sans puissance, 40 ; une capacité de statut frappe en physique.
    const first = mon.moves[0];
    const type = first?.type ?? mon.types[0];
    const power = first && first.power > 0 ? first.power : 40;
    const cls = first?.damageClass === 'special' ? 'special' : 'physical';
    combat.enemyMelee(a, target, power, type, cls, first && first.power > 0 ? first.api : undefined);
    this.lunge(target.x, target.y);
    a.playAction(['Attack'], 0.4);
    if (this.behavior === 'skirmisher') this.retreatT = SKIRMISH_RETREAT;
  }

  /** Chant du soutien : +25 % sur une stat (fixe par espèce) pour les 3 premiers alliés, 7 s. */
  private support(target: Actor, enemies: readonly Actor[], combat: Combat): void {
    const a = this.actor;
    if (this.chantCd <= 0) {
      this.chantCd = CHANT_EVERY;
      const stat = (['atk', 'spd', 'def'] as BuffStat[])[a.speciesId % 3];
      for (const ally of this.allies(enemies).slice(0, 3)) {
        ally.pokemon!.applyBuff(stat, BUFF_MULT, BUFF_TIME);
        combat.fx.attackAnim('fx_boost', ally.x, ally.y);
      }
      a.playAction(['Charge', 'Attack'], 0.5);
      sfx('statUp', -4);
      a.flash = { color: '#ffe0a0', t: 0.25, dur: 0.25, alpha: 0.6 };
    }
    // Il ne frappe pas tant qu'il a des alliés : il garde ses distances.
    if (Math.hypot(target.x - a.x, target.y - a.y) < SUPPORT_KEEPAWAY) this.flee(target, 0.9);
  }

  /** Fente de 0,6 case et flash blanc (EnemyAI._play_attack_lunge). */
  private lunge(tx: number, ty: number): void {
    const a = this.actor;
    const len = Math.hypot(tx - a.x, ty - a.y) || 1;
    a.lunge = { dx: ((tx - a.x) / len) * 0.6, dy: ((ty - a.y) / len) * 0.6, t: 0 };
    a.flash = { color: '#ffffff', t: 0.1, dur: 0.1, alpha: 0.55 };
  }

  private face(x: number, y: number): void {
    const a = this.actor;
    if (Math.hypot(x - a.x, y - a.y) > 0.05) a.dir = dirFromVector(x - a.x, y - a.y);
  }
}
