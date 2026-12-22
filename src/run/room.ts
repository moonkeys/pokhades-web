import { essIcon } from '../ui/essicon';
import { sfx } from '../audio/audio';
import { Rng } from '../core/rng';
import type { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx, Projector } from '../render/combatfx';
import { withAlpha } from '../render/combatfx';
import { blobTile, landReachable, useGrid, type Exit, type WorldMap } from '../world/generate';
import { BLOB, TILE } from '../world/tiles';
import { REWARD_COLOR, SHOP_COLOR, SPECIALS, type ExitOffer, type Reward, type Run, type SpecialId, LOOT_GOLD } from './run';
import { FAUNA, SWIMMERS, type BiomeId } from '../data/species';
import { evolutionsOf } from '../data/evolutions';
import { TEMPLE_FLOOR_WAVES, TEMPLE_MINIBOSS_WAVE } from '../meta/temple';
import type { DonorId } from '../combat/boons';
import { donorBadge, drawRewardIcon, rewardIcon, shopIcon, type Prize } from '../ui/rewardicons';
import { BIOMES, BIOME_COLOR } from '../world/biomes';
import { CS_LIST } from '../meta/catalog';
import { VICTORY_ROAD } from '../world/worldmap';
import { Trainer } from '../entities/trainer';
import { CaptureThreat } from './capture';
import { typePill } from '../ui/hud';
import { loadImage, loadInfo } from '../assets/pmd';
import type { CsId } from '../meta/catalog';
import { ACES, LEGENDS, LEGEND_TEAMS, TRAINER_CLASSES, pickClass, pickMember, type TrainerClassId } from '../data/trainers';

// Déroulé d'une salle, repris de CombatArena.gd (_start_zone, vagues,
// _on_room_cleared, portes, _do_advance) :
//   arrivée (fondu depuis le noir) → courte pause → vagues annoncées par un
//   anneau magenta au sol → salle libérée (+₽) → récompense au centre et
//   portes ouvertes, chacune annonçant ce qu'elle promet → on passe une porte
//   (fondu au noir, nouvelle carte).
//
// Salle de boss : 6 vagues, une par Pokémon du champion (l'as en dernier),
// chacun escorté de sbires ; ils sortent de Poké Balls au lieu de l'anneau
// magenta. La boutique (shop.ts) n'a pas d'ennemis : sa porte unique, vers
// le boss, est ouverte dès l'arrivée.
//
// Sortie de boss : une porte par biome voisin (Run.offers), qui annonce le
// biome en grand au-dessus de sa récompense et luit à sa couleur. Une porte
// gardée par une CS qu'on n'a pas est barrée par ce que la CS lève : une rangée
// d'arbustes (Coupe), de rochers fissurés (Éclate-Roc), de gros rochers (Force),
// ou de l'eau (Surf). Retour du 27 novembre 2026 : « pas écrire "accessible
// seulement avec Coupe" ; juste une lignée d'arbres qui gêne devant, de l'eau
// pour Surf : on comprend mieux pourquoi il faut la CS ».
//
// Salles spéciales (Run.special, ajout) : le Défi chronomètre les vagues (raté,
// les sauvages s'enfuient et la récompense est perdue) ; le Piège pose la
// récompense au centre d'une salle vide, et s'en approcher déclenche une
// embuscade de trois vagues serrées, 3 niveaux plus haut ; le Marchand n'a
// pas d'ennemis (merchant.ts), ses portes s'ouvrent d'emblée.

/** Pause avant la première vague : 1,2 s en début de run, 0,8 s après une porte (CombatArena.gd:908, 7415). */
const FIRST_DELAY = 1.2;
const NEXT_DELAY = 0.8;
/** Salle de boss : 1,8 s de mise en scène (dialogue, annonce) avant la première vague (CombatArena.gd:1616). */
const BOSS_DELAY = 1.8;
/** Anneau d'annonce avant qu'un Pokémon ne se matérialise (CombatArena.gd:2281-2299). */
const SPAWN_ANNOUNCE = 0.55;
/**
 * Le maître du sommet de la tour (meta/temple.ts, l'étage `hall` : Rayquaza) se fait attendre
 * (retour du 8 décembre 2026 : « encore un peu plus de suspense ») : tant de secondes d'ombres et de
 * grondements (main.ts, finalEntrance) avant qu'il ne se pose au centre, sans Poké Ball.
 */
const FINAL_ENTRANCE = 4.2;
/**
 * Ligne de front : préavis avant les anneaux (s). La vague gronde, une
 * flèche montre le bout du couloir d'où elle vient ; le temps de se placer.
 * (Écart voulu : le jeu n'a pas de telles salles, donc pas d'annonce.)
 */
const FRONT_WARN = 1.3;
/** Entre deux vagues, après le dernier K.O. d'une salle, puis avant l'ouverture des portes. */
const WAVE_GAP = 1.4;
/**
 * Des vagues qui se chevauchent (22 décembre 2026, « plus nerveux ») : dans une salle de sauvages, la
 * suivante part quand il n'en reste qu'un debout, après ce délai plus court. Mesuré avant : un quart à
 * la moitié d'une salle se passait sans personne à combattre. Un boss, un Duel et la tour gardent
 * leurs vagues une par une.
 */
const WAVE_OVERLAP = 1;
const WAVE_GAP_SHORT = 0.6;
const CLEAR_DELAY = 1;
const OPEN_DELAY = 0.8;
/** Fondu au noir et retour (CombatArena._transition_to_next_zone). */
const FADE = 0.5;
/**
 * Planches Essentials des obstacles de CS (celles des coffres, run/chests.ts) : 32 px, image 0 =
 * intact. Chargées une fois pour toutes les salles.
 */
const CS_OBSTACLE: Partial<Record<CsId, string>> = { cut: 'Object tree 1.png', 'rock-smash': 'Object rock.png', strength: 'Object boulder.png' };
const obstacleSheets = new Map<string, HTMLImageElement>();
for (const file of Object.values(CS_OBSTACLE)) void loadImage(`/game/assets/essentials/objects/${encodeURIComponent(file!)}`).then((img) => obstacleSheets.set(file!, img), () => {});
/** Ce qui barre la route, dit quand on bute contre (l'étiquette de la porte ne le dit plus). */
const CS_BLOCK: Record<CsId, string> = {
  cut: 'Des arbustes barrent la route',
  'rock-smash': 'Des rochers fissurés barrent la route',
  strength: 'De gros rochers barrent la route',
  surf: 'L’eau barre la route',
};

/** Délai entre deux rappels « CS requise » quand on bute contre une porte fermée. */
const LOCKED_NAG = 2.5;
/** Rayon de ramassage de la récompense au centre (Area3D de rayon 1,2). */
/** Le halo des Éclats de Champion posés au centre d'une arène : le bleu pâle de la Comète. */
const SHARD_COLOR = '#9fd8ff';

const PICKUP_RADIUS = 1.2;
/**
 * Distance minimale au joueur d'un point d'apparition. Le jeu n'en a pas ;
 * sans elle, un Pokémon pouvait se matérialiser au contact et frapper aussitôt.
 */
const SPAWN_MIN_DIST = 5;
/** Défi : secondes accordées, au départ et par vague. */
const CHALLENGE_BASE = 30;
const CHALLENGE_PER_WAVE = 10;
/** Piège : rayon qui déclenche l'embuscade, renfort de niveau, vagues et effectif. */
const TRAP_RADIUS = 3;
const TRAP_LEVELS = 3;
const TRAP_WAVES = 3;
const TRAP_CROWD = 1.5;
/**
 * Horde : deux vagues d'une seule espèce, deux fois l'effectif d'une salle (36 au plus), à 2
 * niveaux de moins. Au premier acte, une salle ordinaire en compte une douzaine sur trois
 * espèces : il en faut 10 d'une même espèce pour la première recrue, 20 pour la deuxième
 * (recruitThreshold) ; une Horde en remplit une jauge d'un coup, et ses Pokémon, plus
 * faibles et plus nombreux, se battent comme une marée plutôt qu'un à un.
 */
const HORDE_CROWD = 2;
const HORDE_WAVES = 2;
const HORDE_LEVELS = -2;
const HORDE_MAX = 36;
/**
 * Duel : un dresseur légendaire et DUEL_TEAM de ses Pokémon (LEGEND_TEAMS), DUEL_LEVELS niveaux
 * au-dessus de la salle, DUEL_BARS barres chacun (un top dresseur : 3 Pokémon, +4, 2 barres).
 * Pas de sauvage à côté : tout le combat est le sien. La porte promet un don. Au banc (23 novembre
 * 2026), au deuxième acte, deux ou trois membres niv. 27 perdaient même à son niveau (18 à 37 s),
 * comme contre un champion : le Duel ne s'ouvre qu'au troisième (Run.offers). Ensuite, à +3 :
 * quatre membres niv. 36 gagnent en 30 s, deux perdent ; cinq niv. 46 gagnent, entamés.
 */
const DUEL_TEAM = 4;
const DUEL_LEVELS = 3;
const DUEL_BARS = 2;
/**
 * Surface libre (cases où l'on marche) d'une salle de taille moyenne. Les effectifs
 * des vagues suivent la racine du rapport, entre CROWD_MIN et CROWD_MAX : une Arène
 * étroite reçoit moins de sauvages qu'une grande Clairière (A-FAIRE 1.12).
 */
// Mesuré sur 120 salles de combat (6 graines) : 260 à 1 730 cases libres, médiane ≈ 650,
// troisième quartile ≈ 1 100.
export const AREA_REF = 800;
const CROWD_MIN = 0.75;
const CROWD_MAX = 1.3;
/**
 * Effectif d'une salle de combat ordinaire, × ce facteur (12 décembre 2026, retour de partie :
 * « moins de Pokémon en général dans les runs, mais […] que les combats soient plus longs ») : 30 %
 * de sauvages en moins, en autant de vagues, mais plus solides (main.ts, ENEMY_HP_BY_ACT).
 */
const ROOM_CROWD = 0.7;
/**
 * Passé la première salle, plus de monde, selon l'équipe (22 décembre 2026 : « pas assez de Pokémon dès le début »,
 * « dès qu'on est 2 Pokémon […] le jeu devient assez facile ») : ×0,85 seul, ×1 à deux, ×1,15 à trois, 1,3 au plus.
 */
/** Par vague, en moyenne, au plus : au-delà (neuf à la fois au banc), on ne lit plus le combat. */
const WAVE_MAX = 6;
const roomCrowd = (run: Run): number => (run.room < 1 ? ROOM_CROWD : Math.min(1.3, 0.85 + 0.15 * (run.party - 1)));
/**
 * Le chef de la salle (même retour) : dès le deuxième acte, la dernière vague d'une salle de combat
 * ordinaire est menée par un sauvage plus fort, en Pokémon de champion (main.ts, attach : son entrée
 * en puissance, ses attaques les plus fortes, deux barres, pas de recul), CHIEF_LEVELS au-dessus.
 * Un dresseur de la vague le prend dans son équipe (assignTrainers) ; si un top dresseur ajoute sa
 * propre vague, c'est elle la finale et le chef mène l'avant-dernière.
 */
const CHIEF_LEVELS = 3;
const CHIEF_BARS = 2;
/** Facteur d'effectif d'une carte, selon ses cases libres. */
export const crowdOf = (open: number): number => Math.min(CROWD_MAX, Math.max(CROWD_MIN, Math.sqrt(open / AREA_REF)));
export function openCells(world: WorldMap): number {
  let open = 0;
  for (let i = 0; i < world.blocked.length; i++) if (!world.blocked[i]) open++;
  return open;
}

/** `armed` : salle piège, avant l'embuscade. */
type Phase = 'armed' | 'intro' | 'waves' | 'cleared' | 'open' | 'fadeOut' | 'over';

type Role = 'wild' | 'champion' | 'boss';

interface PendingSpawn {
  id: number;
  level: number;
  role: Role;
  /** Barres de PV imposées (boss et mini-boss de la tour du temple). */
  bars?: number;
  x: number;
  y: number;
  t: number;
  /** Sans Poké Ball (le maître du sommet se pose). */
  quiet?: boolean;
  /** Le dresseur qui l'envoie (rang dans RoomDirector.groups). */
  group?: number;
}

/** Un Pokémon d'une vague ; `group` : le dresseur à qui il appartient. */
type WaveMon = { id: number; level: number; role: Role; group?: number; bars?: number };

/**
 * Un dresseur de la salle (data/trainers.ts) : il attend son tour en faisant les cent pas,
 * lance ses Poké Balls quand sa vague commence, et s'enfuit quand ses Pokémon sont libérés.
 */
interface TrainerGroup {
  trainer: Trainer;
  cls: TrainerClassId;
  wave: number;
  actors: Actor[];
  thrown: boolean;
  done: boolean;
  ace: boolean;
  /** Dernière vague qu'il mène (Duel : toutes) ; il ne s'enfuit qu'après elle. Par défaut, la sienne. */
  until?: number;
}

/** Un top dresseur (demi-boss) dans une salle de combat sur cinq, à partir de la troisième. */
const ACE_CHANCE = 0.2;
/** Ses Pokémon : trois, quatre niveaux au-dessus de la salle, deux barres de PV chacun. */
const ACE_TEAM = 3;
const ACE_LEVELS = 4;
const ACE_BARS = 2;
/** Au-delà de ce nombre de Pokémon, une vague vient de deux dresseurs. */
const SOLO_MAX = 3;
/** Les Pokémon d'un dresseur sortent à moins de tant de cases de lui. */
const THROW_RANGE = 6;
/**
 * Les Pokémon d'une vague n'arrivent plus en tas (22 décembre 2026 : « il en envoie 3 d'un coup, on a juste à les bourriner ») :
 * à SPREAD cases au moins l'un de l'autre, et l'un après l'autre (SPAWN_STEP s ; un peu plus contre un Pokémon seul).
 * Les salles au chrono ou en nombre (Défi, Piège, Horde) gardent un rythme serré.
 */
const SPREAD = 4.5;
const SPAWN_STEP = 0.45;
const SPAWN_STEP_LONE = 0.8;
const SPAWN_STEP_FAST = 0.2;
/**
 * Un dresseur dont c'est le tour ne lance ses Poké Balls que quand un joueur passe à cette
 * distance (cases) ; d'ici là, il marche vers lui. Retour du 27 novembre 2026 : « dans les
 * grandes zones avec plein de dresseurs, qu'ils balancent leurs Pokémon quand on se rapproche
 * d'eux ; sinon on tourne autour des zones en losange à chercher où est le Pokémon ». Ils
 * lançaient tous au début de leur vague, où qu'ils soient, et leurs Pokémon sortaient loin.
 */
const ENGAGE_RANGE = 8.5;
/** Le dresseur de la vague suivante s'approche pendant la vague en cours, jusqu'à cette distance : à son tour, il est là. */
const STANDBY_RANGE = 7.5;
/** Au-delà, il lance quand même (bloqué derrière un obstacle, joueur qui l'évite). */
const ENGAGE_TIMEOUT = 3.5;
/**
 * Un étage de la tour du temple (meta/temple.ts) : dix vagues de la faune de son terrain (pas les
 * nageurs). Retour du 28 novembre 2026 (« à six, on a roulé jusqu'à la vague 25 ») : chaque vague
 * gagne 0,8 niveau, chaque étage 2 de plus (le boss final, une cinquantaine de niveaux au-dessus de
 * l'équipe au départ : on gagne des niveaux en montant), et plus de sauvages à chaque étage ; à la cinquième, un mini-boss, la
 * forme finale d'une espèce du terrain (Pokémon de champion, plus de barres à chaque étage) ; à la
 * dixième, le boss de l'étage, un légendaire (Pokémon d'as : renfort, entrée en puissance, barre de
 * boss), escorté de formes finales.
 */
const TEMPLE_LEVEL_STEP = 0.8;
const TEMPLE_FLOOR_LEVELS = 2;
const TEMPLE_MAX = 10;

interface Door {
  exit: Exit;
  offer: ExitOffer;
  label: HTMLElement;
  /** Porte gardée par Surf : sa mare est posée en vraies tuiles, cuites avec le sol (surfPools). */
  pool?: boolean;
}

export interface RoomHost {
  /** `bars` : barres de PV (les Pokémon d'un top dresseur en ont deux). */
  spawnEnemy(id: number, level: number, x: number, y: number, role: Role, bars?: number): Actor;
  /** Salle de boss : le champion entre en scène (dresseur, dialogue, annonce). */
  bossIntro(exit: Exit | null): void;
  /** Notification à droite du HUD. */
  message(text: string): void;
  /** Message central sur bande de papier (« Salle libérée ! », avec son gain). */
  toast(text: string, stamp?: string): void;
  /** Change de salle, pendant que l'écran est noir. */
  nextRoom(offer: ExitOffer): void;
  /** Le boss final est tombé. */
  victory(): void;
  /** La salle vient d'être libérée (dons de fin de salle). */
  roomCleared(): void;
  /** La récompense apparaît au centre : on tire son offre maintenant, elle ne changera plus. */
  prepareReward(reward: Reward): void;
  /** Ouvre l'écran de choix ; `consume` retire la récompense une fois prise. */
  /** `by` : le membre qui a pris la récompense (le Pokémon joué, ou un invité en ligne). */
  openReward(reward: Reward, consume: () => void, by?: Actor): void;
  /** Les Éclats de Champion posés au centre de l'arène sont pris. */
  claimShards(): void;
  /** On s'engage dans la bouche d'une grotte, pendant que l'écran est noir (cf. CaveDirector). */
  enterCave(): void;
  /** Tour du temple : on a monté l'escalier ouvert (openStairs) ; l'écran est noir, l'étage suivant se charge. */
  climb(): void;
  /** Tour du temple : le maître du sommet arrive en (x, y) dans `delay` s (FINAL_ENTRANCE). */
  finalEntrance(x: number, y: number, delay: number, name: string): void;
  /** Chrono du Défi, en secondes (null : on le masque). */
  setTimer(seconds: number | null, goal?: string): void;
  /** Défi raté : les sauvages encore debout s'enfuient. */
  dismissEnemies(): void;
  /** Une salle spéciale se termine (réussie ou non). */
  specialDone(special: SpecialId, success: boolean): void;
  /** Ligne de front : une vague arrive, le sol tremble (secousse d'écran). */
  rumble(): void;
  /** Village : un dresseur a capturé ce membre (il quitte l'équipe jusqu'à sa défaite). */
  capture(a: Actor, by: string): void;
  /** Ses Pokémon battus, le dresseur rend ses prises. */
  release(captives: Actor[], x: number, y: number): void;
  /** Le Pokémon joué peut-il être visé par une Ball ? (Toujours, aujourd'hui : un point d'accroche pour l'équilibrage.) */
  canBeCaptured(): boolean;
}

/**
 * Le Village (retour de test : « chaque biome a son gameplay ; dans les villages, les
 * dresseurs peuvent te capturer ») : ses dresseurs lancent des Poké Balls sur le Pokémon joué,
 * comme le sbire des grottes (run/capture.ts) ; on en sort, ou l'on se débat. Une prise revient
 * quand l'équipe de son dresseur est battue. Une Ball toutes les tant de secondes (moins aux
 * actes suivants), après un temps de visée.
 */
const VILLAGE_THROW_EVERY = 6;
const VILLAGE_THROW_PER_ACT = 0.7;
const VILLAGE_THROW_MIN = 3;
const VILLAGE_WINDUP = 0.6;

export class RoomDirector {
  phase: Phase = 'over';
  private t = 0;
  private waves: WaveMon[][] = [];
  /** Cases libres de la salle : l'effectif des vagues en dépend (crowdOf). */
  open = 0;
  /** Les dresseurs de la salle de combat (aucun en salle de boss : le champion a le sien). */
  private groups: TrainerGroup[] = [];
  /** Duel : la légende de la salle (null ailleurs). */
  private duel: TrainerClassId | null = null;
  /** Le nom de la légende du Duel en cours (barre du Pokémon en jeu), ou null. */
  get duelName(): string | null {
    return this.special === 'duel' && this.duel ? TRAINER_CLASSES[this.duel].name : null;
  }
  private wave = 0;
  private pending: PendingSpawn[] = [];
  /** Pokémon d'un dresseur dont c'est le tour, gardés dans ses Poké Balls jusqu'à ce qu'on l'approche. */
  private held: { mon: WaveMon; g: TrainerGroup; t: number }[] = [];
  /** Sauvages déjà comptés comme K.O. */
  private readonly counted = new Set<Actor>();
  killed = 0;
  total = 0;
  level = 0;
  private doors: Door[] = [];
  private chosen: ExitOffer | null = null;
  /** Temps avant de pouvoir redire qu'une porte demande une CS. */
  private nag = 0;
  /** `badge` : le badge HTML d'un don, qui flotte au-dessus de la récompense (net, contrairement au canvas). */
  private pedestal: { x: number; y: number; color: string; reward: Prize; donor?: DonorId; label: HTMLElement; badge: HTMLElement | null } | null = null;
  /** Le gain de la salle a été versé (la salle est libérée). */
  private paid = false;
  /** Salle de boss : les Pokémon sortent de Poké Balls. */
  private boss = false;
  /** Opacité du voile noir (0 → 1) ; il s'éclaircit tout seul en arrivant dans une salle. */
  fade = 0;
  /** L'équipe nage dans cette salle (CS Surf, ou salle sans chemin à pied) : main.ts le règle avant start(). */
  swim = true;
  private rng = new Rng(1);
  private readonly layer: HTMLElement;
  /** Étiquette « Grotte » (Corde Sortie) au-dessus de la bouche, et fondu en cours vers la grotte. */
  private caveLabel: HTMLElement | null = null;
  private caveAt: { x: number; y: number } | null = null;
  private toCave = false;
  /** Tour du temple : l'escalier vers l'étage suivant, une fois ouvert (openStairs), et son étiquette. */
  private stairs: { x: number; y: number; half: number; color: string; label: HTMLElement } | null = null;
  private toStairs = false;
  /** Salle spéciale en cours, temps restant du Défi, Défi raté. */
  private special: SpecialId | null = null;
  /** Salle sans ennemis, portes ouvertes d'emblée : le marchand, la Source, l'Autel, le Dojo, la Pension. */
  private get peaceful(): boolean {
    return this.special === 'merchant' || this.special === 'spring' || this.special === 'altar' || this.special === 'dojo' || this.special === 'pension';
  }
  private clock = 0;
  private failed = false;
  /** Ligne de front : d'où vient la vague annoncée, la flèche qui la montre, temps restant. */
  private incoming: { x: number; y: number; t: number; el: HTMLElement } | null = null;
  /** Village : les Balls des dresseurs, leurs prises (et de qui), le prochain lancer. */
  private readonly capture: CaptureThreat;
  private captives: { a: Actor; group: TrainerGroup }[] = [];
  private throwT = VILLAGE_THROW_EVERY;
  private aim: { g: TrainerGroup; t: number } | null = null;
  private catcher: TrainerGroup | null = null;
  private village = false;

  constructor(
    parent: HTMLElement,
    private readonly fx: CombatFx,
    private readonly host: RoomHost,
  ) {
    this.layer = document.createElement('div');
    this.layer.className = 'room-labels';
    parent.append(this.layer);
    this.capture = new CaptureThreat(parent, fx, {
      captured: (a) => {
        const g = this.catcher;
        if (!g) return;
        this.captives.push({ a, group: g });
        this.host.capture(a, TRAINER_CLASSES[g.cls].name);
      },
      freed: (a) => this.host.message(`${a.pokemon?.name ?? '…'} fait éclater la Ball !`),
    });
  }

  /** Les Balls en vol et la Ball qui retient un Pokémon, à dessiner avec le reste. */
  captureExtras(): ReturnType<CaptureThreat['extras']> {
    return this.capture.extras();
  }

  /** Rend les prises d'un dresseur (ou toutes), là où il se tient. */
  private releaseCaptives(g: TrainerGroup | null, at: { x: number; y: number }): void {
    const back = this.captives.filter((c) => !g || c.group === g);
    if (!back.length) return;
    this.captives = this.captives.filter((c) => !back.includes(c));
    this.host.release(back.map((c) => c.a), at.x, at.y);
  }

  /** Village : un dresseur en jeu vise le Pokémon joué, puis lance. */
  private updateThrows(dt: number, run: Run, player: Actor): void {
    const ready = player.deathT < 0 && !player.trapped && !this.capture.busy;
    if (this.aim) {
      this.aim.t -= dt;
      if (this.aim.t > 0) return;
      const g = this.aim.g;
      this.aim = null;
      if (ready && !g.done && !g.trainer.gone) {
        this.catcher = g;
        this.capture.throwAt(g.trainer.x, g.trainer.y - 0.6, player.x, player.y);
      }
      return;
    }
    this.throwT -= dt;
    if (this.throwT > 0 || !ready || !this.host.canBeCaptured()) return;
    const live = this.groups.filter((g) => g.thrown && !g.done && !g.trainer.gone);
    if (!live.length) return;
    const g = live[Math.floor(Math.random() * live.length)];
    this.throwT = Math.max(VILLAGE_THROW_MIN, VILLAGE_THROW_EVERY - VILLAGE_THROW_PER_ACT * run.act);
    this.aim = { g, t: VILLAGE_WINDUP };
    g.trainer.aim(player.x, player.y, VILLAGE_WINDUP + 0.25);
  }

  /** Nouvelle salle (carte déjà générée, joueur déjà placé). */
  start(world: WorldMap, run: Run, enemiesOn: boolean, first: boolean): void {
    this.clearLabels();
    this.rng = new Rng(run.mapSeed * 13 + 5);
    this.counted.clear();
    this.pending = [];
    this.held = [];
    this.killed = 0;
    this.wave = 0;
    this.chosen = null;
    this.paid = false;
    this.waves = [];
    this.special = run.special;
    this.templeFloor = run.templeFloor;
    this.duel = null;
    this.failed = false;
    this.village = world.biome.id === 'village' && !run.isBoss() && !run.isShop();
    this.capture.reset();
    this.captives = [];
    this.aim = null;
    this.throwT = VILLAGE_THROW_EVERY;
    this.host.setTimer(null);
    this.lone = run.party < 2;
    const plan = run.waves();
    this.level = plan.level;
    this.open = openCells(world);
    const crowd = crowdOf(this.open);
    if (this.special === 'temple' && enemiesOn) {
      const f = run.templeFloor;
      const floor = run.templeFloors[f];
      this.templeBoss = floor.name;
      this.templeHall = !!floor.hall;
      // La faune du terrain de l'étage ; le hall du dernier, celle de toute la Ligue.
      const pool = [...new Set(floor.hall ? Object.values(FAUNA).flat() : FAUNA[floor.biome])].filter((id) => !SWIMMERS.has(id));
      const finalOf = (id: number) => {
        let at = id;
        for (let k = 0; k < 3 && evolutionsOf(at).length; k++) at = evolutionsOf(at).at(-1)!.next;
        return at;
      };
      const base = run.templeLevel + f * (TEMPLE_FLOOR_WAVES * TEMPLE_LEVEL_STEP + TEMPLE_FLOOR_LEVELS);
      this.level = Math.round(base);
      for (let w = 0; w < TEMPLE_FLOOR_WAVES; w++) {
        const level = Math.round(base + w * TEMPLE_LEVEL_STEP);
        if (w === TEMPLE_FLOOR_WAVES - 1) {
          // Le boss de l'étage, et son escorte de formes finales.
          const wave: WaveMon[] = [{ id: floor.boss, level: level + 6, role: 'boss', bars: 3 + f }];
          for (let k = 0; k < 2 + f; k++) wave.push({ id: finalOf(this.rng.pick(pool)), level, role: 'wild' });
          // Règle ESCORTE (meta/temple.ts, TOWER_RULES) : un mini-boss de plus, comme celui de la cinquième vague.
          if (run.templeRules[f] === 'escorte') wave.push({ id: finalOf(this.rng.pick(pool)), level: level + 4, role: 'champion', bars: 2 + f });
          this.waves.push(wave);
          continue;
        }
        const n = Math.min(TEMPLE_MAX, 3 + f + Math.floor(w / 2) + Math.floor((run.templeTeam - 1) / 2));
        // Passé le mini-boss, la faune se mêle de formes évoluées.
        const pick = () => (w >= TEMPLE_MINIBOSS_WAVE && this.rng.chance(0.35) ? finalOf(this.rng.pick(pool)) : this.rng.pick(pool));
        const wave: WaveMon[] = Array.from({ length: n }, () => ({ id: pick(), level, role: 'wild' as const }));
        if (w === TEMPLE_MINIBOSS_WAVE - 1) wave.unshift({ id: finalOf(this.rng.pick(pool)), level: level + 4, role: 'champion', bars: 2 + f });
        this.waves.push(wave);
      }
    } else if (run.isBoss() && enemiesOn) {
      this.waves = run.bossWaves();
    } else if (this.special === 'trap' && enemiesOn) {
      // Embuscade : trois vagues plus fournies, plus fortes, réparties de même.
      const pool = run.fauna();
      const count = Math.min(36, Math.max(TRAP_WAVES, Math.round(Math.ceil(plan.perWave * TRAP_CROWD) * TRAP_WAVES * crowd)));
      this.level = plan.level + TRAP_LEVELS;
      for (let w = 0; w < TRAP_WAVES; w++) this.waves.push([]);
      for (let n = 0; n < count; n++) this.waves[n % TRAP_WAVES].push({ id: this.rng.pick(pool), level: this.level, role: 'wild' });
    } else if (this.special === 'duel' && enemiesOn) {
      const cls = this.rng.pick(LEGENDS);
      const team = [...(LEGEND_TEAMS[cls] ?? [])];
      this.level = plan.level + DUEL_LEVELS;
      // Des Pokémon de champion (main.ts, attach) : le renfort des champions (PV selon la taille de
      // l'équipe), leurs six attaques les plus fortes, leur entrée en puissance ; un par vague, comme
      // ceux d'un champion. Run d'équilibrage du 23 novembre 2026 : en sauvages à deux barres, la
      // légende tombait en 8 à 13 s ; ses quatre Pokémon de champion à la fois, l'équipe en 12 s.
      for (let k = 0; k < DUEL_TEAM && team.length; k++) this.waves.push([{ id: team.splice(this.rng.int(team.length), 1)[0], level: this.level, role: 'champion', group: 0 }]);
      this.duel = cls;
    } else if (this.special === 'horde' && run.hordeSpecies !== null && enemiesOn) {
      const count = Math.min(HORDE_MAX, Math.max(HORDE_WAVES * 4, Math.round(plan.count * plan.perWave * crowd * HORDE_CROWD)));
      this.level = Math.max(2, plan.level + HORDE_LEVELS);
      for (let w = 0; w < HORDE_WAVES; w++) this.waves.push([]);
      for (let n = 0; n < count; n++) this.waves[n % HORDE_WAVES].push({ id: run.hordeSpecies, level: this.level, role: 'wild' });
    } else if (!run.isShop() && !this.peaceful && enemiesOn) {
      // Répartition égale, le reste sur les premières vagues (CombatArena.gd:1636-1654).
      // Ligne de front : autant d'ennemis, en une vague de moins (deux au moins) —
      // des groupes plus fournis, qui chargent ensemble depuis l'autre bout.
      const pool = run.fauna();
      const count = Math.min(plan.count * WAVE_MAX, Math.max(plan.count, Math.round(plan.count * plan.perWave * crowd * roomCrowd(run))));
      const waves = world.front ? Math.max(2, plan.count - 1) : plan.count;
      for (let w = 0; w < waves; w++) this.waves.push([]);
      for (let n = 0; n < count; n++) {
        const level = plan.early ? 4 + this.rng.int(5) : run.room === 1 ? 5 + this.rng.int(4) : plan.level;
        this.waves[n % waves].push({ id: this.rng.pick(pool), level, role: 'wild' });
      }
      if (run.act >= 1 && waves > 0) this.waves[waves - 1].unshift({ id: this.rng.pick(pool), level: plan.level + CHIEF_LEVELS, role: 'champion', bars: CHIEF_BARS });
    }
    this.boss = run.isBoss();
    this.groups = [];
    // Pas de dresseur dans une Horde : ils mêleraient leurs Pokémon à la colonie. Le Duel a le sien.
    if (this.special === 'duel' && this.duel && this.waves.length) {
      const at = this.spawnPoint(world, world.spawn, false) ?? world.spawn;
      this.groups.push({ trainer: new Trainer(TRAINER_CLASSES[this.duel].sprite, at, null, 2.5), cls: this.duel, wave: 0, actors: [], thrown: false, done: false, ace: true, until: this.waves.length - 1 });
    } else if (!this.boss && this.waves.length && this.special !== 'horde' && this.special !== 'temple') this.assignTrainers(world, run);
    this.total = this.waves.reduce((s, w) => s + w.length, 0);
    // Portes fermées dès l'arrivée : autant que la carte en offre, une seule autour de la boutique et du boss.
    // Chaque offre dit sur quelle sortie elle s'ouvre (Run.pickExits : les routes du côté de leur biome).
    // Le temple n'a pas de porte : on n'en sort qu'en tombant (ou en venant à bout de toutes les
    // vagues) ; on y monte par l'escalier du fond, une fois l'étage vaincu (openStairs).
    const offers = this.special === 'temple' ? [] : run.offers(run.exitCount(world.exits.length), world.exits.map((e) => e.side));
    // Devant le boss, la porte n'annonce que lui : pas d'icône de récompense.
    this.doors = offers.map((offer, i) => ({
      exit: world.exits[offer.exit ?? i],
      offer,
      // Le Piège ne s'annonce pas (retour de test : « il ne faut pas savoir si on tombe dans un piège ») :
      // sa porte promet sa récompense, comme une autre. Retour de test : plus de texte sur les
      // portes ordinaires (« pas obligé de mettre Don de Jirachi ») — l'icône seule, en grand ;
      // la porte de la boutique le dit, celle du boss aussi.
      label: offer.biome
        ? this.biomeLabel(offer)
        : offer.special && offer.special !== 'trap'
          ? this.specialLabel(offer)
          : run.isShop(run.room + 1)
            ? this.label('Boutique', SHOP_COLOR, shopIcon())
            : run.isBoss(run.room + 1)
              ? this.label(offer.label, REWARD_COLOR[offer.reward])
              : this.iconLabel(rewardIcon(offer.reward, offer.donor)),
    }));
    this.clock = CHALLENGE_BASE + CHALLENGE_PER_WAVE * this.waves.length;
    // La grotte ne s'ouvre qu'une fois la salle libérée (CombatArena : le déclencheur naît au nettoyage).
    this.toCave = false;
    this.caveLabel = world.cave && !world.cave.used ? this.label('Grotte', '#9ab4ff', essIcon('cave')) : null;
    this.caveAt = world.cave ? { x: world.cave.x, y: world.cave.y } : null;
    this.phase = 'intro';
    // Après une porte, la pause ne commence qu'une fois le fondu de retour terminé.
    this.t = (first ? 0 : FADE) + (run.isBoss() && this.total ? BOSS_DELAY : first ? FIRST_DELAY : NEXT_DELAY);
    if (run.isBoss() && this.total) this.host.bossIntro(this.doors[0]?.exit ?? null);
    if (run.isShop() || this.peaceful) {
      // Pas d'ennemis à la boutique ni chez le marchand : les portes sont ouvertes d'emblée.
      this.openDoors();
    } else if (this.special === 'trap' && this.total) {
      // La récompense attend au centre, seule ; les portes restent closes.
      this.placePedestal(world, run);
      this.pedestal?.label.classList.add('bait');
      this.phase = 'armed';
    } else if (!this.total) {
      // Sauvages désactivés dans le panneau : rien à combattre, rien à gagner.
      this.phase = 'cleared';
      this.paid = true;
      this.t = 0;
    }
  }

  /**
   * `others` : les invités debout (en ligne) ; `claimers` : ceux qui ont pressé E depuis le dernier pas.
   * N'importe quel joueur peut passer une porte ou prendre la récompense (retour de test : « n'importe qui
   * pourrait lancer la zone suivante, pas forcément l'hôte : ça peut foutre la merde, c'est marrant »).
   */
  update(dt: number, input: InputSample, world: WorldMap, run: Run, player: Actor, enemies: readonly Actor[], others: readonly Actor[] = [], claimers: readonly Actor[] = []): void {
    this.capture.update(dt, input, player);
    if (this.village && this.phase === 'waves') this.updateThrows(dt, run, player);
    for (const e of enemies) {
      if (e.deathT >= 0 && !this.counted.has(e)) {
        this.counted.add(e);
        this.killed++;
      }
    }
    this.updateHeld(dt, world, player, others);
    this.standBy(player, others);
    for (const p of this.pending) {
      const before = p.t;
      p.t += dt;
      if (before < 0 && p.t >= 0 && !p.quiet) this.send(p, player);
    }
    if (this.incoming && (this.incoming.t -= dt) <= 0) this.dropIncoming();
    for (const p of this.pending.filter((q) => q.t >= SPAWN_ANNOUNCE)) {
      // Sortie de Poké Ball : pas de nuage, la gerbe de la ball suffit.
      const g = p.group !== undefined ? this.groups[p.group] : undefined;
      const a = this.host.spawnEnemy(p.id, p.level, p.x, p.y, p.role, p.bars ?? (g?.ace ? (this.special === 'duel' ? DUEL_BARS : ACE_BARS) : undefined));
      g?.actors.push(a);
    }
    this.pending = this.pending.filter((q) => q.t < SPAWN_ANNOUNCE);
    // Les dresseurs mènent leurs Pokémon du bord du terrain (Trainer.direct) ; tous libérés, ils s'enfuient.
    this.groups.forEach((g, k) => {
      if (g.done) g.trainer.update(dt, world, Math.random);
      else g.trainer.direct(dt, world, player, g.thrown, Math.random);
      if (g.thrown && !g.done && g.actors.length && g.actors.every((a) => a.deathT >= 0) && !this.pending.some((p) => p.group === k) && this.wave >= (g.until ?? g.wave)) this.flee(g, world);
    });
    this.t -= dt;
    this.nag -= dt;
    if (this.phase !== 'fadeOut') this.fade = Math.max(0, this.fade - dt / FADE);

    switch (this.phase) {
      case 'armed': {
        const p = this.pedestal;
        if (p && Math.hypot(player.x - p.x, player.y - p.y) < TRAP_RADIUS) {
          p.label.classList.remove('bait');
          this.host.toast('Embuscade !');
          this.phase = 'intro';
          this.t = 0.4;
        }
        break;
      }
      case 'intro':
        if (this.t <= 0) {
          // Le Défi s'annonce (retour de test du 16 novembre 2026 : « le défi et le piège, c'est
          // la même chose ») : l'objectif en grand, puis le compte à côté du chrono.
          if (this.special === 'challenge' && this.wave === 0) this.host.toast(`Défi : ${this.total} sauvages en ${Math.round(this.clock)} s`, `₽ ×3 et un don`);
          if (this.special === 'horde' && this.wave === 0 && run.hordeSpecies !== null) {
            const n = this.total;
            void loadInfo(run.hordeSpecies).then((inf) => this.host.toast(`Horde : ${n} ${inf.name}`, 'Autant de pas vers une recrue'));
          }
          this.startWave(world, player);
        }
        break;
      case 'waves': {
        if (this.special === 'challenge') {
          this.clock -= dt;
          // Vaincus : tous, moins ceux debout, ceux qui arrivent et les vagues à venir.
          const left = enemies.filter((e) => e.deathT < 0).length + this.pending.length + this.held.length + this.waves.slice(this.wave + 1).reduce((s, w) => s + w.length, 0);
          this.host.setTimer(Math.max(0, this.clock), `${Math.max(0, this.total - left)} / ${this.total} sauvages`);
          if (this.clock <= 0) {
            // Temps écoulé : ceux qui restent s'enfuient, et la récompense avec eux.
            this.failed = true;
            this.pending = [];
            this.held = [];
            this.host.dismissEnemies();
            for (const g of this.groups) if (!g.done) this.flee(g, world);
            this.host.setTimer(null);
            this.host.message('Temps écoulé : les sauvages s’enfuient');
            this.phase = 'cleared';
            this.t = CLEAR_DELAY;
            break;
          }
        }
        const up = enemies.filter((e) => e.deathT < 0);
        const alive = up.length > 0 || this.pending.length > 0 || this.held.length > 0;
        const more = this.wave + 1 < this.waves.length;
        // Le dernier sauvage debout n'arrête plus la suite (une vague d'un seul, elle, se finit d'abord).
        const overlap = more && this.chained && !this.pending.length && !this.held.length && up.length <= WAVE_OVERLAP && this.waves[this.wave].length > WAVE_OVERLAP && up.every((e) => e.role === 'wild');
        if (alive && !overlap) {
          this.t = !more ? CLEAR_DELAY : this.chained ? WAVE_GAP_SHORT : WAVE_GAP;
          break;
        }
        if (this.t > 0) break;
        if (this.wave + 1 < this.waves.length) {
          this.wave++;
          this.startWave(world, player);
        } else {
          this.phase = 'cleared';
          this.t = 0;
        }
        break;
      }
      case 'cleared':
        // (Une prise dont le dresseur a filé sans être battu revient quand même : la salle est libérée.)
        if (this.captives.length) this.releaseCaptives(null, player);
        this.capture.reset();
        if (this.t > 0) break;
        if (!this.paid) {
          // La salle est libérée : ₽ (×3 après un boss), puis 0,8 s avant d'ouvrir.
          this.paid = true;
          if (run.isFinal) {
            this.phase = 'over';
            this.host.victory();
            return;
          }
          // Défi réussi ₽ ×3, piège ₽ ×2 ; un défi raté paie la salle, sans plus.
          const won = this.special === 'challenge' && !this.failed;
          const gold = run.gold(run.isBoss() || won ? 3 : this.special === 'trap' || this.special === 'duel' ? 2 : 1);
          run.money += gold;
          this.host.setTimer(null);
          this.host.roomCleared();
          this.host.toast(won ? 'Défi réussi !' : this.failed ? 'Défi raté…' : 'Salle libérée !', `+${gold} ₽`);
          if (this.special === 'challenge' || this.special === 'trap' || this.special === 'horde') this.host.specialDone(this.special, !this.failed);
          this.t = OPEN_DELAY;
          break;
        }
        // Le piège a déjà posé sa récompense ; le défi raté n'en a plus.
        if (!this.pedestal && !this.failed && this.special !== 'temple') this.placePedestal(world, run);
        this.openDoors();
        break;
      case 'open':
        this.updateOpen(input, world, run, player, others, claimers);
        break;
      case 'fadeOut':
        this.fade = Math.min(1, this.fade + dt / FADE);
        // Écran noir : on entre dans la grotte ; la salle reste ouverte, figée, jusqu'au retour.
        if (this.fade >= 1 && this.toCave) {
          this.toCave = false;
          this.phase = 'open';
          this.host.enterCave();
          break;
        }
        // Écran noir en haut de l'escalier de la tour : l'étage suivant (climb rappelle start()).
        if (this.fade >= 1 && this.toStairs) {
          this.toStairs = false;
          this.host.climb();
          break;
        }
        // Écran noir : on change de salle (nextRoom rappelle start(), qui repasse en 'intro').
        if (this.fade >= 1 && this.chosen) {
          const offer = this.chosen;
          this.chosen = null;
          this.host.nextRoom(offer);
        }
        break;
      case 'over':
        break;
    }
  }

  private startWave(world: WorldMap, player: Actor): void {
    this.phase = 'waves';
    // En salle de boss, chaque vague monte d'un cran : le niveau affiché est celui du Pokémon de tête.
    if (this.boss && this.waves[this.wave]?.[0]) this.level = this.waves[this.wave][0].level;
    this.t = WAVE_GAP;
    // Ligne de front : les anneaux attendent le préavis (t négatif), le temps du grondement et de la flèche.
    const warn = world.front && !this.boss ? this.announce(world, player) : 0;
    // Au temple, chaque vague s'annonce, et toutes les cinq celle du champion. Au sommet, la dernière
    // ne s'annonce pas : son maître se fait attendre (FINAL_ENTRANCE).
    const finale = this.special === 'temple' && this.templeHall && this.wave === TEMPLE_FLOOR_WAVES - 1;
    if (this.special === 'temple' && !finale) {
      const n = this.wave + 1;
      this.host.toast(n === TEMPLE_FLOOR_WAVES ? this.templeBoss : `Vague ${this.templeFloor * TEMPLE_FLOOR_WAVES + n}`, n === TEMPLE_FLOOR_WAVES ? 'Boss de l’étage' : n === TEMPLE_MINIBOSS_WAVE ? 'Un mini-boss' : undefined);
    }
    if (this.chained) this.nearestLeads(this.wave, player);
    // Les dresseurs de cette vague : celui qui est déjà à portée lance tout de suite ; les autres
    // marchent vers le joueur et lanceront en arrivant (updateHeld). Le Duel garde son lancer d'emblée.
    const engaged = new Set<TrainerGroup>();
    for (const g of this.groups) {
      if (this.wave < g.wave || this.wave > (g.until ?? g.wave)) continue;
      if (this.special === 'duel' || g.thrown || Math.hypot(g.trainer.x - player.x, g.trainer.y - player.y) <= ENGAGE_RANGE) {
        this.engage(g, player);
        engaged.add(g);
      }
    }
    let sent = 0;
    for (const mon of this.waves[this.wave] ?? []) {
      const g = mon.group !== undefined ? this.groups[mon.group] : undefined;
      if (g && !engaged.has(g) && !this.boss) {
        this.held.push({ mon, g, t: 0 });
        continue;
      }
      const swims = SWIMMERS.has(mon.id);
      // En salle de champion, ses Pokémon sortent sur la Poké Ball gravée au centre de l'arène (retour de
      // test du 17 novembre 2026 : « l'as devrait apparaître sur la Poké Ball, pas dans les coins ») ;
      // les sauvages de l'escorte, à leurs places habituelles.
      const center = this.boss && mon.role !== 'wild' && world.podium ? { x: world.hub.x + 0.5, y: world.hub.y + 0.5 } : null;
      if (finale) {
        // Le maître du sommet se pose au milieu du hall, son escorte autour, tous ensemble.
        const land = mon.role === 'boss' ? this.landing(world) : this.spawnPoint(world, player, swims);
        if (!land) continue;
        if (mon.role === 'boss') this.host.finalEntrance(land.x, land.y, FINAL_ENTRANCE, this.templeBoss);
        this.pending.push({ ...mon, ...land, t: -FINAL_ENTRANCE, quiet: true });
        continue;
      }
      const at = center ?? (g && this.spawnNear(world, g.trainer, player, swims)) ?? this.spawnPoint(world, player, swims);
      if (!at) continue;
      this.enqueue({ ...mon, ...at, t: -warn - sent++ * this.step }, player);
    }
  }

  /** Attente entre deux Pokémon d'une même vague (s). */
  private get step(): number {
    if (this.special === 'challenge' || this.special === 'trap' || this.special === 'horde') return SPAWN_STEP_FAST;
    return this.lone ? SPAWN_STEP_LONE : SPAWN_STEP;
  }
  /** Le joueur n'a qu'un Pokémon (Run.party). */
  private lone = false;

  /** Annonce une apparition ; sa ball part tout de suite, ou à son tour (update). */
  private enqueue(p: PendingSpawn, player: Actor): void {
    this.pending.push(p);
    if (p.t >= 0) this.send(p, player);
  }

  /** La ball part ; elle s'ouvre quand le Pokémon apparaît (0,55 s). Son dresseur se tourne vers le joueur. */
  private send(p: PendingSpawn, player: Actor): void {
    this.fx.ballSend(p.x, p.y);
    const g = p.group !== undefined ? this.groups[p.group] : undefined;
    if (g && !g.done) g.trainer.aim(player.x, player.y, 0.6);
  }

  /** Où se pose le maître du sommet : le centre du hall, ou la case libre la plus proche. */
  private landing(world: WorldMap): { x: number; y: number } | null {
    const hx = Math.floor(world.hub.x);
    const hy = Math.floor(world.hub.y);
    for (let r = 0; r < 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = hx + dx;
          const y = hy + dy;
          if (x < 1 || y < 1 || x >= world.w - 1 || y >= world.h - 1) continue;
          const i = y * world.w + x;
          if (!world.blocked[i] && !world.water[i]) return { x: x + 0.5, y: y + 0.5 };
        }
      }
    }
    return null;
  }

  /** Le dresseur se tourne vers le joueur pour lancer ; un top dresseur lance son défi. */
  private engage(g: TrainerGroup, player: Actor): void {
    const first = !g.thrown;
    g.thrown = true;
    g.trainer.aim(player.x, player.y, 1.2);
    if (g.ace && first) {
      this.host.message(`${TRAINER_CLASSES[g.cls].name} te défie !`);
      sfx('vs');
    }
  }

  /** Salle dont les vagues se chevauchent (WAVE_OVERLAP). */
  private get chained(): boolean {
    return !this.boss && this.special !== 'temple' && this.special !== 'duel';
  }

  /** Les espèces des vagues de la salle, sans doublon (main.ts les charge d'avance). */
  species(): number[] {
    return [...new Set(this.waves.flat().map((m) => m.id))];
  }

  /** Vague dont les dresseurs ont été choisis (nearestLeads), et de quoi refaire l'équipe d'un dresseur. */
  private leadsFor = -1;
  private recast: (group: number) => void = () => {};

  /**
   * C'est le dresseur qu'on a devant soi qui lance (22 décembre 2026 : « tu rencontres un dresseur, mais c'est pas
   * lui qui envoie les Pokémon ») : pour la vague `w`, le plus proche du joueur parmi ceux qui attendent
   * prend le tour de celui qui était prévu. Les top dresseurs gardent leur vague, la dernière.
   */
  private nearestLeads(w: number, player: Actor): void {
    const dist = (g: TrainerGroup) => Math.hypot(g.trainer.x - player.x, g.trainer.y - player.y);
    this.groups.forEach((g, k) => {
      if (g.wave !== w || g.thrown || g.done || g.ace) return;
      let best = -1;
      this.groups.forEach((h, j) => {
        if (h.wave > w && !h.thrown && !h.done && !h.ace && dist(h) + 2 < dist(best < 0 ? g : this.groups[best])) best = j;
      });
      if (best < 0) return;
      const h = this.groups[best];
      [g.trainer, h.trainer] = [h.trainer, g.trainer];
      [g.cls, h.cls] = [h.cls, g.cls];
      h.trainer.hold();
      this.recast(k);
      this.recast(best);
    });
  }

  /** Les dresseurs de la vague suivante (de la première, avant qu'elle parte) viennent se placer (STANDBY_RANGE). */
  private standBy(player: Actor, others: readonly Actor[]): void {
    if (!this.chained || (this.phase !== 'waves' && this.phase !== 'intro')) return;
    const next = this.phase === 'intro' ? 0 : this.wave + 1;
    if (this.leadsFor !== next) {
      this.leadsFor = next;
      this.nearestLeads(next, player);
    }
    for (const g of this.groups) {
      if (g.wave !== next || g.thrown || g.done) continue;
      const t = g.trainer;
      const near = [player, ...others].reduce((a, b) => (Math.hypot(b.x - t.x, b.y - t.y) < Math.hypot(a.x - t.x, a.y - t.y) ? b : a));
      if (Math.hypot(near.x - t.x, near.y - t.y) > STANDBY_RANGE) t.approach(near.x, near.y);
      else t.hold();
    }
  }

  /**
   * Les dresseurs en marche vers le joueur : à `ENGAGE_RANGE` d'un joueur (ou passé
   * `ENGAGE_TIMEOUT`), ils lancent leurs Poké Balls, qui tombent près d'eux.
   */
  private updateHeld(dt: number, world: WorldMap, player: Actor, others: readonly Actor[]): void {
    if (!this.held.length) return;
    const team = [player, ...others];
    const ready = new Set<TrainerGroup>();
    for (const h of this.held) {
      h.t += dt;
      const t = h.g.trainer;
      const near = team.reduce((best, a) => (Math.hypot(a.x - t.x, a.y - t.y) < Math.hypot(best.x - t.x, best.y - t.y) ? a : best), player);
      if (Math.hypot(near.x - t.x, near.y - t.y) <= ENGAGE_RANGE || h.t >= ENGAGE_TIMEOUT || t.gone) ready.add(h.g);
      else t.approach(near.x, near.y);
    }
    for (const g of ready) {
      this.engage(g, player);
      let sent = 0;
      for (const h of this.held.filter((x) => x.g === g)) {
        const swims = SWIMMERS.has(h.mon.id);
        const at = this.spawnNear(world, g.trainer, player, swims) ?? this.spawnPoint(world, player, swims);
        if (!at) continue;
        this.enqueue({ ...h.mon, ...at, t: -sent++ * this.step }, player);
      }
    }
    this.held = this.held.filter((h) => !ready.has(h.g));
  }

  /**
   * Case libre et atteignable, loin des bords (6 cases, comme le jeu) et du
   * joueur. Ligne de front : dans la place au bout du couloir le plus
   * éloigné du joueur — l'autre bout au départ, derrière lui s'il a déjà
   * traversé.
   */
  private spawnPoint(world: WorldMap, player: { x: number; y: number }, swims: boolean): { x: number; y: number } | null {
    const free = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= world.w || y >= world.h) return false;
      const i = y * world.w + x;
      return !!world.reachable[i] && !world.blocked[i] && (!world.water[i] || swims);
    };
    const end = this.frontEnd(world, player);
    if (end) {
      for (let tries = 0; tries < 200; tries++) {
        const x = Math.floor(end.x + this.rng.range(-8, 8));
        const y = Math.floor(end.y + this.rng.range(-8, 8));
        if (free(x, y) && Math.hypot(x + 0.5 - player.x, y + 0.95 - player.y) >= SPAWN_MIN_DIST * 2) return { x: x + 0.5, y: y + 0.95 };
      }
    }
    const margin = 6;
    for (let tries = 0; tries < 200; tries++) {
      const x = margin + this.rng.int(Math.max(1, world.w - margin * 2));
      const y = margin + this.rng.int(Math.max(1, world.h - margin * 2));
      const i = y * world.w + x;
      if (!world.reachable[i] || world.blocked[i] || (world.water[i] && !swims)) continue;
      if (tries < 120 && this.crowded(x, y)) continue;
      if (Math.hypot(x + 0.5 - player.x, y + 0.95 - player.y) < SPAWN_MIN_DIST) continue;
      return { x: x + 0.5, y: y + 0.95 };
    }
    return null;
  }

  /** Un autre Pokémon de la vague arrive déjà à moins de SPREAD cases. */
  private crowded(x: number, y: number): boolean {
    return this.pending.some((p) => Math.hypot(p.x - x - 0.5, p.y - y - 0.95) < SPREAD);
  }

  /** Une case libre près du dresseur, à distance du joueur : là où tombe sa Poké Ball. */
  private spawnNear(world: WorldMap, from: { x: number; y: number }, player: Actor, swims: boolean): { x: number; y: number } | null {
    for (let tries = 0; tries < 90; tries++) {
      const a = this.rng.range(0, Math.PI * 2);
      const d = this.rng.range(1.2, THROW_RANGE);
      const x = Math.floor(from.x + Math.cos(a) * d);
      const y = Math.floor(from.y + Math.sin(a) * d);
      if (x < 1 || y < 1 || x >= world.w - 1 || y >= world.h - 1) continue;
      const i = y * world.w + x;
      if (!world.reachable[i] || world.blocked[i] || (world.water[i] && !swims)) continue;
      if (tries < 60 && this.crowded(x, y)) continue;
      if (Math.hypot(x + 0.5 - player.x, y + 0.95 - player.y) < SPAWN_MIN_DIST * 0.7) continue;
      return { x: x + 0.5, y: y + 0.95 };
    }
    return null;
  }

  /**
   * Les dresseurs de la salle (data/trainers.ts) : un par vague, deux pour une vague de plus de
   * trois Pokémon ; leurs Pokémon prennent les couleurs de leur classe. Ils attendent chacun à
   * sa place, loin de l'entrée, qu'on les voie faire les cent pas. Parfois, un top dresseur
   * ajoute sa propre vague, la dernière : un demi-boss.
   */
  private assignTrainers(world: WorldMap, run: Run): void {
    const pool = run.fauna();
    this.leadsFor = -1;
    this.recast = (k) => {
      for (const m of this.waves.flat()) if (m.group === k) m.id = pickMember(this.rng, this.groups[k].cls, pool, run.variety);
    };
    // (Le chef de la salle, CHIEF_LEVELS plus haut, ne compte pas : le top dresseur garde son niveau.)
    const level = Math.max(...this.waves.flat().filter((m) => m.role === 'wild').map((m) => m.level));
    // Pas de top dresseur au premier acte (retour de test : « tout ce qui est top dresseur arrive un peu plus tard »).
    if (!this.special && run.act >= 1 && this.rng.chance(ACE_CHANCE + 0.05 * run.act)) {
      this.waves.push(Array.from({ length: ACE_TEAM }, () => ({ id: 0, level: level + ACE_LEVELS, role: 'wild' as const })));
    }
    const last = this.waves.length - 1;
    this.waves.forEach((wave, w) => {
      const ace = last === w && wave.length === ACE_TEAM && wave[0].id === 0;
      const n = ace ? 1 : wave.length > SOLO_MAX ? 2 : 1;
      const first = this.groups.length;
      for (let k = 0; k < n; k++) {
        const cls = ace ? this.rng.pick(ACES) : pickClass(this.rng, run.biome, run.act === 0 ? 0 : 0.35);
        const at = this.spawnPoint(world, world.spawn, false) ?? world.spawn;
        this.groups.push({ trainer: new Trainer(TRAINER_CLASSES[cls].sprite, at, null, 2.5), cls, wave: w, actors: [], thrown: false, done: false, ace });
      }
      wave.forEach((m, i) => {
        m.group = first + (i % n);
        m.id = pickMember(this.rng, this.groups[m.group].cls, pool, run.variety);
      });
    });
  }

  /** Temple : les vagues vaincues jusqu'ici (celle en cours ne compte pas, sauf salle libérée). */
  get templeCleared(): number {
    if (this.special !== 'temple') return 0;
    return this.templeFloor * TEMPLE_FLOOR_WAVES + (this.phase === 'cleared' || this.phase === 'open' ? this.waves.length : this.wave);
  }
  /** L'étage de la tour en cours (pris à la run au début de la salle). */
  private templeFloor = 0;
  /** Le nom du gardien de l'étage en cours (les étages sont tirés au sort : Run.templeFloors). */
  private templeBoss = '';
  /** L'étage en cours est-il le sommet (FINAL_ENTRANCE) ? */
  private templeHall = false;

  /** Les dresseurs encore dans la salle, pour le rendu. */
  get trainers(): Trainer[] {
    return this.groups.filter((g) => !g.trainer.gone).map((g) => g.trainer);
  }

  /** Il s'enfuit par la sortie la plus proche, au-delà du bord de la carte. */
  private flee(g: TrainerGroup, world: WorldMap): void {
    g.done = true;
    const t = g.trainer;
    // Ses Pokémon battus, il rend ce qu'il a pris.
    this.releaseCaptives(g, t);
    if (this.catcher === g) this.capture.reset();
    const e = [...world.exits].sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
    if (!e) return t.fleeTo(t.x, -2);
    t.fleeTo(e.side === 'W' ? -2 : e.side === 'E' ? world.w + 2 : e.x, e.side === 'N' ? -2 : e.side === 'S' ? world.h + 2 : e.y);
  }

  /** Ligne de front : le bout du couloir le plus éloigné du joueur, d'où surgit la vague (null : salle ordinaire). */
  private frontEnd(world: WorldMap, player: { x: number; y: number }): { x: number; y: number } | null {
    if (!world.front) return null;
    const { near, far } = world.front;
    return Math.hypot(player.x - near.x, player.y - near.y) > Math.hypot(player.x - far.x, player.y - far.y) ? near : far;
  }

  /**
   * Ligne de front : annonce la vague avant ses anneaux : grondement et sol qui
   * tremble, sans flèche ni texte.
   * Rend le préavis, en secondes.
   */
  private announce(world: WorldMap, player: Actor): number {
    const end = this.frontEnd(world, player);
    if (!end) return 0;
    // Plus de flèche rose vers le bout d'où vient la vague (retour de test : « c'est un peu chiant ») :
    // le grondement et la secousse suffisent à prévenir.
    this.dropIncoming();
    sfx('quake');
    this.host.rumble();
    return FRONT_WARN;
  }

  private dropIncoming(): void {
    this.incoming?.el.remove();
    this.incoming = null;
  }

  /**
   * Tour du temple : l'étage vaincu et ses objets pris (run/landing.ts, l'éboulis levé), l'escalier du
   * fond s'ouvre (retour du 7 décembre 2026 : « il faut que la personne monte la tour elle-même sur
   * les escaliers, pas qu'on se téléporte directement dans l'étage suivant »). Une lueur à son pied,
   * une étiquette au-dessus ; on y monte à pied (updateOpen), en ligne n'importe qui de l'équipe.
   */
  openStairs(world: WorldMap, next: string, color: string): void {
    const c = world.climb;
    if (!c || this.stairs) return;
    // Comme une porte de route (biomeLabel) : l'étage en grand, à la couleur de la lueur.
    const label = this.label('', color);
    label.classList.add('open', 'route');
    const name = document.createElement('span');
    name.className = 'room-biome';
    name.textContent = `↑ ${next}`;
    name.style.setProperty('--b', color);
    label.prepend(name);
    this.stairs = { ...c, color, label };
    // Les marches se débloquent, du bord de la salle au bord de la carte : on les gravit à pied vers
    // le nord (retour du 7 décembre 2026 : « qu'on puisse monter normal », « des escaliers classiques
    // qui montent vers l'étage suivant »). Les invités en ligne bâtissent leur salle chez eux : ils
    // la gardent bloquée (l'hôte, lui, fait monter toute l'équipe).
    const cx = Math.floor(c.x);
    for (let y = 0; y < Math.floor(c.y); y++)
      for (let x = cx - 1; x <= cx + 1; x++) {
        world.blocked[y * world.w + x] = 0;
        world.solid[y * world.w + x] = 0;
      }
    sfx('doorOpen');
    this.host.message('L’escalier est ouvert : monte à l’étage suivant');
  }

  private openDoors(): void {
    this.phase = 'open';
    sfx('doorOpen');
    for (const d of this.doors) d.label.classList.add('open');
    this.caveLabel?.classList.add('open');
    if (this.doors.some((d) => d.offer.biome)) this.host.message(this.doors.length > 1 ? 'Choisissez votre route' : 'La route est ouverte');
    else if (this.doors.length) this.host.message(this.doors.length > 1 ? 'Choisissez une sortie' : 'La sortie est ouverte');
  }

  /** Récompense au centre de la carte (CombatArena._spawn_boon), sur la case libre la plus proche. */
  private placePedestal(world: WorldMap, run: Run): void {
    const cx = world.w / 2;
    const cy = world.h / 2;
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    // Sans Surf, jamais sur l'îlot du Lac (retour de test : « si le mec n'a pas Surf, il ne
    // pourra jamais prendre la récompense ») : la case la plus centrale qu'on atteint à pied.
    const reach = this.swim ? world.reachable : landReachable(world);
    for (let y = 2; y < world.h - 2; y++) {
      for (let x = 2; x < world.w - 2; x++) {
        const i = y * world.w + x;
        if (!reach[i] || world.blocked[i] || world.water[i]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bestD) {
          bestD = d;
          best = { x: x + 0.5, y: y + 0.8 };
        }
      }
    }
    if (!best) return;
    // Après un champion, pas de don : ses Éclats de Champion attendent au centre, à prendre avec
    // [E] comme une récompense de salle (retour de test du 17 novembre 2026 : « tu remplaces le
    // don par un éclat de champion »).
    if (run.isBoss()) {
      this.pedestal = { ...best, color: SHARD_COLOR, reward: 'shards', label: this.label('[E]', '#efe6d2'), badge: null };
      return;
    }
    // Un don sans donateur annoncé (première salle, sortie de boss, salle forcée) : on le tire
    // maintenant, pour que le badge posé et l'écran des dons montrent le même légendaire (retour
    // de test : le badge de Mew s'affichait par défaut, puis l'écran proposait Électhor).
    if (run.reward === 'boon' && !run.donor) run.donor = run.boons.pickDonor(run.rng) ?? undefined;
    const color = REWARD_COLOR[run.reward];
    let badge: HTMLElement | null = null;
    if (run.reward === 'boon' && run.donor) {
      badge = document.createElement('div');
      badge.className = 'rw-pedestal';
      badge.append(donorBadge(run.donor));
      this.layer.append(badge);
    }
    // Pas de texte au-dessus de la récompense : seulement [E], quand on s'en approche.
    this.pedestal = { ...best, color, reward: run.reward, donor: run.donor, label: this.label('[E]', '#efe6d2'), badge };
    this.host.prepareReward(run.reward);
  }

  private updateOpen(input: InputSample, world: WorldMap, run: Run, player: Actor, others: readonly Actor[], claimers: readonly Actor[]): void {
    const everyone = [player, ...others];
    // Bouche de grotte : on s'avance dans le trou, contre la paroi (la case de paroi bloque, le pied s'arrête au ras).
    const cave = world.cave;
    if (cave && !cave.used && everyone.some((a) => Math.abs(a.x - (cave.x + 0.5)) < 0.9 && a.y < cave.y + 1.75)) {
      this.toCave = true;
      this.phase = 'fadeOut';
      sfx('doorEnter');
      return;
    }
    // L'escalier de la tour : on le gravit, et l'écran passe au noir vers le haut des marches.
    const st = this.stairs;
    if (st && everyone.some((a) => Math.abs(a.x - st.x) < st.half && a.y < st.y - 2.4)) {
      this.toStairs = true;
      this.phase = 'fadeOut';
      sfx('doorEnter');
      return;
    }
    const p = this.pedestal;
    if (p) {
      const nearTo = (a: Actor) => Math.hypot(a.x - p.x, a.y - p.y) < PICKUP_RADIUS + 0.6;
      p.label.classList.toggle('open', everyone.some(nearTo));
      // L'écran de choix s'ouvre chez l'hôte, qu'il soit le preneur ou un invité (le don est pour toute l'équipe).
      // `by` : qui l'a prise ; un invité choisit chez lui (main.ts, remoteUi).
      const by = nearTo(player) && input.interact ? player : claimers.find(nearTo);
      if (by) this.claim(run, by);
    }
    for (const d of this.doors) {
      const who = everyone.find((a) => this.atExit(world, a, d.exit));
      if (who) {
        if (d.offer.locked) {
          if (this.nag <= 0) this.host.message(`${CS_BLOCK[d.offer.locked]} : il faut la CS ${csName(d.offer.locked)} pour aller ${toBiome(d.offer.biome!)}`);
          this.nag = LOCKED_NAG;
          continue;
        }
        // Une récompense laissée au centre est perdue en passant la porte, comme dans le jeu.
        this.chosen = d.offer;
        this.phase = 'fadeOut';
        sfx('doorEnter');
        return;
      }
    }
  }

  private claim(run: Run, by: Actor): void {
    const p = this.pedestal;
    if (!p) return;
    if (p.reward === 'shards') {
      this.host.claimShards();
      this.consume();
      return;
    }
    if (run.reward !== 'loot') {
      // Dons ou nouvelle attaque : l'écran de choix ; la récompense ne part qu'une fois prise.
      this.host.openReward(run.reward, () => this.consume(), by);
      return;
    }
    // CombatArena._grant_loot(room, 2.0) : le double du gain de la salle.
    // (Écart voulu : LOOT_GOLD, toujours le même.)
    const gold = LOOT_GOLD;
    run.money += gold;
    sfx('loot');
    this.host.message(`₽ Butin : +${gold} ₽`);
    this.consume();
  }

  /** La récompense est prise : elle disparaît du centre. */
  private consume(): void {
    const p = this.pedestal;
    if (!p) return;
    this.fx.attackAnim('fx_boost', p.x, p.y);
    p.label.remove();
    p.badge?.remove();
    this.pedestal = null;
  }

  /** Le joueur s'engage dans l'ouverture : il touche le bord, en face de la sortie. */
  private atExit(world: WorldMap, a: Actor, e: Exit): boolean {
    const half = e.width / 2 + 0.6;
    switch (e.side) {
      case 'N':
        return a.y < 1.9 && Math.abs(a.x - e.x) < half;
      case 'S':
        return a.y > world.h - 0.3 && Math.abs(a.x - e.x) < half;
      case 'W':
        return a.x < 1.0 && Math.abs(a.y - e.y) < half;
      case 'E':
        return a.x > world.w - 1.0 && Math.abs(a.y - e.y) < half;
    }
  }

  /**
   * Porte d'une salle spéciale : son nom en grand, à sa couleur, et dessous
   * ce qu'elle promet (le marchand : ses deux offres).
   */
  private specialLabel(offer: ExitOffer): HTMLElement {
    const sp = SPECIALS[offer.special!];
    const el =
      offer.special === 'merchant'
        ? this.label('Pari · Don contre des PV', sp.color)
        : this.label('', REWARD_COLOR[offer.reward], rewardIcon(offer.reward, offer.donor));
    el.classList.add('route');
    const name = document.createElement('span');
    name.className = 'room-biome';
    essIcon(sp.icon, name);
    name.append(sp.name);
    name.style.setProperty('--b', sp.color);
    el.prepend(name);
    // Horde : son espèce sous le nom, pour venir y chercher une recrue.
    if (offer.special === 'horde' && offer.horde !== undefined) {
      const who = document.createElement('span');
      who.className = 'room-champ';
      who.textContent = '…';
      name.after(who);
      void loadInfo(offer.horde).then((inf) => (who.textContent = inf.name));
    }
    return el;
  }

  /** Une récompense hors porte (le marchand) : on la tire et on ouvre son écran. */
  grant(reward: Reward, done: () => void = () => {}): void {
    this.host.prepareReward(reward);
    this.host.openReward(reward, done);
  }

  /**
   * Porte de sortie de boss : le biome en grand, à sa couleur, et dessous la
   * récompense de la première salle (ou la CS qui manque, porte grisée).
   */
  private biomeLabel(offer: ExitOffer): HTMLElement {
    const biome = offer.biome!;
    const cs = offer.locked && CS_LIST.find((c) => c.id === offer.locked);
    const place = offer.victory ? { name: VICTORY_ROAD.name, color: VICTORY_ROAD.color } : { name: BIOMES[biome].name, color: BIOME_COLOR[biome] };
    // Sous le nom du biome, l'icône de la récompense seule (retour de test : moins de texte). Une
    // porte barrée n'a que le nom, grisé : l'obstacle devant (drawOverlay) dit le reste.
    const el = cs ? this.label('', '#b9b2a4') : this.label('', REWARD_COLOR[offer.reward], rewardIcon(offer.reward, offer.donor));
    el.classList.add('route');
    el.classList.toggle('locked', !!cs);
    const name = document.createElement('span');
    name.className = 'room-biome';
    name.textContent = `→ ${place.name}`;
    name.style.setProperty('--b', place.color);
    el.prepend(name);
    // Qui garde ce biome, et son type : la route se choisit aussi aux types (Run.championAhead).
    if (offer.champion) {
      const who = document.createElement('span');
      who.className = 'room-champ';
      who.textContent = offer.champion.name;
      typePill(offer.champion.type, who);
      name.after(who);
    }
    return el;
  }

  /** Une étiquette sans texte : l'icône de la récompense seule, en grand. */
  private iconLabel(icon: HTMLElement): HTMLElement {
    const el = this.label('', '#efe6d2', icon);
    el.classList.add('icon-only');
    return el;
  }

  private label(text: string, color: string, icon: HTMLElement | null = null): HTMLElement {
    const el = document.createElement('div');
    el.className = 'room-label';
    if (icon) el.append(icon);
    el.append(text);
    el.style.setProperty('--c', color);
    this.layer.append(el);
    return el;
  }

  /** En grotte : les étiquettes de la salle s'effacent, elle reste en l'état pour le retour. */
  setHidden(hidden: boolean): void {
    this.layer.hidden = hidden;
  }

  /** Retour de grotte : la bouche est consommée, son étiquette part. */
  caveDone(): void {
    this.caveLabel?.remove();
    this.caveLabel = null;
  }

  /** Hors run (le Repaire) : ni vagues, ni portes, ni voile. */
  clear(): void {
    this.clearLabels();
    this.pending = [];
    this.held = [];
    this.waves = [];
    this.groups = [];
    this.total = 0;
    this.phase = 'over';
    this.fade = 0;
    this.special = null;
    this.host.setTimer(null);
  }

  private clearLabels(): void {
    this.layer.replaceChildren();
    this.layer.hidden = false;
    this.caveLabel = null;
    this.pedestal = null;
    this.stairs = null;
    this.toStairs = false;
    this.doors = [];
    this.incoming = null;
  }

  /** Au sol, sous les Pokémon : anneaux d'annonce des apparitions. */
  drawGround(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const sx = (x: number) => Math.round((x * TILE - camX) * k);
    const sy = (y: number) => Math.round((y * TILE - camY) * k);

    // Anneau magenta qui grandit puis se resserre (0,15 → 1 sur 85 %, puis → 0,05).
    for (const p of this.boss ? [] : this.pending) {
      // Préavis de la Ligne de front : pas encore d'anneau.
      if (p.t < 0) continue;
      const u = p.t / SPAWN_ANNOUNCE;
      const scale = u < 0.85 ? 0.15 + 0.85 * (u / 0.85) : 1 - 0.95 * ((u - 0.85) / 0.15);
      const r = 0.9 * scale * TILE * k;
      b.strokeStyle = 'rgba(242,89,191,0.7)';
      b.lineWidth = Math.max(1, Math.round(0.14 * TILE * k * scale));
      b.beginPath();
      b.ellipse(sx(p.x), sy(p.y), r, r * 0.55, 0, 0, Math.PI * 2);
      b.stroke();
    }
  }

  /**
   * Les portes gardées par Surf : une mare en vraies tuiles du tileset (BLOB.pond, berge de terre),
   * trois cases de profondeur sur toute l'ouverture, posée dans les décors de sol (world.decals).
   * 9 décembre 2026, A-FAIRE : « la bande d'eau de Surf dessinée par-dessus le décor (de vraies cases
   * d'eau seraient plus jolies) ». Les décors de sol se cuisent avec le sol : rend vrai s'il faut
   * recuire (main.ts, après start). Pas de case d'eau ni de blocage pour autant (world.water) : la
   * porte doit rester atteignable à pied, pour qu'elle dise quelle CS il faut.
   */
  surfPools(world: WorldMap): boolean {
    let any = false;
    for (const d of this.doors) {
      if (d.offer.locked !== 'surf') continue;
      const e = d.exit;
      const horiz = e.side === 'N' || e.side === 'S';
      const half = e.width / 2;
      // Les cases de l'ouverture (generate.ts, findExits : x au milieu, y au milieu + 0,5 sur les côtés).
      const a0 = Math.round(horiz ? e.x - half : e.y - 0.5 - half);
      const a1 = a0 + Math.round(e.width) - 1;
      const depth = [0, 1, 2].map((k) => (e.side === 'N' ? k : e.side === 'S' ? world.h - 1 - k : e.side === 'W' ? k : world.w - 1 - k));
      const mask = new Uint8Array(world.w * world.h);
      depth.forEach((b, k) => {
        // La rangée du fond, côté salle, a les coins coupés : la mare s'arrondit au lieu d'un rectangle.
        const cut = k === 2 && a1 - a0 >= 3 ? 1 : 0;
        for (let a = a0 + cut; a <= a1 - cut; a++) {
          const [x, y] = horiz ? [a, b] : [b, a];
          if (x >= 0 && y >= 0 && x < world.w && y < world.h) mask[y * world.w + x] = 1;
        }
      });
      useGrid(world.w, world.h);
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        const x = i % world.w;
        const y = (i / world.w) | 0;
        world.decals.push({ tile: blobTile(mask, x, y, BLOB.pond), x, y });
      }
      d.pool = any = true;
    }
    return any;
  }

  /**
   * Une porte gardée par une CS : une rangée de l'obstacle que la CS lève, une case par case de
   * l'ouverture et une de chaque côté (pas de jour où se faufiler), sur la ligne de la porte ;
   * pour Surf, une bande d'eau qui ondule, deux cases de profondeur.
   */
  private drawCsBlock(b: CanvasRenderingContext2D, e: Exit, cs: CsId, sx: (x: number) => number, sy: (y: number) => number, k: number, time: number): void {
    const horiz = e.side === 'N' || e.side === 'S';
    const half = e.width / 2 + 1;
    if (cs === 'surf') {
      // Juste l'ouverture (une bande plus large passait sur la frondaison des arbres voisins), avec
      // une berge d'écume côté salle.
      const w = e.width / 2 + 0.3;
      const [x0, x1, y0, y1] = horiz ? [e.x - w, e.x + w, e.y - 1, e.y + 1] : [e.x - 1, e.x + 1, e.y - w, e.y + w];
      b.fillStyle = '#3d7fc4';
      b.fillRect(sx(x0), sy(y0), sx(x1) - sx(x0), sy(y1) - sy(y0));
      b.fillStyle = '#e8f6ff';
      if (e.side === 'N') b.fillRect(sx(x0), sy(y1) - 2 * k, sx(x1) - sx(x0), 2 * k);
      else if (e.side === 'S') b.fillRect(sx(x0), sy(y0), sx(x1) - sx(x0), 2 * k);
      else if (e.side === 'W') b.fillRect(sx(x1) - 2 * k, sy(y0), 2 * k, sy(y1) - sy(y0));
      else b.fillRect(sx(x0), sy(y0), 2 * k, sy(y1) - sy(y0));
      // Vaguelettes claires qui glissent, en pixels (le reste du jeu est en pixel art).
      b.fillStyle = '#9fd3f5';
      for (let gy = Math.ceil(y0 * 4); gy < y1 * 4; gy += 2) {
        for (let gx = Math.floor(x0); gx < x1; gx++) {
          const off = ((time * 0.8 + gy * 0.37 + gx * 0.61) % 1) * TILE * k;
          const px = sx(gx) + Math.round(off);
          if (px + 4 * k > sx(x1)) continue;
          b.fillRect(px, sy(gy / 4), 4 * k, k);
        }
      }
      return;
    }
    const sheet = obstacleSheets.get(CS_OBSTACLE[cs]!);
    if (!sheet) return;
    const s = 32 * 0.5 * k;
    for (let t = -half + 0.5; t <= half - 0.5; t += 1) {
      const [cx, foot] = horiz ? [e.x + t, e.y + 0.5] : [e.x, e.y + t + 0.5];
      b.drawImage(sheet, 0, 0, 32, 32, Math.round(sx(cx) - s / 2), Math.round(sy(foot) - s + k), Math.round(s), Math.round(s));
    }
  }

  /**
   * Par-dessus le décor : portes (barrière fermée, lueur ouverte) et
   * récompense. Au ras du bord de carte, la frondaison des arbres de lisière
   * les aurait cachées.
   */
  drawOverlay(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    const sx = (x: number) => Math.round((x * TILE - camX) * k);
    const sy = (y: number) => Math.round((y * TILE - camY) * k);

    for (const d of this.doors) {
      const e = d.exit;
      const horiz = e.side === 'N' || e.side === 'S';
      const half = e.width / 2;
      if (d.offer.locked) {
        // (La mare de Surf est déjà au sol, en tuiles : surfPools. Chez un invité, la bande dessinée.)
        if (!(d.pool && d.offer.locked === 'surf')) this.drawCsBlock(b, e, d.offer.locked, sx, sy, k, time);
      } else if (this.phase !== 'open' && this.phase !== 'fadeOut') {
        // Barrière de bois en travers de l'ouverture : deux poteaux, deux lisses.
        const pts = horiz
          ? [
              [e.x - half, e.y],
              [e.x + half, e.y],
            ]
          : [
              [e.x, e.y - half],
              [e.x, e.y + half],
            ];
        const [[x0, y0], [x1, y1]] = pts;
        b.fillStyle = '#3b2414';
        if (horiz) {
          b.fillRect(sx(x0), sy(y0) - 9 * k, sx(x1) - sx(x0), 4 * k);
          b.fillRect(sx(x0), sy(y0) - 4 * k, sx(x1) - sx(x0), 3 * k);
          b.fillStyle = '#8a5a32';
          b.fillRect(sx(x0), sy(y0) - 8 * k, sx(x1) - sx(x0), 2 * k);
          b.fillRect(sx(x0), sy(y0) - 3 * k, sx(x1) - sx(x0), 1 * k);
        } else {
          b.fillRect(sx(x0) - 2 * k, sy(y0), 4 * k, sy(y1) - sy(y0));
          b.fillStyle = '#8a5a32';
          b.fillRect(sx(x0) - 1 * k, sy(y0), 2 * k, sy(y1) - sy(y0));
        }
        b.fillStyle = '#3b2414';
        for (const [px, py] of pts) b.fillRect(sx(px) - 2 * k, sy(py) - 12 * k, 4 * k, 12 * k);
      } else {
        // Ouverte : lueur au sol à la couleur de la récompense (du biome, en sortie de boss), et particules qui montent.
        const color = d.offer.biome ? BIOME_COLOR[d.offer.biome] : REWARD_COLOR[d.offer.reward];
        const cx = sx(e.x);
        const cy = sy(e.y);
        const rx = (horiz ? half + 0.5 : 1.2) * TILE * k;
        const ry = (horiz ? 1.2 : half + 0.5) * TILE * k * 0.6;
        b.globalCompositeOperation = 'lighter';
        const g = b.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, withAlpha(color, 0.6 + 0.15 * Math.sin(time * 3)));
        g.addColorStop(1, withAlpha(color, 0));
        b.fillStyle = g;
        b.beginPath();
        b.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        b.fill();
        for (let i = 0; i < 22; i++) {
          const ph = (time * 0.3 + i * 0.137) % 1;
          const ox = (((i * 0.618) % 1) - 0.5) * 2 * (horiz ? half : 0.8);
          const oy = (((i * 0.382) % 1) - 0.5) * 2 * (horiz ? 0.8 : half);
          b.fillStyle = withAlpha(color, 1 - ph);
          b.fillRect(sx(e.x + ox), sy(e.y + oy) - Math.round(ph * 24 * k), 2 * k, 2 * k);
        }
        b.globalCompositeOperation = 'source-over';
      }
    }

    // L'escalier ouvert de la tour : la lueur d'une porte ouverte au pied des marches, et des
    // particules qui montent le long de l'escalier.
    const st = this.stairs;
    if (st) {
      const cx = sx(st.x);
      const cy = sy(st.y);
      const rx = (st.half + 0.6) * TILE * k;
      const ry = 1.1 * TILE * k * 0.6;
      b.globalCompositeOperation = 'lighter';
      const g = b.createRadialGradient(cx, cy, 0, cx, cy, rx);
      g.addColorStop(0, withAlpha(st.color, 0.55 + 0.15 * Math.sin(time * 3)));
      g.addColorStop(1, withAlpha(st.color, 0));
      b.fillStyle = g;
      b.beginPath();
      b.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      b.fill();
      for (let i = 0; i < 26; i++) {
        const ph = (time * 0.25 + i * 0.137) % 1;
        const ox = (((i * 0.618) % 1) - 0.5) * 2 * st.half;
        b.fillStyle = withAlpha(st.color, 1 - ph);
        b.fillRect(sx(st.x + ox), cy - Math.round(ph * 4 * TILE * k), 2 * k, 2 * k);
      }
      b.globalCompositeOperation = 'source-over';
    }

    const p = this.pedestal;
    if (p) {
      // L'icône de la récompense flotte au-dessus de son ombre (src/ui/rewardicons.ts).
      const cx = sx(p.x);
      const base = sy(p.y);
      const bob = Math.round(Math.sin(time * 2.4) * 2 * k);
      b.fillStyle = 'rgba(16,24,12,0.3)';
      b.beginPath();
      b.ellipse(cx, base, 6 * k, 2.2 * k, 0, 0, Math.PI * 2);
      b.fill();
      // Halo à la couleur de la récompense : elle se repère de loin, même sur une herbe chargée.
      const glowY = base - 14 * k + bob;
      b.globalCompositeOperation = 'lighter';
      const g = b.createRadialGradient(cx, glowY, 0, cx, glowY, 16 * k);
      g.addColorStop(0, withAlpha(p.color, 0.45 + 0.1 * Math.sin(time * 3)));
      g.addColorStop(1, withAlpha(p.color, 0));
      b.fillStyle = g;
      b.fillRect(cx - 16 * k, glowY - 16 * k, 32 * k, 32 * k);
      b.globalCompositeOperation = 'source-over';
      if (p.reward !== 'boon') drawRewardIcon(b, p.reward, cx, glowY, 20 * k);
    }
  }

  /**
   * Après l'étalonnage de la salle, avec les torches (renderer.ts) : l'escalier ouvert de la tour
   * luit dans la pénombre de l'étage. La lueur de drawOverlay, passée sous l'assombrissement, s'y
   * voyait à peine. (L'invité en ligne n'a que celle-là : drawOverlay seul lui est rejoué.)
   */
  drawLight(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    const st = this.stairs;
    if (!st) return;
    const cx = (st.x * TILE - camX) * k;
    const foot = (st.y * TILE - camY) * k;
    const pulse = 0.85 + 0.15 * Math.sin(time * 3);
    b.globalCompositeOperation = 'lighter';
    // Les marches, éclairées d'en bas.
    const w = (st.half + 0.2) * TILE * k;
    const up = b.createLinearGradient(0, foot, 0, foot - 4 * TILE * k);
    up.addColorStop(0, withAlpha(st.color, 0.3 * pulse));
    up.addColorStop(1, withAlpha(st.color, 0));
    b.fillStyle = up;
    b.fillRect(cx - w, foot - 4 * TILE * k, w * 2, 4 * TILE * k);
    // La flaque de lumière à leur pied.
    const r = (st.half + 1.5) * TILE * k;
    const g = b.createRadialGradient(cx, foot, 0, cx, foot, r);
    g.addColorStop(0, withAlpha(st.color, 0.4 * pulse));
    g.addColorStop(1, withAlpha(st.color, 0));
    b.fillStyle = g;
    b.beginPath();
    b.ellipse(cx, foot, r, r * 0.5, 0, 0, Math.PI * 2);
    b.fill();
    b.globalCompositeOperation = 'source-over';
  }

  /** Étiquettes HTML des portes ouvertes et de la récompense, recalées sur la caméra. */
  placeLabels(proj: Projector): void {
    for (const d of this.doors) {
      const e = d.exit;
      // Étiquette vers l'intérieur de la carte, pour qu'elle ne sorte pas de l'écran.
      // Une porte de route porte deux lignes (biome et récompense) : un peu plus loin du bord.
      const far = d.offer.biome ? 1.25 : 1;
      // Une porte ordinaire : son icône flotte juste au-dessus de la sortie elle-même (retour de
      // test), un peu en retrait du bord pour rester à l'écran.
      const onDoor = d.label.classList.contains('icon-only');
      // Sur une porte ordinaire, l'icône se centre sur le halo de la sortie (retour de test : « il est un peu sur la
      // gauche du halo flottant ») : à peine rentrée vers la carte, pour que le bord de l'écran ne la coupe pas.
      const ox = e.side === 'W' ? (onDoor ? 0.3 : 2.2 * far) : e.side === 'E' ? (onDoor ? -0.3 : -2.2 * far) : 0;
      const oy = e.side === 'N' ? (onDoor ? 0.5 : 1.6 * far) : e.side === 'S' ? (onDoor ? -0.6 : -1.6 * far) : onDoor ? -0.4 : -1;
      const p = proj.toCss(e.x + ox, e.y + oy);
      d.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    }
    if (this.caveLabel && this.caveAt) {
      const c = this.caveAt;
      const p = proj.toCss(c.x + 0.5, c.y - 1.4);
      this.caveLabel.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    }
    if (this.stairs) {
      // En haut des marches (elles montent de quatre rangées au-dessus du pied, hors de la salle) :
      // au-dessus de qui les gravit.
      const p = proj.toCss(this.stairs.x, this.stairs.y - 3.2);
      this.stairs.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
    }
    if (this.pedestal) {
      const p = proj.toCss(this.pedestal.x, this.pedestal.y - 2.2);
      this.pedestal.label.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      const badge = this.pedestal.badge;
      if (badge) {
        // Là où le canvas dessinait l'icône : 14 px du tampon au-dessus du sol, 1,4 case de large.
        const q = proj.toCss(this.pedestal.x, this.pedestal.y - 14 / TILE);
        badge.style.setProperty('--s', `${Math.round(1.4 * proj.perTile)}px`);
        badge.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -50%)`;
      }
    }
    if (this.incoming) this.placeIncoming(this.incoming, proj);
  }

  /**
   * Flèche de la vague : au-dessus du bout du couloir s'il est à l'écran,
   * pointée vers le bas ; sinon plaquée au bord, sur la droite qui joint le
   * centre de l'écran à ce bout, et pointée vers lui.
   */
  private placeIncoming(inc: { x: number; y: number; el: HTMLElement }, proj: Projector): void {
    const p = proj.toCss(inc.x, inc.y - 2);
    const w = this.layer.clientWidth;
    const h = this.layer.clientHeight;
    const margin = 70;
    const cx = w / 2;
    const cy = h / 2;
    const dx = p.x - cx;
    const dy = p.y - cy;
    // Facteur qui ramène le point sur le cadre intérieur (marge) : ≥ 1, il est déjà dedans.
    const k = Math.min(dx ? (cx - margin) / Math.abs(dx) : Infinity, dy ? (cy - margin) / Math.abs(dy) : Infinity);
    const edge = k < 1;
    const x = edge ? cx + dx * k : p.x;
    const y = edge ? cy + dy * k : p.y;
    inc.el.classList.toggle('edge', edge);
    inc.el.style.setProperty('--a', `${edge ? Math.atan2(dy, dx) : Math.PI / 2}rad`);
    inc.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }

}

const csName = (id: string) => CS_LIST.find((c) => c.id === id)?.name ?? id;
/** « à l'Océan », « au Lac », « aux … » : la préposition qui va devant le nom du biome. */
const toBiome = (b: BiomeId) => {
  const name = BIOMES[b].name;
  return /^[AEIOUÉÈÊ]/.test(name) ? `à l'${name}` : FEMININE.has(b) ? `à la ${name}` : `au ${name}`;
};
const FEMININE = new Set<BiomeId>(['prairie', 'foret', 'plage']);
