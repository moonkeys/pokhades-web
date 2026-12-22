import TYPES from '../data/types.json' with { type: 'json' };
import type { Cost } from './catalog';

// ── Les habitats du vallon (8 décembre 2026) ─────────────────────────────────────────────────────
// Retour du joueur : « des zones qui sont archétypes de chaque type de Pokémon […] on les achète au
// charpentier, et quand on les débloque, ça donne des bonus de départ aux Pokémon du type associé.
// Et un Pokémon de double type, si on a les deux zones correspondantes, ça fait un double bonus. »
//
// Charpenti bâtit un habitat par type, au sud du lac (run/valley.ts) : la mare de l'Eau, la coulée de
// lave du Feu, le tatami du Combat… Chacun donne HABITAT_LEVELS niveaux de départ aux Pokémon de son
// type (meta/save.ts, startLevel) ; un Pokémon à deux types en gagne autant de plus si l'habitat de
// l'autre type est bâti aussi. Les libérés du type s'y installent, et eux seuls (12 décembre 2026,
// retour du joueur : « que des Pokémon débloqués qui aillent dans ces zones » ; il y avait d'abord des
// sauvages de passage pour qu'aucune ne reste vide). Pour en attirer d'autres, on pose dans l'urne
// de l'habitat le nectar de Queulorior qui attire son type (meta/crafting.ts, Save.habitatLures).
//
// Écarts voulus : le bonus est en niveaux de départ (ce que donnent déjà le Super Bonbon et
// l'entraînement de Démolosse), pas en statistiques : on le voit partout où le niveau s'affiche.
// Les habitats se paient en bois, en pierre et en vivres (la règle des vraies constructions,
// meta/catalog.ts), un peu plus cher à chaque nouvel habitat : une fois tout bâti au camp, les
// ressources des coffres et des missions ont enfin de quoi servir.

/** Les dix-huit types, en anglais comme dans les fiches PokéAPI (data/types.json). */
export type PokeType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export interface Habitat {
  type: PokeType;
  /** L'illustration de sa carte chez le bâtisseur : un Pokémon emblématique du type et du lieu. */
  art: number;
  /** Son nom au camp, chez le bâtisseur. */
  name: string;
  /** Ce qu'on y voit, en quelques mots. */
  desc: string;
  /** Ce qu'en dit un Pokémon qui y vit (run/camp.ts). */
  line: string;
}

/**
 * Les habitats, dans l'ordre du bâtisseur (prix croissants, campscreen.ts). Leur place au vallon est
 * celle du plan du joueur (run/valley.ts, ZONES).
 */
export const HABITATS: readonly Habitat[] = [
  { type: 'flying', art: 18, name: 'Perchoir', desc: 'Les crêtes de la montagne, dans les nuages, sa statue ailée et ses nids.', line: 'D’ici, je vois tout le vallon.' },
  { type: 'water', art: 60, name: 'Lagon', desc: 'Une plage, son lagon, ses roseaux, son ponton et ses nénuphars.', line: 'Un lagon rien qu’à nous. Le lac, c’est trop grand pour moi.' },
  { type: 'bug', art: 123, name: 'Sous-bois', desc: 'Des hautes herbes, des arbres serrés, des huttes de mousse.', line: 'Sous la souche, il fait frais et humide. Le paradis.' },
  { type: 'grass', art: 182, name: 'Jardin', desc: 'Des rangs de fleurs en terre labourée, sous les tournesols.', line: 'Je pousse mieux au soleil, entre les tournesols.' },
  { type: 'steel', art: 208, name: 'Mine de fer', desc: 'Une galerie au pied de la montagne, ses rails, son minerai.', line: 'Le bon fer, c’est tout au fond. Moi, j’en fais mon petit-déjeuner.' },
  { type: 'fighting', art: 68, name: 'Tatami', desc: 'Une cour fermée, la salle du dojo, trois tatamis, des mannequins.', line: 'Une série de plus. Le champion, lui, ne se repose pas.' },
  { type: 'ice', art: 131, name: 'Banquise', desc: 'Au bout d’un chemin de glace, sur l’autre rive : trois lacs gelés, des tipis.', line: 'Enfin un coin où il ne fait jamais trop chaud.' },
  { type: 'normal', art: 128, name: 'Pâturage', desc: 'Un pré clos de bois, sa grange et ses meules de paille.', line: 'Un peu de paille, un tonneau d’eau fraîche : il ne m’en faut pas plus.' },
  { type: 'poison', art: 89, name: 'Marais', desc: 'De la boue, des passerelles, des champignons géants.', line: 'Ça sent mauvais ? Pour moi, ça sent bon.' },
  { type: 'ground', art: 328, name: 'Dune', desc: 'Un désert jusqu’à la plage, ses cactus, ses oasis et son plateau.', line: 'Du sable chaud. C’est tout ce que je demandais.' },
  { type: 'electric', art: 125, name: 'Centrale', desc: 'Une usine à quatre cheminées, ses cuves, son réacteur.', line: 'Les lampadaires du vallon, c’est moi qui les allume.' },
  { type: 'fire', art: 126, name: 'Coulée de lave', desc: 'Un volcan cerné de lave, au bout d’un pont de pierre.', line: 'La lave me tient chaud. Toi, ne t’approche pas trop.' },
  { type: 'psychic', art: 196, name: 'Sanctuaire', desc: 'Des colonnes brisées autour d’un cristal violet.', line: 'Le cercle m’aide à méditer. Je vois déjà ta prochaine run.' },
  { type: 'fairy', art: 35, name: 'Fontaine', desc: 'Un square fleuri, ses haies, ses bassins, ses cerisiers.', line: 'L’eau de la fontaine chante. Tu l’entends ?' },
  { type: 'ghost', art: 94, name: 'Cimetière', desc: 'Des rangs de stèles derrière une grille de fer, des feux follets.', line: 'Les gargouilles ne bougent pas… le jour.' },
  { type: 'rock', art: 74, name: 'Éboulis', desc: 'Un palier de la montagne, semé de blocs et de stalagmites.', line: 'Une stalagmite pousse d’un doigt par siècle. Moi, je suis patient.' },
  { type: 'dark', art: 197, name: 'Falaise', desc: 'Un plateau noir, l’arche de la lune, un autel entre ses brasiers.', line: 'À l’ombre de la falaise, personne ne me voit venir.' },
  { type: 'dragon', art: 149, name: 'Nid du dragon', desc: 'Un balcon de la montagne, ses nids de paille, ses cristaux.', line: 'Ce cristal… il me rappelle le nid où je suis né.' },
];

/** Niveaux de départ que donne chaque habitat aux Pokémon de son type. */
export const HABITAT_LEVELS = 2;

/** Ce que coûte le prochain habitat, quand `built` le sont déjà : un peu plus à chaque fois. */
export const habitatCost = (built: number): Cost => ({ wood: 8 + 2 * built, stone: 6 + 2 * built, food: 4 + 2 * built });

/**
 * Les huttes (22 décembre 2026, demande du joueur : « il faudrait faire en sorte que tu puisses acheter des huttes au Pokémon, et
 * ça ajoute le nombre de places […] tu ajoutes des huttes dans un biome, et ça permet d'avoir plus de place tout simplement ») :
 * le référent d'un habitat en vend deux. Chacune loge HUT_ROOM libérés de plus, dans l'habitat comme au Repaire, et l'on y
 * entre. Le prix monte avec le nombre de huttes du Repaire entier.
 */
export const HUTS_MAX = 2;
export const HUT_ROOM = 3;
export const hutCount = (huts: Partial<Record<PokeType, number>> = {}): number => Object.values(huts).reduce((n, v) => n + (v ?? 0), 0);
export const hutPrice = (owned: number): { baies: number; cost: Cost } => ({ baies: 40 + 5 * owned, cost: { wood: 4 + Math.floor(owned / 3), stone: 2 + Math.floor(owned / 4) } });

const TYPE_TABLE: Record<string, readonly string[]> = TYPES;

/** Les types d'une espèce (ou d'une forme), d'après sa fiche ; vide si le projet ne l'a pas. */
export const typesOf = (species: number): readonly string[] => TYPE_TABLE[species] ?? [];

/**
 * Le type dont l'habitat est le sien (run/camp.ts) : son premier type, sauf les Normal/Vol (Roucool, Étourmi…),
 * que personne ne cherche au pâturage : ils vont au Perchoir, presque vide sans eux.
 */
export const homeType = (species: number): string | undefined => {
  const t = typesOf(species);
  return t[0] === 'normal' && t[1] === 'flying' ? 'flying' : t[0];
};

/** Les habitats bâtis qui profitent à cette espèce (un, deux, ou aucun). */
export const habitatsFor = (habitats: readonly string[], species: number): PokeType[] =>
  typesOf(species).filter((t): t is PokeType => habitats.includes(t));

/** Niveaux de départ gagnés aux habitats par cette espèce. */
export const habitatLevels = (habitats: readonly string[], species: number): number => habitatsFor(habitats, species).length * HABITAT_LEVELS;

/** Un habitat connu (une sauvegarde abîmée peut en citer d'autres). */
export const isHabitat = (t: unknown): t is PokeType => HABITATS.some((h) => h.type === t);

/**
 * Le plan du vallon chez Charpenti (ui/campscreen.ts) : une grille de six colonnes où chaque habitat a
 * sa place de run/valley.ts (ZONES), le plan dessiné par le joueur le 14 décembre 2026. Au nord, le lac ;
 * à l'est, la montagne ; au sud, la Dune d'un bord à l'autre, puis, par-delà l'océan, la Banquise. Au format de `grid-template-areas`.
 */
export const VALLEY_PLAN: readonly string[] = [
  'normal normal grass fairy psychic flying',
  'fighting fighting bug electric rock dragon',
  'dark dark bug electric steel steel',
  'dark dark bug fire fire fire',
  'ghost ghost poison fire fire fire',
  'water ground ground ground ground ground',
  'ice ice ice ice ice ice',
];
