import { cry, moveSfx, sfx } from '../audio/audio';
import { dirFromVector, type Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import { CombatFx, kindFromMultiplier, typeColor, type NumberKind } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';
import { calculateDamage, currentWeather, typeMultiplier } from './damage';
import { CONTACT_CHANCE, CONTACT_TALENTS } from '../data/abilities';
import { CHIP, chips } from '../world/weather';
import type { Run } from '../run/run';
import { AttackState } from './attackstate';
import { BoonHooks } from './boonhooks';
import { CHAIN_RATIO, ECHO_RATIO, extraShots, forcedStatus } from './boons';
import { BUFF_TIME, type Move, type MoveEffect } from './moves';
import { BUFF_LABEL, STATUS, XP_MULTIPLIER } from './pokemon';
import { PowerUps } from '../render/powerup';
import type { Status } from './pokemon';
import type { StrikeSnap } from '../net/net';
import { styleOf } from '../data/movestyles';
import { GuardianFury } from './fury';
import { drawArenaWall, wallPoint, wallStyle, WALL_BODY, WALL_EVERY, WALL_PUSH, WALL_PUSH_T, WALL_SHARE, WALLS, type WallStyle } from './arenawall';

// Combat de l'équipe, porté de TeamMember.gd (_attack, _ranged_attack, combo,
// recharges) et de la réception des coups d'EnemyAI.gd (recul, ténacité,
// mort). Distances en cases : 1 case = 1 unité du jeu Godot.
//
// Chaque Pokémon garde ses recharges et son combo (Actor.atk) ; Combat
// travaille sur celui de l'attaquant. Les compagnons (companion.ts) frappent
// avec les mêmes attaques. Les coups de tous les membres déclenchent les dons
// (toute l'équipe les porte, BoonHooks) ; seuls ceux du Pokémon joué figent
// l'image et secouent l'écran — sinon il tremblerait sans cesse.
//
// Pas de hitbox, comme le jeu : une attaque physique touche tout ce qui est
// dans le disque de sa portée, autour du Pokémon ; une attaque spéciale frappe
// l'ennemi le plus proche à portée, directement sur lui (voir Strike).
// Écart voulu dans la tour du temple (la visée, Combat.aimed, 8 décembre 2026) :
// le Pokémon joué y vise, en arc devant lui, en tir, rayon, cône ou pluie
// annoncée (voir AIM_ASSIST et aimPlan).

/** TeamMember.GLOBAL_LOCK : délai minimal entre deux capacités. */
const GLOBAL_LOCK = 0.34;
/**
 * Dégâts d'un compagnon (membre que l'IA joue), par rapport au Pokémon mené. Écart voulu
 * (banc d'équilibrage, 25 novembre 2026) : les compagnons visent juste, choisissent la
 * capacité la plus efficace et ne ratent jamais une fenêtre ; à dégâts pleins, ils faisaient
 * autant que le Pokémon mené, ou plus, et le choix de celui qu'on joue ne comptait guère.
 * Un invité en ligne joue son Pokémon lui-même : il frappe plein (remoteAttack).
 * Retour de partie du 12 décembre 2026 (« dès que tu as 2 Pokémon, le jeu est trop facile ») : de
 * 0,8 à 0,4. Les compagnons aident, le Pokémon mené fait le travail.
 */
const COMPANION_DAMAGE = 0.4;
/** Combo : 3 coups enchaînés en moins de 1,5 s chacun, le troisième est le finisher. */
const COMBO_WINDOW = 1.5;
const COMBO_DMG = [1, 1.18, 1.55];
const COMBO_ANIM_LOCK = 0.16;
/**
 * L'élan d'un Pokémon mené par un joueur (22 décembre 2026 : « je balance mes attaques en boucle sans trop réfléchir »,
 * « attaque basique et attaque spéciale pour finir, des combos paf, paf, paf, et après »). La plus faible de ses
 * attaques est sa base : rapide, elle donne un cran d'élan par coup qui touche. À ELAN_FULL crans, une autre attaque
 * part en coup final (ELAN_FINAL). Sans élan, elle est plus faible (ELAN_COLD) et recharge tout aussi longtemps.
 * Un coup encaissé fait perdre un cran ; une esquive parfaite le remplit et recharge tout : c'est la raison d'esquiver.
 * Les compagnons gardent la chaîne de trois coups ci-dessus.
 */
export const ELAN_FULL = 2;
const ELAN_TIME = 3.5;
const ELAN_FINAL = 2.2;
const ELAN_COLD = 0.6;
/** Recharge de l'attaque de base et des autres, × celle de la capacité. */
const BASE_CD = 0.45;
const BASE_POWER = 40;
/** Au-delà, une attaque de son type est faite pour finir, pas pour se répéter (baseSlot). */
const BASE_TYPE_MAX = 75;
/** La même, pour une base qui tire de loin : un peu plus lente (elle se lance à l'abri). */
const BASE_CD_FAR = 0.55;
/** Le second coup de base frappe un peu plus fort que le premier. */
const ELAN_SECOND = 1.2;
/** Un coup final compte pour tant de coups vers le statut de son type (STATUS_BUILD), dans FINAL_WINDOW s ; les coups de base, pour aucun. */
const FINAL_BUILD = 3;
const FINAL_WINDOW = 9;
const HEAVY_CD = 1.6;
/**
 * Une capacité pressée trop tôt (recharge, verrou, choc) part dès qu'elle est prête, dans ce délai (s).
 * Écart voulu avec le jeu (22 décembre 2026, « plus nerveux ») : l'appui se perdait,
 * et l'attaque partait 0,11 s en retard en moyenne (touche martelée 5 fois par seconde).
 */
export const MOVE_BUFFER = 0.2;
/** Portée par défaut sans capacité (TeamMember.ATTACK_RANGE). */
const ATTACK_RANGE = 4;
/** Recul (EnemyAI) : vitesse et durée ; le finisher pousse 1,7 × plus fort, plus longtemps. */
const KNOCKBACK = 9;
const KNOCKBACK_TIME = 0.15;
const STAGGER = KNOCKBACK * 1.7;
const STAGGER_TIME = 0.22;
const POISE_TIME = 1.1;
/**
 * Un coup final interrompt une attaque et fait vaciller ; mais plus deux fois en BRACE_TIME s, et plus celui
 * d'un compagnon (22 décembre 2026 : « ils ont pas le temps de faire l'attaque, ils se font enchaîner quand
 * on est 2 »). À deux, deux chaînes de coups se relayaient et un sauvage ne finissait jamais son geste.
 */
const BRACE_TIME = 2.4;
/** L'esquive parfaite repousse les sauvages à cette distance (cases). */
const PERFECT_PUSH = 3.2;
/**
 * Attaques spéciales : plus d'orbe qui traverse l'écran (Projectile.gd), le
 * coup tombe sur la cible elle-même, avec l'animation de la capacité. Une
 * marque au sol, à la couleur du type, l'annonce juste avant.
 * Écart voulu avec le jeu (retour de test : « Éclair doit frapper
 * instantanément ») :
 *   - coup de l'équipe : la marque suit sa cible et frappe après STRIKE_DELAY,
 *     à peine perceptible, le temps de lire qui va être touché ;
 *   - coup d'un sauvage : la marque se pose là où était sa cible au tir et
 *     frappe après ENEMY_STRIKE_DELAY ; qui en sort à temps (ou la traverse en
 *     dash) l'évite. C'est l'esquive que permettait l'orbe bridé, en lisible.
 */
const STRIKE_DELAY = 0.12;
const ENEMY_STRIKE_DELAY = 0.45;
/** Rayon de la marque d'un sauvage (cases) : touché si l'on est encore dedans quand elle frappe. */
const ENEMY_STRIKE_RADIUS = 0.8;
/** Rayon dessiné de la marque d'un coup de l'équipe, simple repère sous la cible. */
const STRIKE_RADIUS = 0.55;
/** Portée des capacités de statut qui visent un sauvage (TeamMember.STATUS_MOVE_RANGE). */
const STATUS_MOVE_RANGE = 9;
/** Chance qu'une attaque qui endort (Poudre Dodo, Berceuse, Bâillement) prenne. */
const SLEEP_MOVE_CHANCE = 0.5;
/**
 * Le dash rend invulnérable pendant sa durée et un court instant après.
 * Écart voulu avec le jeu, qui n'en donne aucune : sans elle, un tir déjà
 * parti ne s'évitait pas, et un groupe de sauvages devenait impossible.
 */
const DASH_IFRAMES_AFTER = 0.08;
/**
 * Entrée en puissance d'un Pokémon de champion (render/powerup.ts) :
 * concentration jusqu'à `burst`, libération, motif du type jusqu'à `dur` (s).
 * Il n'agit pas et ne prend aucun coup pendant ce temps.
 */
const INTRO = { champion: { burst: 0.45, dur: 1.2 }, boss: { burst: 0.7, dur: 1.9 } };
/**
 * Évolution d'un membre (Combat.evolve) : la silhouette blanchit en pulsant
 * jusqu'à l'échange de forme, puis la nouvelle reprend ses couleurs (s).
 * Écart voulu : le jeu Godot change d'espèce sur place, sans mise en scène.
 */
export const EVOLVE = { dur: 1.6, swapAt: 0.85 };
/** Durée du fondu de K.O. avant retrait (EnemyAI.gd:1351-1373). */
export const DEATH_TIME = 0.5;

/**
 * Le statut de chaque type, et le nombre de coups de ce type qui le déclenchent (dans
 * STATUS_WINDOW). Écart voulu avec StatusFx.gd, qui le tirait au hasard à chaque coup (25 % pour
 * le Feu…) : retour du 8 décembre 2026, « rendre le gameplay plus nerveux », après un essai de
 * Poké Arena 2D, où trois coups d'un même type en trois secondes posent son statut, annoncé en
 * gros. Plus de hasard : on sait qu'au troisième coup de Flammèche, il brûle ; on voit venir la
 * paralysie, on peut l'esquiver. Les seuils reprennent les anciennes chances (un statut tous les
 * quatre coups au Feu, à peu près ; les sommeils, plus rares, demandent cinq coups).
 */
const STATUS_BUILD: Record<string, [Status, number]> = {
  fire: ['burn', 3],
  poison: ['poison', 3],
  electric: ['paralysis', 3],
  ice: ['freeze', 4],
  psychic: ['sleep', 5],
  grass: ['poison', 5],
  ghost: ['sleep', 5],
};
/** Fenêtre (s) dans laquelle les coups d'un type s'additionnent vers son statut. */
const STATUS_WINDOW = 4;
/** Le mot qui s'affiche quand le statut prend (fx.number, à la couleur du statut). */
const STATUS_WORD: Record<Status, string> = { burn: 'BRÛLÉ !', poison: 'EMPOISONNÉ !', paralysis: 'PARALYSÉ !', freeze: 'GELÉ !', sleep: 'ENDORMI !' };
/**
 * Gel à l'impact d'un coup du Pokémon joué, selon la part des PV qu'il emporte (même retour) : de
 * HITSTOP_MIN pour une égratignure à HITSTOP_MIN + HITSTOP_SPAN pour un coup qui emporte un tiers
 * des PV ou plus. Poké Arena 2D gèle de 35 à 130 ms selon les dégâts ; ici 45 ms fixes avant.
 */
const HITSTOP_MIN = 0.035;
const HITSTOP_SPAN = 0.085;
/** Un rebond, un écho : à peine un accroc, sinon une chaîne figeait l'écran. */
const HITSTOP_EXTRA = 0.012;
/**
 * Esquive parfaite (même retour) : un coup évité en plein dash par le Pokémon joué ralentit le
 * temps (SLOWMO_TIME secondes réelles, à SLOWMO_SCALE), rend une charge de dash et garantit que son
 * prochain coup soit critique (PERFECT_CRIT secondes pour le porter). Pas plus d'une toutes les PERFECT_COOLDOWN secondes : un
 * dash à travers un groupe n'en déclenche qu'une.
 */
export const SLOWMO_SCALE = 0.35;
export const SLOWMO_TIME = 0.45;
const PERFECT_CRIT = 3;
const PERFECT_COOLDOWN = 1.2;
/**
 * Sortir d'une attaque au dernier moment, c'est aussi l'esquiver (13 décembre 2026). Un dash emporte à quatre
 * cases : le coup ne trouvait plus personne à toucher, et l'esquive parfaite, qui attendait un coup reçu en
 * plein bond, ne venait jamais contre un tir ou un coup de mêlée, et contre une zone, seulement dans ses 0,08
 * dernières secondes. Elle compte maintenant dès que le dash est parti de dans l'attaque moins de
 * PERFECT_WINDOW s avant qu'elle frappe (escaped).
 * La récompense suit : la riposte (le critique assuré) attendait 1,5 s, finie avant d'être revenu au contact.
 * Elle attend PERFECT_CRIT s, mais s'use au premier coup qui porte (RIPOSTE_TAIL : le temps qu'une attaque à
 * plusieurs coups finisse) ; une lueur dorée la montre (renderer.ts).
 */
const PERFECT_WINDOW = 0.3;
const RIPOSTE_TAIL = 0.3;

/**
 * La visée (Combat.aimed), deuxième étape du plan « plus nerveux » du 8 décembre 2026, essayée
 * d'abord dans la tour du temple : « le physique frappe en arc devant soi, les spéciales deviennent
 * de vrais tirs, cônes et pluies annoncées, avec une aide qui attire le tir vers la cible ; au
 * clavier, on vise dans la direction où l'on regarde ». Écart voulu avec TeamMember.gd, où le coup
 * au contact touchait tout le disque autour du Pokémon et le tir allait seul au plus proche : on
 * frappait sans viser, et les compagnons, qui ne ratent rien, faisaient quatre fois nos dégâts.
 * Seul le Pokémon joué vise ; les compagnons gardent leur façon de faire.
 *
 * AIM_ASSIST : un ennemi à moins de cet angle (rad, ~29°) de la visée l'attire vers lui.
 */
const AIM_ASSIST = 0.5;
/**
 * La cible accrochée (8 décembre 2026, retour du joueur : « c'est compliqué de viser ; c'est
 * rectiligne, quand c'est tout droit c'est pas évident ; tu es obligé d'avancer »). Au clavier, le
 * sens visé était celui de la marche : pour toucher, il fallait marcher vers l'ennemi, et l'on ne
 * pouvait pas fuir en tirant. Désormais le coup s'accroche à un ennemi à portée (le plus proche
 * d'abord) et le garde tant qu'il est debout et à portée, même dans le dos. Marcher vers un autre
 * ennemi, à moins de LOCK_SWITCH de l'axe de la marche, et plus dans l'axe que la cible actuelle,
 * fait changer de cible. Sans ennemi à portée, le coup part devant soi. Le stick droit d'une
 * manette garde la visée libre (l'aide AIM_ASSIST seule), comme le pilote du banc (aimAt).
 */
const LOCK_SWITCH = 0.8;
/** Demi-angle (rad, ~63°) de l'arc d'un coup au contact visé. */
const MELEE_ARC = 1.1;
/** Un ennemi collé (cases) est touché même hors de l'arc : on ne rate pas ce qu'on a dans les pattes. */
const MELEE_HUG = 1.2;
/** Demi-angle du coup au contact d'un joueur, hors de la visée (swingPlan) : large, il vise tout seul. */
const SWING_ARC = 1.35;
/** Demi-largeur (cases) d'un tir et d'un rayon ; le corps de la cible (AREA_BODY) s'y ajoute. */
const SHOT_HALF_W = 0.5;
const BEAM_HALF_W = 0.45;
/** Vitesse d'un tir (cases/s) au-delà de son départ (STRIKE_DELAY − 0,04 s) : on le voit voler. */
const SHOT_SPEED = 28;
/** Demi-angle (rad) d'un souffle (Lance-Flammes, ~26°) et d'une onde (Surf, ~40°). */
const STREAM_HALF = 0.45;
const WAVE_HALF = 0.7;
/** Un souffle ou une onde porte moins loin qu'un tir (part de la portée de la capacité) : il couvre large. */
const CONE_REACH = 0.65;
/** Pluie annoncée (Tonnerre, Psyko, Séisme…) : rayon du disque, marqué au sol ZONE_DELAY s avant de frapper. */
const ZONE_R = 1.6;
const QUAKE_R = 1.9;
const ZONE_DELAY = 0.28;
/** Sans cible attirée, la pluie tombe devant soi, à cette distance au plus (cases). */
const ZONE_AHEAD = 4.5;

/**
 * L'arène du gardien, troisième étape du plan « plus nerveux » (8 décembre 2026 : « le gardien de la
 * tour en duel, une arène fermée qui rétrécit », comme Poké Arena 2D qui resserre la sienne après
 * 45 s) : quand le gardien d'un étage paraît, un cercle de ARENA_R0 cases se pose sur le hall ;
 * ARENA_WAIT s plus tard, il se resserre de ARENA_SHRINK cases/s jusqu'à ARENA_MIN, puis ne bouge
 * plus. Son bord est un mur à l'élément du gardien (combat/arenawall.ts, même jour : « un champ
 * électrique qui touche l'extérieur, ça fait perdre des dégâts et ça fait reculer le Pokémon ») :
 * le toucher coûte des PV et rejette vers le centre, et l'on ne passe pas (plus de dehors où l'on
 * brûlait, ARENA_BURN 8 %/s jusque-là). Le gardien et ses sbires sont ramenés dedans. Le gardien
 * tombé, l'arène s'efface.
 */
const ARENA_R0 = 15;
const ARENA_WAIT = 15;
const ARENA_SHRINK = 0.3;
const ARENA_MIN = 5;
/**
 * Le choc des rayons (même étape) : un Pokémon de boss (gardien de la tour, as d'un champion) lance
 * un rayon ou un souffle sur le Pokémon joué, qui riposte avant l'impact d'une attaque spéciale
 * visée vers lui (à CLASH_ANGLE près) : les deux jets se heurtent. Le point de rencontre glisse vers
 * le plus faible, poussé par la force de chacun et par des poussées critiques toutes les CLASH_PULSE
 * s, plus fréquentes pour qui a peu de PV ; de CLASH_STEP au plus par poussée. La force : la
 * puissance de l'attaque (combo compris : le coup final pousse ×1,55) fois son efficacité contre
 * l'autre, ±CLASH_LUCK de chance au départ. Pas les niveaux ni les stats : un légendaire de la tour,
 * plus fort par construction, gagnait tous les chocs (simulé : à force 0,8 contre 1, on en gagne
 * 18 %). Au bout de CLASH_TIME, ou si le point touche un lanceur, le jet perdant s'effondre : son
 * lanceur prend le coup de l'autre (les vrais dégâts), ×CLASH_MULT. Pas de martelage, comme dans
 * Poké Arena 2D : ça se gagne au bon type et au bon coup.
 */
const CLASH_ANGLE = 0.5;
const CLASH_TIME = 1.4;
const CLASH_PULSE = 0.14;
const CLASH_LUCK = 0.25;
const CLASH_STEP = 0.12;
const CLASH_MULT = 1.5;

/** Ce que fait un coup visé : arc devant soi, disque autour (Séisme, Explosion), tir, rayon, cône, pluie. */
export type AimKind = 'arc' | 'around' | 'shot' | 'beam' | 'cone' | 'zone';
/** Le coup visé de l'emplacement choisi, tel qu'il partirait maintenant (Combat.aimPlan, dessiné par le renderer). */
export interface AimPlan {
  kind: AimKind;
  /** Sens visé, unitaire, après l'aide à la visée. */
  dx: number;
  dy: number;
  /** L'ennemi qui attire la visée (réticule), ou null. */
  target: Actor | null;
  /** Portée (arc, tir, rayon, cône), ou rayon de la pluie. */
  r: number;
  /** Demi-angle (arc, cône), ou demi-largeur (tir, rayon). */
  half: number;
  /** Centre de la pluie (zone). */
  x: number;
  y: number;
}

/**
 * Attaques de zone des champions et de leur as (EnemyBrain), posées au sol
 * puis résolues contre toute l'équipe : un disque, une bande qui part du
 * lanceur (rayon), ou un cône devant lui (souffle). Directions unitaires.
 * Écart voulu avec le jeu, qui n'en a aucune : un boss ne faisait que tirer ou
 * frapper une cible, et une équipe de quatre l'encerclait sans jamais bouger
 * (retour de test). Ici chaque zone s'annonce assez tôt pour qu'on en sorte.
 */
export type AreaShape =
  | { kind: 'circle'; r: number }
  | { kind: 'line'; len: number; halfW: number; dx: number; dy: number }
  | { kind: 'cone'; r: number; half: number; dx: number; dy: number }
  /** Couronne entre r0 et r autour du centre : les ondes de Séisme, l'anneau de feu d'Auguste (signatures, enemy.ts). */
  | { kind: 'ring'; r0: number; r: number }
  /**
   * La grande attaque de l'as (enemy.ts) : tout un disque de rayon r, sauf des zones sûres (coordonnées de
   * la carte) où il faut courir se mettre.
   */
  | { kind: 'field'; r: number; safe: readonly { x: number; y: number; r: number }[] };
/** Marge pour le corps du Pokémon : touché si le bord de la zone l'effleure. */
const AREA_BODY = 0.3;

/** Une zone en attente : qui la lance, avec quoi ; dégâts calculés par cible à l'impact. */
interface Area {
  shape: AreaShape;
  source: Actor;
  power: number;
  cls: string;
  /** La fureur du gardien dessine elle-même sa marque (fissures, eau qui monte : combat/fury.ts). */
  hidden?: boolean;
}

interface Strike {
  /** Tiré par un sauvage : marque fixe, qu'on peut quitter avant qu'elle frappe. */
  hostile: boolean;
  /** Attaque de zone d'un champion : (x, y) est son centre (disque) ou son origine (rayon, cône). */
  area?: Area;
  /** Cible visée ; null pour un tir dans le vide en (x, y). */
  target: Actor | null;
  /** Centre de la marque au sol (suit la cible pour un coup de l'équipe). */
  x: number;
  y: number;
  /** D'où part le coup : sens du recul, et ligne de vue vers la marque. */
  fromX: number;
  fromY: number;
  /** Case du tireur : un obstacle qui la touche n'arrête pas le coup (on ne se tire pas dans le rocher d'à côté). */
  startCell: number;
  t: number;
  dur: number;
  type: string;
  /** Capacité lancée, pour sa planche d'animation à l'impact. */
  move?: string;
  /** Membre de l'équipe qui a tiré (ses dons, son XP). */
  owner?: Actor;
  /**
   * Tir de don : un rebond de Surtension ou un tir d'Écho. Il frappe comme l'attaque (statut du
   * type, statut forcé d'un don) mais ne redéclenche pas on_hit, ni d'autres rebonds ou échos.
   */
  extra?: boolean;
  /** Coup final d'un joueur : il brise l'attaque en face et déclenche les dons de finisher. */
  final?: boolean;
  /** Surtension : rebonds qu'il reste, et les ennemis déjà touchés par cette chaîne. */
  chain?: { left: number; hit: Set<Actor>; scale: number };
  /** Puissance de l'attaque, pour l'animation du rebond. */
  power?: number;
  color: string;
  damage: number;
  kind: NumberKind;
}

export class Combat {
  /** État d'attaque de l'attaquant courant : le Pokémon joué, ou un compagnon le temps de son coup. */
  private st = new AttackState();
  /** Facteur des coups en cours : COMPANION_DAMAGE le temps d'un companionAttack, 1 sinon. */
  private hitScale = 1;
  /** Le coup en cours est le coup final d'un joueur (attack) : ses tirs l'emportent (Strike.final). */
  private finalShot = false;
  /** Éclat de l'anneau de portée au lancer, décroît de 4/s. */
  ringFlash = 0;
  /** Gel de toute la simulation (s), en temps réel. */
  hitstop = 0;
  /** Secousse de caméra (cases), plafonnée à 0,45 et décroissant de 2,2/s. */
  shake = 0;
  /** Ralenti de l'esquive parfaite (s réelles qui restent) : main.ts réduit le pas tant qu'il dure. */
  slowmo = 0;
  /** Attente avant la prochaine esquive parfaite (s). */
  private perfectCd = 0;
  /** Horloge du combat (s) : les séries de coups vers un statut (STATUS_BUILD). */
  private clock = 0;
  /** La visée (AIM_ASSIST et suivantes) : main.ts l'allume dans la tour du temple. */
  aimed = false;
  /** Sens où vise le Pokémon joué (unitaire) : le stick droit, sinon la marche, sinon le dernier. */
  aimDx = 0;
  aimDy = 1;
  private aimSet = false;
  /** Le sens visé vient du stick droit (ou du banc, aimAt) : visée libre, sans cible accrochée. */
  private aimStick = false;
  /** La cible accrochée (LOCK_SWITCH) : celle du Pokémon joué, dans la tour. */
  locked: Actor | null = null;
  /** La carte du dernier pas : les rayons visés s'arrêtent au premier mur. */
  private world: WorldMap | null = null;
  /**
   * L'arène du gardien (ARENA_R0 et suivantes) : centre, rayon, temps depuis qu'elle s'est posée ;
   * son mur (combat/arenawall.ts), choisi au type du gardien dès que son Pokémon est chargé.
   */
  arena: { x: number; y: number; r: number; t: number; style: WallStyle | null; min: number } | null = null;
  /** Prochain contact du mur qui coûte des PV, par membre (temps de l'arène). */
  private readonly wallCd = new Map<Actor, number>();
  /** La fureur du gardien : ce que l'arène lui lance en plus de ses coups (combat/fury.ts). */
  readonly fury: GuardianFury;
  /** Le choc des rayons en cours (CLASH_ANGLE et suivantes). */
  private clash: {
    player: Actor;
    boss: Actor;
    /** Où chacun est tenu pendant le choc. */
    px: number;
    py: number;
    bx: number;
    by: number;
    t: number;
    pulse: number;
    /** Point de rencontre, de 0 (sur le joueur) à 1 (sur le boss). */
    u: number;
    /** Force de chaque jet (puissance × efficacité, chance comprise) et dégâts qu'il fera s'il gagne. */
    forceP: number;
    forceB: number;
    dmgP: number;
    dmgB: number;
    critP: boolean;
    critB: boolean;
    type: string;
    bossType: string;
    move?: string;
    bossMove?: string;
  } | null = null;
  /** Temps depuis la dernière attaque du joueur : dans l'herbe, il reste repérable 2,5 s. */
  sinceAttack = Infinity;
  private strikes: Strike[] = [];
  /** Entrées en puissance des Pokémon de champion (dessinées par le renderer). */
  readonly powerUps = new PowerUps();
  /** Run en cours : ses dons modifient le combat. */
  run: Run | null = null;
  /** Message d'état (ultime, Phénix…), branché sur le HUD de run. */
  notify: (text: string) => void = () => {};
  /** Un membre de l'équipe vient de monter de niveau. */
  levelUp: (member: Actor) => void = () => {};
  /** Un ennemi tombe, quel que soit l'auteur du coup : le décompte des victoires (déblocage, main.ts). */
  defeated: (e: Actor) => void = () => {};
  /** Une capacité de météo a été lancée (main.ts change le temps de la salle). */
  weatherMove: (weather: 'rain' | 'sun' | 'sand' | 'hail' | 'fog', by: Actor) => void = () => {};
  /** Un Pokémon de champion vient de perdre une barre de PV (main.ts : la Méga de l'as). */
  phase: (e: Actor) => void = () => {};
  /** Le Pokémon mené vient d'encaisser un coup (quête « Sans une égratignure », main.ts). */
  hurt: () => void = () => {};
  /** Bilan de run (meta/runstats.ts) : PV ôtés à un ennemi par `by` (null : on ne sait pas qui), et PV perdus par un membre. */
  dealtBy: (by: Actor | null, amount: number) => void = () => {};
  taken: (member: Actor, amount: number) => void = () => {};
  /** Les K.O. donnent de l'XP. Pas au dojo du vallon : le niveau pris s'effacerait en sortant, une évolution aussi. */
  givesXp = true;
  /**
   * Ce qui se casse sans être un ennemi (arbres à baies, run/berries.ts) :
   * un coup porté en (x, y) avec une allonge en cases ; rend le point touché,
   * ou null s'il n'y a rien.
   */
  breakables: (x: number, y: number, reach: number) => { x: number; y: number } | null = () => null;
  /** L'arbre à baies encore chargé le plus proche, sans le frapper (visée des tirs). */
  breakableNear: (x: number, y: number, reach: number) => { x: number; y: number } | null = () => null;
  readonly hooks: BoonHooks;
  private player: Actor | null = null;
  private enemies: readonly Actor[] = [];
  /** Temps depuis la dernière usure de la météo (sable, grêle). */
  private weatherT = 0;
  /** Psycho-Boost : vagues d'attaque restantes (délais en s). */
  private psyWaves: number[] = [];

  /** Recharges, combo et emplacement choisi du Pokémon joué (HUD, anneau de portée). */
  get moveCd(): readonly number[] {
    return this.st.moveCd;
  }
  get moveCdMax(): readonly number[] {
    return this.st.moveCdMax;
  }
  get selected(): number {
    return this.st.selected;
  }
  /** Chance qu'un ennemi esquive un coup qui part vers lui (main.ts, selon la salle) ; 0 hors d'une run. */
  foeDodge = 0;
  /** Zones de sauvages posées au sol en ce moment. */
  wildAreas(): number {
    return this.strikes.filter((o) => o.hostile && o.area?.source.role === 'wild').length;
  }
  /** Capacité pressée, pas encore partie (MOVE_BUFFER). */
  private wanted: { by: Actor; slot: number; t: number } | null = null;

  constructor(
    readonly fx: CombatFx,
    private readonly random: () => number = Math.random,
  ) {
    this.hooks = new BoonHooks(this, () => this.run);
    this.fury = new GuardianFury({
      fx,
      random: () => this.random(),
      area: (boss, shape, x, y, power, delay, type, cls, hidden) => this.enemyArea(boss, shape, x, y, null, power, delay, { type, cls, hidden }),
      hitPlayer: (m, damage, fromX, fromY, type) => this.hitPlayer(m, damage, fromX, fromY, type),
      burn: (m, share) => this.burn(m, share),
      addShake: (n) => this.addShake(n),
      notify: (text) => this.notify(text),
      callout: (e, text) => this.callout(e, text),
    });
  }

  reset(): void {
    this.st.reset();
    this.hitstop = this.shake = this.slowmo = this.perfectCd = 0;
    this.aimSet = false;
    this.aimStick = false;
    this.locked = null;
    this.wanted = null;
    this.arena = null;
    this.clash = null;
    this.fury.reset();
    this.sinceAttack = Infinity;
    this.strikes = [];
    this.psyWaves = [];
    this.weatherT = 0;
    this.powerUps.reset();
    this.fx.reset();
    this.hooks.reset();
  }

  /** Les compagnons et invités du dernier pas. */
  private allies: readonly Actor[] = [];
  /** Toute l'équipe sur le terrain, Pokémon mené en tête (BoonHooks : Lien Psychique, tick). */
  team(): readonly Actor[] {
    return this.player ? [this.player, ...this.allies] : this.allies;
  }

  /** Recharges et verrous d'un membre à zéro (Vrille, Voyage, Racines). */
  resetCooldowns(a: Actor): void {
    a.atk.moveCd.fill(0);
    a.atk.globalLock = a.atk.actionLock = 0;
  }

  /** Les membres menés par un joueur dont le dash a commencé au pas précédent (dons de dash). */
  private dashing = new WeakSet<Actor>();

  /**
   * Retire des PV. Au coup qui devrait être fatal, s'il reste une barre
   * (champion, as), le Pokémon remonte au maximum dans un éclat doré :
   * c'est le changement de phase d'EnemyAI.take_damage. Rend vrai si le coup achève.
   */
  private dealt(e: Actor, damage: number): boolean {
    const host = e.sharesHp ? e.partner : null;
    if (host?.pokemon && host.deathT < 0) {
      const fatal = this.dealt(host, damage);
      this.mirror(e);
      return fatal;
    }
    const mon = e.pokemon!;
    mon.hp = Math.max(0, mon.hp - damage);
    if (mon.hp > 0) return false;
    if (e.barsLeft > 1) {
      e.barsLeft--;
      mon.hp = mon.maxHp;
      e.flash = { color: '#fff0b3', t: 0.2, dur: 0.2, alpha: 0.85 };
      this.fx.impact(e.x, e.y, '#ffe666');
      this.addShake(0.12);
      this.phase(e);
      return false;
    }
    return true;
  }

  /** Le jumeau reprend les PV (en part), les barres et la rage de l'as dont il partage la vie. */
  mirror(e: Actor): void {
    const host = e.partner;
    if (!host?.pokemon || !e.pokemon) return;
    e.bars = host.bars;
    e.barsLeft = host.barsLeft;
    e.enraged = host.enraged;
    const ratio = host.pokemon.hp / host.pokemon.maxHp;
    e.pokemon.hp = host.pokemon.hp > 0 ? Math.max(1, Math.round(e.pokemon.maxHp * ratio)) : 0;
  }

  /**
   * Un Pokémon de champion ne recule pas sous les coups.
   * Écart voulu avec le jeu (recul ×0,5, ×0,15 pour l'as, et animation de
   * douleur) : un boss qui bronche à chaque coup paraît fragile (retour de
   * test). Le flash rouge et les chiffres disent qu'il est touché.
   */
  private knockbackMult(e: Actor): number {
    return e.role === 'wild' ? 1 : 0;
  }

  /**
   * Un Pokémon de champion vient d'apparaître : il se concentre, se ramasse,
   * pulse à la couleur de son type, puis libère son énergie (onde, secousse,
   * animation du type) avant d'agir.
   */
  bossIntro(e: Actor): void {
    const mon = e.pokemon;
    if (!mon || e.role === 'wild') return;
    const big = e.role === 'boss';
    const { burst, dur } = INTRO[big ? 'boss' : 'champion'];
    e.intro = { t: 0, burst, dur };
    e.brain?.cancelWindup();
    e.playAction(['Charge', 'Rotate', 'Attack'], burst);
    sfx('ballDrop');
    this.powerUps.start(e.x, e.y, mon.types[0], big, burst, dur);
  }

  /** Avance les entrées en puissance ; la libération secoue l'écran et joue l'animation du type. */
  private updateIntros(dt: number, enemies: readonly Actor[]): void {
    for (const e of enemies) {
      const it = e.intro;
      if (!it) continue;
      const before = it.t;
      it.t += dt;
      if (before < it.burst && it.t >= it.burst && e.pokemon) {
        const big = e.role === 'boss';
        const type = e.pokemon.types[0];
        this.addShake(big ? 0.35 : 0.2);
        this.fx.impact(e.x, e.y, typeColor(type));
        this.fx.attackAnim(type, e.x, e.y);
        if (big) for (let i = 0; i < 4; i++) this.fx.attackAnim(type, e.x + Math.cos(i * 1.57 + 0.78) * 1.6, e.y + Math.sin(i * 1.57 + 0.78) * 1.1);
        e.playAction(['Shoot', 'Attack'], 0.5);
        // Le cri à la sortie de la Ball, comme l'envoi d'un Pokémon adverse.
        cry(e.speciesId, big ? 0 : -3);
        e.flash = { color: '#ffffff', t: 0.18, dur: 0.18, alpha: 0.8 };
      }
      if (it.t >= it.dur) e.intro = null;
    }
    this.powerUps.update(dt);
  }

  /**
   * Un membre évolue : `swap` échange sa forme au pic de blanc. D'ici là, et
   * jusqu'à la fin, il n'attaque pas et ne prend aucun coup.
   */
  evolve(a: Actor, swap: () => void): void {
    a.evolve = { t: 0, dur: EVOLVE.dur, swapAt: EVOLVE.swapAt, swap };
    sfx('evoStart');
    a.playAction(['Charge'], EVOLVE.swapAt);
  }

  private updateEvolutions(dt: number, team: readonly Actor[]): void {
    for (const a of team) {
      const ev = a.evolve;
      if (!ev) continue;
      ev.t += dt;
      if (ev.swap && ev.t >= ev.swapAt) {
        ev.swap();
        ev.swap = null;
        sfx('evoSuccess');
        this.fx.attackAnim('fx_boost', a.x, a.y);
        this.fx.impact(a.x, a.y, '#ffffff');
        this.addShake(0.1);
      }
      if (ev.t >= ev.dur) a.evolve = null;
    }
  }

  /** Dégâts d'un don (ricochet, zone, épines…) : ils ne redéclenchent pas on_hit. */
  boonDamage(e: Actor, damage: number, color: string, fromX: number, fromY: number): void {
    const mon = e.pokemon;
    if (!mon || mon.fainted || e.deathT >= 0 || e.intro) return;
    const fatal = this.dealt(e, damage);
    e.flash = { color: '#ff4d4d', t: 0.12, dur: 0.12, alpha: 0.6 };
    e.brain?.provoke();
    const len = Math.hypot(e.x - fromX, e.y - fromY) || 1;
    this.fx.impact(e.x, e.y, color, (e.x - fromX) / len, (e.y - fromY) / len);
    this.fx.number('normal', e.x, e.y, damage);
    if (fatal) this.kill(e);
  }

  /** EnemyAI.stagger_from : recul forcé (ténacité ignorée), anticipation brisée. */
  stagger(e: Actor, fromX: number, fromY: number, force: number): void {
    if (!e.pokemon || e.deathT >= 0) return;
    const len = Math.hypot(e.x - fromX, e.y - fromY) || 1;
    e.brain?.cancelWindup();
    e.brain?.interrupt();
    // Un Pokémon de champion perd son anticipation mais ne recule pas (voir knockbackMult).
    if (e.role !== 'wild') return;
    e.kbVx = ((e.x - fromX) / len) * KNOCKBACK * force * this.knockbackMult(e);
    e.kbVy = ((e.y - fromY) / len) * KNOCKBACK * force * this.knockbackMult(e);
    e.kbT = STAGGER_TIME;
    e.poiseT = POISE_TIME;
  }

  /** 0 : secousses coupées dans le menu des réglages (options.shake). */
  shakeMult = 1;

  /** CombatArena.add_camera_shake */
  addShake(amount: number): void {
    this.shake = Math.min(0.45, this.shake + amount * this.shakeMult);
  }

  /** Le gel le plus long l'emporte : une demande plus courte ne raccourcit jamais celui en cours. */
  private freeze(seconds: number): void {
    this.hitstop = Math.max(this.hitstop, seconds);
  }

  /** Prêt si les trois verrous sont levés (TeamMember._move_ready). */
  ready(slot: number): boolean {
    return this.st.ready(slot);
  }

  /** Maintenue, cette capacité se relance seule : les attaques, pas les capacités de statut (soin, renfort, météo…). */
  repeats(a: Actor, slot: number): boolean {
    const move = a.pokemon?.moves[slot];
    return !!move && !move.effect;
  }

  /** Un membre peut lancer cet emplacement : prêt, et aucun ennemi sous sa portée minimale. */
  canLaunch(a: Actor, enemies: readonly Actor[], slot: number): boolean {
    if (!a.pokemon?.moves[slot] || !a.atk.ready(slot)) return false;
    const rmin = this.minReach(a, slot);
    return rmin <= 0 || !this.alive(enemies).some((e) => Math.hypot(e.x - a.x, e.y - a.y) < rmin);
  }

  /**
   * Coup d'un compagnon (TeamMember._attack depuis _companion_process) : il
   * lance l'emplacement choisi vers sa cible, avec ses propres recharges.
   */
  companionAttack(a: Actor, slot: number, target: Actor, enemies: readonly Actor[]): void {
    if (!a.pokemon?.canAct || a.deathT >= 0 || a.evolve || a.fall || !this.canLaunch(a, enemies, slot)) return;
    const prev = this.st;
    this.st = a.atk;
    a.atk.selected = slot;
    const len = Math.hypot(target.x - a.x, target.y - a.y) || 1;
    // Les dégâts sont calculés pendant attack (au contact, et au tir où ils sont figés) : le
    // facteur ne vaut que pour ce coup-ci.
    // Empathie (don de Mew) relève les coups des compagnons.
    this.hitScale = COMPANION_DAMAGE * this.hooks.companionMult(target);
    try {
      this.attack(a, { mx: (target.x - a.x) / len, my: (target.y - a.y) / len, dash: false, move: slot, interact: false, ult: false, swap: false }, enemies, slot);
    } finally {
      this.hitScale = 1;
    }
    this.st = prev;
  }

  /**
   * Coup d'un joueur en ligne (net/net.ts) : l'invité a pressé l'emplacement
   * chez lui, l'hôte le lance ici, vers où il visait, avec ses propres recharges. Faux s'il n'est
   * pas parti (main.ts le retente pendant MOVE_BUFFER).
   */
  remoteAttack(a: Actor, slot: number, mx: number, my: number, enemies: readonly Actor[]): boolean {
    if (!a.pokemon?.canAct || a.deathT >= 0 || a.evolve || a.fall || a.trapped || !a.pokemon.moves[slot]) return false;
    a.atk.selected = slot;
    if (!a.atk.ready(slot) || !this.minRangeOk(a, enemies, slot)) return false;
    const prev = this.st;
    this.st = a.atk;
    this.attack(a, { mx, my, dash: false, move: slot, interact: false, ult: false, swap: false }, enemies, slot);
    this.st = prev;
    return true;
  }

  /** L'emplacement et les recharges que lisent le HUD et l'anneau de portée (invité en ligne : son propre Pokémon). */
  focus(a: Actor): void {
    this.st = a.atk;
  }

  /** Marques au sol en cours, pour les invités en ligne (seul ce qui sert à les dessiner). */
  exportStrikes(): StrikeSnap[] {
    return this.strikes.map((o) => ({ x: +o.x.toFixed(2), y: +o.y.toFixed(2), t: +o.t.toFixed(2), dur: o.dur, color: o.color, hostile: o.hostile, shape: o.area?.shape }));
  }

  /** Invité en ligne : les marques de l'hôte, dessinées telles quelles (jamais résolues ici). */
  importStrikes(list: readonly StrikeSnap[]): void {
    this.strikes = list.map((s) => ({ x: s.x, y: s.y, t: s.t, dur: s.dur, color: s.color, hostile: s.hostile, area: s.shape ? { shape: s.shape as AreaShape } : undefined }) as unknown as Strike);
  }

  /** Portée effective de l'emplacement, allongée par Séisme et Portée. */
  reach(player: Actor, slot: number): number {
    return Math.min(player.reachCap, (player.pokemon?.moves[slot]?.rangeMax ?? ATTACK_RANGE) * this.hooks.reachMult(player));
  }

  minReach(player: Actor, slot: number): number {
    // (Au corps à corps imposé, aucune attaque ne demande de recul : elle n'aurait plus où frapper.)
    return player.reachCap < Infinity ? 0 : (player.pokemon?.moves[slot]?.rangeMin ?? 0);
  }

  /**
   * Un pas de combat. `allies` : les compagnons sur le terrain, encore debout
   * (leurs recharges tournent, leurs statuts aussi, et les sauvages les visent).
   */
  update(dt: number, input: InputSample, player: Actor, enemies: readonly Actor[], world: WorldMap, allies: readonly Actor[] = []): void {
    this.st = player.atk;
    this.allies = allies;
    player.atk.tick(dt);
    for (const c of allies) c.atk.tick(dt);
    this.ringFlash = Math.max(0, this.ringFlash - dt * 4);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.sinceAttack += dt;
    this.clock += dt;
    this.perfectCd = Math.max(0, this.perfectCd - dt);

    for (const m of [player, ...allies]) this.baseFirst(m);
    this.player = player;
    this.enemies = enemies;
    this.world = world;
    const mon = player.pokemon;
    // La visée : le stick droit d'une manette, sinon le sens de la marche ; à l'arrêt, on garde le dernier.
    const ax = input.ax ?? 0;
    const ay = input.ay ?? 0;
    const stick = Math.hypot(ax, ay) > 0.3;
    const [vx, vy] = stick ? [ax, ay] : [input.mx, input.my];
    const vl = Math.hypot(vx, vy);
    if (vl > 0.3) {
      this.aimDx = vx / vl;
      this.aimDy = vy / vl;
      this.aimSet = true;
      this.aimStick = stick;
    } else if (!this.aimSet) {
      const a = (player.dir * Math.PI) / 4;
      this.aimDx = Math.sin(a);
      this.aimDy = Math.cos(a);
    }
    if (this.aimed && !this.aimStick) this.updateLock(player, vl > 0.3);
    else this.locked = null;
    // Début de dash : les dons de dash frappent le segment balayé, pour le joueur comme pour un
    // invité en ligne (son dash arrive avec sa position ; sa direction, celle de son regard).
    for (const a of [player, ...allies]) {
      if (a !== player && !a.remote) continue;
      if (a.dashT > 0 && !this.dashing.has(a)) {
        this.dashing.add(a);
        const ang = (a.dir * Math.PI) / 4;
        const [dx, dy] = a === player ? [player.dashDx, player.dashDy] : [Math.sin(ang), Math.cos(ang)];
        this.hooks.onDashStart(a, dx, dy, enemies);
      } else if (a.dashT <= 0) this.dashing.delete(a);
    }
    if (input.ult && mon && player.deathT < 0 && !player.evolve && !player.fall && !player.trapped) {
      this.hooks.ultimate(player, enemies, world, () => this.psyWaves.push(0.35 * this.psyWaves.length));
    }
    if (this.psyWaves.length) {
      this.psyWaves = this.psyWaves.map((t) => t - dt);
      while (this.psyWaves.length && this.psyWaves[0] <= 0) {
        this.psyWaves.shift();
        if (mon?.moves[this.st.selected]) this.attack(player, input, enemies, this.st.selected);
      }
    }
    if (this.clash) this.updateClash(dt);
    // L'appui reste en mémoire MOVE_BUFFER s (pour ce Pokémon seulement) ; sans appui, la touche maintenue relance.
    if (input.move >= 0) this.wanted = { by: player, slot: input.move, t: MOVE_BUFFER };
    else if (this.wanted && ((this.wanted.t -= dt) <= 0 || this.wanted.by !== player)) this.wanted = null;
    const hold = input.hold ?? -1;
    const slot = this.wanted ? this.wanted.slot : this.repeats(player, hold) ? hold : -1;
    if (slot >= 0 && !this.clash && mon?.moves[slot] && mon.canAct && player.deathT < 0 && !player.evolve && !player.fall && !player.trapped) {
      // Une touche sélectionne l'emplacement, puis le lance s'il est prêt et que rien n'est trop près.
      this.st.selected = slot;
      if (this.ready(slot) && this.minRangeOk(player, enemies, slot)) {
        this.wanted = null;
        this.attack(player, input, enemies, slot);
      }
    }

    // Les sauvages choisissent leur cible dans toute l'équipe sur le terrain (EnemyAI._find_target).
    const team = [player, ...allies];
    // (Le boss pris dans un choc de rayons ne décide plus rien tant qu'il dure.)
    for (const e of enemies) if (e !== this.clash?.boss) e.brain?.update(dt, team, enemies, world, this);
    if (this.arena) this.updateArena(dt, team, enemies);
    const guardian = this.arena ? enemies.find((e) => e.role === 'boss' && e.deathT < 0 && e.pokemon && !e.pokemon.fainted) : undefined;
    this.fury.update(dt, this.arena, guardian ?? null, team, world, !!this.clash);
    this.updateIntros(dt, enemies);
    this.updateEvolutions(dt, team);
    this.updateStrikes(dt, world, team);
    for (const e of enemies) this.updateEnemy(dt, e);
    this.hooks.tick(dt, team, enemies);
    for (const m of team) {
      const pm = m.pokemon;
      // En pleine évolution, l'ancienne forme ne s'use plus : la nouvelle repart PV pleins.
      if (!pm || m.deathT >= 0 || m.evolve) continue;
      pm.tickBuffs(dt);
      const dot = pm.tickStatus(dt);
      if (dot > 0) {
        this.fx.number('player', m.x, m.y, dot);
        if (pm.fainted) m.deathT = 0;
      }
    }
    this.weatherTick(dt, team, enemies);
    this.fx.update(dt);
  }

  /**
   * Usure de la tempête de sable et de la grêle (world/weather.ts) : toutes
   * les CHIP.every secondes, une part des PV max pour chaque Pokémon qui n'y
   * résiste pas, des deux côtés. Écart voulu : jamais sous 1 PV.
   */
  private weatherTick(dt: number, team: readonly Actor[], enemies: readonly Actor[]): void {
    const w = currentWeather();
    if (w !== 'sand' && w !== 'hail') return;
    this.weatherT += dt;
    if (this.weatherT < CHIP.every) return;
    this.weatherT = 0;
    for (const a of [...team, ...this.alive(enemies)]) {
      const mon = a.pokemon;
      if (!mon || mon.fainted || a.deathT >= 0 || a.evolve || !chips(w, mon.types) || mon.hp <= 1) continue;
      const dmg = Math.min(mon.hp - 1, Math.max(1, Math.round(mon.maxHp * CHIP.share)));
      mon.hp -= dmg;
      this.fx.number(team.includes(a) ? 'player' : 'normal', a.x, a.y, dmg);
    }
  }

  /** Un compagnon (ni le Pokémon de cet écran, ni celui d'un invité) : ses effets restent discrets. */
  private faint(a: Actor): boolean {
    return a !== this.player && !a.remote;
  }

  private alive(enemies: readonly Actor[]): Actor[] {
    return enemies.filter((e) => e.pokemon && !e.pokemon.fainted && e.deathT < 0 && !e.intro);
  }

  /** Mêlée d'un sauvage : dégâts calculés au moment du coup (EnemyAI._do_attack). */
  enemyMelee(e: Actor, target: Actor, power: number, type: string, cls: string, api?: string): void {
    if (!e.pokemon || !target.pokemon) return;
    // L'effet joue même si le coup rate : on voit les crocs claquer dans le vide.
    this.fx.moveCast(api, type, cls === 'special', () => e, () => target, 0, power, this.faint(target));
    if (this.random() < e.pokemon.missChance) {
      this.fx.number('dodge', target.x, target.y);
      return;
    }
    const res = calculateDamage(e.pokemon, target.pokemon, power, type, cls, this.random);
    this.hitPlayer(target, res.damage, e.x, e.y, type, res.crit ? 'crit' : 'player');
    if (cls !== 'special') this.contactTalent(e, target);
  }

  /**
   * Talents de contact (data/abilities.ts : Statik, Corps Ardent, Point Poison) : qui frappe au
   * corps à corps un Pokémon qui en a un risque le statut, dans les deux camps.
   */
  private contactTalent(attacker: Actor, defender: Actor): void {
    const t = CONTACT_TALENTS[defender.speciesId];
    const mon = attacker.pokemon;
    if (!t || !mon || mon.fainted || mon.status || this.random() >= CONTACT_CHANCE) return;
    if (!mon.applyStatus(t.status)) return;
    this.fx.number('debuff', defender.x, defender.y, 0, t.name);
    this.fx.number('debuff', attacker.x, attacker.y, 0, STATUS[t.status].label);
    sfx('statDown');
  }

  /** Tir d'un sauvage : une marque fixe sous sa cible, dégâts figés au tir. */
  enemyShot(e: Actor, target: Actor, move: Move): void {
    if (!e.pokemon || !target.pokemon) return;
    const res = calculateDamage(e.pokemon, target.pokemon, move.power, move.type, 'special', this.random);
    // Précision baissée (Jet de Sable…) : le coup part quand même, mais il est voué à rater.
    const miss = this.random() < e.pokemon.missChance;
    const strike: Strike = {
      hostile: true,
      target,
      x: target.x,
      y: target.y,
      fromX: e.x,
      fromY: e.y,
      startCell: Math.floor(e.y) * 4096 + Math.floor(e.x),
      t: 0,
      dur: ENEMY_STRIKE_DELAY,
      type: move.type,
      color: typeColor(move.type),
      damage: res.damage,
      kind: miss ? 'dodge' : res.crit ? 'crit' : 'player',
      move: move.power > 0 ? move.api : undefined,
    };
    this.strikes.push(strike);
    // Le tir part du sauvage et arrive sur la marque quand elle frappe : on le voit venir.
    this.fx.moveCast(strike.move, move.type, true, () => e, () => strike, ENEMY_STRIKE_DELAY, move.power, this.faint(target));
  }


  /**
   * Attaque de zone d'un champion ou de son as : posée tout de suite, elle
   * frappe après `delay` tous les membres encore dedans (dash et Abri
   * l'évitent, via hitPlayer). `x, y` : centre du disque, ou origine du rayon
   * et du cône. Une fois posée, elle part même si le lanceur est repoussé —
   * seul son K.O. l'annule. `opts` : type et classe imposés, marque cachée (la
   * fureur du gardien, combat/fury.ts, qui n'a pas de capacité derrière).
   */
  enemyArea(
    e: Actor,
    shape: AreaShape,
    x: number,
    y: number,
    move: Move | null,
    power: number,
    delay: number,
    opts: { type?: string; cls?: 'physical' | 'special'; hidden?: boolean } = {},
  ): void {
    if (!e.pokemon) return;
    const type = opts.type ?? move?.type ?? e.pokemon.types[0];
    this.strikes.push({
      hostile: true,
      area: { shape, source: e, power, cls: opts.cls ?? (move?.damageClass === 'special' ? 'special' : 'physical'), hidden: opts.hidden },
      target: null,
      x,
      y,
      fromX: e.x,
      fromY: e.y,
      startCell: -1,
      t: 0,
      dur: delay,
      type,
      move: move && move.power > 0 ? move.api : undefined,
      color: typeColor(type),
      damage: 0,
      kind: 'player',
    });
  }

  /** Nom de l'attaque signature d'un champion, au-dessus du lanceur, au moment où il la pose. */
  callout(e: Actor, text: string): void {
    this.fx.number('super', e.x, e.y - 0.4, 0, text);
  }

  /**
   * Une marque de sauvage ou une zone de champion qui va frapper en (x, y) :
   * le point d'où fuir (son centre, ou pour un rayon et un cône le point de
   * l'axe le plus proche), ou null si l'endroit est sûr. Les compagnons s'en
   * écartent (companion.ts).
   */
  threatAt(x: number, y: number): { x: number; y: number } | null {
    for (const o of this.strikes) {
      if (!o.hostile || o.t >= o.dur) continue;
      if (o.area) {
        if (!o.area.source?.pokemon || !this.inArea(o, o.area.shape, x, y)) continue;
        const sh = o.area.shape;
        if (sh.kind === 'field') {
          // Fuir le point symétrique de la zone sûre la plus proche : on court vers elle.
          const z = sh.safe.reduce((a, b) => (Math.hypot(x - b.x, y - b.y) < Math.hypot(x - a.x, y - a.y) ? b : a), sh.safe[0]);
          return z ? { x: 2 * x - z.x, y: 2 * y - z.y } : { x: o.x, y: o.y };
        }
        if (sh.kind === 'line' || sh.kind === 'cone') {
          const along = Math.max(0, (x - o.x) * sh.dx + (y - o.y) * sh.dy);
          return { x: o.x + sh.dx * along, y: o.y + sh.dy * along };
        }
        return { x: o.x, y: o.y };
      }
      if (Math.hypot(x - o.x, y - o.y) <= ENEMY_STRIKE_RADIUS + 0.35) return { x: o.x, y: o.y };
    }
    // Le mur de l'arène (combat/arenawall.ts) : s'en écarter.
    const a = this.arena;
    if (a && Math.hypot(x - a.x, y - a.y) > a.r - 1.6) return wallPoint(a, x, y);
    return this.fury.threatAt(x, y);
  }

  /** Le point (px, py) est-il dans la zone ? */
  private inArea(o: { x: number; y: number }, shape: AreaShape, px: number, py: number): boolean {
    const rx = px - o.x;
    const ry = py - o.y;
    const d = Math.hypot(rx, ry);
    switch (shape.kind) {
      case 'circle':
        return d <= shape.r + AREA_BODY;
      case 'line': {
        // Projection sur l'axe du rayon (comme le dash des dons, boonhooks.onDashStart).
        const along = rx * shape.dx + ry * shape.dy;
        const side = Math.abs(rx * shape.dy - ry * shape.dx);
        return along >= -AREA_BODY && along <= shape.len + AREA_BODY && side <= shape.halfW + AREA_BODY;
      }
      case 'cone': {
        if (d > shape.r + AREA_BODY) return false;
        if (d < 0.6) return true;
        const cos = (rx * shape.dx + ry * shape.dy) / d;
        // Le corps élargit un peu l'angle, d'autant plus qu'on est près du lanceur.
        return Math.acos(Math.max(-1, Math.min(1, cos))) <= shape.half + Math.atan2(AREA_BODY, d);
      }
      case 'ring':
        return d >= shape.r0 - AREA_BODY && d <= shape.r + AREA_BODY;
      case 'field':
        // (Les zones sûres pardonnent un peu : on y est dès que le centre du corps y entre.)
        return d <= shape.r + AREA_BODY && !shape.safe.some((z) => Math.hypot(px - z.x, py - z.y) <= z.r);
    }
  }

  /**
   * Pose l'arène du gardien sur (x, y) (main.ts, quand le gardien d'un étage de la tour paraît) ; `r`
   * et `min` : son rayon de départ et celui où elle cesse de se resserrer (13 décembre 2026 : le duel
   * contre le visiteur d'une urne du vallon, dans une arène à la taille de l'habitat).
   */
  closeArena(x: number, y: number, r = ARENA_R0, min = ARENA_MIN): void {
    this.arena = { x, y, r, t: 0, style: null, min };
    this.wallCd.clear();
  }

  /**
   * L'arène se resserre ; son mur rejette l'équipe (combat/arenawall.ts), les ennemis sont ramenés
   * dedans. Plus de boss debout : elle s'efface.
   */
  /** L'arène se resserre (son terrain bat plus fort, render/arenaterrain.ts). */
  get arenaClosing(): boolean {
    const a = this.arena;
    return !!a && a.t >= ARENA_WAIT && a.r > a.min;
  }

  private updateArena(dt: number, team: readonly Actor[], enemies: readonly Actor[]): void {
    const a = this.arena!;
    // (Un boss qui vient d'arriver n'a pas encore son Pokémon : attach le charge à part.) L'arène tient
    // tant qu'un gardien ou un Pokémon de champion est debout (le visiteur d'une urne en est un).
    if (!enemies.some((e) => e.role !== 'wild' && e.deathT < 0 && !e.pokemon?.fainted)) {
      this.arena = null;
      return;
    }
    if (!a.style) {
      const boss = enemies.find((e) => e.role !== 'wild' && e.pokemon);
      if (boss?.pokemon) {
        a.style = wallStyle(boss.pokemon.types);
        this.notify(WALLS[a.style].call);
      }
    }
    const wasWaiting = a.t < ARENA_WAIT;
    a.t += dt;
    if (a.t >= ARENA_WAIT) {
      if (wasWaiting) this.notify('L’arène se resserre !');
      a.r = Math.max(a.min, a.r - ARENA_SHRINK * dt);
    }
    for (const e of enemies) {
      if (e.deathT >= 0 || !e.pokemon) continue;
      const d = Math.hypot(e.x - a.x, e.y - a.y);
      const max = a.r - 0.6;
      if (d > max && d > 0.01) {
        e.x = a.x + ((e.x - a.x) / d) * max;
        e.y = a.y + ((e.y - a.y) / d) * max;
      }
    }
    for (const m of team) this.touchWall(a, m);
  }

  /**
   * Le mur de l'arène (combat/arenawall.ts) : qui le touche est rejeté vers le centre et perd
   * WALL_SHARE de ses PV max (une fois par WALL_EVERY s) ; personne ne passe, pas même en dash.
   * Le mur qui se resserre pousse devant lui.
   */
  private touchWall(a: NonNullable<Combat['arena']>, m: Actor): void {
    const mon = m.pokemon;
    if (!mon || mon.fainted || m.deathT >= 0 || m.remote || m.fall) return;
    const dx = m.x - a.x;
    const dy = m.y - a.y;
    const d = Math.hypot(dx, dy);
    if (d <= a.r - WALL_BODY || d < 0.01) return;
    const ux = dx / d;
    const uy = dy / d;
    const max = a.r - 0.25;
    if (d > max) {
      m.x = m.prevX = a.x + ux * max;
      m.y = m.prevY = a.y + uy * max;
    }
    m.dashT = 0;
    m.kbVx = -ux * WALL_PUSH;
    m.kbVy = -uy * WALL_PUSH;
    m.kbT = WALL_PUSH_T;
    if ((this.wallCd.get(m) ?? -Infinity) > a.t) return;
    this.wallCd.set(m, a.t + WALL_EVERY);
    const wall = WALLS[a.style ?? 'rock'];
    const p = wallPoint(a, m.x, m.y);
    this.fx.impact(p.x, p.y, wall.color, -ux, -uy);
    moveSfx(wall.type, undefined, -6);
    this.burn(m, WALL_SHARE);
  }

  /**
   * Une part `share` des PV max de `m`, sans esquive possible (ni dash ni Abri) : le dehors de
   * l'arène, une chute dans un trou, le sol en feu (combat/fury.ts). Le Pokémon flashe en rouge.
   */
  private burn(m: Actor, share: number): void {
    const mon = m.pokemon;
    if (!mon || mon.fainted || m.deathT >= 0 || m.evolve) return;
    const dmg = Math.min(mon.hp, Math.max(1, Math.round(mon.maxHp * share)));
    mon.hp -= dmg;
    this.taken(m, dmg);
    this.fx.number('player', m.x, m.y, dmg);
    m.flash = { color: '#ff4d4d', t: 0.12, dur: 0.12, alpha: 0.5 };
    if (m === this.player) this.addShake(0.05);
    if (mon.fainted) m.deathT = 0;
  }

  /**
   * Le Pokémon joué riposte d'un coup visé (`plan`) : y a-t-il un rayon ou un souffle de boss sur
   * le point de le frapper, parti du boss, qui le couvre, et la riposte vise-t-elle ce boss ? Alors
   * le choc commence (le jet du boss est retiré : il se jouera dans le choc).
   */
  private tryClash(player: Actor, plan: AimPlan, power: number, type: string, moveApi?: string): boolean {
    for (const o of this.strikes) {
      const area = o.area;
      if (!o.hostile || !area || o.t >= o.dur || (area.shape.kind !== 'line' && area.shape.kind !== 'cone')) continue;
      const boss = area.source;
      if (boss.role !== 'boss' || !boss.pokemon || boss.pokemon.fainted || boss.deathT >= 0 || !player.pokemon) continue;
      if (Math.hypot(o.x - boss.x, o.y - boss.y) > 1.2 || !this.inArea(o, area.shape, player.x, player.y)) continue;
      const d = Math.hypot(boss.x - player.x, boss.y - player.y);
      if (d < 0.5) continue;
      const cos = ((boss.x - player.x) * plan.dx + (boss.y - player.y) * plan.dy) / d;
      if (Math.acos(Math.max(-1, Math.min(1, cos))) > CLASH_ANGLE) continue;
      const t = this.hooks.morph(type, boss);
      const mine = calculateDamage(player.pokemon, boss.pokemon, power, t, 'special', this.random);
      const theirs = calculateDamage(boss.pokemon, player.pokemon, area.power, o.type, area.cls, this.random);
      const dmgP = Math.max(1, Math.round(mine.damage * this.hooks.dmgOut(player, boss)));
      const dmgB = Math.max(1, theirs.damage);
      const luck = () => 1 - CLASH_LUCK + 2 * CLASH_LUCK * this.random();
      this.strikes.splice(this.strikes.indexOf(o), 1);
      this.clash = {
        player,
        boss,
        px: player.x,
        py: player.y,
        bx: boss.x,
        by: boss.y,
        t: 0,
        pulse: 0,
        u: 0.5,
        forceP: power * mine.effectiveness * luck(),
        forceB: area.power * theirs.effectiveness * luck(),
        dmgP,
        dmgB,
        critP: mine.crit,
        critB: theirs.crit,
        type: t,
        bossType: o.type,
        move: t === type ? moveApi : undefined,
        bossMove: o.move,
      };
      this.face(player, boss.x, boss.y);
      boss.dir = dirFromVector(player.x - boss.x, player.y - boss.y);
      boss.brain?.cancelWindup();
      const c = this.clash;
      this.fx.clash(() => (this.clash === c ? { ax: c.px, ay: c.py, bx: c.bx, by: c.by, u: c.u, ta: c.type, tb: c.bossType } : null));
      this.fx.number('super', (player.x + boss.x) / 2, (player.y + boss.y) / 2 - 0.4, 0, 'CHOC !', '#ffd959');
      sfx('ability');
      this.addShake(0.12);
      this.freeze(0.08);
      player.playAction(['Shoot', 'Charge', 'Attack'], CLASH_TIME);
      boss.playAction(['Shoot', 'Charge', 'Attack'], CLASH_TIME);
      return true;
    }
    return false;
  }

  /** Un pas du choc : chacun tenu en place, les poussées, et la fin (CLASH_TIME, ou un jet qui touche son lanceur). */
  private updateClash(dt: number): void {
    const c = this.clash!;
    const { player, boss } = c;
    // Le joueur a changé de Pokémon, ou l'un des deux est tombé : le choc s'éteint sans vainqueur.
    if (player !== this.player || !player.pokemon || player.pokemon.fainted || player.deathT >= 0 || !boss.pokemon || boss.pokemon.fainted || boss.deathT >= 0) {
      this.clash = null;
      return;
    }
    player.x = player.prevX = c.px;
    player.y = player.prevY = c.py;
    boss.x = boss.prevX = c.bx;
    boss.y = boss.prevY = c.by;
    c.t += dt;
    c.pulse += dt;
    while (c.pulse >= CLASH_PULSE) {
      c.pulse -= CLASH_PULSE;
      // Plus on a peu de PV, plus la poussée critique vient souvent (Poké Arena 2D).
      const critP = 0.12 + 0.35 * (1 - player.pokemon.hp / player.pokemon.maxHp);
      const critB = 0.12 + 0.35 * (1 - boss.pokemon.hp / boss.pokemon.maxHp);
      const fp = c.forceP * (this.random() < critP ? 1.8 : 1) * (0.85 + 0.3 * this.random());
      const fb = c.forceB * (this.random() < critB ? 1.8 : 1) * (0.85 + 0.3 * this.random());
      c.u = Math.max(0, Math.min(1, c.u + (CLASH_STEP * (fp - fb)) / (fp + fb)));
      this.addShake(0.03);
    }
    if (c.t < CLASH_TIME && c.u > 0.05 && c.u < 0.95) return;
    this.clash = null;
    this.addShake(0.35);
    this.freeze(0.12);
    if (c.u >= 0.5) {
      // Le jet du boss s'effondre sur lui.
      this.fx.number('super', boss.x, boss.y - 0.6, 0, 'CHOC GAGNÉ !', '#ffd959');
      this.hitEnemy(boss, Math.round(c.dmgP * CLASH_MULT), player.x, player.y, c.type, typeColor(c.type), true, 'crit', true, c.move, player);
    } else {
      this.fx.number('debuff', player.x, player.y - 0.6, 0, 'CHOC PERDU…', '#ff6b59');
      this.hitPlayer(player, Math.round(c.dmgB * CLASH_MULT), boss.x, boss.y, c.bossType, 'crit');
      this.fx.attackAnim(c.bossType, player.x, player.y, c.bossMove);
    }
  }

  /**
   * Une pluie visée du Pokémon joué (Combat.aimed, aimedShot) tombe : chaque ennemi encore dedans,
   * dégâts calculés maintenant, recul depuis le centre. Le premier touché déclenche les dons ; rien
   * dessous : elle éclate au sol (et frappe l'arbre à baies qui s'y trouve).
   */
  private resolveZone(o: Strike, area: Area): void {
    const src = area.source;
    const r = area.shape.kind === 'circle' ? area.shape.r : 1;
    let first = true;
    for (const e of this.alive(this.enemies)) {
      if (!this.inArea(o, area.shape, e.x, e.y)) continue;
      const t = this.hooks.morph(o.type, e);
      const res = calculateDamage(src.pokemon!, e.pokemon!, area.power, t, area.cls, this.random);
      const dmg = Math.max(1, Math.round(res.damage * this.hooks.dmgOut(src, e)));
      this.hitEnemy(e, dmg, o.x, o.y, t, typeColor(t), !!o.final, res.crit ? 'crit' : kindFromMultiplier(res.effectiveness), true, t === o.type ? o.move : undefined, src, !first);
      if (first && o.final) this.hooks.onFinisher(src, e, dmg, this.enemies);
      first = false;
    }
    if (first) {
      this.fx.impact(o.x, o.y, o.color);
      this.fx.attackAnim(o.type, o.x, o.y, o.move);
      this.breakables(o.x, o.y, r);
    }
    // Les pics de l'arène sous la pluie (combat/fury.ts).
    this.fury.smash((x, y) => this.inArea(o, area.shape, x, y));
    if (src === this.player) this.addShake(first ? 0.04 : 0.1);
  }

  /** Une zone frappe : chaque membre dedans, dégâts selon sa propre défense ; l'animation couvre la forme. */
  private resolveArea(o: Strike, area: Area, team: readonly Actor[]): void {
    const src = area.source.pokemon!;
    for (const m of team) {
      if (!m.pokemon || m.pokemon.fainted || m.deathT >= 0 || !this.inArea(o, area.shape, m.x, m.y)) continue;
      if (this.random() < src.missChance) {
        this.fx.number('dodge', m.x, m.y);
        continue;
      }
      const res = calculateDamage(src, m.pokemon, area.power, o.type, area.cls, this.random);
      // Le recul part du centre du disque, ou du lanceur pour un rayon et un cône.
      this.hitPlayer(m, res.damage, o.x, o.y, o.type, res.crit ? 'crit' : 'player');
    }
    const me = this.player;
    if (me && !this.inArea(o, area.shape, me.x, me.y) && this.inArea(o, area.shape, me.dashFromX, me.dashFromY)) this.escaped(me);
    for (const [x, y] of areaPoints(o.x, o.y, area.shape)) this.fx.attackAnim(o.type, x, y, o.move);
    this.fx.impact(o.x, o.y, o.color);
    this.addShake(0.14);
  }

  private minRangeOk(player: Actor, enemies: readonly Actor[], slot: number): boolean {
    const rmin = this.minReach(player, slot);
    // (Un coup final part aussi de près : deux coups de base au contact l'ont préparé.)
    if (rmin <= 0 || this.finalReady(player, slot)) return true;
    return !this.alive(enemies).some((e) => Math.hypot(e.x - player.x, e.y - player.y) < rmin);
  }

  /** Point visé quand rien n'est à portée : devant le Pokémon, dans le sens de la marche ou du regard. */
  private swingPoint(player: Actor, input: InputSample, dist: number): { x: number; y: number } {
    let dx = input.mx;
    let dy = input.my;
    if (Math.hypot(dx, dy) < 0.5) {
      const a = (player.dir * Math.PI) / 4;
      dx = Math.sin(a);
      dy = Math.cos(a);
    }
    const len = Math.hypot(dx, dy) || 1;
    return { x: player.x + (dx / len) * dist, y: player.y + (dy / len) * dist };
  }

  /**
   * L'attaque de base d'un Pokémon : la moins puissante de celles de son type (22 décembre 2026 : Pikachu tapait au
   * Double Pied), si elle ne dépasse pas BASE_TYPE_MAX ; sinon de celles de sa spécialité (Pokemon.specialist), sinon de
   * toutes. `lone` : il n'a qu'elle, et finit donc avec. Emplacement -1 : aucune.
   */
  baseSlot(a: Actor): { slot: number; lone: boolean } {
    let slot = -1;
    let n = 0;
    const own = a.pokemon?.specialist;
    (a.pokemon?.moves ?? []).forEach((m, i) => {
      if (m.effect) return;
      n++;
      // (Une capacité sans puissance frappe au contact : jamais la base, sauf s'il n'a que ça.)
      const power = (i: number) => {
        const m = a.pokemon!.moves[i];
        if (!m.power) return Infinity;
        // (Sous BASE_POWER, toutes se valent : la plus forte d'abord, Éclair avant Frotte-Frimousse.)
        const worth = m.power >= BASE_POWER ? m.power : BASE_POWER + (BASE_POWER - m.power) / 100;
        if (m.power <= BASE_TYPE_MAX && a.pokemon!.types.includes(m.type)) return worth;
        return worth + (m.damageClass === own ? 1000 : 2000);
      };
      if (slot < 0 || power(i) < power(slot)) slot = i;
    });
    return { slot, lone: n < 2 };
  }

  /**
   * L'attaque de base passe en tête (22 décembre 2026 : « c'est quelle touche pour attaquer ? il faut que ce soit
   * logique ») : toujours la première touche, quel que soit le Pokémon ; les trois autres finissent. Refait quand ses
   * attaques changent, recharges comprises. Le HUD et les invités en ligne suivent par `movesVersion`.
   */
  private baseFirst(a: Actor): void {
    const mon = a.pokemon;
    if (!mon || mon.baseSorted === mon.movesVersion) return;
    const { slot } = this.baseSlot(a);
    if (slot > 0) {
      for (const list of [mon.moves, a.atk.moveCd, a.atk.moveCdMax] as unknown[][]) list.unshift(...list.splice(slot, 1));
      mon.movesVersion++;
      a.atk.selected = 0;
    }
    mon.baseSorted = mon.movesVersion;
  }

  /** Cette attaque partirait-elle en coup final ? (HUD, renderer.ts, banc) */
  finalReady(a: Actor, slot?: number): boolean {
    if (a.atk.elan < ELAN_FULL) return false;
    if (slot === undefined) return true;
    const move = a.pokemon?.moves[slot];
    const base = this.baseSlot(a);
    return !!move && !move.effect && (slot !== base.slot || base.lone);
  }

  /**
   * Le meilleur coup final du moment : parmi les attaques prêtes, celle qui ferait le plus mal à l'ennemi visible le plus
   * proche (puissance, type, défense visée). -1 si le coup final n'est pas prêt, ou si aucune ne lui ferait rien.
   * (Une estimation, sans calculateDamage : ses talents soignent ou embrasent la cible.)
   */
  bestFinal(a: Actor): number {
    const mon = a.pokemon;
    if (!mon || !this.finalReady(a)) return -1;
    let foe: Actor | null = null;
    let near = Infinity;
    for (const e of this.alive(this.enemies)) {
      const d = Math.hypot(e.x - a.x, e.y - a.y);
      if (!e.hidden && d < near) [foe, near] = [e, d];
    }
    let best = -1;
    let top = 0;
    mon.moves.forEach((_, i) => {
      if (!this.finalReady(a, i) || a.atk.moveCd[i] > 0) return;
      const { type, power, cls } = this.basis(a, i);
      const f = foe?.pokemon;
      const score = f ? (power * typeMultiplier(type, f.types)) / Math.max(1, cls === 'special' ? f.spDefense : f.defense) : power;
      if (score > top) [best, top] = [i, score];
    });
    return best;
  }

  /** TeamMember._attack */
  private attack(player: Actor, input: InputSample, enemies: readonly Actor[], slot: number): void {
    const mon = player.pokemon!;
    const move = mon.moves[slot];
    const own = player === this.player;
    if (own) this.sinceAttack = 0;
    if (move.effect) {
      this.useStatusMove(player, enemies, slot, move.effect);
      return;
    }
    const { type, power, cls } = this.basis(player, slot);

    const reach = this.reach(player, slot);
    const color = typeColor(type);
    const targets = this.alive(enemies);
    const led = own || !!player.remote;
    let finisher: boolean;
    let scale: number;
    // Part de la recharge de la capacité.
    let comboScale: number;
    if (led) {
      const base = this.baseSlot(player);
      const quick = slot === base.slot;
      // (Dans le vide, l'élan se garde.)
      finisher = this.finalReady(player, slot) && targets.some((e) => !e.hidden && Math.hypot(e.x - player.x, e.y - player.y) <= reach);
      scale = finisher ? ELAN_FINAL : quick ? (this.st.elan === 1 ? ELAN_SECOND : 1) : ELAN_COLD;
      comboScale = quick ? (finisher ? 1.15 : cls === 'special' ? BASE_CD_FAR : BASE_CD) : HEAVY_CD;
      this.st.charging = quick && !finisher;
      // Hors de sa spécialité, la base et le coup final frappent quand même avec sa meilleure statistique : un
      // Ectoplasma gagnait plus à répéter sa base qu'à finir au contact.
      if (quick || finisher) {
        const [off, best] = cls === 'special' ? [mon.spAttack, mon.attack] : [mon.attack, mon.spAttack];
        scale *= Math.max(1, best / Math.max(1, off));
      }
      if (finisher) this.st.elan = 0;
    } else {
      // Combo : il avance à chaque lancer, même dans le vide.
      this.st.comboStep = this.st.comboStep >= 3 ? 1 : this.st.comboStep + 1;
      this.st.comboT = COMBO_WINDOW;
      finisher = this.st.comboStep === 3;
      scale = COMBO_DMG[this.st.comboStep - 1];
      comboScale = finisher ? 1.15 : 0.42;
    }
    // (Une base de moins de BASE_POWER compte comme telle : Étreinte ou Ligotage, à 15, ne faisaient rien.)
    const dmgPower = (this.st.charging && led ? Math.max(BASE_POWER, power) : power) * scale;
    this.finalShot = led && finisher;

    // Un des ennemis à portée, le plus proche d'abord, peut esquiver d'un pas de côté. Pas une riposte
    // d'esquive parfaite, ni un coup final de joueur, ni souvent un coup de compagnon.
    if (this.foeDodge > 0 && this.world && !this.finalShot && mon.sureCrit <= RIPOSTE_TAIL) {
      const chance = this.foeDodge * (own || player.remote ? 1 : 0.5);
      const near = targets.map((e) => ({ e, d: Math.hypot(e.x - player.x, e.y - player.y) })).filter((n) => n.d <= reach).sort((a, b) => a.d - b.d);
      for (const { e } of near) if (e.brain?.react(player, chance, this.world)) break;
    }

    // La visée (tour du temple) : seul le Pokémon joué vise ; ses compagnons frappent comme avant.
    // Au contact, un joueur frappe devant lui, vers l'ennemi le plus proche : le croissant montre ce qu'il touche.
    const plan = this.aimed && own ? this.aimPlan(player, slot) : led && cls !== 'special' ? this.swingPlan(player, input, slot, reach, type) : null;
    const api = move.power > 0 ? move.api : undefined;
    let lock: number;
    if (plan && cls === 'special' && plan.kind !== 'zone' && this.tryClash(player, plan, dmgPower, type, api)) {
      lock = CLASH_TIME;
    } else if (plan && cls === 'special') {
      lock = this.aimedShot(player, plan, targets, reach, dmgPower, type, api);
    } else if (cls === 'special') {
      lock = this.rangedAttack(player, input, targets, reach, dmgPower, type, color, api);
    } else {
      lock = this.meleeAttack(player, input, targets, reach, dmgPower, type, cls, color, finisher, api, plan);
    }

    // Recharge, mise à l'échelle par la Vitesse : de ×0,6 (très rapide) à ×1,3 (très lent).
    const speedScale = Math.min(1.3, Math.max(0.6, 1 - (mon.speed - 60) / 300));
    this.finalShot = false;
    const cd = move.cooldown * speedScale * comboScale * this.hooks.cooldownMult(player);
    this.st.moveCd[slot] = cd;
    this.st.moveCdMax[slot] = cd;
    this.st.globalLock = GLOBAL_LOCK * Math.min(1.15, comboScale);
    // Coups 1-2 en mêlée : l'animation ne bride pas la chaîne (le tir, lui, garde son verrou, comme le jeu).
    this.st.actionLock = !finisher && cls !== 'special' ? Math.min(lock, COMBO_ANIM_LOCK) : lock;
    if (own) this.ringFlash = 1;
  }

  /**
   * Type, puissance et classe du coup de l'emplacement. Capacité sans puissance (Rugissement,
   * Charme…) : comme le jeu, elle frappe au contact avec le type et la puissance de la première.
   */
  private basis(player: Actor, slot: number): { type: string; power: number; cls: Move['damageClass'] } {
    const mon = player.pokemon!;
    const move = mon.moves[slot];
    if (move.power > 0) return { type: move.type, power: move.power, cls: move.damageClass };
    const first = mon.moves[0];
    return { type: first?.type ?? mon.types[0], power: first && first.power > 0 ? first.power : 40, cls: 'physical' };
  }

  /** Impose le sens visé (unitaire) jusqu'au prochain mouvement : le pilote du banc d'équilibrage. */
  aimAt(dx: number, dy: number): void {
    this.aimDx = dx;
    this.aimDy = dy;
    this.aimSet = true;
    this.aimStick = true;
  }

  /** Un ennemi qu'on peut viser : debout, visible, à portée `reach` du Pokémon joué. */
  private aimable(player: Actor, e: Actor | null, reach: number): e is Actor {
    return !!e && e.deathT < 0 && !!e.pokemon && !e.pokemon.fainted && !e.hidden && this.enemies.includes(e) && Math.hypot(e.x - player.x, e.y - player.y) <= reach + AREA_BODY;
  }

  /**
   * La cible accrochée (LOCK_SWITCH), à chaque pas : en marchant, l'ennemi le plus dans l'axe de la
   * marche la prend s'il l'est nettement plus que l'actuelle ; sinon on garde l'actuelle ; plus de
   * cible (tombée, hors de portée) : la plus proche. Portée : celle du coup choisi.
   */
  private updateLock(player: Actor, moving: boolean): void {
    const reach = player.pokemon?.moves[this.st.selected] ? this.reach(player, this.st.selected) : 0;
    const angle = (e: Actor) => {
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      return d < 0.05 ? 0 : Math.acos(Math.max(-1, Math.min(1, ((e.x - player.x) * this.aimDx + (e.y - player.y) * this.aimDy) / d)));
    };
    const cands = this.alive(this.enemies).filter((e) => this.aimable(player, e, reach));
    const held = this.aimable(player, this.locked, reach) ? this.locked : null;
    if (moving) {
      let best: Actor | null = null;
      let bestA = LOCK_SWITCH;
      for (const e of cands) {
        const a = angle(e);
        if (a <= bestA) [best, bestA] = [e, a];
      }
      if (best && best !== held && (!held || bestA + 0.15 < angle(held))) {
        this.locked = best;
        return;
      }
    }
    if (held) return;
    this.locked = cands.reduce<Actor | null>((a, e) => (!a || Math.hypot(e.x - player.x, e.y - player.y) < Math.hypot(a.x - player.x, a.y - player.y) ? e : a), null);
  }

  /**
   * Le coup visé que lancerait maintenant l'emplacement `slot` du Pokémon joué (Combat.aimed) :
   * sa forme selon la famille de la capacité (data/movestyles.ts), son sens après l'aide à la
   * visée, et l'ennemi qui l'attire. null pour une capacité de statut (soin, renforcement…),
   * qui ne se vise pas. Le renderer le dessine au sol ; attack le suit à la lettre.
   */
  aimPlan(player: Actor, slot: number): AimPlan | null {
    const move = player.pokemon?.moves[slot];
    if (!move || move.effect) return null;
    const { type, cls } = this.basis(player, slot);
    const api = move.power > 0 ? move.api : undefined;
    const style = styleOf(api, type, cls === 'special');
    const kind: AimKind =
      cls !== 'special'
        ? style === 'quake' || style === 'blast'
          ? 'around'
          : 'arc'
        : style === 'beam'
          ? 'beam'
          : style === 'stream' || style === 'wave'
            ? 'cone'
            : style === 'sky' || style === 'mind' || style === 'vortex' || style === 'quake'
              ? 'zone'
              : 'shot';
    const reach = this.reach(player, slot);
    let dx = this.aimDx;
    let dy = this.aimDy;
    // La cible accrochée d'abord (si ce coup-ci la porte) ; sinon l'aide sur le sens visé ; au clavier,
    // sinon le plus proche à portée de ce coup (une capacité au contact porte moins loin que l'accroche).
    const lock = !this.aimStick && this.aimable(player, this.locked, reach) ? this.locked : null;
    const target = kind === 'around' ? null : (lock ?? this.assist(player, dx, dy, reach) ?? (this.aimStick ? null : this.nearestIn(player, reach)));
    // Pas d'ennemi à portée : au clavier, le coup vise le pic le plus proche de l'arène (combat/fury.ts),
    // pour qu'on puisse le briser en tapant dessus.
    const toward = target ?? (kind === 'around' || this.aimStick ? null : this.fury.nearSpike(player.x, player.y, kind === 'cone' ? reach * CONE_REACH : reach));
    if (toward) {
      const d = Math.hypot(toward.x - player.x, toward.y - player.y);
      if (d > 0.05) {
        dx = (toward.x - player.x) / d;
        dy = (toward.y - player.y) / d;
      }
    }
    const plan: AimPlan = { kind, dx, dy, target, r: reach, half: 0, x: player.x, y: player.y };
    switch (kind) {
      case 'arc':
        plan.half = MELEE_ARC;
        break;
      case 'around':
        plan.half = Math.PI;
        break;
      case 'shot':
        plan.half = SHOT_HALF_W;
        break;
      case 'beam':
        plan.half = BEAM_HALF_W;
        break;
      case 'cone':
        plan.half = style === 'wave' ? WAVE_HALF : STREAM_HALF;
        plan.r = reach * CONE_REACH;
        break;
      case 'zone': {
        const d = toward ? Math.hypot(toward.x - player.x, toward.y - player.y) : Math.min(reach, ZONE_AHEAD);
        plan.r = style === 'quake' ? QUAKE_R : ZONE_R;
        plan.x = player.x + dx * d;
        plan.y = player.y + dy * d;
        break;
      }
    }
    return plan;
  }

  /**
   * L'ennemi que la visée (dx, dy) attire : visible, à portée, à moins de AIM_ASSIST de l'axe
   * (un peu plus de près : son corps compte), le plus dans l'axe d'abord, le plus près ensuite.
   */
  private assist(player: Actor, dx: number, dy: number, reach: number): Actor | null {
    let best: Actor | null = null;
    let bestScore = Infinity;
    for (const e of this.alive(this.enemies)) {
      if (e.hidden) continue;
      const rx = e.x - player.x;
      const ry = e.y - player.y;
      const d = Math.hypot(rx, ry);
      if (d > reach + AREA_BODY) continue;
      const ang = d < 0.05 ? 0 : Math.acos(Math.max(-1, Math.min(1, (rx * dx + ry * dy) / d)));
      if (ang > AIM_ASSIST + Math.atan2(AREA_BODY * 2, d)) continue;
      const score = ang + d * 0.03;
      if (score < bestScore) {
        best = e;
        bestScore = score;
      }
    }
    return best;
  }

  /** Le coup au contact d'un joueur hors de la visée : un arc (SWING_ARC) vers l'ennemi le plus proche, sinon devant lui ; tout autour pour Séisme. */
  private swingPlan(player: Actor, input: InputSample, slot: number, reach: number, type: string): AimPlan {
    const move = player.pokemon!.moves[slot];
    const style = styleOf(move.power > 0 ? move.api : undefined, type, false);
    const around = style === 'quake' || style === 'blast';
    const target = this.nearestIn(player, reach);
    const to = target ?? this.swingPoint(player, input, 1);
    const d = Math.hypot(to.x - player.x, to.y - player.y) || 1;
    return { kind: around ? 'around' : 'arc', dx: (to.x - player.x) / d, dy: (to.y - player.y) / d, target, r: reach, half: around ? Math.PI : SWING_ARC, x: player.x, y: player.y };
  }

  /** L'ennemi visible le plus proche à portée `reach`, ou null. */
  private nearestIn(player: Actor, reach: number): Actor | null {
    let best: Actor | null = null;
    let bd = Infinity;
    for (const e of this.alive(this.enemies)) {
      if (!this.aimable(player, e, reach)) continue;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < bd) [best, bd] = [e, d];
    }
    return best;
  }

  /** Un coup visé au contact touche-t-il `e` : dans l'arc et à portée, ou collé au Pokémon. */
  private inSwing(player: Actor, plan: AimPlan, e: { x: number; y: number }): boolean {
    const rx = e.x - player.x;
    const ry = e.y - player.y;
    const d = Math.hypot(rx, ry);
    if (d > plan.r) return false;
    if (plan.kind === 'around' || d <= MELEE_HUG) return true;
    const cos = (rx * plan.dx + ry * plan.dy) / d;
    return Math.acos(Math.max(-1, Math.min(1, cos))) <= plan.half + Math.atan2(AREA_BODY, d);
  }

  /**
   * Un tir visé (Combat.aimed) : le premier ennemi sur la trajectoire (tir), tous ceux du rayon ou
   * du cône, ou une pluie posée au sol qui frappe ce qui s'y trouve encore après ZONE_DELAY. Rien
   * sur la ligne : le coup part dans le vide, jusqu'au premier mur. Les dégâts de chaque cible sont
   * figés au tir, comme rangedAttack ; la première déclenche les dons (rebonds, échos), les
   * suivantes frappent en `extra` (ni on_hit, ni long gel).
   */
  private aimedShot(player: Actor, plan: AimPlan, targets: Actor[], reach: number, power: number, type: string, moveApi?: string): number {
    const { dx, dy } = plan;
    const startCell = Math.floor(player.y) * 4096 + Math.floor(player.x);
    const color = typeColor(type);
    this.face(player, player.x + dx, player.y + dy);
    const anim = () => player.playAction(['Shoot', 'Charge', 'Attack'], 0.4);
    if (plan.kind === 'zone') {
      this.strikes.push({
        hostile: false,
        area: { shape: { kind: 'circle', r: plan.r }, source: player, power, cls: 'special' },
        final: this.finalShot || undefined,
        target: null,
        x: plan.x,
        y: plan.y,
        fromX: player.x,
        fromY: player.y,
        startCell,
        t: 0,
        dur: ZONE_DELAY,
        type,
        move: moveApi,
        owner: player,
        power,
        color,
        damage: 0,
        kind: 'normal',
      });
      const at = { x: plan.x, y: plan.y };
      this.fx.moveCast(moveApi, type, true, () => player, () => at, ZONE_DELAY, power);
      return anim();
    }
    // Jusqu'où porte le coup : sa portée (plus courte pour un cône), ou le premier mur.
    const range = plan.kind === 'cone' ? plan.r : reach;
    const far = { x: player.x + dx * range, y: player.y + dy * range };
    const wall = this.world ? this.lineBlocked({ fromX: player.x, fromY: player.y, x: far.x, y: far.y, startCell } as Strike, this.world) : null;
    const len = wall ? Math.hypot(wall.x - player.x, wall.y - player.y) : range;
    const along = (e: Actor) => (e.x - player.x) * dx + (e.y - player.y) * dy;
    let hit: Actor[];
    if (plan.kind === 'cone') {
      const cone: AreaShape = { kind: 'cone', r: len, half: plan.half, dx, dy };
      hit = targets.filter((e) => this.inArea(player, cone, e.x, e.y));
    } else {
      hit = targets.filter((e) => {
        const a = along(e);
        return a >= -AREA_BODY && a <= len + AREA_BODY && Math.abs((e.x - player.x) * dy - (e.y - player.y) * dx) <= plan.half + AREA_BODY;
      });
    }
    hit.sort((a, c) => along(a) - along(c));
    if (plan.kind === 'shot') hit = hit.slice(0, 1);
    // Les pics de l'arène (combat/fury.ts) : tous ceux du rayon ou du souffle ; le tir, le premier
    // sur sa route avant l'ennemi qu'il touche.
    {
      const stop = plan.kind === 'shot' && hit.length ? along(hit[0]) : len;
      const at = (x: number, y: number) => (x - player.x) * dx + (y - player.y) * dy;
      const cone: AreaShape = { kind: 'cone', r: len, half: plan.half, dx, dy };
      const covers = (x: number, y: number) =>
        plan.kind === 'cone'
          ? this.inArea(player, cone, x, y)
          : at(x, y) >= -AREA_BODY && at(x, y) <= stop + AREA_BODY && Math.abs((x - player.x) * dy - (y - player.y) * dx) <= plan.half + AREA_BODY;
      this.fury.smash(covers, plan.kind === 'shot' ? 1 : Infinity, at);
    }
    const end = { x: player.x + dx * len, y: player.y + dy * len };
    const delay = (d: number) => (plan.kind === 'shot' ? STRIKE_DELAY - 0.04 + d / SHOT_SPEED : STRIKE_DELAY);
    const shots = hit.map((e, i) => this.shotAt(player, e, power, type, moveApi, startCell, delay(Math.max(0, along(e))), i > 0));
    if (!shots.length && plan.kind === 'shot') {
      // Dans le vide : jusqu'au bout de la portée, ou contre le mur (lineBlocked, à l'impact).
      const miss: Strike = { hostile: false, target: null, x: far.x, y: far.y, fromX: player.x, fromY: player.y, startCell, t: 0, dur: delay(reach), type, color, damage: 0, kind: 'normal', owner: player, move: moveApi, power };
      this.strikes.push(miss);
      this.fx.moveCast(moveApi, type, true, () => player, () => miss, miss.dur, power);
      return anim();
    }
    this.strikes.push(...shots);
    if (plan.kind === 'shot') {
      const s0 = shots[0];
      this.fx.moveCast(s0.move, s0.type, true, () => player, () => s0, s0.dur, power);
    } else {
      // Rayon et cône : un seul effet, jusqu'au bout de la portée (le rayon) ou aux trois quarts (le souffle).
      const tip = plan.kind === 'beam' ? end : { x: player.x + dx * len * 0.75, y: player.y + dy * len * 0.75 };
      this.fx.moveCast(moveApi, type, true, () => player, () => tip, STRIKE_DELAY, power);
      if (!shots.length) {
        this.fx.impact(tip.x, tip.y, color);
        this.breakables(tip.x, tip.y, 1.2);
      }
    }
    if (shots.length) this.shotBoons(player, shots[0], hit[0], targets, reach, power, type, moveApi, new Set(hit));
    return anim();
  }

  /** Un tir de `player` sur `e`, dégâts figés au tir (morphing, dons et facteur du coup compris). */
  private shotAt(player: Actor, e: Actor, power: number, type: string, moveApi: string | undefined, startCell: number, dur: number, extra: boolean): Strike {
    const t = this.hooks.morph(type, e);
    const res = calculateDamage(player.pokemon!, e.pokemon!, power, t, 'special', this.random);
    return {
      hostile: false,
      target: e,
      x: e.x,
      y: e.y,
      fromX: player.x,
      fromY: player.y,
      startCell,
      t: 0,
      dur,
      type: t,
      color: typeColor(t),
      move: t === type ? moveApi : undefined,
      power,
      damage: Math.max(1, Math.round(res.damage * this.hooks.dmgOut(player, e) * this.hitScale)),
      kind: res.crit ? 'crit' : kindFromMultiplier(res.effectiveness),
      owner: player,
      extra: extra || undefined,
      final: (this.finalShot && !extra) || undefined,
    };
  }

  /**
   * TeamMember._use_status_move : hors combo, animation de concentration
   * (Charge) plutôt qu'une frappe, éclat vert, recharge propre à la capacité.
   */
  private useStatusMove(player: Actor, enemies: readonly Actor[], slot: number, effect: MoveEffect): void {
    const mon = player.pokemon!;
    const move = mon.moves[slot];
    switch (effect.kind) {
      case 'buff':
        for (const [stat, mult] of effect.stats) mon.applyBuff(stat, mult, BUFF_TIME);
        this.fx.attackAnim('fx_boost', player.x, player.y);
        sfx(effect.stats.some(([, m]) => m >= 1) ? 'statUp' : 'statDown');
        this.fx.number('buff', player.x, player.y, 0, effect.stats.map(([st, m]) => `${BUFF_LABEL[st]} ${m >= 1 ? '↑' : '↓'}`).join(' '));
        break;
      case 'debuff': {
        // Tous les sauvages à portée de la capacité, cachés compris (c'est un cri, pas un tir).
        const reach = this.reach(player, slot);
        sfx('statDown');
        for (const e of this.alive(enemies)) {
          if (Math.hypot(e.x - player.x, e.y - player.y) > reach) continue;
          e.pokemon!.applyBuff(effect.stat, effect.mult, BUFF_TIME);
          e.brain?.provoke();
          this.fx.attackAnim(move.type, e.x, e.y, move.api);
          this.fx.number('debuff', e.x, e.y, 0, `${BUFF_LABEL[effect.stat]} ↓`);
        }
        break;
      }
      case 'status': {
        let best: Actor | null = null;
        let bestD = Math.min(player.reachCap, STATUS_MOVE_RANGE);
        for (const e of this.alive(enemies)) {
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (!e.hidden && d <= bestD) {
            best = e;
            bestD = d;
          }
        }
        if (best) {
          // Endormir ne réussit qu'une fois sur deux (retour du 27 novembre 2026 : « les coups qui
          // endorment dès le début, c'est super abusé ; une chance sur deux ») : Poudre Dodo et
          // Berceuse figeaient à coup sûr n'importe quel sauvage, dès la première salle. Un Pokémon
          // de champion dort moitié moins longtemps (BoonHooks.inflict), comme sous un don.
          if (effect.status === 'sleep' && this.random() >= SLEEP_MOVE_CHANCE) this.fx.number('dodge', best.x, best.y, 0, 'RATÉ');
          else this.hooks.inflict(best, effect.status);
          best.brain?.provoke();
          this.fx.attackAnim(move.type, best.x, best.y, move.api);
          this.face(player, best.x, best.y);
        }
        break;
      }
      case 'heal': {
        const gained = mon.heal(effect.pct);
        this.fx.attackAnim('fx_heal', player.x, player.y);
        this.fx.number('heal', player.x, player.y, 0, `+${gained} PV`);
        break;
      }
      case 'protect':
        player.protectT = Math.max(player.protectT, effect.dur);
        sfx('protect');
        this.fx.impact(player.x, player.y, '#8cd9ff');
        break;
      case 'cleanse':
        mon.status = null;
        this.fx.attackAnim('fx_heal', player.x, player.y);
        break;
      case 'weather':
        this.fx.attackAnim(move.type, player.x, player.y, move.api);
        this.weatherMove(effect.weather, player);
        break;
    }
    const speedScale = Math.min(1.3, Math.max(0.6, 1 - (mon.speed - 60) / 300));
    const cd = move.cooldown * speedScale * this.hooks.cooldownMult(player);
    this.st.moveCd[slot] = cd;
    this.st.moveCdMax[slot] = cd;
    this.st.globalLock = GLOBAL_LOCK;
    this.st.actionLock = player.playAction(['Charge', 'Attack'], 0.5);
    player.flash = { color: '#8cff8c', t: 0.12, dur: 0.12, alpha: 0.5 };
    if (player === this.player) this.ringFlash = 1;
  }

  private meleeAttack(
    player: Actor,
    input: InputSample,
    targets: Actor[],
    reach: number,
    power: number,
    type: string,
    cls: string,
    color: string,
    finisher: boolean,
    /** Capacité lancée : sa propre planche d'animation, s'il y en a une. */
    moveApi?: string,
    /** Coup visé (Combat.aimed) : l'arc devant soi, ou le disque de Séisme ; sinon tout le disque. */
    plan: AimPlan | null = null,
  ): number {
    const hit = plan ? targets.filter((e) => this.inSwing(player, plan, e)) : targets.filter((e) => Math.hypot(e.x - player.x, e.y - player.y) <= reach);
    if (plan) this.fx.swing(type, player.x, player.y, plan.dx, plan.dy, plan.r, plan.half, moveApi);
    // Les pics de l'arène dans le coup (combat/fury.ts) en prennent un aussi.
    this.fury.smash((x, y) => (plan ? this.inSwing(player, plan, { x, y }) : Math.hypot(x - player.x, y - player.y) <= reach));
    let aimX = 0;
    let aimY = 0;
    if (hit.length && plan?.kind === 'arc') {
      // Coup visé : la fente suit la visée, pas le barycentre.
      aimX = player.x + plan.dx;
      aimY = player.y + plan.dy;
    } else if (hit.length) {
      // Fente vers le barycentre des cibles touchées.
      aimX = hit.reduce((s, e) => s + e.x, 0) / hit.length;
      aimY = hit.reduce((s, e) => s + e.y, 0) / hit.length;
    }
    if (hit.length) {
      let first = 0;
      for (const e of hit) {
        // Morphing : une attaque Normal prend le type le plus efficace contre chaque cible.
        const t = this.hooks.morph(type, e);
        const res = calculateDamage(player.pokemon!, e.pokemon!, power, t, cls, this.random);
        const dmg = Math.max(1, Math.round(res.damage * this.hooks.dmgOut(player, e) * this.hitScale));
        if (!first) first = dmg;
        this.hitEnemy(e, dmg, player.x, player.y, t, t === type ? color : typeColor(t), finisher, res.crit ? 'crit' : kindFromMultiplier(res.effectiveness), false, t === type ? moveApi : undefined, player);
        if (cls !== 'special') this.contactTalent(player, e);
        // L'effet de la capacité sur chaque cible : crocs, griffes, poing…
        this.fx.moveCast(t === type ? moveApi : undefined, t, false, () => player, () => e, 0, power, this.faint(player));
      }
      if (player === this.player) {
        this.addShake(finisher ? 0.22 : 0.05);
        if (finisher) this.freeze(0.075);
      }
      // Les dons de finisher, pour chaque membre (compagnons et invités compris).
      if (finisher) this.hooks.onFinisher(player, hit[0], first, this.enemies);
    } else {
      // Pas d'ennemi à portée : un arbre à baies tout près prend le coup (sa
      // case est bloquée, on se tient au moins à une case de son centre).
      const ahead = plan && plan.kind !== 'around' ? { x: player.x + plan.dx * Math.min(reach, 2), y: player.y + plan.dy * Math.min(reach, 2) } : null;
      const p = this.breakables(player.x, player.y, Math.max(reach, 1.4)) ?? ahead ?? this.swingPoint(player, input, Math.min(reach, 2));
      aimX = p.x;
      aimY = p.y;
      if (!this.faint(player)) this.fx.attackAnim(type, aimX, aimY, moveApi, false, true);
      this.fx.moveCast(moveApi, type, false, () => player, () => p, 0, power, this.faint(player));
    }
    this.face(player, aimX, aimY);
    const dx = aimX - player.x;
    const dy = aimY - player.y;
    const len = Math.hypot(dx, dy) || 1;
    player.lunge = { dx: (dx / len) * 0.9, dy: (dy / len) * 0.9, t: 0 };
    player.flash = { color: '#ffffff', t: 0.1, dur: 0.1, alpha: 0.55 };
    return player.playAction(['Attack'], 0.4);
  }

  private rangedAttack(player: Actor, input: InputSample, targets: Actor[], reach: number, power: number, type: string, color: string, moveApi?: string): number {
    let best: Actor | null = null;
    let bestD = reach;
    for (const e of targets) {
      // Un sauvage caché dans l'herbe n'est pas visé (TeamMember.gd:1398-1399).
      if (e.hidden) continue;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d <= bestD) {
        best = e;
        bestD = d;
      }
    }
    const startCell = Math.floor(player.y) * 4096 + Math.floor(player.x);
    const strike: Strike = { hostile: false, target: best, x: 0, y: 0, fromX: player.x, fromY: player.y, startCell, t: 0, dur: STRIKE_DELAY, type, color, damage: 0, kind: 'normal', owner: player };
    if (best) {
      // Dégâts, critique et sorte de chiffre sont figés au tir (TeamMember.gd:1785-1794).
      strike.type = this.hooks.morph(type, best);
      strike.color = typeColor(strike.type);
      const res = calculateDamage(player.pokemon!, best.pokemon!, power, strike.type, 'special', this.random);
      strike.damage = Math.max(1, Math.round(res.damage * this.hooks.dmgOut(player, best) * this.hitScale));
      strike.kind = res.crit ? 'crit' : kindFromMultiplier(res.effectiveness);
      strike.x = best.x;
      strike.y = best.y;
      this.face(player, best.x, best.y);
    } else {
      // Pas d'ennemi : le tir vise l'arbre à baies le plus proche, comme le
      // corps à corps (sinon il part droit devant, dans l'une des huit
      // directions, et passe à côté du tronc d'une case). Il bute sur sa case
      // bloquée (lineBlocked) et le frappe.
      const p = this.breakableNear(player.x, player.y, Math.min(reach, 7)) ?? this.swingPoint(player, input, Math.min(reach, 7));
      strike.x = p.x;
      strike.y = p.y;
      this.face(player, p.x, p.y);
    }
    // Morphing a pu changer le type : la planche propre à la capacité ne vaut que pour son type d'origine.
    if (strike.type === type) strike.move = moveApi;
    strike.power = power;
    if (this.finalShot && best) strike.final = true;
    this.strikes.push(strike);
    // Le rayon, le projectile ou le souffle part du tireur et suit la marque (qui suit la cible).
    this.fx.moveCast(strike.move, strike.type, true, () => player, () => strike, STRIKE_DELAY, power, this.faint(player));
    if (best) this.shotBoons(player, strike, best, targets, reach, power, type, moveApi);
    return player.playAction(['Shoot', 'Charge', 'Attack'], 0.4);
  }

  /**
   * Les dons d'un tir qui touche `best` : Surtension (le tir rebondira à l'impact) et Écho (des
   * tirs en plus vers d'autres ennemis à portée). `skip` : ceux que le coup touche déjà (rayon,
   * cône visés), que l'Écho laisse aux autres.
   */
  private shotBoons(player: Actor, strike: Strike, best: Actor, targets: Actor[], reach: number, power: number, type: string, moveApi: string | undefined, skip?: ReadonlySet<Actor>): void {
    const boons = this.run?.boons;
    if (boons) {
      // Surtension : le tir rebondira à l'impact (updateStrikes), un rebond par rareté.
      if (boons.has('elec_split')) strike.chain = { left: extraShots(boons.owned.get('elec_split')), hit: new Set([best]), scale: this.hitScale };
      // Écho : des tirs en plus, chacun vers un autre ennemi à portée, du plus proche au plus loin.
      if (boons.has('psy_echo')) {
        const others = targets
          .filter((e) => e !== best && !skip?.has(e) && !e.hidden && Math.hypot(e.x - player.x, e.y - player.y) <= reach)
          .sort((a, c) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(c.x - player.x, c.y - player.y))
          .slice(0, extraShots(boons.owned.get('psy_echo')));
        for (const e of others) {
          const t = this.hooks.morph(type, e);
          const res = calculateDamage(player.pokemon!, e.pokemon!, power, t, 'special', this.random);
          const echo: Strike = {
            ...strike,
            target: e,
            x: e.x,
            y: e.y,
            type: t,
            color: typeColor(t),
            move: t === type ? moveApi : undefined,
            damage: Math.max(1, Math.round(res.damage * this.hooks.dmgOut(player, e) * this.hitScale * ECHO_RATIO)),
            kind: res.crit ? 'crit' : kindFromMultiplier(res.effectiveness),
            extra: true,
            final: undefined,
            chain: undefined,
          };
          this.strikes.push(echo);
          this.fx.moveCast(echo.move, echo.type, true, () => player, () => echo, STRIKE_DELAY, power, true);
          boons.fire('psy_echo');
        }
      }
    }
  }

  private face(a: Actor, x: number, y: number): void {
    if (Math.hypot(x - a.x, y - a.y) > 0.05) a.dir = dirFromVector(x - a.x, y - a.y);
  }

  private updateStrikes(dt: number, world: WorldMap, team: readonly Actor[]): void {
    // Rebonds nés pendant ce pas : ajoutés après le tri (filter ne verrait pas ce qu'on pousserait).
    const spawned: Strike[] = [];
    this.strikes = this.strikes.filter((o) => {
      if (o.area) {
        // Le lanceur est tombé : sa zone s'éteint sans frapper.
        if (o.area.source.deathT >= 0 || !o.area.source.pokemon) return false;
        o.t += dt;
        if (o.t < o.dur) return true;
        if (o.hostile) this.resolveArea(o, o.area, team);
        else this.resolveZone(o, o.area);
        return false;
      }
      const t = o.target;
      const alive = !!t && !!t.pokemon && !t.pokemon.fainted && t.deathT < 0;
      // Un coup de l'équipe suit sa cible ; si elle tombe entre-temps, il finit dans le vide.
      if (!o.hostile && t && alive) {
        o.x = t.x;
        o.y = t.y;
      }
      o.t += dt;
      if (o.t < o.dur) return true;
      const wall = this.lineBlocked(o, world);
      if (wall) {
        this.fx.impact(wall.x, wall.y, o.color);
        // Un tir de l'équipe qui bute sur un arbre à baies le frappe.
        if (!o.hostile) this.breakables(wall.x, wall.y, 0.9);
        return false;
      }
      if (o.hostile && t && alive && Math.hypot(t.x - o.x, t.y - o.y) <= ENEMY_STRIKE_RADIUS) {
        if (o.kind === 'dodge') this.fx.number('dodge', t.x, t.y);
        else this.hitPlayer(t, o.damage, o.fromX, o.fromY, o.type, o.kind);
        this.fx.attackAnim(o.type, t.x, t.y, o.move, this.faint(t), this.faint(t));
      } else if (o.hostile && t && alive && o.kind !== 'dodge' && Math.hypot(t.dashFromX - o.x, t.dashFromY - o.y) <= ENEMY_STRIKE_RADIUS) {
        this.fx.impact(o.x, o.y, o.color);
        this.fx.attackAnim(o.type, o.x, o.y, o.move);
        this.escaped(t);
      } else if (!o.hostile && t && alive) {
        this.hitEnemy(t, o.damage, o.fromX, o.fromY, o.type, o.color, !!o.final, o.kind, true, o.move, o.owner ?? null, o.extra);
        if (o.final && o.owner) {
          if (o.owner === this.player) {
            this.addShake(0.22);
            this.freeze(0.075);
          }
          this.hooks.onFinisher(o.owner, t, o.damage, this.enemies);
        }
        // Tempête de Feu (duo Électhor + Sulfura) : les rebonds enflamment ce qu'ils touchent.
        if (o.extra && o.chain && this.run?.boons.has('duo_firestorm') && this.hooks.inflict(t, 'burn')) this.run.boons.fire('duo_firestorm');
        const next = o.chain && o.chain.left > 0 ? this.bounce(o, t) : null;
        if (next) spawned.push(next);
      } else {
        // (Personne au bout : un petit éclat suffit.)
        this.fx.impact(o.x, o.y, o.color, 0, 1, true);
        if (!o.hostile) this.breakables(o.x, o.y, 0.9);
      }
      return false;
    });
    this.strikes.push(...spawned);
  }

  /**
   * Surtension : le tir `o` vient de frapper `from` ; il repart vers l'ennemi le plus proche qu'il
   * n'a pas encore touché (5,5 cases au plus), avec l'attaque elle-même (sa planche, son type) et
   * 60 % de la force du coup d'avant, efficacité du type recalculée contre la nouvelle cible.
   */
  private bounce(o: Strike, from: Actor): Strike | null {
    const chain = o.chain!;
    const owner = o.owner;
    if (!owner?.pokemon || owner.deathT >= 0) return null;
    let next: Actor | null = null;
    let bestD = 5.5;
    for (const e of this.alive(this.enemies)) {
      if (e.hidden || chain.hit.has(e)) continue;
      const d = Math.hypot(e.x - from.x, e.y - from.y);
      if (d <= bestD) {
        next = e;
        bestD = d;
      }
    }
    if (!next) return null;
    chain.hit.add(next);
    const scale = chain.scale * CHAIN_RATIO;
    const res = calculateDamage(owner.pokemon, next.pokemon!, o.power ?? 40, o.type, 'special', this.random);
    const strike: Strike = {
      ...o,
      target: next,
      x: next.x,
      y: next.y,
      fromX: from.x,
      fromY: from.y,
      startCell: Math.floor(from.y) * 4096 + Math.floor(from.x),
      t: 0,
      // Un rebond file plus vite que le tir de départ : la chaîne se lit d'un trait.
      dur: 0.1,
      damage: Math.max(1, Math.round(res.damage * this.hooks.dmgOut(owner, next) * scale)),
      kind: res.crit ? 'crit' : kindFromMultiplier(res.effectiveness),
      extra: true,
      final: undefined,
      chain: { left: chain.left - 1, hit: chain.hit, scale },
    };
    const at = { x: from.x, y: from.y };
    this.fx.moveCast(strike.move, strike.type, true, () => at, () => strike, strike.dur, o.power ?? 40, true);
    this.run?.boons.fire('elec_split');
    return strike;
  }

  /**
   * Un tronc, un rocher ou un mur entre le tireur et la marque arrête le coup
   * (Projectile.gd:119-123, que l'orbe vérifiait en vol) : on renvoie le point
   * d'arrêt, ou null si la voie est libre.
   */
  private lineBlocked(o: Strike, world: WorldMap): { x: number; y: number } | null {
    const len = Math.hypot(o.x - o.fromX, o.y - o.fromY);
    const steps = Math.ceil(len / 0.25);
    for (let i = 1; i <= steps; i++) {
      const x = o.fromX + ((o.x - o.fromX) * i) / steps;
      const y = o.fromY + ((o.y - o.fromY) * i) / steps;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      if (cy * 4096 + cx === o.startCell || cx < 0 || cy < 0 || cx >= world.w || cy >= world.h) continue;
      const c = cy * world.w + cx;
      if (world.blocked[c] && !world.water[c]) return { x, y };
    }
    return null;
  }

  /** EnemyAI.take_damage (+ stagger_from pour le finisher). */
  /**
   * `ranged` : attaque spéciale (null pour un coup qui ne vient pas d'une attaque) ;
   * `by` : le membre qui frappe — ses coups déclenchent les dons de l'équipe ;
   * seuls ceux du Pokémon joué figent l'écran. `extra` : rebond ou tir d'Écho
   * (pas de on_hit).
   */
  private hitEnemy(e: Actor, damage: number, fromX: number, fromY: number, type: string, color: string, finisher: boolean, kind: NumberKind, ranged: boolean | null, moveApi?: string, by: Actor | null = null, extra = false): void {
    // En pleine entrée en puissance : le coup (déjà parti) se perd.
    if (e.intro) return;
    // En plein pas de côté : manqué.
    if (e.hopT > 0) {
      this.fx.number('dodge', e.x, e.y);
      return;
    }
    // Mené par un joueur (celui de cet écran, ou un invité).
    const led = !by || by === this.player || !!by.remote;
    this.dealtBy(by, Math.min(damage, e.pokemon?.hp ?? 0));
    const fatal = this.dealt(e, damage);
    if (by) e.hitBy.add(by);
    // Une attaque de base qui touche donne un cran d'élan (un seul, même sur plusieurs ennemis).
    if (by && led && !extra && ranged !== null && by.atk.charging) {
      by.atk.charging = false;
      by.atk.elan = Math.min(ELAN_FULL, by.atk.elan + 1);
      by.atk.elanT = ELAN_TIME;
    }
    // La riposte d'une esquive parfaite s'use au premier coup qui porte.
    if (by && by === this.player && kind === 'crit' && by.pokemon) by.pokemon.sureCrit = Math.min(by.pokemon.sureCrit, RIPOSTE_TAIL);
    // Un Pokémon de champion ne joue pas la douleur (voir knockbackMult).
    const boss = e.role !== 'wild';
    if (!boss) e.playAction(['Hurt'], 0.3);
    e.flash = { color: '#ff4d4d', t: 0.12, dur: 0.12, alpha: 0.65 };
    let dx = e.x - fromX;
    let dy = e.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    e.brain?.provoke();
    // Le finisher brise l'anticipation en cours ; un coup normal ne repousse pas un sauvage qui prépare son attaque.
    const breaks = finisher && led && e.braceT <= 0;
    if (breaks) {
      e.brain?.cancelWindup();
      e.brain?.rally();
      e.braceT = BRACE_TIME;
    }
    const windingUp = (e.brain?.windupLeft() ?? 0) > 0;
    // Un rebond ou un tir d'Écho ne repousse pas : il éparpillait la Horde loin du Pokémon (le banc
    // la mesurait plus lente à vider avec Écho qu'avec rien).
    if (!boss && !extra && (breaks || (!fatal && e.poiseT <= 0 && !windingUp))) {
      e.brain?.interrupt();
      const v = (breaks ? STAGGER : KNOCKBACK) * this.knockbackMult(e);
      e.kbVx = dx * v;
      e.kbVy = dy * v;
      e.kbT = breaks ? STAGGER_TIME : KNOCKBACK_TIME;
      e.poiseT = POISE_TIME;
    }
    // « Trop bordélique, plein d'effets de partout » (22 décembre 2026) : la grande planche et l'éclat entier sont
    // pour le coup final. Un coup ordinaire n'a qu'un petit éclat ; celui d'un compagnon, ni planche, ni bruit de
    // capacité, ni chiffre.
    const loud = finisher && led;
    this.fx.impact(e.x - dx * 0.35, e.y - dy * 0.35, color, dx, dy, !loud);
    if (led) this.fx.attackAnim(type, e.x, e.y, moveApi, false, !loud);
    if (led) this.fx.number(kind, e.x, e.y, damage);
    // Le « pac » des jeux selon l'efficacité, coup fatal compris (le cri du K.O. suit, dans kill).
    sfx(kind === 'super' || kind === 'crit' ? 'hitSuper' : kind === 'weak' || kind === 'immune' ? 'hitWeak' : 'hit', led ? 0 : -8);
    const own = by === this.player;
    if (own) {
      const share = damage / Math.max(1, e.pokemon?.maxHp ?? damage);
      const t = extra ? HITSTOP_EXTRA : HITSTOP_MIN + HITSTOP_SPAN * Math.min(1, share * 3);
      this.freeze(fatal ? Math.max(t, 0.09) : t);
    }
    if (!fatal) {
      // Un don peut imposer le statut (Braises, Souffle Gelé, Cauchemar) ; sinon le type le monte.
      const forced = this.run ? forcedStatus(this.run.boons, this.random) : null;
      if (forced) this.hooks.inflict(e, forced, true);
      else {
        // Mené par un joueur, seul le coup final porte l'effet de son type : les coups de base ne font que frapper.
        const kind = by && led && ranged !== null ? (finisher ? this.buildStatus(e, type, FINAL_BUILD, FINAL_WINDOW) : null) : this.buildStatus(e, type);
        if (kind && this.hooks.inflict(e, kind)) this.statusWord(e, kind);
      }
    }
    if (ranged !== null && by && !extra) this.hooks.onHit(by, e, damage, ranged, this.enemies);
    if (fatal) this.kill(e, by);
  }

  /**
   * `by` : le membre qui achève ; null pour un statut ou un don. L'XP va à
   * chaque membre encore debout qui a touché le sauvage, montant plein (la
   * règle du multijoueur du jeu, CombatArena.gd:2396-2408 : « si un Pokémon
   * attaque un ennemi et que le partenaire l'achève, les deux doivent recevoir
   * de l'XP ») ; personne ne l'a touché : au Pokémon joué.
   */
  private kill(e: Actor, by: Actor | null = null): void {
    if (e.deathT >= 0) return;
    e.brain?.cancelWindup();
    e.hidden = false;
    e.deathT = 0;
    e.kbT = 0;
    // Le jumeau et son as tombent ensemble.
    if (e.partner && e.partner.deathT < 0) this.kill(e.partner, by);
    this.fx.poof(e.x, e.y);
    this.addShake(0.05);
    // Écart voulu : le cri du Pokémon qui tombe, plus grave (les jeux) ; un
    // Pokémon de champion y ajoute le bruit du K.O., comme en combat de dresseur.
    if (e.role !== 'wild') sfx('faint');
    cry(e.speciesId, e.role === 'wild' ? -5 : 0, 0.85);
    this.defeated(e);
    if (!this.player) return;
    // Les dons de K.O. (Colère du Volcan, Vide, Ascendant…) partent de celui qui achève, ou du Pokémon mené.
    this.hooks.onKill(by ?? this.player, e, this.enemies);
    // XP : niveau de l'ennemi × 12 (EnemyAI.gd:1365), augmentée par Cendres.
    if (!e.pokemon || !this.givesXp) return;
    const xp = Math.max(1, Math.floor(e.pokemon.level * XP_MULTIPLIER * this.hooks.xpMult()));
    const earners = new Set(e.hitBy);
    if (by) earners.add(by);
    if (!earners.size) earners.add(this.player);
    for (const m of earners) {
      const mon = m.pokemon;
      if (!mon || mon.fainted || m.deathT >= 0) continue;
      void mon.addXp(xp).then((n) => {
        if (!n) return;
        this.fx.attackAnim('fx_boost', m.x, m.y);
        this.fx.number('buff', m.x, m.y, 0, `Niv. ${mon.level} !`);
        sfx('levelup');
        this.levelUp(m);
      });
    }
  }

  /**
   * TeamMember.take_damage : pas d'i-frames, chaque coup porte. Le Pokémon
   * joue « Hurt », flashe en rouge, et toute la scène se fige 0,05 s ; la
   * secousse de 0,12 est celle que l'attaquant demande (EnemyAI.gd:1150-1151).
   */
  hitPlayer(player: Actor, damage: number, fromX: number, fromY: number, type: string, kind: NumberKind = 'player'): void {
    const mon = player.pokemon;
    // (Au fond d'un trou de l'arène, rien ne l'atteint : la chute coûte déjà ses PV.)
    if (!mon || mon.fainted || player.deathT >= 0 || player.evolve || player.fall || player.trapped) return;
    const own = player === this.player;
    // Un Pokémon mené par un joueur : celui de cet écran, ou celui d'un invité en ligne.
    const led = own || !!player.remote;
    // Esquivé : en plein dash (et juste après, Ombre Portée comprise), sous Abri, ou par chance (Reflet).
    const dashing = player.dashT > 0 || (led && player.sinceDash < DASH_IFRAMES_AFTER + this.hooks.dashGrace());
    if (dashing || player.protectT > 0 || this.random() < mon.dodgeChance) {
      if (dashing && own && this.perfectCd <= 0) this.perfectDodge(player);
      else this.fx.number('dodge', player.x, player.y);
      if (dashing && led) this.hooks.onDodgedByDash(player, damage, this.enemies);
      return;
    }
    // Dette double le coup, l'Armure de Givre (de ce Pokémon) en absorbe une part.
    damage = this.hooks.dmgIn(player, damage);
    if (damage <= 0) {
      this.fx.number('dodge', player.x, player.y, 0, 'ABSORBÉ');
      return;
    }
    this.taken(player, Math.min(damage, mon.hp));
    mon.hp = Math.max(0, mon.hp - damage);
    // Un compagnon touché sonne plus bas que le Pokémon joué (TeamMember.gd:1966) ;
    // les deux un peu plus graves que les coups portés, pour les distinguer à l'oreille.
    sfx('hurt', own ? 0 : -6, own ? 0.9 : 0.85);
    player.playAction(['Hurt'], 0.3);
    player.flash = { color: '#ff4d4d', t: 0.15, dur: 0.15, alpha: 0.65 };
    const len = Math.hypot(player.x - fromX, player.y - fromY) || 1;
    this.fx.impact(player.x, player.y, '#ff6b59', (player.x - fromX) / len, (player.y - fromY) / len, !led);
    player.dodgeStreak = 0;
    if (led) player.atk.elan = Math.max(0, player.atk.elan - 1);
    // (Les PV des compagnons se lisent dans l'équipe : pas de chiffre sur eux.)
    if (led) this.fx.number(kind, player.x, player.y, damage);
    if (own) {
      this.freeze(0.05);
      this.addShake(0.12);
      this.hurt();
    }
    // Phénix, Souhait, Renaissance peuvent encore empêcher le K.O. de n'importe quel membre ; Épines renvoie.
    this.hooks.onHurt(player, damage, this.enemies, led);
    const status = mon.fainted ? null : this.buildStatus(player, type);
    if (status && mon.applyStatus(status)) this.statusWord(player, status);
    if (mon.fainted) {
      // Sacrifice (duo Mew + Darkrai) : le Pokémon joué absorbe la force du compagnon tombé.
      if (!own) this.hooks.onCompanionDown();
      sfx('faint', own ? 0 : -4);
      cry(player.speciesId, own ? 0 : -4, 0.85);
      player.deathT = 0;
      player.atk.comboStep = 0;
      if (own) this.addShake(0.2);
    }
  }

  /**
   * Un coup de `type` sur `a` : un de plus dans sa série (STATUS_BUILD) ; le statut à poser quand la
   * série est complète (elle repart de zéro), null sinon. Un statut déjà là laisse la série monter.
   */
  private buildStatus(a: Actor, type: string, hits = 1, window = STATUS_WINDOW): Status | null {
    const rule = STATUS_BUILD[type];
    if (!rule) return null;
    let s = a.statusBuild.get(type);
    if (!s || this.clock - s.t0 > window) a.statusBuild.set(type, (s = { n: 0, t0: this.clock }));
    s.n += hits;
    if (s.n < rule[1]) return null;
    a.statusBuild.delete(type);
    return rule[0];
  }

  /** Le statut qui prend, écrit en gros au-dessus du Pokémon, à sa couleur. */
  private statusWord(a: Actor, kind: Status): void {
    this.fx.number('debuff', a.x, a.y - 0.4, 0, STATUS_WORD[kind], STATUS[kind].color);
  }

  /**
   * Une attaque vient de frapper là d'où le dash de `a` l'a emporté : parti depuis moins de PERFECT_WINDOW s,
   * c'est une esquive parfaite. Le Pokémon joué seulement, comme perfectDodge (enemy.ts l'appelle pour un coup
   * de mêlée dans le vide).
   */
  escaped(a: Actor): void {
    if (a !== this.player || a.dashAge > PERFECT_WINDOW || this.perfectCd > 0) return;
    if (a.deathT >= 0 || !a.pokemon || a.pokemon.fainted || a.evolve || a.fall || a.trapped) return;
    this.perfectDodge(a);
  }

  /** La riposte d'une esquive parfaite, prête à partir : ce qu'il en reste, de 1 à 0 (renderer.ts). */
  get riposte(): number {
    const mon = this.player?.pokemon;
    return mon && mon.sureCrit > RIPOSTE_TAIL ? Math.min(1, mon.sureCrit / PERFECT_CRIT) : 0;
  }

  /**
   * Esquive parfaite : le temps ralentit (main.ts lit `slowmo`), une charge de dash revient, et le
   * prochain coup porté sera critique (la riposte). « PARFAIT ! » en doré.
   */
  private perfectDodge(player: Actor): void {
    this.perfectCd = PERFECT_COOLDOWN;
    this.slowmo = SLOWMO_TIME;
    player.dashCharges = Math.min(player.dashMax, player.dashCharges + 1);
    player.dodgeStreak++;
    // Le coup final est prêt, et toutes les attaques avec lui.
    player.atk.elan = ELAN_FULL;
    player.atk.elanT = ELAN_TIME;
    player.atk.moveCd.fill(0);
    const mon = player.pokemon;
    if (mon) mon.sureCrit = Math.max(mon.sureCrit, PERFECT_CRIT);
    this.fx.number('dodge', player.x, player.y, 0, player.dodgeStreak > 1 ? `PARFAIT ×${player.dodgeStreak} !` : 'PARFAIT !', '#ffd959');
    this.fx.attackAnim('fx_boost', player.x, player.y);
    // L'élan repousse les sauvages tout proches et casse leur attaque : la voie est libre pour riposter.
    for (const e of this.alive(this.enemies)) if (e.role === 'wild' && Math.hypot(e.x - player.x, e.y - player.y) <= PERFECT_PUSH) this.stagger(e, player.x, player.y, 1.4);
    this.addShake(0.12);
    sfx('ability', -2);
  }

  /** Statuts des sauvages : tics de brûlure et de poison. */
  private updateEnemy(dt: number, e: Actor): void {
    const mon = e.pokemon;
    if (!mon || e.deathT >= 0) return;
    // Le jumeau n'a pas de vie à lui : ses statuts ne l'usent pas, il suit celle de l'as.
    if (e.sharesHp) return this.mirror(e);
    const dmg = mon.tickStatus(dt);
    if (dmg > 0) {
      this.fx.number('normal', e.x, e.y, dmg);
      if (mon.fainted) this.kill(e);
    }
  }

  /** Marques au sol des attaques spéciales sur le point de frapper, sous les Pokémon. */
  drawStrikes(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    this.powerUps.drawGround(b, camX, camY, k);
    const ar = this.arena;
    if (ar) drawArenaWall(b, (ar.x * TILE - camX) * k, (ar.y * TILE - camY) * k, ar.r * TILE * k, k, ar.style ?? 'rock', this.arenaClosing, performance.now() / 1000);
    this.fury.drawGround(b, camX, camY, k);
    for (const o of this.strikes) {
      if (o.area?.hidden) continue;
      // Un tir simple n'a de marque au sol que s'il vise le Pokémon joué : les autres ne le touchent pas.
      if (!o.area && (!o.hostile || (o.target && o.target !== this.player))) continue;
      if (o.area) this.fx.drawArea(b, camX, camY, k, o.x, o.y, o.area.shape, o.t / o.dur, o.color, o.hostile);
      else this.fx.drawMark(b, camX, camY, k, o.x, o.y, o.hostile ? ENEMY_STRIKE_RADIUS : STRIKE_RADIUS, o.t / o.dur, o.color, o.hostile);
    }
  }
}

/** Où jouer l'animation de la capacité quand une zone frappe : le centre, puis de quoi couvrir la forme. */
function areaPoints(x: number, y: number, shape: AreaShape): [number, number][] {
  switch (shape.kind) {
    case 'circle': {
      const pts: [number, number][] = [[x, y]];
      if (shape.r < 1.5) return pts;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        pts.push([x + Math.cos(a) * shape.r * 0.6, y + Math.sin(a) * shape.r * 0.6]);
      }
      return pts;
    }
    case 'line': {
      const pts: [number, number][] = [];
      for (let d = 1; d <= shape.len; d += 1.6) pts.push([x + shape.dx * d, y + shape.dy * d]);
      return pts;
    }
    case 'field': {
      // Une animation tous les ~2,6 cases dans le disque, hors des zones sûres, 18 au plus.
      const pts: [number, number][] = [[x, y]];
      for (let r = 2.6; r <= shape.r; r += 2.6) {
        const n = Math.round((2 * Math.PI * r) / 2.6);
        for (let i = 0; i < n && pts.length < 18; i++) {
          const a = (i / n) * Math.PI * 2 + r;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (!shape.safe.some((z) => Math.hypot(px - z.x, py - z.y) <= z.r)) pts.push([px, py]);
        }
      }
      return pts;
    }
    case 'ring': {
      // Une animation tous les ~1,8 case sur le cercle médian, 12 au plus.
      const mid = (shape.r0 + shape.r) / 2;
      const n = Math.min(12, Math.max(4, Math.round((2 * Math.PI * mid) / 1.8)));
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push([x + Math.cos(a) * mid, y + Math.sin(a) * mid]);
      }
      return pts;
    }
    case 'cone': {
      const pts: [number, number][] = [];
      const base = Math.atan2(shape.dy, shape.dx);
      for (const f of [0.45, 0.8]) {
        for (const s of [-0.6, 0, 0.6]) {
          const a = base + s * shape.half;
          pts.push([x + Math.cos(a) * shape.r * f, y + Math.sin(a) * shape.r * f]);
        }
      }
      return pts;
    }
  }
}

