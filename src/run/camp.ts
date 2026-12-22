import type { Belt } from './railway';
import { loadImage, loadInfo, loadSheet, PLAYER_ACTIONS, sizeMult } from '../assets/pmd';
import { hash2, Rng } from '../core/rng';
import { linesOf } from '../data/bestiary';
import { fillLine, MUSINGS, PERSONAS, SLEEPY } from '../data/chatter';
import { evolutionOf, preEvolutionOf } from '../data/evolutions';
import { builderId, CAMP_NPCS, ISLAND_NPCS, SWIMMERS, TRIAL_NPCS } from '../data/species';
import { isHabitatGame, TRIAL_SHEETS, type OwnTrial } from '../data/trials';
import { Actor, dirFromVector } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { BuildingId } from '../meta/catalog';
import { GARDEN, GARDEN_PLOTS, MATERIALS, NECTARS, nectarFor } from '../meta/crafting';
import type { Save } from '../meta/save';
import type { Projector } from '../render/combatfx';
import { HABITATS, homeType, HUT_ROOM, typesOf, type PokeType } from '../meta/habitats';
import { CAMP_ATELIER_GLADE, CAMP_EAST_GLADE, CAMP_GLADE, CAMP_LAKE, CAMP_X, cleanThin, clearAreas, heightAt, useGrid, type Pocket, type WorldMap } from '../world/generate';
import { BAR, CAMP_PROPS, CAMPFIRE, EXTRA, FENCES, LAMP, LANE, PLAZA_TILES, PROPS, TILE, TOWN_DECOR, TREES, URN_GLOW, URNS, type SpriteDef, type Tile } from '../world/tiles';
import { Gossip, type Chatty } from './gossip';
import { live, newHabit, newTrip, walkTo, type Habit, type Trip } from './habits';
import { Placer, type Spot } from './placement';
import { drawDummy } from './shop';
import { LEAGUE_GATE } from './run';
import { START } from './circuits';
import { buildValley, smoothLane, VALLEY_LANDING, valleyZone, type Bed as Nest, type ValleyHome } from './valley';
import { MH as PLAN_H, MW as PLAN_W, paintPlan, type Region } from '../ui/worldplan';

// Le Repaire, le camp des rebelles entre deux runs (HubWorld.gd, redessiné) :
// une clairière de nuit autour d'un grand feu cerclé de torches, un lac au
// sud. Au début, il n'y a presque personne : Dracolosse sous l'arche de
// lierre du départ (au nord), Porygon devant la hutte de l'équipe (à l'est),
// le bâtisseur devant son atelier de bois (au sud-ouest, près de la berge ;
// Charpenti, qui évolue à mesure que le camp grandit), Roucarnage à son
// relais, à côté de Dracolosse (le jeu en ligne, dès la première partie),
// Bouldeneu, le savant, au sud du feu entre l'atelier et la buvette, qui
// explique toutes les mécaniques (ajout : le jeu n'a pas d'encyclopédie). Un
// « ! » flotte au-dessus d'un gardien qui a du neuf (meta/news.ts). Chaque
// aménagement bâti fait venir du monde :
// - le poste d'expédition (à l'est, sous le terrain d'entraînement) : une
//   petite place de briques, la carte des expéditions, et Démolosse, qui
//   envoie des libérés en mission ;
// - la buvette (au sud-est de la place) : Kangourex, la doyenne, derrière son
//   comptoir, le tableau des quêtes dans le dos (ajout : le jeu n'a pas de
//   quêtes) ; une table ronde attend les clients. Écart voulu (retour de
//   test) : tous deux étaient là dès le départ, on les gagne désormais ;
// - l'étude d'Alakazam (sud-ouest) : améliorations, CS ;
// - le marché du tuteur (ouest) : M. Mime et ses deux étals de CT, et Miaouss
//   à un troisième, qui vend les objets tenus et les Super Bonbons ;
// - le dortoir (nord-ouest) : des tipis, et des paillasses où l'on dort ;
// - le terrain d'entraînement (nord-est) : des mannequins qu'on frappe ;
// - le ponton (sur la rive, à l'écart du feu) : on y marche au-dessus de l'eau ;
// - le défrichage (à l'ouest) : une clairière gagnée sur la forêt, où des
//   libérés viennent se promener ; on y bâtit ensuite le champ (des libérés
//   le cultivent) et deux maisons (des paillasses, plus de libérés au camp) ;
// - les jardins (autour de la place) : massifs, bacs de fleurs, et deux bancs
//   où des libérés s'assoient ;
// - les lampadaires (le long des allées, éteints : le Repaire n'a pas de
//   nuit qui tombe) : des libérés veillent dessous ;
// - le défrichage de l'est (derrière la hutte de l'équipe) : une seconde
//   clairière, où l'on bâtit le bourg (deux maisons, une place pavée et son
//   puits, l'allée pavée de briques : le coin « ville » du camp, et bien plus
//   de libérés au camp) ;
// - l'atelier de l'artisan (ajout, sur la rive du lac à l'est du ponton,
//   dans sa propre clairière) : Queulorior et ses recettes, la coupelle à
//   nectar et le visiteur qu'il attire ; le potager d'Héliatronc, ses trois
//   trois parcelles en fleurs, vient avec le champ (meta/crafting.ts).
// Ajout : des allées de sols variés (galets, planches, gravier, briques,
// sable) mènent du chemin de terre aux bâtiments qui n'en avaient pas.
// En dehors des gardiens des postes, le camp ne compte que des libérés — ceux
// qu'on a débloqués, qu'on n'emmène pas et qui ne sont pas en mission : endormis sur les rondins du feu ou au
// dortoir, à l'entraînement, à la nage dans le lac (ceux d'eau), ou à flâner.
// (27-28 novembre 2026 : Roigada y est seul, gardien de la tour du temple ; Lugia et Noadkoko sont partis.)
// Sur l'île, loin au sud du lac, un temple dont on gravit l'escalier, Lugia et
// deux ermites : on n'y va qu'à la nage, avec la CS Surf. Un repère tressaute
// au-dessus du gardien dont on s'approche ; E ouvre son écran (main.ts), après
// sa présentation la première fois.
//
// Écarts voulus avec le jeu : un camp resserré (le jeu étalait ses quartiers
// sur 116 × 96 cases), des aménagements payés en Baies en plus du bois, de la
// pierre et des vivres, et un camp qui s'agrandit sur la forêt.

export type Station = 'start' | 'team' | 'builder' | 'missions' | 'quests' | 'lore' | 'moves' | 'upgrades' | 'items' | 'online' | 'garden' | 'craft' | 'visitor' | 'recruit' | 'feats' | 'map' | 'temple' | 'trial' | 'dig';

export const STATIONS: Record<Station, { id: number; type: string; title: string; kicker: string; intro: string }> = {
  start: {
    id: CAMP_NPCS.start,
    type: 'dragon',
    title: 'Départ',
    kicker: 'en route',
    intro: 'Prêt à repartir ? Passe l’arche.',
  },
  team: {
    id: CAMP_NPCS.team,
    type: 'normal',
    title: 'Équipe',
    kicker: 'la hutte',
    intro: 'Choisis qui part avec toi.',
  },
  builder: {
    id: CAMP_NPCS.builder,
    type: 'ground',
    title: 'Aménagements',
    kicker: 'le bâtisseur',
    intro: 'Construisons de quoi agrandir le camp.',
  },
  missions: {
    id: CAMP_NPCS.missions,
    type: 'dark',
    title: 'Missions',
    kicker: 'le pisteur',
    intro: 'Envoie des libérés en mission : ils rapportent des ressources.',
  },
  quests: {
    id: CAMP_NPCS.quests,
    type: 'normal',
    title: 'Quêtes',
    kicker: 'la doyenne',
    intro: 'Relève mes quêtes : des Pokémon rares te rejoindront.',
  },
  // Ajout (retour de test : « au lieu d'appuyer sur une touche, créer un PNJ » ; « un panneau
  // avec un plan, juste avant de partir ») : Xatu, qui voit le passé et l'avenir, tient le
  // carnet des exploits près de l'arche du départ ; à côté, le plan du monde sur un panneau.
  feats: {
    id: CAMP_NPCS.feats,
    type: 'psychic',
    title: 'Exploits',
    kicker: 'le chroniqueur',
    intro: 'J’inscris tes exploits. Reviens les réclamer.',
  },
  map: {
    // (Pas de gardien : le panneau du plan, à côté de l'arche.)
    id: 0,
    type: 'normal',
    title: 'Plan du monde',
    kicker: 'le panneau du départ',
    intro: '',
  },
  lore: {
    id: CAMP_NPCS.lore,
    type: 'grass',
    title: 'Leçons',
    kicker: 'le savant',
    intro: 'Demande-moi comment le jeu marche.',
  },
  moves: {
    id: CAMP_NPCS.moves,
    type: 'psychic',
    title: 'CT',
    kicker: 'le tuteur',
    intro: 'Je t’apprends de nouvelles attaques, contre des Baies.',
  },
  upgrades: {
    id: CAMP_NPCS.upgrades,
    type: 'psychic',
    title: 'Améliorations',
    kicker: 'l’étude',
    intro: 'Des améliorations pour toute l’équipe, contre des Baies.',
  },
  // Ajout (retour de test) : les objets tenus et les Super Bonbons quittent l'étude d'Alakazam
  // pour l'étal de Miaouss, au marché.
  items: {
    id: CAMP_NPCS.items,
    type: 'normal',
    title: 'Objets',
    kicker: 'le marchand',
    intro: 'Objets tenus et Super Bonbons, contre des Baies.',
  },
  online: {
    id: CAMP_NPCS.online,
    type: 'flying',
    title: 'En ligne',
    kicker: 'le messager',
    intro: 'Je t’emmène jouer avec d’autres rebelles.',
  },
  // Ajout (retour de test : « on sème des graines… un artisan… le nectar ») : le potager du
  // champ, l'atelier de l'artisan, et le Pokémon qu'un nectar a attiré (meta/crafting.ts).
  garden: {
    id: CAMP_NPCS.garden,
    type: 'grass',
    title: 'Potager',
    kicker: 'la jardinière',
    intro: 'Choisis ce que je plante : ça pousse pendant tes runs.',
  },
  craft: {
    id: CAMP_NPCS.craft,
    type: 'normal',
    title: 'Atelier',
    kicker: 'l’artisan',
    intro: 'Apporte-moi tes trouvailles : j’en fais des objets rares.',
  },
  visitor: {
    // (Son espèce change à chaque nectar : stationId la lit dans la sauvegarde.)
    id: 0,
    type: 'normal',
    title: 'Visiteur',
    kicker: 'attiré par le nectar',
    intro: '',
  },
  recruit: {
    // (La première recrue de la file d'attente, Save.candidates : stationId la lit dans la sauvegarde.)
    id: 0,
    type: 'normal',
    title: 'Recrue',
    kicker: 'veut rejoindre la rébellion',
    intro: '',
  },
  // Ajout (27 novembre 2026, « l'île ne sert à rien ; un seul Pokémon, mais qui a un rôle ; entrer
  // dans le temple ») : seul sur l'île, il garde la tour du temple (run/room.ts, `temple`). Roigada,
  // l'ermite, et non Lugia (retour du 28 : « pas un légendaire comme gardien ; j'aime bien
  // Roigada ») : Lugia attend au sommet de la tour.
  temple: {
    id: ISLAND_NPCS.hermits[0],
    type: 'psychic',
    title: 'Tour du temple',
    kicker: 'l’ermite de l’île',
    intro: 'Cinq étages, cinq terrains. Au sommet de chacun, un gardien. Monte, si tu l’oses.',
  },
  // Les référents des habitats (18 décembre 2026) : toujours là, ils lancent l'épreuve de leur habitat
  // (`arg` : 1 + l'habitat, HABITATS ; l'espèce et le titre de chacun dans TRIALS).
  trial: {
    id: 0,
    type: 'normal',
    title: 'Épreuve',
    kicker: 'le gardien de l’habitat',
    intro: '',
  },
  // Le mineur de la Mine de fer (21 décembre 2026, retour du joueur sur la fouille : « je vois pas où c'est, le truc de
  // fossile ») : Galeking, devant la bouche de la mine, propose la fouille (ui/mining.ts).
  dig: {
    id: 306,
    type: 'steel',
    title: 'La fouille',
    kicker: 'la Mine de fer',
    intro: '',
  },
};
/** Le nom de l'épreuve de chaque habitat : Chartor au volcan (run/eruption.ts), Mackogneur au dojo (run/dojotrial.ts), Ectoplasma au portail (run/ghosttrial.ts). */
const OWN_TRIALS: Record<OwnTrial, string> = { fire: 'Épreuve du volcan', fighting: 'Épreuves du dojo', ghost: 'Le portail de l’Envers' };
const trialTitle = (type: keyof typeof TRIAL_NPCS): string => (isHabitatGame(type) ? TRIAL_SHEETS[type].title : OWN_TRIALS[type]);
/** L'habitat d'un référent (`arg` : 1 + l'habitat). */
const trialType = (arg = 1) => HABITATS[arg - 1].type as keyof typeof TRIAL_NPCS;
const postTitle = (p: { station: Station; arg?: number }) => (p.station === 'trial' ? trialTitle(trialType(p.arg)) : STATIONS[p.station].title);

/**
 * Le gardien d'un poste : le bâtisseur évolue avec le nombre d'aménagements
 * bâtis ; le visiteur est l'espèce que le nectar a attirée (`visitor`), la recrue
 * celle qui attend la première (`recruit`).
 */
export const stationId = (station: Station, built: readonly BuildingId[], visitor = 0, recruit = 0): number =>
  station === 'builder' ? builderId(built.length) : station === 'visitor' ? visitor : station === 'recruit' ? recruit : STATIONS[station].id;

/** Ce que disent ceux qui n'ont pas de poste (NpcDialogue.gd : « sage », « ermite », et le camp). */
const LINES = {
  sage: ['Peu franchissent l’eau. Encore moins reviennent en parler.', 'Ces pierres tenaient debout bien avant les Poké Balls. Elles verront leur fin.', 'Ta rébellion n’invente rien, petit. Elle se souvient.'],
  hermit: ['On vit ici sans chaînes depuis toujours. On ne savait pas que c’était rare.', 'Le lac nous protège mieux qu’aucune palissade.', 'Reste si tu veux. Repars si tu dois. Personne ne te retiendra.'],
  farmer: ['La terre d’ici est bonne. Personne ne l’avait jamais retournée.', 'Ce qui pousse là nourrira le camp tout l’hiver.', 'Des racines, des choux, des baies… et pas un dresseur à l’horizon.'],
  // Le bourg (A-FAIRE 2.3 bis : « une activité aux libérés du bourg ») : porteurs d'eau et lavandière.
  water: ['Un seau pour chaque maison, et on recommence.', 'L’eau du puits est glacée, même l’été.', 'Avant, je buvais dans les flaques des routes. Un puits, tu te rends compte ?'],
  washer: ['Frotte, rince, étends. Le linge sèche vite, ici.', 'Les foulards de la rébellion doivent être propres pour la prochaine run !', 'Pas une tache ne me résiste. Pas même la boue du Marais.'],
  quarry: ['Un coup, deux coups… et la pierre cède. Elle finit toujours par céder.', 'Cette pierre-là deviendra un mur du bourg. Ou une marche. Ou un caillou.', 'Avant, je cassais des rochers pour un dresseur. Maintenant, c’est pour nous.'],
  trainer: ['Encore une série. Le champion, lui, ne se repose pas.', 'Ce mannequin a la tête de {champion}. Enfin, je l’imagine.', 'Frappe, esquive, recommence. C’est tout.'],
};

/** Un Insecte qu'on vient de dénicher dans l'herbe haute (run/habits.ts). */
const FOUND = ['!!', 'Oh non. Tu m’as vu.', 'Comment tu as su ?', 'J’étais une feuille ! UNE FEUILLE !', 'Encore perdu…', 'Ne dis rien aux autres !', 'C’est l’antenne qui dépassait ?'];

/** Portée d'un poste (on parle à son gardien ou on s'approche de l'arche) et d'un Pokémon à qui parler. */
const POST_REACH = 2.4;
const TALK_REACH = 2;
/** D'où un habitant remarque notre passage : plus loin que d'où l'on lui parle. */
const GREET_REACH = 3.2;
/** Portée de l'urne d'un habitat (depuis le devant de l'urne). */
const URN_REACH = 1.3;
/** À cette distance (cases) d'un nid libre, on peut s'y nicher. */
const NEST_REACH = 1.7;
/** Les Psy assez petits (et assez rêveurs) pour un coussin du Sanctuaire : Abra, Ralts, Méditikka, Okéoké, Natu… */
const CUSHIONED: ReadonlySet<number> = new Set([63, 96, 151, 177, 280, 307, 325, 343, 360, 433, 439, 481, 517, 574, 577, 605, 677, 789]);

/** Le corps couché d'un Pokémon, relevé sur sa pose : sa largeur, et sa ligne la plus basse sous ses pieds debout (px). */
const resting = new Map<string, { w: number; low: number }>();
function restingBody(a: Actor): { w: number; low: number } {
  const sheet = a.sheet;
  const anim = sheet && a.pose ? sheet.actions.get(a.pose) : undefined;
  if (!sheet || !anim) return { w: 0, low: 0 };
  const row = anim.rows >= 8 ? a.dir : 0;
  const key = `${a.speciesId} ${a.pose} ${row}`;
  let body = resting.get(key);
  if (!body) {
    const c = document.createElement('canvas');
    c.width = anim.fw;
    c.height = anim.fh;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(anim.image, 0, row * anim.fh, anim.fw, anim.fh, 0, 0, anim.fw, anim.fh);
    const d = g.getImageData(0, 0, anim.fw, anim.fh).data;
    let [x0, x1, y1] = [anim.fw, 0, 0];
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] < 128) continue;
      const [x, y] = [((i - 3) / 4) % anim.fw, Math.floor((i - 3) / 4 / anim.fw)];
      [x0, x1, y1] = [Math.min(x0, x), Math.max(x1, x), Math.max(y1, y)];
    }
    body = { w: Math.max(0, x1 - x0 + 1), low: y1 + 1 - anim.fh / 2 + sheet.fh / 2 - (sheet.footRow + 1) };
    resting.set(key, body);
  }
  return body;
}
const restingWidth = (a: Actor): number => restingBody(a).w * drawnSize(a);
/** De combien le lever (px) pour que son ventre, et non ses pieds debout, touche le sol où il est couché. */
const restingLift = (a: Actor): number => restingBody(a).low * drawnSize(a);
/** (La taille du jeu : une case de planche fait 1,75 case de décor, fois la carrure de l'espèce ; renderer.ts, baseSpriteScale.) */
const drawnSize = (a: Actor): number => (a.sheet ? ((1.75 * TILE) / a.sheet.fw) * (a.info ? sizeMult(a.info) : 1) : 1);
/** L'espèce du passeur du lac : Lokhlass. */
const FERRYMAN = 131;
/** Portée du passeur, depuis l'endroit où l'on se tient sur sa rive. */
const FERRY_REACH = 1.6;
/** La traversée : le voile tombe (s), reste noir le temps de passer (s), se relève (s). */
const CROSS_FADE = 0.35;
const CROSS_HOLD = 0.25;
/**
 * La traversée à dos de Lokhlass (12 décembre 2026, retour du joueur : « il faut qu'il nous déplace
 * un peu ; si on le voit se déplacer très vite, ça peut rendre ça plus sympa ») : on saute sur son
 * dos (RIDE_HOP s), il file sur l'eau (au moins RIDE_SPEED cases/s, la traversée en RIDE_MAX s au
 * plus), on saute sur la rive. `RIDE_PERCH` : de combien le Pokémon monte au-dessus de lui (px).
 */
const RIDE_HOP = 0.35;
const RIDE_SPEED = 9;
const RIDE_MAX = 2.6;
const RIDE_PERCH = 9;
/** Le tangage du passager pendant la nage (rad/s : un balancement par coup de nageoire). */
const RIDE_SWAY = 9;
/** Libérés qui nagent dans le lac du Repaire : les jouables de type Eau, et ceux qui nagent d'eux-mêmes. */
const AQUATIC = new Set([7, ...SWIMMERS]);
/** Marge (cases) avant de lâcher celui à qui l'on parle au profit d'un voisin. */
const STICKY = 0.5;
/** Graine fixe : le Repaire est toujours le même. */
export const CAMP_SEED = 9001;
/** CT exposées sur les étals du tuteur, puis l'étal de Miaouss (objets tenus, Super Bonbon). */
const STALL_CTS = [
  ['machine_FIRE', 'machine_ELECTRIC', 'machine_WATER'],
  ['machine_PSYCHIC', 'machine_GROUND', 'machine_ICE'],
  ['CHOICEBAND', 'RARECANDY', 'LEFTOVERS'],
];
/** Taille de la flamme d'Essentials à l'écran (sa case de 192 px ramenée à ~31 px de décor). */
const FLAME_SCALE = 0.16;
/** Cercle de pierres du feu : nombre de cailloux, demi-axes en cases (aplati, comme vu de trois quarts). */
const HEARTH_STONES = 8;
const HEARTH_RX = 1.35;
const HEARTH_RY = 0.75;
/** Hauteur (px) du dessus d'un rondin : qui s'y couche se dessine d'autant plus haut. */
const LOG_TOP = 7;
/** Hauteur (px) de l'assise d'un banc des jardins. */
const BENCH_TOP = 6;
/** Hauteur (px) de l'assise d'un siège de la buvette. */
const SEAT_TOP = 5;
/** La teinte de chaque nectar dans sa coupelle (et de ses volutes). */
const NECTAR_TINT: Record<string, string> = { 'nectar-flower': '#ff8fc8', 'nectar-sea': '#5fc8ff', 'nectar-fire': '#ff9a3c', 'nectar-odd': '#b48cff' };
/** Ce que devient chaque plante du potager : ses boutons, puis sa fleur (planche du tileset). */
const PLANT_LOOK: Record<string, { bud: SpriteDef; bloom: SpriteDef }> = {
  'energy-root': { bud: CAMP_PROPS.garden.buds[2], bloom: CAMP_PROPS.garden.blooms[1] },
  'white-herb': { bud: CAMP_PROPS.garden.buds[0], bloom: CAMP_PROPS.garden.blooms[0] },
  'mental-herb': { bud: CAMP_PROPS.garden.buds[1], bloom: CAMP_PROPS.garden.blooms[2] },
  'power-herb': { bud: CAMP_PROPS.garden.buds[2], bloom: CAMP_PROPS.garden.pink },
  'revival-herb': { bud: CAMP_PROPS.garden.buds[1], bloom: CAMP_PROPS.garden.blue },
};
/** Une parcelle mûre du potager : la plante à récolter flotte au-dessus. */
type Bed = { x: number; y: number; icon: string };
/** Un repère du plan du Repaire (Camp.planMarks, ui/journal.ts) : en cases. */
export interface PlanMark {
  x: number;
  y: number;
  label: string;
  kind: 'post' | 'place' | 'habitat';
  /** Un habitat : son type (sa couleur sur le plan). */
  type?: PokeType;
}

/** Demi-largeur (en cases) d'une allée du Repaire. */
const LANE_R = 1.7;

/**
 * Où se tient chaque poste, par rapport au feu (en cases) : build les pose là, et
 * campPockets ouvre leur poche dans la forêt du Repaire compact.
 */
const POSTS = {
  hut: [16, -0.6],
  yard: [-8.5, 12],
  study: [-17, 7.4],
  market: [-17, -2.4],
  dorm: [-12, -9.4],
  training: [11, -8],
  scout: [19, -5.4],
  elder: [12, 9],
  lab: [-15, 19.5],
  relay: [8, -12.4],
  gate: [0.5, -14],
  // Le coin du départ, à gauche de l'arche : le panneau du plan du monde et Xatu.
  chronicle: [-6.5, -10.5],
  // Les passages de la place vers l'atelier du bâtisseur et l'Étude : à mi-chemin, sur leur allée.
  yardWay: [-4.5, 6.5],
  studyWay: [-9, 3.4],
  // La carrière, au nord-est derrière le relais, et la trouée qui l'y relie.
  quarry: [20, -11],
  quarryWay: [14, -12],
  // Les deux chantiers de fin (27 novembre 2026, « agrandir le Repaire ») : le verger dans la forêt
  // du sud-ouest, au-delà du coin du savant ; le hameau du lac au sud-est, au-delà de l'atelier.
  // Chacun a sa trouée vers la partie déjà ouverte (le coin du savant, la clairière de l'atelier).
  orchard: [-31, 16],
  orchardWay: [-23, 17.5],
  lakeside: [35, 11],
  lakesideWay: [28, 14],
} as const satisfies Record<string, readonly [number, number]>;

/**
 * Les poches du Repaire compact (generate.ts, `pockets`) : autour de chaque poste d'office
 * (l'arche de Dracolosse, le relais, la hutte de l'équipe, l'atelier du bâtisseur, le coin
 * du savant), et de chaque aménagement bâti. Le reste est forêt : bâtir agrandit le camp.
 * Les clairières défrichées et l'atelier de l'artisan ont déjà les leurs (generate.ts).
 * (Le vallon des habitats s'ouvre case par case : valleyOpen, run/valley.ts.)
 */
export function campPockets(built: readonly BuildingId[], hub: { x: number; y: number } = { x: CAMP_X, y: 19 }): Pocket[] {
  const p = (k: keyof typeof POSTS, rx: number, ry: number): Pocket => ({ x: hub.x + POSTS[k][0], y: hub.y + POSTS[k][1], rx, ry });
  const has = (b: BuildingId) => built.includes(b);
  return [
    p('gate', 6, 3.5),
    p('chronicle', 5.5, 3.8),
    p('relay', 5, 3.5),
    p('hut', 6, 4.5),
    // Retour de test : « il y a un peu trop d'arbres qui gênent… je dois faire tout un détour »
    // pour l'atelier du bâtisseur et l'Étude d'Alakazam. Leurs poches sont plus larges, et une
    // trouée sur leur allée les relie à la place.
    p('yard', 8, 5.5),
    p('yardWay', 5, 4),
    p('lab', 6.5, 4.5),
    ...(has('study') ? [p('study', 7.5, 5.5), p('studyWay', 5.5, 4)] : []),
    ...(has('market') ? [p('market', 9, 4.5)] : []),
    ...(has('dorm') ? [p('dorm', 8.5, 4.5)] : []),
    ...(has('training') ? [p('training', 6.5, 4)] : []),
    ...(has('outpost') ? [p('scout', 5.5, 3.5)] : []),
    ...(has('tavern') ? [p('elder', 7, 4)] : []),
    ...(has('quarry') ? [p('quarry', 6.5, 4.5), p('quarryWay', 4.5, 3)] : []),
    ...(has('orchard') ? [p('orchard', 9, 6), p('orchardWay', 5, 4)] : []),
    ...(has('lakeside') ? [p('lakeside', 7.5, 6), p('lakesideWay', 5, 4)] : []),
  ];
}

/**
 * Combien de libérés vivent au camp (les derniers débloqués) : seize, plus
 * la place que fait chaque aménagement. Au-delà, le camp deviendrait illisible.
 */
const DWELLERS = 16;
const DWELLERS_PER: Partial<Record<BuildingId, number>> = { houses: 10, hamlet: 12, gardens: 2, lamps: 2 };
/**
 * Libérés logés par chaque habitat du vallon, en plus des autres (les derniers venus de son type). Le
 * 13 décembre 2026 (« des Pokémon qui sont pas dans leur lieu […] un Blizzi dans une prairie, un
 * Pokémon crabe dans la forêt ») : cinq, et un libéré dont un type a son habitat bâti ne va plus
 * ailleurs au Repaire (build, `homeless`), même quand son habitat est plein.
 */
const HABITAT_DWELLERS = 5;
/**
 * Lampadaire éteint : le Repaire n'a pas de cycle jour et nuit, et un
 * lampadaire allumé sous un ciel clair se voyait (retour de test). Les torches
 * et le feu suffisent à éclairer la place.
 */
const LAMP_OFF: SpriteDef = { ...LAMP, light: false };
/** Écart minimal entre deux lampadaires (cases), et entre un lampadaire et un gardien. */
const LAMP_GAP = 7;
const LAMP_CLEAR = 3;

interface Post {
  station: Station;
  actor: Actor;
  /** Où il regarde quand personne ne lui parle. */
  rest: number;
  /** Repère « ! » : du neuf à son poste (meta/news.ts) ; caché sinon. */
  news: HTMLElement;
  /** Recrue : son rang dans la file d'attente (Save.candidates). */
  arg?: number;
  /** Une recrue flâne autour du feu en attendant qu'on lui parle. */
  wander?: { home: Spot; radius: number; goal: Spot; wait: number };
}

interface Talker extends Chatty {
  actor: Actor;
  lines: string[];
  talk: number;
  bubble: HTMLElement;
  bubbleT: number;
  /** Dans combien de temps il pourra de nouveau réagir à notre passage (`greet`). */
  greetT?: number;
  /** S'entraîne sur ce mannequin (ou, `rock`, taille ce rocher à la carrière). */
  dummy?: { x: number; y: number; hitT: number; trainT: number; rock?: boolean };
  /** Porteur d'eau : du puits (arrêt 0) à une maison et retour, le seau plein à l'aller. */
  /** Un habitant du vallon : ce que fait son type (run/habits.ts). */
  habit?: Habit;
  /** Le nid où il dort. */
  bed?: Nest;
  /** Le chemin vers celui qu'il va retrouver pour discuter (run/gossip.ts). */
  visit: Trip;
  errand?: { stops: Spot[]; i: number; wait: number; carry: boolean; path: Spot[] | null; stuckT: number };
  /** Lavandière : frotte le linge dans son baquet (`scrubT` : prochain geste). */
  wash?: { scrubT: number };
  /** Va et vient autour de `home` (au pas), en restant dans l'eau si `water` ; `ry` : demi-axe vertical, s'il diffère. */
  wander?: { home: Spot; radius: number; ry?: number; goal: Spot; wait: number; water?: boolean };
}

export class Camp {
  active = false;
  /** Une épreuve est en cours (run/eruption.ts) : plus d'invites, rien ne répond à E. */
  quiet = false;
  /** Une course traverse le Repaire : ses habitants ne sont plus là (main.ts, campers), leurs bulles et leurs « ! » non plus. */
  empty = false;
  /** L'invite du wagonnet (run/railway.ts) : elle passe devant les autres. */
  cart = '';
  /** La voie du wagonnet, le tapis du dépôt et les câbles de la Centrale (run/railway.ts), en cases de la carte. */
  rails: Spot[] | null = null;
  belt: Belt | null = null;
  wires: Spot[][] = [];
  /** Les Pokémon du camp, à dessiner avec les autres. */
  readonly npcs: Actor[] = [];
  private posts: Post[] = [];
  /** Pokémon libérés, dormeurs, ceux qui s'entraînent, le passeur et les habitants de l'île. */
  private talkers: Talker[] = [];
  /** Les conversations entre voisins (run/gossip.ts). */
  private readonly gossip = new Gossip(true);
  private fire = { x: 0, y: 0 };
  /** Le baquet de la lavandière (bourg), sous sa corde à linge. */
  private gate = { x: 0, y: 0 };
  /** 0 à 1 : le halo de l'arche s'embrase quand on part en run (main.ts, startDeparture). */
  departGlow = 0;
  /** Étals du tuteur : pied de l'auvent, et les CT posées sur la table. */
  private stalls: { x: number; y: number; icons: string[] }[] = [];
  /** Ponton bâti (pied du sprite), dessiné au ras du sol pour qu'on marche dessus. */
  private jetty: Spot | null = null;
  /** Temple de l'île : son pied, et la rangée du haut de l'escalier (sa ligne de tri). */
  private temple = { x: 0, y: 0, top: 0 };
  /** La coupelle devant l'atelier (pied du socle), et le nectar qui y est posé (icône, teinte ; vides sinon). */
  private lure: { x: number; y: number; icon: string; color: string } | null = null;
  /**
   * Les urnes des habitats du vallon (Save.habitatLures) : le pied de l'urne, son état (vide ; un nectar y luit ;
   * son visiteur est arrivé), et ce que dit l'invite quand on s'en approche (`hint` ; `can` : E y pose le nectar
   * de son type). `burst` : l'âge (s) du jaillissement quand on la retrouve avec son visiteur ; -1 avant.
   */
  private urns: { x: number; y: number; type: PokeType; state: 'empty' | 'lit' | 'ready'; hint: string; can: boolean; burst: number }[] = [];
  /**
   * Le duel contre le visiteur d'une urne (main.ts, startDuel) : son gardien de poste quitte la carte le
   * temps du combat (c'est un Pokémon de combat qui prend sa place) ; rend où il se tenait.
   */
  takeVisitor(arg: number): Spot | null {
    const p = this.posts.find((q) => q.station === 'visitor' && q.arg === arg);
    if (!p) return null;
    const at = { x: p.actor.x, y: p.actor.y };
    p.actor.x = p.actor.prevX = -50;
    p.news.hidden = true;
    return at;
  }
  /** Plus aucun Pokémon de ce type à attirer par une urne ? (main.ts, d'après la sauvegarde) */
  barren: (type: PokeType) => boolean = () => false;
  /** L'urne dont on s'approche (indice dans `urns`), -1 sinon. */
  private atUrn = -1;
  /** Les nids et les coussins du vallon, et celui, libre, devant lequel on se tient. */
  private nests: Nest[] = [];
  private atNest: Nest | null = null;
  /** Où le joueur s'est niché, d'où il venait, et depuis quand. */
  private nested: { bed: Nest; from: Spot; t: number } | null = null;
  /** E devant l'urne d'un habitat, avec son nectar en réserve : main.ts le pose. */
  onLure: ((type: PokeType) => void) | null = null;
  /** Les parcelles mûres du potager : la plante à récolter, qui flotte au-dessus. */
  private beds: Bed[] = [];
  private near: Post | Talker | null = null;
  /** Le panneau du plan du monde, à côté de l'arche ; on s'en approche (pas de gardien). */
  private board: Spot | null = null;
  /** On passe l'arche du départ (main.ts lance la run) ; `leaveT` évite de la relancer en boucle. */
  onLeave: (() => void) | null = null;
  /**
   * On passe la porte du temple, en haut de son escalier (main.ts lance la tour). Retour du 7
   * décembre 2026 : « pour rentrer dans le temple, juste rentrer, sans parler à Roigada : ça
   * simplifierait ». Lui parler ouvre toujours son écran (règles, ce qu'on y combat, l'entrée).
   */
  onTemple: (() => void) | null = null;
  private leaveT = 0;
  /** Le plan en petit, peint sur le panneau. */
  private boardArt: HTMLCanvasElement | null = null;
  private atBoard = false;
  /**
   * Le passeur du lac (9 décembre 2026, « un raccourci vers le vallon ») : deux rives, chacune où
   * l'on se tient pour l'appeler (`stand`) ; E y fait traverser. Vide tant que le vallon est fermé.
   */
  private ferries: { stand: Spot; dir: number; boat: Spot; actor: Actor }[] = [];
  /** La rive où il attend (indice dans `ferries`) : un seul Lokhlass à la fois, du côté du joueur. */
  private berth = 0;
  /** Le pied de l'arche du Cimetière, s'il est bâti (run/ghosttrial.ts). */
  portal: Spot | null = null;
  /** Le bas de l'escalier de la tombe, au Sanctuaire, s'il est bâti (run/trials/minds.ts). */
  hole: Spot | null = null;
  /** L'arche de Noctali : son passage s'ouvre dessous (main.ts, `gate`). */
  arch: Spot | null = null;
  /** La bouche de la Mine de fer, où l'on fouille (ui/mining.ts). */
  dig: Spot | null = null;
  /** La bouche de la grotte de Grolem : Grolem l'ouvre, on y entre (main.ts, `gate`). */
  cave: Spot | null = null;
  /** La porte de la Centrale : Élekable l'ouvre, on y entre (main.ts, `gate`). */
  plant: Spot | null = null;
  /** Les portes des huttes de la forêt : on y entre (main.ts, `enterHut`). */
  huts: readonly Spot[] = [];
  /** Les portes des maisons d'habitat (run/valley.ts, `houses`). */
  houses: readonly (Spot & { type: PokeType })[] = [];
  /** Les tipis du décor, où l'on entre aussi (world/huts.ts, TENTS) ; `cold` : à la Banquise. */
  tents: (Spot & { cold: boolean })[] = [];
  /** Le pré clos de la ferme, où l'on rentre le troupeau (run/trials/meadows.ts). */
  pen: { x: number; y: number; w: number; h: number; gate: Spot } | null = null;
  /** Les arbres à baies du potager de la ferme (valley.ts, berryPatch), et leurs planches d'Essentials. */
  private orchard: { x: number; y: number; berry: string; phase: number }[] = [];
  private berrySheets = new Map<string, HTMLImageElement>();
  /** La planche de la tour d'Essentials : l'escalier de la tombe y est. */
  private stairSheet: HTMLImageElement | null = null;
  /** Les mannequins du Tatami qu'aucun habitant ne frappe (pied, en cases). */
  private idleDummies: Spot[] = [];
  /** Les habitats bâtis du vallon (leur centre, en cases, et leur nom), pour le plan du Repaire (planMarks). */
  private valleySpots: { x: number; y: number; name: string; type: PokeType }[] = [];
  /** La rive dont on s'approche (indice dans `ferries`), -1 sinon. */
  private atFerry = -1;
  /**
   * Sous l'arche, en haut des marches du temple (12 décembre 2026, retour du joueur : « quand je suis
   * dans le hub, ça rentre tout seul […] je marche et je rentre dans la tour, super nul ») : on n'y
   * part plus en poussant vers le nord, mais avec [E], comme partout ailleurs au Repaire.
   */
  private atGate = false;
  private atTemple = false;
  /**
   * La traversée en cours : le temps écoulé, la rive d'arrivée, et si l'on y a déjà été posé (au
   * voile, faute de chemin d'eau) ; `path` : le trajet de Lokhlass sur l'eau, `len` sa longueur, `from`
   * où l'on se tenait sur la rive de départ.
   */
  private crossing: { t: number; to: number; moved: boolean; path: Spot[] | null; len: number; from: Spot } | null = null;
  /** À dos de Lokhlass : main.ts ne fait plus marcher le Pokémon, c'est la traversée qui le porte. */
  get riding(): boolean {
    return !!this.crossing?.path;
  }
  /**
   * Niché (14 décembre 2026, demande du joueur : « quand on voit un nid qui est vide, on peut aller dedans pour se nicher ») :
   * le Pokémon dort, main.ts ne le fait plus marcher. Une direction, [E] ou un dash : il se lève. Rend vrai tant qu'il dort.
   */
  nesting(player: Actor, input: InputSample): boolean {
    const n = this.nested;
    if (!n) return false;
    if (n.t > 0.35 && (Math.hypot(input.mx, input.my) > 0.3 || input.interact || input.dash)) {
      this.nested = null;
      player.pose = null;
      player.action = null;
      player.perch = 0;
      player.x = player.prevX = n.from.x;
      player.y = player.prevY = n.from.y;
      player.playAction(['Hop'], 0);
      this.leaveT = 0.4;
      return true;
    }
    return true;
  }
  /** Se couche dans un nid, ou sur un coussin. */
  private nestle(player: Actor, bed: Nest): void {
    this.nested = { bed, from: { x: player.x, y: player.y }, t: 0 };
    player.x = player.prevX = bed.x;
    player.y = player.prevY = bed.y;
    player.setPose(['Sleep', 'Laying', 'Sit']);
    player.perch = restingLift(player) + (bed.top ?? 0);
  }
  /** Le voile de la traversée (de 0 à 1), que main.ts ajoute au sien. */
  fade = 0;
  private lead = '';
  private readonly icons = new Map<string, HTMLImageElement>();
  private flame: HTMLImageElement | null = null;
  private readonly layer: HTMLElement;
  private readonly prompt: HTMLElement;
  /** Repère au-dessus du gardien dont on s'approche (il tressaute). */
  private readonly mark: HTMLElement;

  constructor(
    parent: HTMLElement,
    private readonly open: (station: Station, arg?: number) => void,
    /** Planche du décor : le temple et le ponton se dessinent à part (escalier, plancher praticables). */
    private readonly atlas: CanvasImageSource,
  ) {
    this.layer = document.createElement('div');
    this.layer.className = 'room-labels';
    this.prompt = document.createElement('div');
    this.prompt.className = 'shop-prompt da-paper';
    this.prompt.hidden = true;
    this.mark = document.createElement('div');
    this.mark.className = 'room-label camp-mark';
    parent.append(this.layer, this.prompt);
    for (const f of [...STALL_CTS.flat(), ...Object.values(NECTARS).map((n) => n.icon), ...Object.values(MATERIALS).map((m) => m.icon)]) {
      void loadImage(`/game/assets/essentials/items/${f}.png`)
        .then((img) => this.icons.set(f, img))
        .catch(() => {});
    }
    void loadImage(CAMPFIRE.url)
      .then((img) => (this.flame = img))
      .catch(() => {});
  }

  /** Le référent d'un habitat, là où il se tient (run/habitattrial.ts). */
  keeper(type: PokeType): Actor | null {
    return this.posts.find((p) => p.station === 'trial' && trialType(p.arg) === type)?.actor ?? null;
  }
  clear(): void {
    this.active = false;
    this.posts = [];
    this.board = null;
    this.atBoard = false;
    this.ferries = [];
    this.berth = 0;
    this.valleySpots = [];
    this.portal = null;
    this.hole = null;
    this.arch = null;
    this.dig = null;
    this.plant = null;
    this.rails = null;
    this.belt = null;
    this.wires = [];
    this.huts = [];
    this.houses = [];
    this.tents = [];
    this.cave = null;
    this.pen = null;
    this.orchard = [];
    this.idleDummies = [];
    this.atFerry = -1;
    this.crossing = null;
    this.fade = 0;
    this.talkers = [];
    this.gossip.reset();
    this.stalls = [];
    this.jetty = null;
    this.lure = null;
    this.urns = [];
    this.atUrn = -1;
    this.nests = [];
    this.atNest = null;
    this.nested = null;
    this.beds = [];
    this.npcs.length = 0;
    this.layer.replaceChildren();
    this.prompt.hidden = true;
    this.near = null;
  }

  /**
   * Installe le camp : le feu, l'arche, les décors des postes et des
   * aménagements bâtis, les torches et les ruines de l'île entrent dans les
   * objets de la carte (à faire avant Renderer.bake), puis les Pokémon s'y
   * posent. `built` : les aménagements du bâtisseur ; `unlocked` : les espèces des
   * libérés qui restent au camp (ni dans l'équipe, qui ne traîne pas au camp, ni en
   * mission), une par individu ;
   * `craft` : les parcelles du potager et le nectar posé devant l'atelier ; `habitats`, ceux du
   * vallon (absent : aucun).
   * `shiny` : les rangs, dans `unlocked`, des libérés chromatiques (meta/shiny.ts).
   */
  build(
    world: WorldMap,
    built: readonly BuildingId[],
    unlocked: readonly number[] = [],
    craft: Pick<Save, 'garden' | 'nectar' | 'candidates'> & Partial<Pick<Save, 'visited' | 'beaten' | 'habitats' | 'huts' | 'habitatLures' | 'materials'>> = { garden: [], nectar: null, candidates: [] },
    shiny: readonly number[] = [],
  ): void {
    this.clear();
    this.active = true;
    this.layer.append(this.mark);
    const has = (b: BuildingId) => built.includes(b);
    const rng = new Rng(CAMP_SEED);
    const place = new Placer(world);
    const W = world.w;
    const hx = Math.floor(world.hub.x);
    const hy = Math.floor(world.hub.y);
    const at = (x: number, y: number) => Math.floor(y) * W + Math.floor(x);
    const isPath = (x: number, y: number) => world.path[y * W + x] === 1;
    const isWater = (x: number, y: number) => world.water[y * W + x] === 1;
    // Tout le lac se nage, jusqu'à ses rives (14 décembre 2026, retour du joueur : « à droite du grand lac, j'ai un
    // mur invisible ») : il déborde de la zone jouable, et l'on butait en pleine eau.
    for (let i = 0; i < world.water.length; i++) {
      if (!world.water[i] || world.inside[i]) continue;
      world.inside[i] = 1;
      world.blocked[i] = world.solid[i] = 0;
    }
    world.objects = world.objects.filter((o) => !isWater(Math.floor(o.x / TILE), Math.floor((o.y - 1) / TILE)));
    /** Pose un décor dont le pied est en (x, y) (en cases) ; sa base bloque `trunk` cases, sur `depth` px de haut. */
    const put = (sp: SpriteDef, x: number, y: number, blocks = true) => {
      if (sp === CAMP_PROPS.tepee) this.tents.push({ x, y, cold: valleyZone(x, y) === 'ice' });
      world.objects.push({ sprite: sp, x: Math.round(x * TILE), y: Math.round(y * TILE), fades: false });
      place.take({ x, y });
      if (!blocks || sp.trunk <= 0) return;
      const rows = Math.max(1, Math.ceil((sp.depth ?? 6) / TILE));
      const row = Math.floor(y - 0.05);
      for (let ry = row - rows + 1; ry <= row; ry++) {
        for (let cx = Math.floor(x - sp.trunk / 2 + 0.1); cx <= Math.floor(x + sp.trunk / 2 - 0.1); cx++) {
          place.block(cx, ry);
          // Hutte, tipi, étal : trop gros pour qu'un dash passe au travers (generate.ts, `solid`).
          if (sp.trunk >= 3 && cx >= 0 && ry >= 0 && cx < W && ry < world.h) world.solid[ry * W + cx] = 1;
        }
      }
    };
    /** Pose au sol un carré de cases du tileset (paillasse, terre battue), cuit avec le sol. */
    const floor = (col: number, row: number, w: number, h: number, x: number, y: number) => {
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) world.flat.push({ tile: [col + dx, row + dy], x: x + dx, y: y + dy });
    };
    /** La terre labourée du champ sur w × h cases : le carré 3 × 3 du tileset étiré par ses bords. */
    const soil = (x: number, y: number, w: number, h: number) => {
      const { col, row } = CAMP_PROPS.soil;
      const edge = (d: number, n: number) => (d === 0 ? 0 : d === n - 1 ? 2 : 1);
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) world.flat.push({ tile: [col + edge(dx, w), row + edge(dy, h)], x: x + dx, y: y + dy });
    };

    // L'arche du départ se pose là où l'allée du nord quitte la clairière : la
    // dernière rangée dont les bords de l'allée sont encore dans le camp.
    let gx = hx + 0.5;
    let gy = hy - 6;
    for (let y = hy - 6; y > 2; y--) {
      const xs: number[] = [];
      for (let x = hx - 14; x <= hx + 14; x++) if (isPath(x, y)) xs.push(x);
      if (!xs.length) break;
      const cx = Math.round((xs[0] + xs[xs.length - 1]) / 2);
      if (!world.inside[y * W + xs[0] - 2] && !world.inside[y * W + xs[xs.length - 1] + 2]) break;
      gx = cx + 0.5;
      gy = y;
    }
    const at0 = (k: keyof typeof POSTS) => ({ x: hx + POSTS[k][0], y: hy + POSTS[k][1] });
    const hut = at0('hut');
    // L'atelier du bâtisseur, au sud-ouest près de la berge : assez bas pour que son toit
    // passe sous la torche du sud-ouest, à l'écart de l'étude.
    const yard = at0('yard');
    const study = at0('study');
    const market = at0('market');
    const dorm = at0('dorm');
    // Le terrain d'entraînement, au nord-est, sous le relais : il empiétait sur son banc et ses
    // pots, et son allée de sable passait sur la terre battue (retour de test). Il est à quatre
    // pas du chemin du nord : plus d'allée.
    const training = at0('training');
    const quarry = at0('quarry');
    const orchard = at0('orchard');
    const lakeside = at0('lakeside');
    // Le relais de Roucarnage, à côté de Dracolosse, à l'est de l'arche : le courrier part
    // avec ceux qui partent (retour de test : il était perdu au sud-est, près du puits).
    const relay = { x: gx + 7.5, y: gy + 2.6 };
    const scout = at0('scout');
    // La stèle de la doyenne, au sud-est de la place, là où était le relais : un coin dégagé
    // face au feu (elle était coincée entre la hutte et l'allée de l'est).
    const elder = at0('elder');
    // Le coin du savant : au fond de la rive ouest du lac, un cul-de-sac au calme (retours de
    // test : coincé entre l'atelier du bâtisseur et la buvette, puis en plein passage sur la rive
    // nord). Son tableau au nord, et, une fois les jardins bâtis, deux bancs au sud où des
    // libérés suivent la leçon.
    const lab = at0('lab');
    // L'atelier de l'artisan, sur la rive du lac à l'est du ponton, dans sa clairière
    // (CAMP_ATELIER_GLADE, que generate.ts ouvre quand il est bâti) ; une allée y descend
    // depuis le chemin de l'est. Le nectar se pose à l'ouest de l'allée, sur sa coupelle.
    // Écart voulu (retour de test : « plus à droite du ponton… un espace un peu plus grand ») :
    // il était serré entre le savant et le ponton.
    const atelier = { x: hx + CAMP_ATELIER_GLADE.dx + 1, y: hy + CAMP_ATELIER_GLADE.dy };
    // Le nectar, contre la façade, à gauche de la porte (il était au milieu de l'allée).
    const lure = { x: atelier.x - 2.6, y: atelier.y + 0.7 };
    // La clairière défrichée (generate.ts, CAMP_GLADE) : les maisons au nord, au bout de
    // l'allée ; le champ au sud-ouest ; deux paillasses à côté du champ.
    const glade = { x: hx + CAMP_GLADE.dx, y: hy + CAMP_GLADE.dy };
    const cottages = [
      { x: glade.x - 4.5, y: glade.y - 1.5 },
      { x: glade.x + 3.5, y: glade.y - 1.5 },
    ];
    const field = { x: Math.floor(glade.x) - 7, y: Math.floor(glade.y) + 1, w: 8, h: 4 };
    // La clairière de l'est (CAMP_EAST_GLADE) : les deux maisons au nord, l'allée arrive par
    // l'ouest, les paillasses au sud-est, le puits au sud.
    const east = { x: hx + CAMP_EAST_GLADE.dx, y: hy + CAMP_EAST_GLADE.dy };
    const hamlet = [
      { x: east.x - 2.5, y: east.y - 2 },
      { x: east.x + 4.5, y: east.y - 2 },
    ];
    // Le bourg (retour de test : « une partie qui fasse plus ville ») : une place pavée de
    // chevrons devant les maisons, le puits au milieu, et l'allée pavée de briques à l'entrée.
    const square = { x: Math.floor(east.x) - 3, y: Math.floor(east.y) - 1, w: 9, h: 6 };
    const eastWell = { x: square.x + 4.5, y: square.y + 3.9 };
    // Les jardins : deux bancs face au tableau du savant (retour de test : au sud de la place, ils
    // se serraient contre les torches et les allées), des massifs entre les torches.
    const benches = [
      { x: lab.x - 2, y: lab.y + 3.1 },
      { x: lab.x + 2.2, y: lab.y + 3.1 },
    ];
    // Le ponton descend dans le lac au sud-est, à l'écart du feu, là où la berge rejoint la clairière.
    const jx = hx + 10;
    let shore = hy + 8;
    while (shore < world.h - 2 && !isWater(jx, shore)) shore++;
    // Le temple de l'île : son pied, et l'escalier qui y monte (2 cases de large, 6 de haut).
    const island = { x: hx + 0.5, y: CAMP_LAKE.y + 6 };
    const STEPS = 6;
    // Les torches font le tour de la place, en cercle régulier (8, décalées de l'allée nord et du sud).
    const torches = Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      return { x: Math.floor(hx + Math.cos(a) * 9) + 0.5, y: Math.floor(hy + 0.6 + Math.sin(a) * 7) + 0.95 };
    });
    // Ajout (retour de test : « plein de bâtiments où il n'y a pas de chemin qui mène… varier les
    // types de sol… un truc assez smooth ») : une allée part du chemin de terre jusqu'à la porte
    // de chaque bâtiment qui en manquait, chacune de son sol, bordée d'herbe déchiquetée
    // (renderer.ts, WorldMap.lanes). Le tracé passe par des points (en cases), lissé en courbe.
    const lanes: { pts: readonly (readonly [number, number])[]; fill: readonly Tile[] }[] = [
      // L'atelier : il descend du chemin de l'est par la clairière, et tourne devant la porte.
      // (Du même pavé que le bourg, à l'entrée duquel elle part : retour de test, trop de sols.)
      ...(has('atelier') ? [{ pts: [[62, 22.5], [62.6, 27], [62.8, 31.5], [63.6, 35.2], [65.6, 37.6], [atelier.x, atelier.y + 1.4]] as const, fill: [PLAZA_TILES.herringGold] }] : []),
      // Le bâtisseur : des planches, du sud de la place au pas de sa porte, entre deux torches,
      // et par devant (retours de test : elle passait sur une torche, puis sous le bâtiment).
      { pts: [[43.6, 25.4], [42.8, 29.6], [40.4, 32.4], [yard.x + 2, yard.y + 1.8]] as const, fill: LANE.planks },
      // L'étude : elle longe la hutte par l'est et arrive devant sa porte (elle finissait sur la statue).
      ...(has('study') ? [{ pts: [[31.2, 21.8], [31.4, 25], [30.2, 27.8], [study.x, study.y + 1.3]] as const, fill: LANE.gravel }] : []),
      // (Plus d'allée pour le savant, au bord du lac, ni pour la buvette, posée sur son plancher, ni
      // pour le terrain d'entraînement, tout près du chemin, ni pour le dortoir : ses briques
      // passaient sous un tipi et s'arrêtaient net, retour de test.)
    ].map((l) => ({ ...l, pts: smoothLane(l.pts) }));

    // On arrive près du feu ; chaque poste a sa place nette (ni arbre, ni rocher, ni herbe haute), chaque torche aussi.
    world.spawn = { x: hx + 0.5, y: hy + 3.6 };
    clearAreas(world, [
      { x: gx, y: gy, rx: 6, ry: 3 },
      { x: hut.x, y: hut.y, rx: 5, ry: 4 },
      { x: yard.x, y: yard.y - 1, rx: 6, ry: 3 },
      { x: study.x, y: study.y, rx: 5.5, ry: 4 },
      { x: market.x, y: market.y, rx: 6.5, ry: 3.6 },
      { x: dorm.x, y: dorm.y, rx: 7, ry: 4 },
      { x: training.x, y: training.y, rx: 6, ry: 4 },
      { x: relay.x + 0.5, y: relay.y - 0.5, rx: 3, ry: 2.2 },
      // Devant le relais aussi : un sapin masquait Roucarnage (retour de test).
      { x: relay.x + 1, y: relay.y + 2.6, rx: 5, ry: 2.4 },
      ...(has('outpost') ? [{ x: scout.x + 0.5, y: scout.y + 0.5, rx: 5, ry: 2.8 }] : []),
      ...(has('tavern') ? [{ x: elder.x, y: elder.y + 0.6, rx: 5.5, ry: 3 }] : []),
      // L'atelier, sa cour et la coupelle ; derrière lui aussi, que les sapins ne mordent pas sur son toit.
      ...(has('atelier') ? [{ x: atelier.x - 2.5, y: atelier.y + 1, rx: 8, ry: 3 }, { x: atelier.x, y: atelier.y - 3, rx: 5, ry: 4 }, { x: lure.x, y: lure.y - 1, rx: 3, ry: 2.5 }] : []),
      { x: lab.x, y: lab.y + 1.5, rx: 6.5, ry: 3.4 },
      { x: jx + 0.5, y: shore, rx: 4.5, ry: 4 },
      { x: island.x, y: island.y - 2, rx: 11, ry: 6 },
      ...torches.map((t) => ({ x: t.x, y: t.y - 0.5, rx: 1.6, ry: 1.6 })),
      // (Seulement une fois défrichée : ailleurs, ce serait mordre sur la forêt.)
      ...(has('clearing') ? [{ x: glade.x, y: glade.y + 1, rx: 8.5, ry: 7.5 }] : []),
      ...(has('eastglade') ? [{ x: east.x, y: east.y + 1, rx: 7.5, ry: 7 }] : []),
      ...(has('gardens') ? benches.map((b) => ({ x: b.x, y: b.y, rx: 2.5, ry: 1.5 })) : []),
      // Le long des allées (un point sur six suffit : ils sont à un quart de case).
      ...lanes.flatMap((l) => l.pts.filter((_, i) => i % 6 === 0).map(([x, y]) => ({ x, y, rx: 1.9, ry: 1.9 }))),
    ]);
    // Le sol des allées : les cases proches du tracé, dans le camp, hors de l'eau et du chemin de terre.
    world.lanes = lanes.map((l) => {
      const mask = new Uint8Array(W * world.h);
      for (const [px, py] of l.pts) {
        for (let y = Math.floor(py - LANE_R); y <= Math.floor(py + LANE_R); y++) {
          for (let x = Math.floor(px - LANE_R); x <= Math.floor(px + LANE_R); x++) {
            const i = y * W + x;
            if (x < 0 || y < 0 || x >= W || y >= world.h || !world.inside[i] || world.water[i] || world.path[i]) continue;
            if (Math.hypot(x + 0.5 - px, y + 0.5 - py) < LANE_R) mask[i] = 1;
          }
        }
      }
      return { mask, fill: l.fill };
    });
    /**
     * Un sol posé en tache (buvette, poste d'expédition, terrain d'entraînement) : une ellipse
     * au bord un peu irrégulier, rendue comme les allées (liseré d'herbe déchiquetée), libérée
     * de ses herbes et de ses décors au ras du sol. Écart voulu (retour de test : les carrés de
     * briques et de planches étaient « trop rectilignes »).
     */
    const ground = (cx: number, cy: number, rx: number, ry: number, fill: readonly Tile[], salt: number): Uint8Array => {
      const mask = new Uint8Array(W * world.h);
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const i = y * W + x;
          if (x < 0 || y < 0 || x >= W || y >= world.h || !world.inside[i] || world.water[i] || world.path[i]) continue;
          const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
          if (d >= 1 + (hash2(x, y, salt) - 0.5) * 0.4) continue;
          mask[i] = 1;
          world.tall[i] = 0;
        }
      }
      world.lanes!.push({ mask, fill });
      world.objects = world.objects.filter((o) => !(o.sprite.trunk === 0 && mask[at(o.x / TILE, (o.y - 1) / TILE)]));
      world.flat = world.flat.filter((f) => !mask[f.y * W + f.x]);
      return mask;
    };

    // ── Le vallon des habitats (8 décembre 2026, meta/habitats.ts) ──
    // Ses sentiers et sa promenade sont un chemin de terre ; chaque habitat bâti y a sa parcelle et le
    // décor de son type, pris au tileset et à Essentials. Les libérés du type s'y installent (plus bas).
    const valleyHomes = buildValley(world, craft.habitats ?? [], { put, place, huts: craft.huts });
    this.valleySpots = valleyHomes.map((h) => ({ x: h.floor.x, y: h.floor.y, name: h.habitat.name, type: h.habitat.type }));
    for (const h of valleyHomes) {
      if (!h.urn) continue;
      const type = h.habitat.type;
      const nid = nectarFor(type);
      const l = craft.habitatLures?.[type];
      const name = nid ? NECTARS[nid].name : 'nectar';
      const stock = nid ? (craft.materials?.[nid] ?? 0) : 0;
      // Reste-t-il quelqu'un à attirer ? (Sinon l'urne le dit avant qu'on essaie : « je fais E, ça passe rien ».)
      const alone = !l && this.barren(type);
      const hint = alone
        ? '[E] Urne — tous les Pokémon de ce type t’ont déjà rejoint'
        : l
        ? l.left > 0
          ? `${name} — un visiteur dans ${l.left} salle${l.left > 1 ? 's' : ''}`
          : `${name} — ton visiteur est arrivé`
        : stock > 0
          ? `[E] Poser un ${name} (${stock} en réserve)`
          : `[E] Urne vide — il faut un ${name} (atelier de Queulorior)`;
      // Les urnes vivent (14 décembre 2026) : vide, son col est noir ; un nectar posé, il s'emplit et l'urne
      // entière luit dans la nuit, à la couleur de son type (URNS, SpriteDef.glow).
      const urn = world.objects.find((o) => o.sprite === URNS[type].empty);
      if (l && urn) urn.sprite = URNS[type].lit;
      this.urns.push({ x: h.urn.x, y: h.urn.y, type, state: !l ? 'empty' : l.left > 0 ? 'lit' : 'ready', hint, can: !l && stock > 0, burst: -1 });
    }

    // Le feu, au cœur de la place, dans son cercle de pierres ; quatre rondins tout près, pour s'asseoir.
    // (Posée sur une bûche couchée, la flamme faisait bizarre : le tileset n'a pas de foyer, on
    // l'entoure de cailloux. Ceux du fond passent derrière elle, ceux de devant cachent sa base.)
    this.fire = { x: hx, y: hy + 0.6 };
    world.fires = [this.fire];
    for (let i = 0; i < HEARTH_STONES; i++) {
      // Décalé d'un demi-pas : pas de caillou pile devant la flamme, qui la cacherait.
      const a = ((i + 0.5) / HEARTH_STONES) * Math.PI * 2;
      put(CAMP_PROPS.hearth[i % CAMP_PROPS.hearth.length], this.fire.x + Math.cos(a) * HEARTH_RX, this.fire.y + Math.sin(a) * HEARTH_RY, false);
    }
    // Rien ne se pose dans le cercle ni sur ses pierres.
    for (let cx = hx - 2; cx <= hx + 1; cx++) for (let cy = hy; cy <= hy + 1; cy++) place.block(cx, cy);
    const seats: Spot[] = [];
    /** Les sièges du comptoir de la buvette. */
    const barSeats: Spot[] = [];
    for (const [dx, dy] of [
      // Ceux du sud d'abord : on les voit de dos, assis face au feu (la pose Sit de PMD est vue de dos).
      [-2.6, 2.3],
      [2.6, 2.3],
      [-2.6, -0.9],
      [2.6, -0.9],
    ]) {
      const s = { x: hx + dx, y: hy + dy };
      put(PROPS.log[0], s.x, s.y);
      seats.push(s);
    }

    // Le départ : l'arche de lierre. On part en la passant (retour de test : « dès qu'on passe la
    // porte au nord, lancer la run, plus besoin de l'écran ») : l'allée au-delà reste barrée,
    // et pousser vers le nord sous l'arche appelle `onLeave` (update).
    this.gate = { x: gx, y: gy + 0.95 };
    put(CAMP_PROPS.arch, gx, gy + 0.95, false);
    place.block(Math.floor(gx - 1.6), gy);
    place.block(Math.floor(gx + 1.4), gy);
    for (let y = 0; y < gy; y++) for (let x = 0; x < W; x++) if (isPath(x, y)) place.block(x, y);
    put(CAMP_PROPS.torch, gx - 2.6, gy + 0.95);
    put(CAMP_PROPS.torch, gx + 2.6, gy + 0.95);
    const posts: [Station, Spot, number, number?][] = [['start', place.freeSpot(Math.floor(gx) + 3, gy + 1, 3), 6]];
    // À gauche de l'arche : le panneau du plan du monde, et Xatu, le chroniqueur des exploits.
    const corner = { x: hx + POSTS.chronicle[0], y: hy + POSTS.chronicle[1] };
    // Le panneau porte le plan lui-même, en petit et en pixels (retour de test : « afficher la
    // carte en pixelisé sur une pancarte, puis E pour la voir en grand ») : le plan du monde
    // (ui/worldplan.ts), réduit, dans un cadre de bois sur deux poteaux.
    this.board = { x: corner.x - 2, y: corner.y };
    for (let dx = -2; dx <= 2; dx++) place.block(Math.floor(this.board.x + dx), Math.floor(this.board.y - 0.05));
    const visited = craft.visited ?? [];
    const league = LEAGUE_GATE.every((n) => craft.beaten?.includes(n));
    this.boardArt = miniPlan(this.atlas, (r) => (r === 'victoire' ? league : r === 'prairie' || visited.includes(r)));
    posts.push(['feats', place.freeSpot(Math.floor(corner.x + 1.5), Math.floor(corner.y + 0.5), 2), 0]);
    // Les recrues qui attendent (Save.candidates) : toutes, autour du feu, là où l'on arrive, un
    // « ! » au-dessus de chacune. Elles flânent sur la place en attendant qu'on leur parle.
    // Écart voulu (retour de test : « il faudrait que tous les Pokémon que je débloque et qui
    // attendent apparaissent et se baladent dans le hub, sinon je ne vois pas qui j'ai ») :
    // avant, seule la première de la file se montrait.
    // Elles ne sont plus sur la place (retour de test du 18 novembre 2026 : « quand il y en a
    // beaucoup, ça pollue le terrain ») : Dracolosse en tient la liste (ui/recruitlist.ts), avec
    // un « ! » quand une nouvelle arrive (meta/news.ts).

    // La hutte de l'équipe, à l'est : le registre des libérés est épinglé au panneau d'à côté.
    put(CAMP_PROPS.thatchHut, hut.x, hut.y);
    put(CAMP_PROPS.board, hut.x - 3.2, hut.y + 0.2);
    posts.push(['team', place.freeSpot(Math.floor(hut.x), Math.floor(hut.y) + 1, 3), 0]);

    // L'atelier du bâtisseur : sa maison de bois. (Ses rondins et sa souche encombraient
    // l'abord du bâtisseur : retirés, retour de test.)
    put(CAMP_PROPS.workshop, yard.x, yard.y);
    posts.push(['builder', place.freeSpot(Math.floor(yard.x) + 2, Math.floor(yard.y) + 1, 3), 0]);

    // Le relais de Roucarnage, là dès le début : on peut jouer à plusieurs dès la première
    // partie. Sa boîte aux lettres, le panneau où s'épinglent les nouvelles des autres camps,
    // et deux pots ; il se tient devant, à côté de Dracolosse.
    // Écart voulu (retour de test) : un coin plus douillet, un banc et des hortensias contre
    // la lisière ; et Roucarnage juste devant sa boîte (posé à la main : freeSpot l'écartait
    // de deux cases, la boîte et le panneau réservant leurs abords).
    put(CAMP_PROPS.mailbox, relay.x, relay.y);
    put(TOWN_DECOR.board, relay.x + 1.6, relay.y - 0.1);
    put(TOWN_DECOR.pots[0], relay.x - 1.2, relay.y + 0.1);
    put(TOWN_DECOR.pots[1], relay.x + 2.8, relay.y + 0.1);
    put(TOWN_DECOR.hydrangeas[1], relay.x + 4.6, relay.y + 0.2);
    put(TOWN_DECOR.bench, relay.x + 3.9, relay.y + 2.1);
    put(TOWN_DECOR.pots[2], relay.x + 6.1, relay.y + 2.2);
    posts.push(['online', { x: relay.x + 0.7, y: relay.y + 1.5 }, 0]);

    if (has('outpost')) {
      // Le poste d'expédition de Démolosse. Écart voulu (retour de test : « un truc plus
      // urbain », son panneau et ses tonneaux faisaient pauvre) : une petite place de briques
      // grises, la grande carte des expéditions dans son dos, un lampadaire, des caisses et
      // des tonneaux de provisions — on part d'ici comme d'une gare.
      const sq = { x: Math.floor(scout.x) - 2, y: Math.floor(scout.y), w: 6, h: 3 };
      // (Rien ne bloque sur la place : les sapins et rochers qui s'y trouvaient s'en vont.)
      const stones = ground(scout.x + 0.5, scout.y + 1.4, 3.8, 2.2, [EXTRA.brickGrey.to], 401);
      for (let i = 0; i < stones.length; i++) if (stones[i]) world.blocked[i] = world.solid[i] = 0;
      world.objects = world.objects.filter((o) => !stones[at(o.x / TILE, (o.y - 1) / TILE)]);
      put(TOWN_DECOR.mapBoard, scout.x + 0.5, scout.y + 0.2);
      put(LAMP_OFF, sq.x + 0.5, sq.y + 0.95);
      put(TOWN_DECOR.crates, scout.x + 2.6, scout.y + 0.3);
      put(CAMP_PROPS.barrels[0], scout.x + 3.5, scout.y + 0.4);
      put(CAMP_PROPS.barrels[1], scout.x + 3.1, scout.y + 1.5, false);
      posts.push(['missions', { x: scout.x + 0.5, y: scout.y + 1.5 }, 0]);
    }

    if (has('tavern')) {
      // La buvette de Kangourex. Écart voulu (retour de test) : la stèle gravée, seule, se
      // lisait comme un pylône (« au bar, un tableau de quêtes derrière elle ») ; puis l'étal
      // rayé et ses boissons « ne faisaient pas très bar », ni les écriteaux pris pour des
      // tabourets. Le comptoir est une rangée de meubles bas, des bols de soupe et un plateau
      // de fioles dessus ; Kangourex se tient derrière (il lui cache les pieds), les deux
      // tableaux de quêtes dans son dos, un buffet et des tonneaux aux deux bouts. Devant,
      // deux sièges au comptoir ; au nord-est, une table ronde et ses sièges jaunes assortis
      // (au sud, la lisière la cachait).
      const bar = { x: elder.x - 1.6, y: elder.y + 1.35 };
      // Écart voulu (retours de test : l'allée de briques rouges faisait une flaque informe sous
      // le comptoir ; puis le plancher carré était « trop rectiligne ») : un plancher en tache
      // sous le comptoir, les sièges et la table ronde, qui se fond dans l'herbe.
      ground(bar.x + 1.2, elder.y + 0.4, 5.6, 2.9, LANE.planks, 402);
      put(CAMP_PROPS.board, bar.x - 1, elder.y - 0.6);
      put(CAMP_PROPS.board, bar.x + 1, elder.y - 0.6);
      for (let k = 0; k < 5; k++) put(BAR.cabinets[k % 2], bar.x + (k - 2) * 0.75, bar.y);
      // Posé sur le comptoir : dessiné plus haut que son pied (le dessus des meubles), juste
      // après eux dans l'ordre d'affichage.
      const onTop = (sp: SpriteDef, k: number) =>
        world.objects.push({ sprite: { ...sp, foot: sp.foot + 10, trunk: 0 }, x: Math.round((bar.x + (k - 2) * 0.75) * TILE), y: Math.round(bar.y * TILE) + 1, fades: false });
      onTop(BAR.tray, 0.6);
      onTop(BAR.bowls[0], 2.2);
      onTop(BAR.bowls[1], 3.4);
      put(BAR.dresser, bar.x - 2.3, elder.y + 0.4);
      // Deux sièges au comptoir, où des libérés viennent s'asseoir (groupe « bar »).
      for (const dx of [-0.8, 0.8]) {
        const s = { x: bar.x + dx, y: bar.y + 0.9 };
        put(TOWN_DECOR.seat, s.x, s.y);
        barSeats.push(s);
      }
      const table = { x: elder.x + 2, y: elder.y - 1 };
      put(TOWN_DECOR.cafeTable, table.x, table.y);
      put(TOWN_DECOR.seat, table.x - 1.5, table.y + 0.1);
      put(TOWN_DECOR.seat, table.x + 1.5, table.y + 0.1);
      posts.push(['quests', { x: bar.x, y: bar.y - 0.4 }, 0]);
    }

    // Le savant : son tableau couvert de notes, au bord du lac ; il se tient à sa droite, face aux bancs.
    put(CAMP_PROPS.board, lab.x, lab.y);
    put(TOWN_DECOR.pots[0], lab.x - 1.7, lab.y + 0.1);
    posts.push(['lore', { x: lab.x + 2, y: lab.y + 0.8 }, 0]);

    if (has('atelier')) {
      // L'atelier de Queulorior : la maison de briques, des caisses et des tonneaux de matériaux
      // le long du mur, l'artisan à côté de sa porte. À l'ouest, une coupelle sur un pot : le
      // nectar qu'on y pose (son icône s'y dessine, extras) ; le Pokémon qu'il attire attend à
      // côté qu'on vienne lui parler.
      // Écart voulu (troisième retour : « améliorer le décor autour de l'atelier ») : plus de
      // tonneaux ; des pots de part et d'autre de la porte, un massif d'hortensias le long de la
      // façade, les caisses et le bois empilé du côté est, un tournesol au coin.
      put(CAMP_PROPS.atelier, atelier.x, atelier.y);
      put(TOWN_DECOR.pots[2], atelier.x + 0.9, atelier.y + 0.4);
      put(TOWN_DECOR.hydrangeas[1], atelier.x - 4.6, atelier.y + 0.3);
      put(TOWN_DECOR.crates, atelier.x + 3.9, atelier.y - 0.2);
      put(CAMP_PROPS.logs, atelier.x + 5.2, atelier.y + 1.3);
      put(TOWN_DECOR.sunflower, atelier.x + 3.3, atelier.y + 1.1);
      posts.push(['craft', { x: atelier.x + 2.2, y: atelier.y + 1 }, 0]);
      // Le nectar posé : son flacon au pied de la façade, et son parfum en volutes (extras,
      // drawLure). Écart voulu (retours de test : le socle dessiné à la main « ne va pas avec
      // le style », puis la colonne de pierre « je comprends pas l'intérêt ») : plus de support,
      // rien n'est posé tant qu'on n'a pas de nectar.
      const n = craft.nectar;
      this.lure = { x: lure.x, y: lure.y, icon: n ? NECTARS[n.id]?.icon ?? '' : '', color: n ? NECTAR_TINT[n.id] ?? '#ff9ac8' : '' };
      if (n && n.left <= 0) posts.push(['visitor', { x: lure.x - 0.6, y: lure.y + 1.5 }, 0]);
    }

    if (has('study')) {
      // L'étude : la hutte de mousse, gardée par une statue ailée.
      // La statue à gauche de la porte (à droite, l'allée arrive : elle finissait dessus).
      put(CAMP_PROPS.mossHut, study.x, study.y);
      put(CAMP_PROPS.statue, study.x - 3.2, study.y + 0.6);
      posts.push(['upgrades', place.freeSpot(Math.floor(study.x), Math.floor(study.y) + 1, 3), 0]);
    }
    if (has('market')) {
      // Le marché : deux étals sous auvent, des CT posées sur leurs tables ; à l'est, l'étal de
      // Miaouss, ses objets tenus et un Super Bonbon (ajout, retour de test).
      const stalls = STALL_CTS.map((icons, i) => ({ x: market.x + (i - 1) * 4.4, y: market.y, icons }));
      this.stalls.push(...stalls);
      for (const st of stalls) put(CAMP_PROPS.awning, st.x, st.y);
      posts.push(['moves', place.freeSpot(Math.floor(stalls[0].x + 2.2), Math.floor(market.y) + 1, 3), 0]);
      posts.push(['items', place.freeSpot(Math.floor(stalls[2].x), Math.floor(market.y) + 1, 3), 0]);
    }
    if (has('training')) {
      // Le terrain d'entraînement. Écart voulu (retour de test : « un truc plus sympa, avec plus
      // de dégâts ») : plus deux carrés de terre battue, mais une arène de sable piétiné, et
      // tout autour les traces des combats — un gros rocher, des cailloux éclatés, une souche
      // fendue, un tronc abattu.
      ground(training.x, training.y + 1.2, 4.6, 2.5, LANE.sand, 403);
      put(PROPS.boulder[0], training.x + 4.4, training.y + 0.6);
      put(PROPS.rockSmall[0], training.x - 3.7, training.y + 2.7);
      put(PROPS.rockSmall[1], training.x + 2.9, training.y + 3.2);
      put(PROPS.rockSmall[0], training.x + 3.6, training.y + 2.4, false);
      put(PROPS.stump[1], training.x - 4.3, training.y + 0.4);
      put(PROPS.log[0], training.x - 0.5, training.y - 0.4);
    }
    if (has('quarry')) {
      // La carrière : du gravier au sol, de gros blocs au fond, des éclats partout, et le tas de
      // pierres taillées devant (les deux rochers qu'on taille se posent avec leurs tailleurs).
      ground(quarry.x, quarry.y + 0.6, 4.8, 2.8, LANE.gravel, 405);
      put(PROPS.boulder[1], quarry.x - 3.4, quarry.y - 1.4);
      put(PROPS.paleRocks[0], quarry.x + 0.2, quarry.y - 2);
      put(PROPS.boulder[0], quarry.x + 3.6, quarry.y - 1.2);
      put(PROPS.paleStones[0], quarry.x - 0.4, quarry.y + 2.6, false);
      put(PROPS.paleStones[1], quarry.x + 0.4, quarry.y + 2.7, false);
      put(PROPS.paleStones[2], quarry.x, quarry.y + 2.2, false);
      put(PROPS.rockSmall[1], quarry.x - 4.4, quarry.y + 1.8, false);
      put(PROPS.paleStones[3], quarry.x + 4.2, quarry.y + 2, false);
    }
    if (has('orchard')) {
      // Le verger : trois rangées de fruitiers sur une herbe tondue, des balles de foin et des
      // tonneaux de récolte au bout des rangs. Les arbres se posent seulement où le sol est libre
      // (la poche a des bords bruités).
      const fits = (x: number, y: number) => world.inside[Math.floor(y - 0.5) * W + Math.floor(x)] === 1 && !world.blocked[Math.floor(y - 0.5) * W + Math.floor(x)] && !isWater(Math.floor(x), Math.floor(y - 0.5));
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const x = orchard.x - 5.5 + c * 3.6 + (r % 2) * 1.2;
          const y = orchard.y - 2.6 + r * 3;
          if (fits(x, y)) put(TREES.olive[(r + c) % TREES.olive.length], x, y);
        }
      }
      for (const [dx, dy] of [[7, -1.5], [7.4, 1.6]]) if (fits(orchard.x + dx, orchard.y + dy)) put(CAMP_PROPS.barrels[0], orchard.x + dx, orchard.y + dy);
      if (fits(orchard.x - 7.5, orchard.y + 3.5)) put(CAMP_PROPS.logs, orchard.x - 7.5, orchard.y + 3.5);
    }
    if (has('lakeside')) {
      // Le hameau du lac : trois tipis en arc sur la rive (des huttes moussues d'abord, mais leur toit
      // vert se confondait avec les arbres — retour du 28 novembre 2026 : « c'est juste des arbres,
      // il faudrait de vrais tipis »), des tonneaux et un banc face à l'eau.
      const fits = (x: number, y: number) => world.inside[Math.floor(y - 0.5) * W + Math.floor(x)] === 1 && !world.blocked[Math.floor(y - 0.5) * W + Math.floor(x)] && !isWater(Math.floor(x), Math.floor(y - 0.5));
      for (const [dx, dy] of [[-4.5, -1.5], [0.5, -3], [5, -0.5]]) if (fits(lakeside.x + dx, lakeside.y + dy)) put(CAMP_PROPS.tepee, lakeside.x + dx, lakeside.y + dy);
      for (const [dx, dy] of [[-1.5, 2.4], [-0.6, 2.6]]) if (fits(lakeside.x + dx, lakeside.y + dy)) put(CAMP_PROPS.barrels[1], lakeside.x + dx, lakeside.y + dy);
      if (fits(lakeside.x + 3, lakeside.y + 3.5)) put(TOWN_DECOR.bench, lakeside.x + 3, lakeside.y + 3.5);
    }
    if (has('dorm')) {
      // Décalés vers l'ouest (retour de test du 16 novembre 2026, capture à l'appui : le tipi de
      // droite passait par-dessus le panneau du plan du monde, posé à la même abscisse ; le
      // gauche, poussé trop loin, s'enfonçait dans les arbres).
      put(CAMP_PROPS.tepee, dorm.x - 5, dorm.y - 0.6);
      put(CAMP_PROPS.tepee, dorm.x - 0.5, dorm.y - 0.6);
    }
    if (has('jetty')) {
      // Le ponton : son plancher avance au-dessus de l'eau, et l'on y marche jusqu'au bout.
      // Il se dessine au ras du sol (sous les Pokémon) ; ses cases deviennent praticables.
      const foot = shore + 4.4;
      this.jetty = { x: jx + 0.5, y: foot };
      for (let y = shore - 1; y <= shore + 2; y++) {
        for (let x = jx - 2; x <= jx + 2; x++) {
          const i = y * W + x;
          world.water[i] = world.blocked[i] = world.solid[i] = world.tall[i] = 0;
          world.inside[i] = 1;
        }
      }
      // Le plancher rogné dans le lac peut laisser, à côté, une anse d'une case de large
      // que la berge ne sait pas border : elle redevient de la terre ferme (sans nénuphar).
      useGrid(W, world.h);
      const wet = world.water.slice();
      cleanThin(world.water, () => false);
      for (let i = 0; i < wet.length; i++) if (wet[i] && !world.water[i]) world.blocked[i] = world.solid[i] = 0;
      world.lilies = world.lilies.filter((l) => world.water[l.y * W + l.x]);
      // Garde-corps : à la nage, on ne monte sur le ponton que par son échelle.
      // Ses deux bords (colonnes jx-2 et jx+2) prennent une clôture de bois du
      // tileset au-dessus de l'eau, et la dernière rangée, où pend l'échelle
      // (pixels 24 à 40 du sprite, à cheval sur jx-1 et jx), ne s'ouvre qu'à
      // elle. Écart voulu avec le jeu : son ponton se laissait aborder de partout.
      const [fc, fr] = FENCES.wood.origin;
      const close = (x: number, y: number) => {
        const i = y * W + x;
        world.blocked[i] = world.solid[i] = 1;
      };
      for (let y = shore; y <= shore + 2; y++) {
        close(jx - 2, y);
        close(jx + 2, y);
      }
      close(jx + 1, shore + 2);
      for (let y = shore; y <= shore + 1; y++) {
        for (const [x, col] of [[jx - 2, 0], [jx + 2, 2]] as const) {
          world.objects.push({
            sprite: { rect: [(fc + col) * TILE, (fr + 1) * TILE, TILE, TILE], foot: TILE - 1, trunk: 1 },
            x: x * TILE + TILE / 2,
            y: (y + 1) * TILE - 1,
            fades: false,
          });
        }
      }
    }

    // Le passeur (9 décembre 2026, « un raccourci vers le vallon : un pont, un passeur ») : dès que le
    // vallon est ouvert, un Lokhlass attend au ponton (au bord de l'eau, sans ponton) et un autre sur
    // la rive sud, au bout du sentier qui descend tout droit à la première promenade. E près de l'un
    // fait traverser le lac sous un voile, plutôt que d'en faire le tour par les sentiers.
    if (valleyHomes.length) {
      const north = this.jetty
        ? { stand: { x: jx + 0.5, y: shore + 2.8 }, boat: { x: jx - 0.5, y: shore + 4.4 } }
        : { stand: { x: jx + 0.5, y: shore - 0.2 }, boat: { x: jx + 0.5, y: shore + 1.7 } };
      // La rive sud, sous le sentier du raccourci : la première case d'eau en remontant du vallon
      // (sans passer le milieu du lac : au-delà, ce serait la rive nord).
      const lx = hx + VALLEY_LANDING.x;
      let wy = hy + VALLEY_LANDING.y;
      while (wy > CAMP_LAKE.y && !isWater(lx, wy)) wy--;
      const south = { stand: { x: lx + 0.5, y: wy + 1.9 }, boat: { x: lx + 0.5, y: wy + 0.7 } };
      put(TOWN_DECOR.sign, south.stand.x + 1.8, south.stand.y - 0.3);
      if (!this.jetty) put(TOWN_DECOR.sign, north.stand.x + 1.8, north.stand.y - 0.3);
      for (const [k, side] of [north, south].entries()) {
        const lines = k ? ['Le Repaire, de l’autre côté du lac ? Monte, je te ramène.', 'Je fais la navette toute la journée. Le lac, je le connais par cœur.'] : ['Le vallon, au sud du lac ? Monte, je t’y emmène.', 'Faire le tour par les sentiers, c’est long. Sur mon dos, c’est l’affaire d’un instant.'];
        const own = unlocked.indexOf(FERRYMAN);
        const t = this.talk({ id: FERRYMAN, shiny: own >= 0 && shiny.includes(own) }, side.boat, k ? 0 : 4, ['Idle'], lines);
        t.actor.canSwim = t.actor.nativeSwimmer = t.actor.swimming = true;
        t.actor.swimBlend = 1;
        this.ferries.push({ stand: side.stand, dir: k ? 0 : 4, boat: side.boat, actor: t.actor });
      }
    }

    if (has('clearing')) {
      // Ce qui reste de la forêt abattue : des souches, et le bois empilé au bout de l'allée —
      // jusqu'aux maisons, qui l'emploient (leurs paillasses prennent sa place).
      if (!has('houses')) put(CAMP_PROPS.logs, glade.x + 6, glade.y + 3);
      // (Celle du fond, entre les maisons, laisse sa place aux tournesols du champ.)
      // Une fois le champ bâti, plus de souches autour du potager (retour de test : « ça sert à rien »).
      const stumps = has('field') ? [[7.5, -3]] : [[-8.5, 0.5], [7.5, -3], [-0.5, -6], [1, 5]];
      for (const [dx, dy] of stumps) put(PROPS.stump[Math.abs(dx + dy) & 1], glade.x + dx, glade.y + dy);
    }
    if (has('field')) {
      // Le potager d'Héliatronc : la terre labourée, et ce qui y pousse. Écart voulu (troisième
      // retour de test : « plus de bacs, plus les petites herbes au milieu… les fleurs qui
      // poussent, en fonction de l'avancement ») : la terre est partagée en trois parcelles de
      // deux cases sur deux, sans cadre ; chacune montre sa plante au stade où elle en est —
      // semis, pousses, boutons, puis en fleur — d'une salle franchie à l'autre. Mûre, la plante
      // à récolter flotte au-dessus (extras, drawBed). Rien n'y bloque : on marche entre les fleurs.
      soil(field.x, field.y, field.w, field.h);
      for (let i = 0; i < GARDEN_PLOTS; i++) {
        const plot = craft.garden[i] ?? null;
        const seed = plot ? GARDEN[plot.plant] : undefined;
        if (!plot || !seed) continue;
        const done = Math.max(0, Math.min(seed.rooms, seed.rooms - plot.left));
        const look = PLANT_LOOK[plot.plant] ?? PLANT_LOOK['white-herb'];
        // Le stade : semis, pousse, boutons, fleur (mûre seulement une fois toutes les salles passées).
        const stage = done >= seed.rooms ? 3 : Math.min(2, Math.floor((done / seed.rooms) * 3));
        const sp = [CAMP_PROPS.garden.seedling, CAMP_PROPS.garden.sprout, look.bud, look.bloom][stage];
        const x0 = field.x + i * 3;
        for (const [dx, dy] of [[0, 1], [1, 1], [0, 2], [1, 2]] as const) {
          world.objects.push({ sprite: { ...sp, grass: true, trunk: 0 }, x: (x0 + dx + 0.5) * TILE, y: (field.y + dy + 1) * TILE - 1, fades: false });
        }
        if (stage === 3) this.beds.push({ x: x0 + 1, y: field.y + 1.5, icon: MATERIALS[plot.plant]?.icon ?? '' });
      }
      posts.push(['garden', { x: field.x + field.w + 0.4, y: field.y + 0.6 }, 2]);
      // Ajout (retour de test : « un vrai champ de tournesols qui bouge avec le vent, à côté du
      // potager ») : entre les deux maisons, au-dessus du champ. Écart voulu (deuxième retour) :
      // au sud du champ, serrés à une demi-case, ils faisaient un mur ; ici, une case entre deux
      // tiges, en quinconce. Ce sont des herbes (grass) : ils ondulent avec les touffes (la
      // vague du vent court d'une tige à l'autre) et on les traverse.
      const patch = { x0: cottages[0].x + 2.3, x1: cottages[1].x - 2.2, y0: cottages[0].y - 3.4, y1: cottages[0].y + 0.2 };
      for (let r = 0; patch.y0 + r <= patch.y1; r++) {
        for (let c = 0; ; c++) {
          const x = patch.x0 + 0.2 + c * 1.3 + (r % 2) * 0.65;
          if (x > patch.x1) break;
          const y = patch.y0 + r;
          const i = at(x, y - 0.3);
          if (!world.inside[i] || world.blocked[i] || isWater(Math.floor(x), Math.floor(y - 0.3)) || hash2(c, r, 977) < 0.1) continue;
          world.objects.push({ sprite: TOWN_DECOR.sunflowerField, x: Math.round(x * TILE), y: Math.round(y * TILE), fades: false });
        }
      }
    }
    if (has('houses')) cottages.forEach((c, i) => put(CAMP_PROPS.cottages[i], c.x, c.y));
    if (has('eastglade')) {
      // Comme à l'ouest : des souches, et le bois empilé, jusqu'au bourg qui l'emploie.
      if (!has('hamlet')) put(CAMP_PROPS.logs, east.x + 2, east.y + 3);
      // (Plus une fois le bourg bâti : on n'y laisse pas traîner de souches.)
      if (!has('hamlet')) for (const [dx, dy] of [[7, 0.5], [-7.5, -3], [0.5, -6], [-3.5, 5.5]]) put(PROPS.stump[Math.abs(dx + dy) & 1], east.x + dx, east.y + dy);
    }
    if (has('hamlet')) {
      // Le bourg : les deux maisons, leur place pavée et son puits, l'allée de l'est pavée
      // de briques sur ses derniers pas, un panneau à l'entrée, des bacs et des pots.
      hamlet.forEach((c, i) => put(CAMP_PROPS.hamlet[i], c.x, c.y));
      const plaza = new Uint8Array(W * world.h);
      const street = new Uint8Array(W * world.h);
      const ok = (x: number, y: number) => world.inside[y * W + x] === 1 && !isWater(x, y);
      for (let y = square.y; y < square.y + square.h; y++) for (let x = square.x; x < square.x + square.w; x++) if (ok(x, y)) plaza[y * W + x] = 1;
      // La rue. Écart voulu (retour de test : la terre passait d'un coup aux pavés, en escalier,
      // « c'est pas beau ») : elle ne suit plus les bords de l'allée de terre, c'est une bande de
      // trois cases qui ondule doucement de l'entrée du bourg (`ax`) jusqu'au milieu de la place.
      // À l'entrée, deux piliers : on sait qu'on entre en ville. La terre s'arrête là ; au-delà,
      // l'allée redevient de l'herbe hors de la rue. Écart voulu (retour de test : « tous les sols
      // différents… un truc plus harmonieux ») : seuil gris, rue beige et place dorée ne font plus
      // qu'un seul pavé, le chevron doré, bordé d'herbe comme les allées (WorldMap.lanes) ; l'allée
      // de l'atelier, qui part de l'entrée, est du même pavé.
      // (Trois cases plus à l'est qu'avant : le pilier du sud se posait sur l'allée de l'atelier,
      // qui quitte le chemin de terre à cet endroit — retour de test.)
      const ax = square.x - 6;
      const rows: number[] = [];
      for (let y = hy - 6; y <= hy + 10; y++) if (isPath(ax, y)) rows.push(y);
      const y0 = rows.length ? (rows[0] + rows[rows.length - 1] + 1) / 2 : square.y + square.h - 1;
      const y1 = square.y + square.h / 2 + 0.5;
      const mid = (x: number) => {
        const u = Math.max(0, Math.min(1, (x + 0.5 - ax) / (square.x - ax)));
        return y0 + (y1 - y0) * u * u * (3 - 2 * u) - Math.sin(u * Math.PI) * 0.9;
      };
      const band = (x: number, y: number) => Math.abs(y + 0.5 - mid(x)) <= 1.3;
      const town = { x0: ax - 1, x1: square.x + square.w + 2, y0: square.y - 5, y1: square.y + square.h + 3 };
      for (let y = town.y0; y < town.y1; y++) {
        for (let x = ax - 2; x < town.x1; x++) {
          const i = y * W + x;
          if (x < square.x && band(x, y)) {
            // Les deux dernières cases de terre prennent la largeur de la rue : elles s'y raccordent.
            if (x < ax) {
              world.path[i] = 1;
              continue;
            }
            world.path[i] = 0;
            world.inside[i] = 1;
            world.blocked[i] = world.solid[i] = world.tall[i] = 0;
            street[i] = 1;
          } else if (x >= ax) world.path[i] = 0;
        }
      }
      world.lanes!.push({ mask: street.map((v, i) => v | plaza[i]), fill: [PLAZA_TILES.herringGold] });
      // Le bourg est tenu : ni herbes folles ni fleurs sauvages, et rien sur les pavés.
      const inTown = (x: number, y: number) => x >= town.x0 && x < town.x1 && y >= town.y0 && y < town.y1;
      const paved = (i: number) => plaza[i] || street[i];
      for (let y = town.y0; y < town.y1; y++) for (let x = town.x0; x < town.x1; x++) world.tall[y * W + x] = 0;
      for (let k = world.objects.length - 1; k >= 0; k--) {
        const o = world.objects[k];
        const ox = o.x / TILE, oy = (o.y - 1) / TILE;
        if ((o.sprite.grass && inTown(ox, oy)) || paved(at(ox, oy))) world.objects.splice(k, 1);
      }
      world.flat = world.flat.filter((f) => !paved(f.y * W + f.x) && !inTown(f.x, f.y));
      const top = Math.floor(mid(ax) - 1.3 + 0.5);
      const bottom = Math.floor(mid(ax) + 1.3 - 0.5);
      put(TOWN_DECOR.gatePost, ax + 0.5, top - 0.05);
      put(TOWN_DECOR.gatePost, ax + 0.5, bottom + 1.95);
      put(TOWN_DECOR.townSign, ax - 0.6, top - 0.3);
      // Des massifs fleuris le long de la rue, au ras de ses pavés, côté nord et côté sud.
      const edge = (x: number, side: -1 | 1) => {
        let y = Math.floor(mid(x));
        while (street[(y + side) * W + x]) y += side;
        return y;
      };
      put(TOWN_DECOR.hydrangeas[0], ax + 3.5, edge(ax + 3, -1) - 0.1);
      put(TOWN_DECOR.hydrangeas[1], ax + 5.5, edge(ax + 5, 1) + 2.95);
      put(CAMP_PROPS.well, eastWell.x, eastWell.y);
      put(TOWN_DECOR.planters[0], square.x + 2, square.y + square.h + 0.9);
      put(TOWN_DECOR.planters[0], square.x + square.w - 2, square.y + square.h + 0.9);
      put(TOWN_DECOR.pots[0], hamlet[0].x + 2.6, hamlet[0].y + 0.4);
      put(TOWN_DECOR.pots[2], hamlet[1].x - 2.2, hamlet[1].y + 0.4);
      put(TOWN_DECOR.bushes[0], east.x - 7, east.y - 1.5);
      put(TOWN_DECOR.bushes[1], east.x + 8, east.y - 1.5);
      put(TOWN_DECOR.bench, square.x + square.w - 1.6, square.y + 2.2);
    }
    if (has('gardens')) {
      // Deux bancs face au tableau du savant, des massifs et un bac fleuri entre les torches, des tournesols près des postes.
      for (const b of benches) put(TOWN_DECOR.bench, b.x, b.y);
      put(TOWN_DECOR.hydrangeas[0], hx - 6.5, hy - 3.4);
      put(TOWN_DECOR.hydrangeas[1], hx + 6.5, hy - 3.4);
      // Le bac fleuri, à côté du chemin du sud et non dessus (retour du 27 novembre 2026 : « une
      // jardinière sur le chemin, ce n'est pas logique ») : la place prévue, sinon un pas de côté.
      const py = Math.floor(hy + 7.2 - 0.5);
      const clearOf = (cx: number) => [-1, 0, 1].every((d) => !isPath(Math.floor(cx) + d, py) && !isPath(Math.floor(cx) + d, py - 1));
      const px = [0, -3, 3, -4.5, 4.5].map((d) => hx + 0.5 + d).find(clearOf);
      if (px !== undefined) put(TOWN_DECOR.planters[0], px, hy + 7.2);
      put(TOWN_DECOR.bushes[0], hx - 8.2, hy + 4.6);
      put(TOWN_DECOR.bushes[1], hx + 9, hy + 4.6);
      put(TOWN_DECOR.sunflower, hut.x - 4.6, hut.y + 0.3);
    }
    const lamps: Spot[] = [];
    if (has('lamps')) {
      // Le long des allées : à leur bord nord (allées de l'ouest et de l'est), à leur bord est (allée du départ),
      // jamais sur une case prise ni hors du camp.
      // Écart voulu (retour de test) : moins nombreux, éteints (LAMP_OFF), et jamais devant
      // un gardien (l'un cachait M. Mime).
      const free = (x: number, y: number) =>
        x > 0 && y > 0 && x < W - 1 && y < world.h - 1 && world.inside[y * W + x] === 1 && !world.blocked[y * W + x] && !isPath(x, y) && !isWater(x, y) && !place.occupied({ x: x + 0.5, y: y + 0.9 }) &&
        !posts.some(([, s]) => Math.hypot(s.x - x - 0.5, s.y - y - 0.9) < LAMP_CLEAR);
      const lamp = (x: number, y: number) => {
        if (!free(x, y) || lamps.some((l) => Math.hypot(l.x - x, l.y - y) < LAMP_GAP)) return;
        put(LAMP_OFF, x + 0.5, y + 0.95);
        lamps.push({ x: x + 0.5, y: y + 1.6 });
      };
      for (let y = gy + 3; y <= hy - 4; y += 6) {
        let edge = -1;
        for (let x = hx - 6; x <= hx + 6; x++) if (isPath(x, y)) edge = x;
        if (edge >= 0) lamp(edge + 1, y);
      }
      const across = (x: number) => {
        for (let y = hy - 8; y <= hy + 8; y++) {
          if (!isPath(x, y)) continue;
          lamp(x, y - 1);
          return;
        }
      };
      for (const dx of [14, 24]) {
        if (has('clearing')) across(hx - dx);
        if (has('eastglade')) across(hx + dx);
      }
    }

    // Des torches en cercle autour de la place (et pas sur une allée).
    for (const t of torches) if (!isPath(Math.floor(t.x), Math.floor(t.y - 0.5)) && !world.blocked[at(t.x, t.y - 0.5)]) put(CAMP_PROPS.torch, t.x, t.y);

    // L'île : le temple, et son escalier qu'on peut gravir (il ralentit, et l'on grandit en montant).
    // Le temple bloque sur 7 cases et 6 rangées, sauf les deux colonnes de l'escalier.
    const sx = Math.floor(island.x) - 1;
    for (let y = Math.floor(island.y) - STEPS; y < Math.floor(island.y); y++) {
      for (let x = Math.floor(island.x) - 3; x <= Math.floor(island.x) + 3; x++) {
        const stair = x === sx || x === sx + 1;
        const i = y * W + x;
        world.blocked[i] = world.solid[i] = stair ? 0 : 1;
      }
    }
    // Le palier du haut, devant la porte : on s'y arrête.
    for (const x of [sx, sx + 1]) world.blocked[(Math.floor(island.y) - STEPS - 1) * W + x] = 1;
    world.stairs.push({ x: sx, y: Math.floor(island.y) - STEPS, rows: STEPS, level: 2, rise: 2 });
    // (Dessiné centré sur ses deux colonnes d'escalier, pas sur l'île : les marches tombent pile sous les pieds.)
    this.temple = { x: sx + 1, y: island.y, top: Math.floor(island.y) - STEPS };

    // Roigada, au pied du temple, à côté de l'escalier (qu'il ne bouche pas) : le gardien de la tour.
    posts.push(['temple', place.freeSpot(Math.floor(island.x) + 3, Math.floor(island.y) + 1, 3), 0]);
    // Les visiteurs arrivés aux urnes du vallon (Save.habitatLures) : à côté de leur urne, ils
    // attendent qu'on vienne leur parler, comme celui de l'atelier (`arg` : 1 + l'habitat, HABITATS).
    for (const h of valleyHomes) {
      const l = craft.habitatLures?.[h.habitat.type];
      if (!h.urn || !l || l.left > 0) continue;
      posts.push(['visitor', place.freeSpot(Math.floor(h.urn.x - 1.5), Math.floor(h.urn.y) + 1, 3), 0, 1 + HABITATS.indexOf(h.habitat)]);
    }
    this.portal = valleyHomes.find((h) => h.portal)?.portal ?? null;
    this.hole = valleyHomes.find((h) => h.hole)?.hole ?? null;
    if (this.hole && !this.stairSheet)
      void loadImage('/game/assets/essentials/tilesets/Graveyard tower interior.png')
        .then((img) => (this.stairSheet = img))
        .catch(() => {});
    this.arch = valleyHomes.find((h) => h.arch)?.arch ?? null;
    this.dig = valleyHomes.find((h) => h.dig)?.dig ?? null;
    this.cave = valleyHomes.find((h) => h.cave)?.cave ?? null;
    this.plant = valleyHomes.find((h) => h.plant)?.plant ?? null;
    this.rails = valleyHomes.find((h) => h.rails)?.rails ?? null;
    this.belt = valleyHomes.find((h) => h.belt)?.belt ?? null;
    this.wires = valleyHomes.flatMap((h) => h.wires ?? []);
    this.huts = valleyHomes.find((h) => h.huts)?.huts ?? [];
    this.houses = valleyHomes.flatMap((h) => (h.houses ?? []).map((at) => ({ ...at, type: h.habitat.type })));
    // (Un tipi vendu comme hutte ouvre sur la maison de son habitat.)
    this.tents = this.tents.filter((t) => !this.houses.some((h) => Math.hypot(h.x - t.x, h.y - t.y) < 1));
    // Les coureurs, à l'échauffement de part et d'autre de la ligne (22 décembre 2026 : « une ligne de départ, pour donner envie »).
    for (const c of valleyHomes.flatMap((h) => h.crew ?? [])) this.talk(c.id, c, c.dir, ['Idle'], [c.says]);
    this.pen = valleyHomes.find((h) => h.pen)?.pen ?? null;
    this.orchard = (valleyHomes.find((h) => h.orchard)?.orchard ?? []).map((t, i) => ({ ...t, phase: (i * 0.37) % 1 }));
    for (const { berry } of this.orchard)
      if (!this.berrySheets.has(berry))
        void loadImage(`/game/assets/essentials/berries/berrytree_${berry}.png`)
          .then((img) => this.berrySheets.set(berry, img))
          .catch(() => {});
    for (const h of valleyHomes) if (h.trial) posts.push(['trial', h.trial, 0, 1 + HABITATS.indexOf(h.habitat)]);
    // (À droite de la bouche, un peu devant : on le voit en arrivant de l'escalier.)
    if (this.dig) posts.push(['dig', place.freeSpot(Math.floor(this.dig.x) + 2, Math.floor(this.dig.y) + 1, 3), 0]);
    for (const [station, spot, rest, arg] of posts) {
      const news = document.createElement('div');
      news.className = 'room-label camp-news';
      news.hidden = true;
      this.layer.append(news);
      const id = station === 'visitor' && arg ? (craft.habitatLures?.[HABITATS[arg - 1].type]?.visitor ?? 0) : station === 'trial' ? TRIAL_NPCS[trialType(arg)] : stationId(station, built, craft.nectar?.visitor, craft.candidates[arg ?? 0]?.species);
      // (Les référents des jeux restent à leur poste, 21 décembre 2026, deuxième retour : « les Pokémon qui donnent des
      // missions, il faudrait qu'ils soient placés de manière stratégique, qui bougent pas forcément beaucoup ».)
      const wander = station === 'recruit' ? { home: spot, radius: 2.2, goal: spot, wait: Math.random() * 2 } : undefined;
      this.posts.push({ station, actor: this.spawn(id, spot, rest, ['Idle']), rest, news, arg, wander });
    }

    // Les libérés qu'on n'emmène pas, et eux seuls : ceux d'eau nagent dans le lac ; les autres
    // se répartissent entre le feu (assis sur les rondins), le terrain d'entraînement, les
    // paillasses (dortoir et maisons) et le champ, à tour de rôle ; s'il en reste, ils flânent
    // sur la place, ou dans la clairière une fois les maisons bâties.
    // Chacun son caractère ; une espèce qui a ses propres répliques au bestiaire les dit à la place.
    const personas = [...PERSONAS];
    const persona = (id: number) => {
      const p = personas.splice(rng.int(personas.length), 1)[0] ?? PERSONAS[0];
      return linesOf(id) ?? [...p.lines];
    };
    // Les derniers débloqués seulement (DWELLERS, plus la place des aménagements) : le camp reste lisible.
    const cap = DWELLERS + built.reduce((n, b) => n + (DWELLERS_PER[b] ?? 0), 0);
    // (`unlocked` ne compte déjà ni l'équipe ni ceux en mission : main.ts, campDwellers. Une
    // espèce peut y figurer plusieurs fois, un individu chacun.)
    // Les habitats du vallon d'abord (8 décembre 2026) : chacun loge HABITAT_DWELLERS libérés de son type au plus,
    // les derniers venus d'abord, pris à part du compte. Un nageur (AQUATIC) ne va qu'à la mare.
    const housed = new Map<number, ValleyHome>();
    // Chacun chez son type principal (homeType ; 14 décembre 2026, retour du joueur : « tu trouves des Pokémon du
    // mauvais type dans leur habitat ») : on prenait n'importe lequel de ses deux types, et un Glace/Insecte
    // dormait au Sous-bois. Son second type ne sert que si l'habitat du premier n'est pas bâti, ou si l'autre
    // habitat serait vide sans lui (le Nid du dragon : Boumata, Feu et Dragon).
    const homeOf = (id: number) => {
      const main = homeType(id);
      return [main, ...typesOf(id).filter((ty) => ty !== main)].map((ty) => valleyHomes.find((h) => h.habitat.type === ty)).find((h) => h);
    };
    // Le passeur est notre Lokhlass, s'il est libéré : il ne loge pas en plus à la Mare ni au lac (14 décembre
    // 2026 : « il y a trop de Lokhlass dans le jeu », on en voyait jusqu'à quatre).
    const isFerryman = (k: number) => unlocked[k] === FERRYMAN && this.ferries.length > 0;
    const fits = (k: number, home: ValleyHome) => !housed.has(k) && !isFerryman(k) && (!AQUATIC.has(unlocked[k]) || Boolean(home.pond));
    const settle = (home: ValleyHome, yes: (id: number) => boolean) => {
      let n = 0;
      const most = HABITAT_DWELLERS + HUT_ROOM * (craft.huts?.[home.habitat.type] ?? 0);
      for (let k = unlocked.length - 1; k >= 0 && n < most; k--) {
        if (!fits(k, home) || !yes(unlocked[k])) continue;
        housed.set(k, home);
        n++;
      }
    };
    // Les habitats que personne n'attend se servent d'abord, parmi ceux dont c'est le second type.
    for (const home of valleyHomes) if (!unlocked.some((id, k) => homeOf(id) === home && fits(k, home))) settle(home, (id) => typesOf(id).includes(home.habitat.type));
    for (const home of valleyHomes) settle(home, (id) => homeOf(id) === home);
    // Les autres : ceux qu'aucun habitat bâti n'attend (un nageur garde le lac, même si la Mare est pleine).
    const homeless = (k: number) => AQUATIC.has(unlocked[k]) || !typesOf(unlocked[k]).some((ty) => valleyHomes.some((h) => h.habitat.type === ty));
    const ranks = unlocked.map((_, k) => k).filter((k) => !housed.has(k) && !isFerryman(k) && homeless(k));
    // Les chromatiques gardent leurs couleurs au Repaire : chacun en emporte le drapeau jusqu'à sa planche.
    const free = ranks.slice(Math.max(0, ranks.length - cap)).map((k) => ({ id: unlocked[k], shiny: shiny.includes(k) }));
    const swimmers = free.filter((d) => AQUATIC.has(d.id));
    const walkers = free.filter((d) => !AQUATIC.has(d.id));
    // Les paillasses : trois au dortoir, deux à côté du champ avec les maisons (coin haut-gauche, 3 × 3 cases).
    // (Pas au bourg : de la paille sur des pavés ; ses habitants flânent sur la place.)
    const beds: Spot[] = [
      ...(has('dorm') ? [0, 1, 2].map((i) => ({ x: Math.floor(dorm.x) - 4 + i * 3, y: Math.floor(dorm.y) + 1 })) : []),
      ...(has('houses') ? [0, 1].map((i) => ({ x: field.x + field.w + 1 + i * 3, y: field.y + 1 })) : []),

    ];
    const room = {
      fire: seats.length,
      training: has('training') ? 2 : 0,
      dorm: beds.length,
      field: has('field') ? 2 : 0,
      quarry: has('quarry') ? 2 : 0,
      bench: has('gardens') ? benches.length : 0,
      lamp: Math.min(2, lamps.length),
      bar: barSeats.length,
      well: has('hamlet') ? 2 : 0,
      wash: has('hamlet') ? 1 : 0,
    };
    type Dweller = (typeof free)[number];
    const groups: Record<keyof typeof room, Dweller[]> = { fire: [], training: [], dorm: [], field: [], quarry: [], bench: [], lamp: [], bar: [], well: [], wash: [] };
    const strollers: Dweller[] = [];
    const order = (['fire', 'bar', 'well', 'wash', 'training', 'quarry', 'dorm', 'field', 'bench', 'lamp'] as const).filter((g) => room[g] > 0);
    let turn = 0;
    for (const d of walkers) {
      const g = order.map((_, k) => order[(turn + k) % order.length]).find((h) => groups[h].length < room[h]);
      if (!g) {
        strollers.push(d);
        continue;
      }
      groups[g].push(d);
      turn = (order.indexOf(g) + 1) % order.length;
    }
    // Les places qui restent au feu et au comptoir de la buvette : des habitants du vallon dont
    // l'habitat est plein y passent la soirée (tout bâti, plus personne ne s'asseyait au feu de camp). Là
    // seulement : on se retrouve autour d'un feu, on ne vit pas dans la prairie d'un autre.
    const guests = unlocked.map((_, k) => k).filter((k) => !housed.has(k) && !isFerryman(k) && !homeless(k));
    for (const g of ['fire', 'bar'] as const) {
      while (groups[g].length < room[g] && guests.length) {
        const k = guests.splice(Math.floor(hash2(guests.length, g === 'fire' ? 1 : 2, 967) * guests.length), 1)[0];
        groups[g].push({ id: unlocked[k], shiny: shiny.includes(k) });
      }
    }
    groups.fire.forEach(({ id, shiny: sh }, i) => {
      // Juste devant le rondin : il se dessine par-dessus, comme couché dessus. Tous dorment au
      // chaud, tournés vers les flammes. Écart voulu (retour de test) : au sud, on s'asseyait, ou
      // l'on dormait faute de pose assise, et au nord on restait debout — d'un rondin à l'autre,
      // ça ne se tenait pas. Le sommeil, toutes les planches l'ont.
      const s = { x: seats[i].x, y: seats[i].y + 0.05 };
      this.talk({ id, shiny: sh }, s, dirFromVector(this.fire.x - s.x, this.fire.y - s.y), ['Sleep', 'Laying', 'Idle'], SLEEPY, false, LOG_TOP);
    });
    groups.bench.forEach(({ id, shiny: sh }, i) => {
      // Sur l'assise, tourné vers le tableau du savant : il suit la leçon (assis de dos).
      const s = { x: benches[i].x, y: benches[i].y + 0.05 };
      this.talk({ id, shiny: sh }, s, dirFromVector(lab.x - s.x, lab.y - s.y), ['Sit', 'Idle'], persona(id), false, BENCH_TOP);
    });
    groups.bar.forEach(({ id, shiny: sh }, i) => {
      // Au comptoir de la buvette, assis face à Kangourex (de dos, comme aux bancs).
      const s = { x: barSeats[i].x, y: barSeats[i].y + 0.05 };
      this.talk({ id, shiny: sh }, s, 4, ['Sit', 'Idle'], persona(id), false, SEAT_TOP);
    });
    groups.lamp.forEach(({ id, shiny: sh }, i) => {
      // Sous le lampadaire, il veille, face au sud.
      this.talk({ id, shiny: sh }, place.freeSpot(Math.floor(lamps[i].x), Math.floor(lamps[i].y), 2), 0, ['Idle'], persona(id));
    });
    groups.dorm.forEach(({ id, shiny: sh }, i) => {
      // Une paillasse chacun ; un lit, ça ne se traverse pas (et rien ne s'y pose).
      const { x: bx, y: by } = beds[i];
      floor(CAMP_PROPS.hay.col, CAMP_PROPS.hay.row, 3, 3, bx, by);
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) place.block(bx + dx, by + dy);
      this.talk({ id, shiny: sh }, { x: bx + 1.5, y: by + 2.1 }, rng.int(8), ['Sleep', 'Laying'], SLEEPY);
    });
    groups.training.forEach(({ id, shiny: sh }, i) => {
      // Chacun son mannequin, de part et d'autre du terrain, et il frappe vers le centre.
      const side = i ? 1 : -1;
      const dummy = { x: training.x + side * 1.1, y: training.y + 1.4, hitT: 0, trainT: rng.range(0.4, 1.6) };
      place.block(Math.floor(dummy.x), Math.floor(dummy.y));
      const t = this.talk({ id, shiny: sh }, { x: dummy.x + side * 1.5, y: dummy.y }, side > 0 ? 6 : 2, ['Idle'], LINES.trainer, true);
      t.dummy = dummy;
    });
    groups.quarry.forEach(({ id, shiny: sh }, i) => {
      // Chacun son rocher, de part et d'autre du tas, et il le frappe depuis l'extérieur, comme un mannequin.
      const side = i ? 1 : -1;
      const rock = { x: quarry.x + side * 2, y: quarry.y + 0.9, hitT: 0, trainT: rng.range(0.4, 1.6), rock: true };
      put(PROPS.rockSmall[0], rock.x, rock.y);
      const t = this.talk({ id, shiny: sh }, { x: rock.x + side * 1.4, y: rock.y }, side > 0 ? 6 : 2, ['Idle'], LINES.quarry, true);
      t.dummy = rock;
    });
    groups.field.forEach(({ id, shiny: sh }, i) => {
      // Aux champs : ils vont et viennent entre les rangs.
      const s = place.freeSpot(field.x + 2 + i * 4, field.y + 2, 2);
      this.talk({ id, shiny: sh }, s, rng.int(8), ['Idle'], LINES.farmer).wander = { home: { x: field.x + field.w / 2, y: field.y + field.h / 2 }, radius: 3, goal: { ...s }, wait: rng.range(1, 4) };
    });
    // Au bourg, les porteurs d'eau vont du puits à leur maison, chacun la sienne, le seau plein.
    groups.well.forEach(({ id, shiny: sh }, i) => {
      const well = place.freeSpot(Math.floor(eastWell.x) + (i ? 1 : -1), Math.floor(eastWell.y) + 1, 2);
      const house = place.freeSpot(Math.floor(hamlet[i].x), Math.floor(hamlet[i].y) + 1, 2);
      const t = this.talk({ id, shiny: sh }, i ? house : well, rng.int(8), ['Idle'], LINES.water);
      t.errand = { stops: [well, house], i: i ? 0 : 1, wait: rng.range(0.5, 2.5), carry: i === 0, path: null, stuckT: 0 };
    });
    // La lavandière, à son baquet au coin de la place : un tonneau du tileset (retour de test du
    // 16 novembre 2026 : pas de décor dessiné à la main ; le baquet, le seau des porteurs et la
    // corde à linge l'étaient, le tileset n'en a pas).
    groups.wash.forEach(({ id, shiny: sh }) => {
      const tub = place.freeSpot(square.x + 1, square.y + square.h - 1, 2);
      put(CAMP_PROPS.barrels[0], tub.x, tub.y);
      const t = this.talk({ id, shiny: sh }, { x: tub.x + 1.1, y: tub.y }, 6, ['Idle'], LINES.washer);
      t.wash = { scrubT: rng.range(0.5, 1.5) };
    });
    // Les flâneurs se partagent la place et les clairières défrichées, à tour de rôle.
    // Écart voulu : plus aucun sauvage de passage (ils venaient avec le défrichage et les
    // maisons) — au Repaire, ne vivent que les Pokémon qu'on a libérés.
    const yards: Spot[] = [
      { x: hx, y: hy + 4 },
      ...(has('clearing') ? [{ x: glade.x, y: glade.y + 1 }] : []),
      ...(has('eastglade') ? [{ x: east.x, y: east.y + 2 }] : []),
      ...(has('hamlet') ? [{ x: square.x + square.w / 2, y: square.y + square.h - 1 }] : []),
      // Les chantiers de fin : des libérés cueillent au verger et flânent devant les huttes du lac.
      ...(has('orchard') ? [{ x: orchard.x, y: orchard.y + 3.5 }] : []),
      ...(has('lakeside') ? [{ x: lakeside.x, y: lakeside.y + 3 }] : []),
    ];
    strollers.forEach(({ id, shiny: sh }, i) => {
      const home = yards[i % yards.length];
      const s = place.freeSpot(Math.floor(home.x) + rng.int(9) - 4, Math.floor(home.y) + rng.int(3), 3);
      this.talk({ id, shiny: sh }, s, rng.int(8), ['Idle'], persona(id)).wander = { home: { ...s }, radius: 3, goal: { ...s }, wait: rng.range(1, 4) };
    });
    // Les nageurs : au large du ponton, ils font des longueurs (sans monture : ils nagent d'eux-mêmes).
    swimmers.forEach(({ id, shiny: sh }, i) => {
      const s = { x: jx + 0.5 + (i % 2 ? 3.5 : -3.5), y: shore + 3 + i };
      const t = this.talk({ id, shiny: sh }, s, rng.int(8), ['Idle'], persona(id));
      t.actor.canSwim = t.actor.nativeSwimmer = t.actor.swimming = true;
      t.actor.swimBlend = 1;
      t.wander = { home: { ...s }, radius: 5, goal: { ...s }, wait: rng.range(0.5, 2), water: true };
    });
    // Les habitants du vallon : ses libérés du type, et eux seuls (12 décembre 2026, retour du joueur :
    // « que des Pokémon débloqués qui aillent dans ces zones » ; il y avait d'abord des sauvages de
    // passage, puis des navettes entre voisins). Un habitat sans libéré de son type reste vide :
    // le nectar de son urne en attire un (Save.habitatLures). Le premier dort sur sa couche (BEDS),
    // le troisième aussi ; les nageurs barbotent dans la mare, au Tatami on frappe un mannequin, les
    // autres flânent dans leur zone. Ils parlent de leur habitat d'abord.
    valleyHomes.forEach((home, h) => {
      const dwellers: { who: { id: number; shiny: boolean }; lines: string[] }[] = [];
      for (const [k, hm] of housed) if (hm === home) dwellers.push({ who: { id: unlocked[k], shiny: shiny.includes(k) }, lines: [home.habitat.line, ...(MUSINGS[home.habitat.type] ?? []).slice(1 + (dwellers.length % 2), 3 + (dwellers.length % 2)), ...persona(unlocked[k])] });
      // Les plus petits d'abord dans les nids : une dernière évolution n'y tient pas (« ils sont sur le rebord »).
      const size = (id: number) => (preEvolutionOf(id) === null ? (evolutionOf(id, 100) === null ? 1 : 0) : evolutionOf(id, 100) === null ? 3 : 2);
      dwellers.sort((a, b) => size(a.who.id) - size(b.who.id));
      const cushions = home.beds.filter((b) => b.top);
      const dens = home.beds.filter((b) => !b.top);
      this.nests.push(...home.beds);
      let beds = 0;
      let dummies = 0;
      /** Les places déjà prises par les Vol : les deux premiers nids, puis le coin de chacun. */
      const taken: Spot[] = dens.slice(0, 2);
      dwellers.forEach(({ who, lines }, j) => {
        const key = h * 7 + j;
        const swims = AQUATIC.has(who.id);
        if (home.pond && swims) {
          const t = this.talk(who, { ...home.pond }, Math.floor(hash2(key, 3, 917) * 8), ['Idle'], lines);
          t.actor.canSwim = t.actor.nativeSwimmer = t.actor.swimming = true;
          t.actor.swimBlend = 1;
          t.wander = { home: { ...home.pond }, radius: 2.4, ry: 1.2, goal: { ...home.pond }, wait: 1 + hash2(key, 5, 919) * 2, water: true };
          return;
        }
        // (Le second nid d'une zone reste vide une fois sur deux : le joueur s'y niche.)
        // Un petit Psy sur un coussin, les autres au creux d'un nid (« en limitation, certains, genre un Abra dessus »).
        const cushion = CUSHIONED.has(who.id) ? cushions.pop() : undefined;
        const bed = cushion ?? ((j === 0 || (j === 2 && hash2(key, 15, 937) < 0.5)) && beds < dens.length ? dens[beds++] : undefined);
        if (bed) {
          const t = this.talk(who, { x: bed.x, y: bed.y }, Math.floor(hash2(key, 9, 931) * 8), ['Sleep', 'Laying'], SLEEPY, false, bed.top ?? 0, (a) => {
            // Trop large pour le creux, une fois sa planche chargée : il va flâner, et laisse le nid au joueur.
            if (restingWidth(a) <= bed.half * 2 + 5) return void (a.perch = restingLift(a) + (bed.top ?? 0));
            t.bed = undefined;
            t.lines = [...lines];
            a.perch = 0;
            a.setPose(['Idle']);
            roam(t, j, key, true);
          });
          t.bed = bed;
          return;
        }
        const dummy = home.dummies[dummies];
        if (dummy) {
          // Comme au terrain d'entraînement : il frappe son mannequin, tourné vers le milieu.
          dummies++;
          const side = dummy.x < home.at.x ? -1 : 1;
          const d = { x: dummy.x, y: dummy.y, hitT: 0, trainT: hash2(key, 7, 913) * 1.2 + 0.4 };
          place.block(Math.floor(d.x), Math.floor(d.y));
          this.talk(who, { x: d.x + side * 1.4, y: d.y }, side > 0 ? 6 : 2, ['Idle'], lines, true).dummy = d;
          return;
        }
        roam(this.talk(who, home.floor, Math.floor(hash2(key, 11, 923) * 8), ['Idle'], lines), j, key);
      });
      /** Il vit dans sa zone, selon son type (run/habits.ts), à partir d'un endroit à lui. */
      function roam(t: Talker, j: number, key: number, late = false): void {
        const f = home.floor;
        // (Jamais chez le voisin : une place de sa zone, quitte à ce qu'elle soit moins dégagée.)
        // (À un endroit où il peut marcher, si l'on en connaît : dans un recoin fermé, il n'en sortait plus.)
        const spots = home.haunts;
        // (Répartis par le nombre d'or : tirés au hasard, les Vol se retrouvaient « tous au même endroit ».)
        const s = spots.length ? { ...spots[Math.floor(((hash2(h, 17, 937) + j * 0.618) % 1) * spots.length)] } : place.freeSpot(Math.floor(f.x + (j % 2 ? 1.5 : -1.5)), Math.floor(f.y), 6, (x, y) => valleyZone(x, y) === home.habitat.type);
        // Les Vol : chacun son coin de montagne, le plus loin possible des autres et des nids, et il n'en sort pas.
        let range = spots;
        if (home.habitat.type === 'flying' && spots.length) {
          const apart = (p: Spot) => Math.min(...taken.map((o) => Math.hypot(o.x - p.x, o.y - p.y)));
          const own = taken.length ? spots.reduce((a, b) => (apart(b) > apart(a) ? b : a)) : s;
          [s.x, s.y] = [own.x, own.y];
          range = spots.filter((p) => Math.hypot(p.x - s.x, p.y - s.y) < 6 && heightAt(world, p.x, p.y).height === heightAt(world, s.x, s.y).height);
          taken.push({ x: s.x, y: s.y });
        }
        t.actor.x = t.actor.prevX = s.x;
        t.actor.y = t.actor.prevY = s.y;
        t.mobile = true;
        if (home.haunts.length) t.habit = newHabit(home.habitat.type, range, 1 + hash2(key, 13, 929) * 4);
        else t.wander = { home: { x: f.x, y: f.y }, radius: f.rx, ry: f.ry, goal: { ...s }, wait: 1 + hash2(key, 13, 929) * 3 };
        if (late) t.visit = newTrip();
      }
      // Les mannequins que personne ne frappe restent plantés là (sans eux, il n'y avait que des carrés de
      // terre battue).
      for (const d of home.dummies.slice(dummies)) {
        place.block(Math.floor(d.x), Math.floor(d.y));
        this.idleDummies.push(d);
      }
    });
  }

  /**
   * Un Pokémon à qui parler, dans sa pose ; `fighter` : il lui faut ses attaques (planche complète) ;
   * `perch` : hauteur du décor sur lequel il se couche, s'il finit endormi (cf. spawn).
   */
  /** `who` : une espèce, ou un libéré du Repaire et son drapeau chromatique (meta/shiny.ts). */
  private talk(who: number | { id: number; shiny: boolean }, at: Spot, dir: number, pose: string[], lines: readonly string[], fighter = false, perch = 0, ready?: (a: Actor) => void): Talker {
    const bubble = document.createElement('div');
    bubble.className = 'room-label shop-bubble';
    this.layer.append(bubble);
    const { id, shiny } = typeof who === 'number' ? { id: who, shiny: false } : who;
    const t: Talker = { actor: this.spawn(id, at, dir, pose, fighter, perch, shiny, ready), lines: [...lines], talk: 0, bubble, bubbleT: 0, types: typesOf(id), mobile: false, visit: newTrip() };
    this.talkers.push(t);
    return t;
  }

  /** La pose se choisit planche chargée (la première qu'elle a) ; couché, il monte sur son décor de `perch` px. */
  private spawn(id: number, at: Spot, dir: number, pose: string[], fighter = false, perch = 0, shiny = false, ready?: (a: Actor) => void): Actor {
    const actor = new Actor(id, at.x, at.y);
    actor.dir = dir;
    actor.shiny = shiny;
    void loadInfo(id).then((i) => (actor.info = i));
    void loadSheet(id, fighter ? PLAYER_ACTIONS : ['Sleep', 'Idle', 'Hop', 'Sit', 'Laying'], shiny).then((sh) => {
      actor.sheet = sh;
      actor.setPose(pose);
      if (actor.pose === 'Sleep' || actor.pose === 'Laying') actor.perch = perch;
      ready?.(actor);
    });
    this.npcs.push(actor);
    return actor;
  }

  update(dt: number, input: InputSample, player: Actor, world: WorldMap): void {
    if (!this.active) return;
    this.lead = player.info?.name ?? 'toi';
    // La traversée du passeur : le voile tombe, on est posé sur l'autre rive, le voile se lève.
    const cross = this.crossing;
    if (cross?.path) {
      cross.t += dt;
      this.ride(cross as typeof cross & { path: Spot[] }, player);
      return;
    }
    if (cross) {
      cross.t += dt;
      this.fade = cross.t < CROSS_FADE ? cross.t / CROSS_FADE : Math.min(1, Math.max(0, 1 - (cross.t - CROSS_FADE - CROSS_HOLD) / CROSS_FADE));
      if (!cross.moved && cross.t >= CROSS_FADE) {
        const to = this.ferries[cross.to];
        player.x = player.prevX = to.stand.x;
        player.y = player.prevY = to.stand.y;
        player.dir = to.dir;
        this.berth = cross.to;
        cross.moved = true;
      }
      if (cross.t >= CROSS_FADE * 2 + CROSS_HOLD) {
        this.crossing = null;
        this.fade = 0;
      }
      return;
    }
    this.moor(dt, player);
    // Sous l'arche : [E] pour partir (on bute contre le seuil une case et demie sous sa ligne).
    this.leaveT = Math.max(0, this.leaveT - dt);
    this.atGate = !!this.onLeave && Math.abs(player.x - this.gate.x) < 1.4 && player.y < this.gate.y + 2.6 && player.y > this.gate.y - 1;
    if (this.atGate && input.interact && this.leaveT <= 0) {
      this.leaveT = 1.5;
      this.prompt.hidden = true;
      this.onLeave!();
      return;
    }
    // En haut des marches du temple : [E] pour entrer (le palier du haut est bloqué, on bute contre
    // lui une demi-case sous la porte).
    const t = this.temple;
    this.atTemple = !!this.onTemple && t.top > 0 && Math.abs(player.x - t.x) < 1.1 && player.y < t.top + 1.6 && player.y > t.top - 1;
    if (this.atTemple && input.interact && this.leaveT <= 0) {
      this.leaveT = 1.5;
      this.prompt.hidden = true;
      this.onTemple!();
      return;
    }
    // Le poste le plus proche (l'arche compte pour le départ), sinon un Pokémon à qui parler.
    // Celui à qui l'on parle déjà garde la main un peu plus loin : le repère ne saute pas
    // d'un voisin à l'autre au bord de la portée.
    const dist = (n: Post | Talker) => {
      let d = Math.hypot(player.x - n.actor.x, player.y - n.actor.y);
      // (Se tenir sur la ligne suffit pour qu'il propose la course.)
      if ('station' in n && n.station === 'trial' && trialType(n.arg) === 'ground' && Math.abs(player.x - START.x) < 2.8) d = Math.min(d, Math.abs(player.y - START.y) + 0.8);
      // (L'arche ne compte plus pour Dracolosse : on part en la passant, sans lui parler.)
      return d;
    };
    const keep = this.near && dist(this.near) < ('station' in this.near ? POST_REACH : TALK_REACH) + STICKY ? this.near : null;
    let near: Post | Talker | null = keep;
    let best = keep ? dist(keep) - STICKY : POST_REACH;
    for (const p of this.posts) {
      const d = dist(p);
      if (d < best) {
        best = d;
        near = p;
      }
    }
    if (!near || !('station' in near)) {
      best = near ? Math.min(best, TALK_REACH) : TALK_REACH;
      for (const f of this.talkers) {
        // (Caché dans l'herbe, ou dissipé : il n'y a personne à qui parler.)
        if (f.actor.hidden || f.actor.veil < 0.5) continue;
        const d = dist(f);
        if (d < best) {
          best = d;
          near = f;
        }
      }
    }
    // Le panneau du plan : s'il est plus près que tout gardien, c'est lui qu'on regarde.
    const db = this.board ? Math.hypot(player.x - this.board.x, player.y - (this.board.y + 0.6)) : Infinity;
    this.atBoard = db < POST_REACH && (!near || db < dist(near));
    if (this.atBoard) near = null;
    // Le passeur : se tenir sur sa rive l'emporte sur tout voisin (lui compris, qui sinon bavarde).
    this.atFerry = this.ferries.findIndex((f) => Math.hypot(player.x - f.stand.x, player.y - f.stand.y) < FERRY_REACH);
    // L'urne d'un habitat : juste devant elle, elle l'emporte sur un habitant qui passe.
    this.atUrn = this.urns.findIndex((u) => Math.hypot(player.x - u.x, player.y - (u.y + 0.7)) < URN_REACH);
    if (this.atFerry >= 0 || this.atGate || this.atTemple || this.atUrn >= 0) {
      near = null;
      this.atBoard = false;
    }
    // Un nid libre : on s'y niche, s'il n'y a personne à qui parler plus près.
    this.atNest = null;
    if (this.nested) {
      this.nested.t += dt;
      player.tickTimers(dt);
      near = null;
    } else if (this.atUrn < 0 && this.atFerry < 0 && !this.atGate && !this.atTemple && !this.atBoard) {
      let least = near ? Math.min(NEST_REACH, dist(near)) : NEST_REACH;
      for (const b of this.nests) {
        const d = Math.hypot(player.x - b.x, (player.y - b.y + 0.2) * 1.2);
        if (d >= least || this.talkers.some((t) => t.bed === b)) continue;
        least = d;
        this.atNest = b;
      }
      if (this.atNest) near = null;
    }
    this.near = near;
    // Les gardiens se tournent vers qui vient leur parler.
    for (const p of this.posts) {
      if (p.wander) {
        this.stroll(p, p.wander, dt, world, p === near ? player : null);
        continue;
      }
      p.actor.dir = p === near ? dirFromVector(player.x - p.actor.x, player.y - p.actor.y) : p.rest;
      p.actor.tickTimers(dt);
    }
    // Les conversations entre voisins : qui parle à qui, et qui va retrouver qui.
    this.gossip.update(dt, this.talkers, player, near, (line) => this.fill(line));
    for (const u of this.urns) {
      if (u.burst >= 0) u.burst += dt;
      else if (u.state === 'ready' && Math.hypot(player.x - u.x, player.y - u.y) < 6) u.burst = 0;
    }
    for (const f of this.talkers) {
      const ear = this.gossip.partner(f) ?? (f === near ? player : null);
      const friend = this.gossip.visiting(f);
      if (friend) {
        // Il va retrouver celui avec qui il veut parler, d'un pas un peu plus vif.
        f.actor.veil = 1;
        if (f.actor.aloft) f.actor.perch = Math.max(0, f.actor.perch - dt * 20);
        if (!f.visit.goal || Math.hypot(f.visit.goal.x - friend.x, f.visit.goal.y - friend.y) > 1) f.visit = { path: gridPath(world, f.actor, friend), goal: { x: friend.x, y: friend.y }, stuck: 0 };
        walkTo(f.actor, f.visit, f.visit.goal!, 0.24, dt, world, gridPath);
      } else if (f.habit) {
        const { type } = f.habit;
        if (live(f.actor, f.habit, dt, world, player, ear, (w, a, b) => gridPath(w, a, b, type))) {
          f.bubble.textContent = FOUND[Math.floor(Math.random() * FOUND.length)];
          f.bubbleT = 2;
        }
      } else if (f.wander) this.stroll(f, f.wander, dt, world, ear);
      else if (f.errand) this.fetch(f, f.errand, dt, world, ear);
      else f.actor.tickTimers(dt);
      if (f.wash) {
        // Un geste de lavandière toutes les 1 à 2 s : elle plonge le linge dans le baquet.
        f.actor.dir = f === near ? dirFromVector(player.x - f.actor.x, player.y - f.actor.y) : 6;
        f.wash.scrubT -= dt;
        if (f.wash.scrubT <= 0 && f !== near) {
          f.actor.playAction(['Hop'], 0);
          f.actor.lunge = { dx: -0.3, dy: 0, t: 0 };
          f.wash.scrubT = 1 + Math.random();
        }
      }
      this.greet(f, dt, player, near);
      f.bubbleT -= dt;
      f.bubble.classList.toggle('open', f.bubbleT > 0);
      const m = f.dummy;
      if (!m) continue;
      // Entraînement : un coup sur le mannequin toutes les 1,3 à 2,4 s, comme les mercenaires de la boutique.
      // (En pleine conversation, il laisse son mannequin tranquille et regarde son voisin.)
      f.actor.dir = ear ? dirFromVector(ear.x - f.actor.x, ear.y - f.actor.y) : m.x > f.actor.x ? 2 : 6;
      m.hitT = Math.max(0, m.hitT - dt);
      m.trainT -= dt;
      if (m.trainT <= 0 && !ear) {
        f.actor.playAction(['Attack', 'Shoot', 'Charge'], 0);
        f.actor.lunge = { dx: Math.sign(m.x - f.actor.x) * 0.5, dy: 0, t: 0 };
        m.hitT = 0.35;
        m.trainT = 1.3 + Math.random() * 1.1;
      }
    }
    this.mark.classList.toggle('open', Boolean(near && 'station' in near));
    this.renderPrompt();
    if (input.interact && this.atBoard) return void this.open('map');
    if (input.interact && this.atUrn >= 0) {
      const u = this.urns[this.atUrn];
      // (Toujours une réponse, même sans nectar : main.ts dit ce qui manque.)
      this.onLure?.(u.type);
      return;
    }
    if (input.interact && this.atFerry >= 0) {
      const path = this.waterPath(world, this.ferries[this.atFerry].boat, this.ferries[1 - this.atFerry].boat);
      let len = 0;
      for (let i = 1; i < (path?.length ?? 0); i++) len += Math.hypot(path![i].x - path![i - 1].x, path![i].y - path![i - 1].y);
      this.crossing = { t: 0, to: 1 - this.atFerry, moved: false, path, len, from: { x: player.x, y: player.y } };
      // L'autre Lokhlass s'écarte le temps qu'on arrive (hors de la carte : `hidden` le montrerait
      // dépassant des herbes) ; c'est le nôtre qui accoste à sa place.
      if (path) {
        const other = this.ferries[1 - this.atFerry].actor;
        other.x = other.prevX = -50;
      }
      this.prompt.hidden = true;
      return;
    }
    if (input.interact && this.atNest && this.leaveT <= 0) return void this.nestle(player, this.atNest);
    if (!input.interact || !near) return;
    if ('station' in near) this.open(near.station, near.arg);
    else {
      this.gossip.hush(near);
      near.bubble.textContent = this.fill(near.lines[near.talk++ % near.lines.length]);
      near.bubble.classList.remove('aside');
      near.bubbleT = 3.5;
      if (!near.dummy) near.actor.playAction(['Hop'], 0);
    }
  }

  /**
   * Quand on passe tout près, certains réagissent (22 décembre 2026, demande du joueur : « certains Pokémon, quand tu te rapproches
   * d'eux, ils ont une petite interaction, ça pourrait être cool ») : ils se tournent, sautillent, et une petite humeur leur monte
   * au-dessus de la tête. Un dormeur grogne sans se réveiller. Une fois, puis il nous a assez vus un moment.
   */
  private greet(f: Talker, dt: number, player: Actor, near: Post | Talker | null): void {
    f.greetT = (f.greetT ?? Math.random() * 2) - dt;
    if (f.greetT > 0 || f === near || f.bubbleT > 0 || f.dummy || f.actor.hidden || f.actor.veil < 0.5 || this.quiet) return;
    if (Math.hypot(player.x - f.actor.x, player.y - f.actor.y) > GREET_REACH) return;
    f.greetT = 18 + Math.random() * 20;
    if (Math.random() < 0.35) return;
    const asleep = Boolean(f.bed);
    const mood = asleep ? ['Zzz…', 'Mmh…'] : player.dashT > 0 ? ['!', '!?'] : ['♪', '♥', '!', '☺', '?'];
    f.bubble.textContent = mood[Math.floor(Math.random() * mood.length)];
    f.bubble.classList.add('aside');
    f.bubbleT = 1.5;
    if (asleep) return;
    f.actor.dir = dirFromVector(player.x - f.actor.x, player.y - f.actor.y);
    f.actor.playAction(['Hop'], 0);
  }

  private fill(line: string): string {
    return fillLine(line, { champion: 'la Ligue', zone: 'le Repaire', lead: this.lead });
  }

  /**
   * Au pas (comme les flâneurs de la boutique) : un but au hasard autour de
   * son point d'attache, une pause, un autre but. Un nageur ne quitte pas
   * l'eau. On s'arrête pour écouter celui qui vient parler.
   */
  private stroll(f: { actor: Actor }, w: NonNullable<Talker['wander']>, dt: number, world: WorldMap, listener: Actor | null): void {
    const a = f.actor;
    let mx = 0;
    let my = 0;
    if (listener) a.dir = dirFromVector(listener.x - a.x, listener.y - a.y);
    else if (w.wait > 0) w.wait -= dt;
    else if (Math.hypot(w.goal.x - a.x, w.goal.y - a.y) < 0.4) {
      const ang = Math.random() * Math.PI * 2;
      const r = 0.6 + Math.random() * w.radius;
      const g = { x: w.home.x + Math.cos(ang) * r, y: w.home.y + Math.sin(ang) * r * ((w.ry ?? w.radius) / w.radius) };
      const i = Math.floor(g.y - 0.25) * world.w + Math.floor(g.x);
      if (!w.water || world.water[i]) w.goal = g;
      w.wait = 1.5 + Math.random() * 3;
    } else {
      const len = Math.hypot(w.goal.x - a.x, w.goal.y - a.y);
      mx = ((w.goal.x - a.x) / len) * 0.18;
      my = ((w.goal.y - a.y) / len) * 0.18;
    }
    const [x, y] = [a.x, a.y];
    a.updatePlayer(dt, { mx, my, dash: false, move: -1, interact: false, ult: false, swap: false }, world);
    // Bloqué, ou au bord de l'eau pour un nageur : il change de but.
    const i = Math.floor(a.y - 0.25) * world.w + Math.floor(a.x);
    if (w.water && !world.water[i]) {
      a.x = a.prevX = x;
      a.y = a.prevY = y;
      w.goal = { x, y };
    } else if ((mx || my) && a.x === x && a.y === y) w.goal = { x, y };
  }

  /**
   * Porteur d'eau : il marche au pas jusqu'à son arrêt, s'y attarde (il puise, ou
   * verse le seau à la maison), puis repart vers l'autre. Il s'arrête pour écouter.
   */
  private fetch(f: Talker, e: NonNullable<Talker['errand']>, dt: number, world: WorldMap, listener: Actor | null): void {
    const a = f.actor;
    // Le chemin case par case (le puits et le banc de la place font un mur) : calculé au départ de chaque trajet.
    if (!e.path) e.path = gridPath(world, a, e.stops[e.i]);
    const goal = e.path[0] ?? e.stops[e.i];
    let mx = 0;
    let my = 0;
    if (listener) a.dir = dirFromVector(listener.x - a.x, listener.y - a.y);
    else if (e.wait > 0) {
      e.wait -= dt;
      if (e.wait <= 0) {
        e.i = 1 - e.i;
        e.path = null;
      }
    } else {
      const len = Math.hypot(goal.x - a.x, goal.y - a.y);
      if (len < 0.35 && e.path.length > 1) e.path.shift();
      else if (len < 0.35) {
        // Arrivé : au puits, il remplit son seau ; à la maison, il le vide.
        e.carry = e.i === 0;
        e.wait = 2 + Math.random() * 2;
        a.playAction(['Hop'], 0);
      } else {
        mx = ((goal.x - a.x) / len) * 0.16;
        my = ((goal.y - a.y) / len) * 0.16;
      }
    }
    const [x, y] = [a.x, a.y];
    a.updatePlayer(dt, { mx, my, dash: false, move: -1, interact: false, ult: false, swap: false }, world);
    // Coincé contre un obstacle (un visiteur, un autre libéré) plus d'une seconde : il passe outre.
    e.stuckT = (mx || my) && Math.hypot(a.x - x, a.y - y) < 0.002 ? e.stuckT + dt : 0;
    if (e.stuckT > 1) {
      a.x = a.prevX = goal.x;
      a.y = a.prevY = goal.y;
      e.stuckT = 0;
    }
  }

  /**
   * Le trajet de Lokhlass d'une rive à l'autre : le plus court par les cases d'eau (8 voisines), puis
   * tendu (on saute les points qu'une ligne droite sur l'eau permet d'éviter). Null sans chemin d'eau :
   * la traversée se fait alors au voile, comme avant.
   */
  private waterPath(world: WorldMap, a: Spot, b: Spot): Spot[] | null {
    const W = world.w;
    const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < world.h && world.water[y * W + x] === 1;
    const start = Math.floor(a.y) * W + Math.floor(a.x);
    const goal = Math.floor(b.y) * W + Math.floor(b.x);
    if (!wet(start % W, Math.floor(start / W)) || !wet(goal % W, Math.floor(goal / W))) return null;
    const prev = new Int32Array(W * world.h).fill(-1);
    prev[start] = start;
    const queue = [start];
    for (let q = 0; q < queue.length && prev[goal] < 0; q++) {
      const c = queue[q];
      const cx = c % W;
      const cy = Math.floor(c / W);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          // En biais, seulement si les deux cases d'angle sont de l'eau (on ne rogne pas la berge).
          if ((!dx && !dy) || !wet(nx, ny) || (dx && dy && (!wet(cx + dx, cy) || !wet(cx, cy + dy)))) continue;
          const n = ny * W + nx;
          if (prev[n] >= 0) continue;
          prev[n] = c;
          queue.push(n);
        }
    }
    if (prev[goal] < 0) return null;
    const cells: Spot[] = [];
    for (let c = goal; ; c = prev[c]) {
      cells.push({ x: (c % W) + 0.5, y: Math.floor(c / W) + 0.5 });
      if (c === start) break;
    }
    cells.reverse();
    cells[0] = { x: a.x, y: a.y };
    cells[cells.length - 1] = { x: b.x, y: b.y };
    // Tendre le trajet : une ligne droite tant qu'elle reste sur l'eau.
    const clear = (p: Spot, q: Spot) => {
      const n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) * 3);
      for (let i = 1; i < n; i++) if (!wet(Math.floor(p.x + ((q.x - p.x) * i) / n), Math.floor(p.y + ((q.y - p.y) * i) / n))) return false;
      return true;
    };
    const out = [cells[0]];
    for (let i = 0; i < cells.length - 1; ) {
      let j = cells.length - 1;
      while (j > i + 1 && !clear(cells[i], cells[j])) j--;
      out.push(cells[j]);
      i = j;
    }
    return out;
  }

  /**
   * Le Lokhlass passe d'une rive à l'autre quand on est loin de lui et plus près d'en face : il n'y en a jamais
   * deux à l'écran. Celui qui n'est pas là attend hors de la carte ; l'autre apparaît en fondu.
   */
  private moor(dt: number, player: Actor): void {
    if (this.ferries.length < 2) return;
    const far = (k: number) => Math.hypot(player.x - this.ferries[k].stand.x, player.y - this.ferries[k].stand.y);
    if (far(this.berth) > 14 && far(1 - this.berth) < far(this.berth)) this.berth = 1 - this.berth;
    this.ferries.forEach((f, k) => {
      const a = f.actor;
      if (k !== this.berth) {
        a.x = a.prevX = -50;
        a.veil = 0;
        return;
      }
      if (a.x < 0) [a.x, a.prevX, a.y, a.prevY] = [f.boat.x, f.boat.x, f.boat.y, f.boat.y];
      a.veil = Math.min(1, a.veil + dt * 1.6);
    });
  }

  /** Un pas de la traversée à dos de Lokhlass : le saut à bord, la course sur l'eau, le saut à terre. */
  private ride(cross: { t: number; to: number; path: Spot[]; len: number; from: Spot }, player: Actor): void {
    const from = this.ferries[1 - cross.to];
    const to = this.ferries[cross.to];
    const boat = from.actor;
    const swim = Math.min(RIDE_MAX, Math.max(0.6, cross.len / RIDE_SPEED));
    // Où en est Lokhlass sur son trajet (0 au départ, `len` à l'arrivée), et vers où il nage.
    const at = (d: number) => {
      const path = cross.path;
      for (let i = 1; i < path.length; i++) {
        const seg = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
        if (d <= seg || i === path.length - 1) {
          const k = seg ? Math.min(1, d / seg) : 1;
          return { x: path[i - 1].x + (path[i].x - path[i - 1].x) * k, y: path[i - 1].y + (path[i].y - path[i - 1].y) * k, dx: path[i].x - path[i - 1].x, dy: path[i].y - path[i - 1].y };
        }
        d -= seg;
      }
      return { x: path[0].x, y: path[0].y, dx: 0, dy: 1 };
    };
    // Un petit saut en arc : d'un point à l'autre, `k` de 0 à 1.
    const hop = (a: Spot, b: Spot, k: number, perchFrom: number, perchTo: number) => {
      player.x = player.prevX = a.x + (b.x - a.x) * k;
      player.y = player.prevY = a.y + (b.y - a.y) * k;
      player.perch = perchFrom + (perchTo - perchFrom) * k + Math.sin(k * Math.PI) * 10;
      player.dir = dirFromVector(b.x - a.x, b.y - a.y);
    };
    player.moving = false;
    player.swimming = false;
    player.swimBlend = 0;
    const t = cross.t;
    if (t < RIDE_HOP) {
      // À bord : on saute de la rive sur son dos.
      hop(cross.from, { x: boat.x, y: boat.y + 0.05 }, t / RIDE_HOP, 0, RIDE_PERCH);
      return;
    }
    if (t < RIDE_HOP + swim) {
      const k = (t - RIDE_HOP) / swim;
      // Il prend son élan, file, et ralentit en approchant de la rive.
      const p = at(cross.len * (k * k * (3 - 2 * k)));
      boat.x = boat.prevX = p.x;
      boat.y = boat.prevY = p.y;
      boat.dir = dirFromVector(p.dx, p.dy);
      boat.moving = true;
      boat.animT += 1 / 60;
      // Sur son dos (13 décembre 2026, retour du joueur : « le Pokémon est devant le Lokhlass, sur la
      // tête […] quand il vient vers l'avant, il devrait apparaître derrière ») : quand Lokhlass nage
      // vers nous (vers le sud), sa tête passe devant son passager, dessiné juste avant lui ; sinon,
      // le passager passe devant. Et il ne reste pas figé (« toujours en mode idle ») : il tangue au
      // rythme de la nage, les pattes en mouvement.
      const toward = boat.dir === 7 || boat.dir === 0 || boat.dir === 1;
      player.x = player.prevX = p.x;
      player.y = player.prevY = p.y + (toward ? -0.05 : 0.05);
      player.dir = boat.dir;
      player.perch = RIDE_PERCH + Math.abs(Math.sin(t * RIDE_SWAY)) * 2.5;
      player.moving = true;
      // Le sillage : des éclaboussures sous lui (le rendu les montre aux nageurs).
      boat.splashAge = 0;
      boat.splashX = p.x;
      boat.splashY = p.y;
      return;
    }
    boat.moving = false;
    if (t < RIDE_HOP * 2 + swim) {
      // À terre : on saute de son dos sur la rive d'arrivée.
      hop({ x: boat.x, y: boat.y + 0.05 }, to.stand, (t - RIDE_HOP - swim) / RIDE_HOP, RIDE_PERCH, 0);
      return;
    }
    // Arrivé : notre Lokhlass prend la place de celui d'en face (le même, à la même place), et celui-ci
    // retourne à sa rive, qu'on ne voit plus.
    player.x = player.prevX = to.stand.x;
    player.y = player.prevY = to.stand.y;
    player.perch = 0;
    player.dir = to.dir;
    to.actor.x = to.actor.prevX = to.boat.x;
    to.actor.y = to.actor.prevY = to.boat.y;
    boat.x = boat.prevX = from.boat.x;
    boat.y = boat.prevY = from.boat.y;
    boat.dir = from === this.ferries[0] ? 4 : 0;
    this.berth = cross.to;
    to.actor.veil = 1;
    this.crossing = null;
  }

  private renderPrompt(): void {
    const n = this.near;
    const hint = this.quiet ? '' : this.cart ? this.cart : this.nested ? '[E] Se lever' : this.atNest ? (this.atNest.top ? '[E] Se coucher sur le coussin' : '[E] Se nicher dans le nid') : this.atGate ? '[E] Partir en run' : this.atTemple ? '[E] Entrer dans la tour' : this.atBoard ? '[E] Plan du monde' : this.atUrn >= 0 ? this.urns[this.atUrn].hint : this.atFerry >= 0 ? `[E] Lokhlass — ${this.atFerry ? 'Retour au Repaire' : 'Traverser vers le vallon'}` : !n ? '' : 'station' in n ? `[E] ${n.actor.info?.name ?? '…'} — ${postTitle(n)}` : `[E] Parler à ${n.actor.info?.name ?? '…'}`;
    if (this.prompt.dataset.key === hint && this.prompt.hidden === !hint) return;
    this.prompt.dataset.key = hint;
    this.prompt.hidden = !hint;
    if (hint) this.prompt.replaceChildren(Object.assign(document.createElement('div'), { className: 'shop-hint', textContent: hint }));
  }

  /** Le feu, les tables des étals et les mannequins, triés avec les Pokémon par leur ligne de sol. */
  extras(time: number): { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void }[] {
    if (!this.active) return [];
    type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
    const out: Extra[] = [
      // Le halo de l'arche, toujours là (retour de test : « toujours présent sous l'arche, comme les portes
      // d'une salle ») : la même lueur et les mêmes particules qu'une porte ouverte, au ras du sol.
      { y: -Infinity, draw: (b, camX, camY, k) => this.drawGateGlow(b, camX, camY, k, time) },
      { y: this.fire.y * TILE + 4, draw: (b, camX, camY, k) => this.drawFlame(b, camX, camY, k, time) },
      // Le temple se trie sur le haut de son escalier : qui le gravit passe devant lui.
      { y: this.temple.top * TILE, draw: (b, camX, camY, k) => this.drawSprite(b, camX, camY, k, CAMP_PROPS.ruins, this.temple.x, this.temple.y) },
    ];
    const board = this.board;
    const art = this.boardArt;
    if (board && art) out.push({ y: board.y * TILE, draw: (b, camX, camY, k) => drawPlanBoard(b, art, Math.round((board.x * TILE - camX) * k), Math.round((board.y * TILE - camY) * k), k) });
    // Le ponton, au ras du sol : on marche sur son plancher.
    const jetty = this.jetty;
    if (jetty) out.push({ y: -Infinity, draw: (b, camX, camY, k) => this.drawSprite(b, camX, camY, k, CAMP_PROPS.jetty, jetty.x, jetty.y) });
    // L'escalier de la tombe (21 décembre 2026, quatrième retour du joueur : « le trou pour y aller, qui est un peu chelou,
    // faut peut-être trouver un meilleur truc ») : les marches de pierre violette qui descendent, de la tour d'Essentials
    // (Graveyard tower interior, colonnes 2,75 à 7,25 des rangées 15 à 17), réduites de moitié comme tout le reste. `hole` :
    // le milieu de leur bas.
    const hole = this.hole;
    const stairs = this.stairSheet;
    if (hole && stairs) out.push({ y: -Infinity, draw: (b, camX, camY, k) => b.drawImage(stairs, 88, 482, 144, 94, Math.round((hole.x * TILE - 36 - camX) * k), Math.round((hole.y * TILE - 47 - camY) * k), 72 * k, 47 * k) });
    const lure = this.lure;
    if (lure) out.push({ y: lure.y * TILE + 1, draw: (b, camX, camY, k) => this.drawLure(b, camX, camY, k, lure, time) });
    // Le parfum d'une urne pleine, qui monte de son col ; et son visiteur arrivé, une colonne de lumière.
    for (const u of this.urns) {
      if (u.state === 'empty') continue;
      if (u.state === 'ready') out.push({ y: u.y * TILE - 2, draw: (b, camX, camY, k) => this.drawUrnPillar(b, camX, camY, k, u, time) });
      out.push({ y: u.y * TILE + 1, draw: (b, camX, camY, k) => this.drawUrnScent(b, camX, camY, k, u, time) });
    }
    for (const bed of this.beds) out.push({ y: bed.y * TILE, draw: (b, camX, camY, k) => this.drawBed(b, camX, camY, k, bed, time) });
    // Les tables juste devant l'auvent (son pied), sinon il les recouvre.
    for (const st of this.stalls) out.push({ y: st.y * TILE + 1, draw: (b, camX, camY, k) => this.drawStall(b, camX, camY, k, st, time) });
    // Les arbres à baies du potager : mûrs, balancés lentement (la rangée du bas de leur planche, à demi-échelle, comme en run).
    for (const t of this.orchard) {
      const sheet = this.berrySheets.get(t.berry);
      if (!sheet) continue;
      out.push({
        y: (t.y + 1) * TILE,
        draw: (b, camX, camY, k) => {
          const [w, h] = [16 * k, 32 * k];
          const [cx, foot] = [(t.x + 0.5) * TILE, (t.y + 1) * TILE];
          b.fillStyle = 'rgba(16,24,12,0.28)';
          b.beginPath();
          b.ellipse(Math.round((cx - camX) * k), Math.round((foot - 1 - camY) * k), 6 * k, 2.5 * k, 0, 0, Math.PI * 2);
          b.fill();
          b.drawImage(sheet, (Math.floor(time * 1.6 + t.phase * 4) % 4) * 32, 3 * 64, 32, 64, Math.round((cx - camX) * k - w / 2), Math.round((foot - camY) * k - h + k), Math.round(w), Math.round(h));
        },
      });
    }
    for (const d of this.idleDummies) out.push({ y: d.y * TILE, draw: (b, camX, camY, k) => drawDummy(b, Math.round((d.x * TILE - camX) * k), Math.round((d.y * TILE - camY) * k), k, 0) });
    for (const f of this.talkers) {
      const m = f.dummy;
      if (m && m.rock) out.push({ y: m.y * TILE + 2, draw: (b, camX, camY, k) => drawChips(b, (m.x * TILE - camX) * k, (m.y * TILE - camY) * k, k, m.hitT) });
      else if (m) out.push({ y: m.y * TILE, draw: (b, camX, camY, k) => drawDummy(b, Math.round((m.x * TILE - camX) * k), Math.round((m.y * TILE - camY) * k), k, m.hitT) });
    }
    return out;
  }

  /** Un décor du tileset dessiné à la main (hors des objets de la carte), pied en (x, y). */
  private drawSprite(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, sp: SpriteDef, x: number, y: number): void {
    const [sx, sy, sw, sh] = sp.rect;
    const px = Math.round((x * TILE - camX) * k);
    const py = Math.round((y * TILE - camY) * k);
    b.drawImage(this.atlas, sx, sy, sw, sh, px - Math.round((sw / 2) * k), py - sp.foot * k, sw * k, sh * k);
  }

  /** La flamme d'Essentials (Animations/fire5), en boucle au milieu de son cercle de pierres. */
  /** La lueur de l'arche : comme celle d'une porte ouverte (room.ts, drawOverlay), plus vive au départ. */
  private drawGateGlow(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    const g = this.gate;
    if (!g.x && !g.y) return;
    const u = this.departGlow;
    const cx = Math.round((g.x * TILE - camX) * k);
    const cy = Math.round((g.y * TILE - camY) * k);
    const half = 1.6;
    const rx = (half + 0.5 + 2 * u) * TILE * k;
    const ry = 1.2 * TILE * k * 0.6 * (1 + 1.6 * u);
    b.globalCompositeOperation = 'lighter';
    const grad = b.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(255, 210, 63, ${Math.min(1, 0.6 + 0.15 * Math.sin(time * 3) + 0.4 * u)})`);
    grad.addColorStop(1, 'rgba(255, 210, 63, 0)');
    b.fillStyle = grad;
    b.beginPath();
    b.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    b.fill();
    for (let i = 0; i < 22; i++) {
      const ph = (time * (0.3 + 0.5 * u) + i * 0.137) % 1;
      const ox = (((i * 0.618) % 1) - 0.5) * 2 * half;
      const oy = (((i * 0.382) % 1) - 0.5) * 2 * 0.8;
      b.fillStyle = `rgba(255, 210, 63, ${1 - ph})`;
      b.fillRect(Math.round(cx + ox * TILE * k), Math.round(cy + oy * TILE * k) - Math.round(ph * 24 * k), 2 * k, 2 * k);
    }
    b.globalCompositeOperation = 'source-over';
  }

  private drawFlame(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, time: number): void {
    const img = this.flame;
    if (!img) return;
    const frame = CAMPFIRE.frames[Math.floor(time * 8) % CAMPFIRE.frames.length];
    const size = CAMPFIRE.cell * FLAME_SCALE * k;
    const px = Math.round((this.fire.x * TILE - camX) * k);
    const py = Math.round((this.fire.y * TILE + 3 - camY) * k);
    b.drawImage(img, frame * CAMPFIRE.cell, 0, CAMPFIRE.cell, CAMPFIRE.cell, px - size / 2, py - CAMPFIRE.base * FLAME_SCALE * k, size, size);
  }

  /** Une parcelle mûre : la plante à récolter flotte au-dessus de ses fleurs et tressaute doucement. */
  private drawBed(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, bed: Bed, time: number): void {
    const img = this.icons.get(bed.icon);
    if (!img) return;
    const size = 12 * k;
    const px = Math.round((bed.x * TILE - camX) * k);
    const py = Math.round((bed.y * TILE - camY) * k);
    b.drawImage(img, 0, 0, 48, 48, px - size / 2, py - (22 + Math.sin(time * 3 + bed.x) * 2) * k - size / 2, size, size);
  }

  /**
   * Le nectar posé devant l'atelier : son flacon au sol, et son parfum qui
   * monte en volutes à sa teinte.
   */
  private drawLure(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, n: { x: number; y: number; icon: string; color: string }, time: number): void {
    if (!n.color) return;
    const px = Math.round((n.x * TILE - camX) * k);
    const top = Math.round((n.y * TILE - camY) * k);
    const img = this.icons.get(n.icon);
    const size = 16 * k;
    // Une petite ombre, puis le flacon posé au sol.
    b.fillStyle = 'rgba(30,30,40,0.35)';
    b.fillRect(px - 5 * k, top - 1 * k, 10 * k, 2 * k);
    if (img) b.drawImage(img, 0, 0, 48, 48, px - size / 2, top - size + 2 * k, size, size);
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.5 + i / 3) % 1;
      b.globalAlpha = 0.75 * (1 - t);
      b.fillStyle = n.color;
      const rad = (1 + t * 1.5) * k;
      b.beginPath();
      b.arc(px + Math.sin((t + i) * 6) * 5 * k, top - (14 + t * 20) * k, rad, 0, Math.PI * 2);
      b.fill();
    }
    b.globalAlpha = 1;
  }

  /** Le nectar d'une urne pleine : sa surface qui respire, et des éclats à sa couleur qui montent du col. */
  private drawUrnScent(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, u: { x: number; y: number; type: PokeType; state: string }, time: number): void {
    const px = Math.round((u.x * TILE - camX) * k);
    const top = Math.round((u.y * TILE - camY) * k) - 24 * k;
    const rgb = URN_GLOW[u.type];
    b.globalCompositeOperation = 'lighter';
    const halo = b.createRadialGradient(px, top, 0, px, top, 12 * k);
    halo.addColorStop(0, `rgba(${rgb},${0.5 + 0.18 * Math.sin(time * 2.3 + u.x)})`);
    halo.addColorStop(1, `rgba(${rgb},0)`);
    b.fillStyle = halo;
    b.fillRect(px - 12 * k, top - 12 * k, 24 * k, 24 * k);
    const n = u.state === 'ready' ? 14 : 7;
    for (let i = 0; i < n; i++) {
      const t = (time * 0.36 + i / n + ((i * 0.618) % 1) * 0.2) % 1;
      const x = px + Math.round((Math.sin(i * 2.4) * 4 + Math.sin(time * 1.8 + i * 1.7) * 3 * t) * k);
      b.fillStyle = `rgba(${rgb},${0.95 * Math.min(1, t * 6) * (1 - t)})`;
      const s = (i % 3 ? 1 : 2) * k;
      b.fillRect(x, top - Math.round(t * 34) * k, s, s);
    }
    b.globalCompositeOperation = 'source-over';
  }

  /**
   * Le visiteur d'une urne est là : une colonne de lumière la signale de loin ; quand on s'en approche, elle
   * jaillit, et un anneau s'élargit au sol.
   */
  private drawUrnPillar(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, u: { x: number; y: number; type: PokeType; burst: number }, time: number): void {
    const px = Math.round((u.x * TILE - camX) * k);
    const foot = Math.round((u.y * TILE - camY) * k);
    const rgb = URN_GLOW[u.type];
    const blast = u.burst >= 0 && u.burst < 1.4 ? 1 - u.burst / 1.4 : 0;
    const high = (84 + 60 * blast) * k;
    const half = (7 + 7 * blast + Math.sin(time * 2.6)) * k;
    b.globalCompositeOperation = 'lighter';
    const beam = b.createLinearGradient(0, foot - high, 0, foot);
    beam.addColorStop(0, `rgba(${rgb},0)`);
    beam.addColorStop(1, `rgba(${rgb},${0.6 + 0.4 * blast})`);
    b.fillStyle = beam;
    // (Trois bandes emboîtées : plus claire au cœur, sans flou.)
    for (const w of [1, 0.66, 0.33]) b.fillRect(Math.round(px - half * w), foot - high, Math.round(half * w * 2), high);
    for (const age of blast ? [u.burst, u.burst - 0.22] : [(time * 0.45) % 1.4]) {
      if (age < 0 || age > 1.4) continue;
      const r = (8 + age * (blast ? 52 : 18)) * k;
      b.strokeStyle = `rgba(${rgb},${(1 - age / 1.4) * (blast ? 1 : 0.7)})`;
      b.lineWidth = 2 * k;
      b.beginPath();
      b.ellipse(px, foot - 2 * k, r, r * 0.42, 0, 0, Math.PI * 2);
      b.stroke();
    }
    b.globalCompositeOperation = 'source-over';
  }

  /**
   * Table d'un étal, sous son auvent : un plateau de bois sur deux pieds, et
   * les CT couchées dessus, qui accrochent la lumière de temps en temps.
   */
  private drawStall(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, st: { x: number; y: number; icons: string[] }, time: number): void {
    const px = Math.round((st.x * TILE - camX) * k);
    const py = Math.round((st.y * TILE - camY) * k);
    const r = (x: number, y: number, w: number, h: number, c: string) => {
      b.fillStyle = c;
      b.fillRect(px + x * k, py + y * k, w * k, h * k);
    };
    r(-25, -13, 50, 3, '#a8763e');
    r(-25, -10, 50, 6, '#6b4424');
    r(-25, -4, 50, 1, '#3b2414');
    r(-23, -4, 3, 4, '#3b2414');
    r(20, -4, 3, 4, '#3b2414');
    st.icons.forEach((icon, i) => {
      const img = this.icons.get(icon);
      if (!img) return;
      const size = 13 * k;
      const cx = px + (i - 1) * 15 * k;
      b.drawImage(img, 0, 0, 48, 48, cx - size / 2, py - 20 * k, size, size);
      // Un reflet passe sur une CT à la fois.
      const glint = (time * 0.7 + i * 0.33) % 1;
      if (glint < 0.12) {
        b.fillStyle = `rgba(255,255,240,${0.6 * (1 - glint / 0.12)})`;
        b.fillRect(cx - 4 * k + glint * 60 * k, py - 17 * k, k, 7 * k);
      }
    });
  }

  /** Les entrées où l'on va à pied, toujours ouvertes : leur flèche (main.ts, hintExtras), en cases, au-dessus de la porte. */
  entrances(): { x: number; y: number }[] {
    if (!this.active) return [];
    const out: { x: number; y: number }[] = [];
    if (this.dig) out.push({ x: this.dig.x, y: this.dig.y - 2.2 });
    for (const h of [...this.huts, ...this.houses, ...this.tents]) out.push({ x: h.x, y: h.y - 1.4 });
    return out;
  }

  /**
   * Les référents du vallon qui n'ont pas de « ! » et qu'on voit venir (21 décembre 2026, quatrième retour : « on sait pas à
   * qui parler ») : main.ts leur met une bulle, entre `near` et `far` cases. La tête, en cases.
   */
  talkHints(x: number, y: number, near: number, far: number): { x: number; y: number }[] {
    if (!this.active) return [];
    const out: { x: number; y: number }[] = [];
    for (const p of this.posts) {
      if ((p.station !== 'trial' && p.station !== 'dig') || !p.news.hidden) continue;
      const d = Math.hypot(p.actor.x - x, p.actor.y - y);
      if (d < near || d > far) continue;
      const head = p.actor.sheet ? (p.actor.sheet.footRow + 1 - p.actor.sheet.topRow) / 16 : 1.4;
      out.push({ x: p.actor.x, y: p.actor.y - head - 0.3 - p.actor.perch / TILE });
    }
    return out;
  }

  /** Les postes du camp (pour meta/news.ts). */
  get stations(): Station[] {
    return this.posts.map((p) => p.station);
  }

  /** Allume le repère « ! » des postes qui ont du neuf, éteint les autres. */
  setNews(news: ReadonlySet<string>, trials: ReadonlySet<string>): void {
    // (Le visiteur d'une urne du vallon n'est là qu'une fois arrivé : il a toujours sa pastille.)
    for (const p of this.posts) p.news.hidden = !(p.station === 'trial' ? trials.has(trialType(p.arg)) : news.has(p.station)) && !(p.station === 'visitor' && p.arg);
  }

  placeLabels(proj: Projector): void {
    if (!this.active) return;
    this.layer.style.visibility = this.empty ? 'hidden' : '';
    const over = (a: Actor, el: HTMLElement) => {
      const head = a.sheet ? (a.sheet.footRow + 1 - a.sheet.topRow) / 16 : 1.4;
      const at = proj.toCss(a.x, a.y - head - 0.4 - a.perch / TILE);
      el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
    };
    for (const f of this.talkers) over(f.actor, f.bubble);
    const n = this.near;
    if (n && 'station' in n) over(n.actor, this.mark);
    if (this.quiet) this.mark.classList.remove('open');
    // Le « ! » du gardien dont on s'approche reste, et se détache (liseré blanc, sautille) ; c'est
    // la flèche qui s'efface. Écart voulu (retour de test) : il disparaissait à l'approche.
    this.mark.classList.toggle('news', Boolean(n && 'station' in n && !n.news.hidden));
    for (const p of this.posts) {
      p.news.classList.toggle('sel', p === n);
      if (p.news.hidden) continue;
      over(p.actor, p.news);
      // Un pixel de la bulle = un pixel du décor (proj.perTile : une case de 16 px).
      p.news.style.setProperty('--px', `${proj.perTile / TILE}px`);
    }
  }

  /**
   * Les repères du plan du Repaire (9 décembre 2026, A-FAIRE : « un plan du camp entier ») : les
   * gardiens à leur poste (le nom de leur écran), le feu, le passeur, les habitats bâtis du vallon.
   * En cases ; ui/journal.ts les écrit par-dessus le plan peint (Renderer.plan).
   */
  planMarks(): PlanMark[] {
    const out: PlanMark[] = [];
    for (const p of this.posts) {
      if (p.station === 'recruit' || p.station === 'visitor') continue;
      out.push({ x: p.actor.x, y: p.actor.y, label: postTitle(p), kind: 'post' });
    }
    if (this.fire.x) out.push({ x: this.fire.x, y: this.fire.y, label: 'Feu de camp', kind: 'place' });
    if (this.ferries.length) for (const f of this.ferries) out.push({ x: f.stand.x, y: f.stand.y, label: 'Lokhlass', kind: 'place' });
    for (const v of this.valleySpots) out.push({ x: v.x, y: v.y, label: v.name, kind: 'habitat', type: v.type });
    return out;
  }
}

/** Le plan du monde en petit : peint en grand (ui/worldplan.ts), puis réduit à 1,5 px par case. */
function miniPlan(atlas: CanvasImageSource, seen: (r: Region) => boolean): HTMLCanvasElement {
  const big = document.createElement('canvas');
  big.width = PLAN_W * TILE;
  big.height = PLAN_H * TILE;
  const g = big.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  paintPlan(g, atlas, seen);
  const mini = document.createElement('canvas');
  mini.width = Math.round(PLAN_W * 1.5);
  mini.height = Math.round(PLAN_H * 1.5);
  const m = mini.getContext('2d')!;
  // Réduit en moyennant les couleurs : en grand, on le redessine sans lissage, des pixels francs.
  m.imageSmoothingEnabled = true;
  m.imageSmoothingQuality = 'high';
  m.drawImage(big, 0, 0, mini.width, mini.height);
  return mini;
}

/** Le panneau du plan : un cadre de bois sombre, le plan dedans, deux poteaux ; pied en (px, py). */
function drawPlanBoard(b: CanvasRenderingContext2D, art: HTMLCanvasElement, px: number, py: number, k: number): void {
  const frame = 3;
  const post = 9;
  const w = art.width + frame * 2;
  const h = art.height + frame * 2;
  const x0 = px - Math.round((w / 2) * k);
  const y0 = py - Math.round((h + post) * k);
  b.fillStyle = 'rgba(16,24,12,0.28)';
  b.fillRect(x0 + 2 * k, py - 2 * k, (w - 4) * k, 3 * k);
  // Les poteaux.
  b.fillStyle = '#4a2e18';
  for (const ox of [6, w - 9]) b.fillRect(x0 + ox * k, y0 + (h - 2) * k, 3 * k, (post + 2) * k);
  // Le cadre : une planche sombre, un liseré clair en haut.
  b.fillStyle = '#3b2414';
  b.fillRect(x0, y0, w * k, h * k);
  b.fillStyle = '#8a5a32';
  b.fillRect(x0 + k, y0 + k, (w - 2) * k, k);
  const smooth = b.imageSmoothingEnabled;
  b.imageSmoothingEnabled = false;
  b.drawImage(art, x0 + frame * k, y0 + frame * k, art.width * k, art.height * k);
  b.imageSmoothingEnabled = smooth;
}

/**
 * Chemin le plus court sur la grille (cases libres, 4 voisins), de la case de
 * `from` à celle de `to` : les centres des cases à suivre, `to` en dernier.
 * Rien de trouvé (dans 40 cases de rayon) : tout droit vers `to`. `within` : sans sortir de cette zone du
 * vallon (un habitant coupait par la route, et s'y arrêtait) ; on n'y va pas, s'il n'y a pas de chemin.
 */
function gridPath(world: WorldMap, from: Spot, to: Spot, within?: PokeType): Spot[] {
  const W = world.w;
  const cell = (p: Spot) => Math.floor(p.y - 0.25) * W + Math.floor(p.x);
  const start = cell(from);
  const end = cell(to);
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  for (let q = 0; q < queue.length && !prev.has(end); q++) {
    const c = queue[q];
    const cx = c % W;
    const cy = Math.floor(c / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      const n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= world.h || prev.has(n)) continue;
      if (world.blocked[n] && n !== end) continue;
      if (Math.abs(nx - Math.floor(from.x)) > 40 || Math.abs(ny - Math.floor(from.y)) > 40) continue;
      // (Déjà dehors, il a le droit de rentrer par où il peut.)
      if (within && valleyZone(nx, ny) !== within && valleyZone(cx, cy) === within) continue;
      prev.set(n, c);
      queue.push(n);
    }
  }
  if (!prev.has(end)) return within ? [] : [to];
  const out: Spot[] = [{ ...to }];
  for (let c = prev.get(end)!; c !== start && c >= 0; c = prev.get(c)!) out.unshift({ x: (c % W) + 0.5, y: Math.floor(c / W) + 0.9 });
  return out;
}

/** Les éclats d'un rocher qu'on vient de frapper (`hitT` de 0,35 à 0) : ils jaillissent et retombent. */
function drawChips(b: CanvasRenderingContext2D, x: number, y: number, k: number, hitT: number): void {
  if (hitT <= 0) return;
  const u = 1 - hitT / 0.35;
  b.fillStyle = `rgba(190,184,172,${1 - u})`;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.15 + i * 0.175);
    const r = (3 + i) * k * (0.4 + u);
    b.fillRect(Math.round(x + Math.cos(a) * r * 1.4), Math.round(y - 6 * k + Math.sin(a) * r * 1.2 + u * u * 6 * k), Math.max(1, k), Math.max(1, k));
  }
}
