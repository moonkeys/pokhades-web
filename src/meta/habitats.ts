import TYPES from '../data/types.json' with { type: 'json' };
import type { Cost } from './catalog';

// ── Les habitats du vallon (8 décembre 2026) ─────────────────────────────────────────────────────
// Retour du joueur : « des zones qui sont archétypes de chaque type de Pokémon […] on les achète au
// charpentier, et quand on les débloque, ça donne des bonus de départ aux Pokémon du type associé.
// Et un Pokémon de double type, si on a les deux zones correspondantes, ça fait un double bonus. »
//
// Charpenti bâtit un habitat par type, au sud du lac (run/camp.ts) : la mare de l'Eau, la coulée de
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
 * celle de VALLEY_ORDER.
 */
export const HABITATS: readonly Habitat[] = [
  { type: 'flying', art: 18, name: 'Perchoir', desc: 'Un piton enneigé, sa statue ailée, des sapins et des nids.', line: 'D’en haut du piton, je vois tout le vallon.' },
  { type: 'water', art: 60, name: 'Mare', desc: 'Une grande mare, sa plage, ses roseaux et ses nénuphars.', line: 'Une mare rien qu’à nous. Le lac, c’est trop grand pour moi.' },
  { type: 'bug', art: 123, name: 'Sous-bois', desc: 'Des hautes herbes, des arbres serrés, une hutte de mousse.', line: 'Sous la souche, il fait frais et humide. Le paradis.' },
  { type: 'grass', art: 182, name: 'Jardin', desc: 'Des tournesols, des massifs, des bacs et des fleurs partout.', line: 'Je pousse mieux au soleil, entre les tournesols.' },
  { type: 'steel', art: 208, name: 'Forge', desc: 'Des dalles, des piliers, des braseros et des étincelles.', line: 'Le métal, ça s’entretient. Un coup de chiffon chaque matin.' },
  { type: 'fighting', art: 68, name: 'Tatami', desc: 'La salle du dojo, son grand tatami, trois mannequins.', line: 'Une série de plus. Le champion, lui, ne se repose pas.' },
  { type: 'ice', art: 131, name: 'Banquise', desc: 'De la neige, de la glace, des cristaux et des tipis.', line: 'Enfin un coin où il ne fait jamais trop chaud.' },
  { type: 'normal', art: 128, name: 'Pâturage', desc: 'Des hautes herbes à perte de vue, une grange, des paillasses.', line: 'Un peu de paille, un tonneau d’eau fraîche : il ne m’en faut pas plus.' },
  { type: 'poison', art: 89, name: 'Marais', desc: 'De la boue, des mares croupies, des champignons géants.', line: 'Ça sent mauvais ? Pour moi, ça sent bon.' },
  { type: 'ground', art: 328, name: 'Dune', desc: 'Du sable, des cactus, des palmiers et des rochers.', line: 'Du sable chaud. C’est tout ce que je demandais.' },
  { type: 'electric', art: 125, name: 'Centrale', desc: 'Des champs de lampadaires, une borne et des étincelles.', line: 'Les lampadaires du vallon, c’est moi qui les allume.' },
  { type: 'fire', art: 126, name: 'Coulée de lave', desc: 'Des coulées de lave, des braseros, des cailloux noircis.', line: 'La lave me tient chaud. Toi, ne t’approche pas trop.' },
  { type: 'psychic', art: 196, name: 'Sanctuaire', desc: 'Un dallage ancien, son cristal violet, des urnes.', line: 'Le cercle m’aide à méditer. Je vois déjà ta prochaine run.' },
  { type: 'fairy', art: 35, name: 'Fontaine', desc: 'Une fontaine au milieu d’un tapis de fleurs roses.', line: 'L’eau de la fontaine chante. Tu l’entends ?' },
  { type: 'ghost', art: 94, name: 'Cimetière', desc: 'Des stèles, des gargouilles, des arbres creux, des feux follets.', line: 'Les gargouilles ne bougent pas… le jour.' },
  { type: 'rock', art: 74, name: 'Éboulis', desc: 'Des stalagmites, des rochers et du gravier.', line: 'Une stalagmite pousse d’un doigt par siècle. Moi, je suis patient.' },
  { type: 'dark', art: 197, name: 'Falaise', desc: 'Une haute falaise de roche, des arbres sombres à son sommet.', line: 'À l’ombre de la falaise, personne ne me voit venir.' },
  { type: 'dragon', art: 149, name: 'Nid du dragon', desc: 'Un plateau rocheux, son cristal qui luit, un nid de paille.', line: 'Ce cristal… il me rappelle le nid où je suis né.' },
];

/** Niveaux de départ que donne chaque habitat aux Pokémon de son type. */
export const HABITAT_LEVELS = 2;

/** Ce que coûte le prochain habitat, quand `built` le sont déjà : un peu plus à chaque fois. */
export const habitatCost = (built: number): Cost => ({ wood: 8 + 2 * built, stone: 6 + 2 * built, food: 4 + 2 * built });

const TYPE_TABLE: Record<string, readonly string[]> = TYPES;

/** Les types d'une espèce (ou d'une forme), d'après sa fiche ; vide si le projet ne l'a pas. */
export const typesOf = (species: number): readonly string[] => TYPE_TABLE[species] ?? [];

/** Les habitats bâtis qui profitent à cette espèce (un, deux, ou aucun). */
export const habitatsFor = (habitats: readonly string[], species: number): PokeType[] =>
  typesOf(species).filter((t): t is PokeType => habitats.includes(t));

/** Niveaux de départ gagnés aux habitats par cette espèce. */
export const habitatLevels = (habitats: readonly string[], species: number): number => habitatsFor(habitats, species).length * HABITAT_LEVELS;

/** Un habitat connu (une sauvegarde abîmée peut en citer d'autres). */
export const isHabitat = (t: unknown): t is PokeType => HABITATS.some((h) => h.type === t);

/**
 * L'ordre des habitats au vallon (run/camp.ts, VALLEY_SEEDS, qui en place les germes ; le plan de
 * Charpenti, une grille de six sur trois) : d'ouest en est, en trois bandes, celle du nord au bord du lac. Retour du joueur (8 décembre 2026) : « la glace tout à
 * gauche, la lave tout à droite ». Puis (12 décembre 2026) : « une suite un peu plus logique entre
 * les enchaînements » : chaque zone touche celles qui lui ressemblent. Du froid à l'ouest au feu à
 * l'est, des eaux au nord (près du lac) à la roche au sud :
 * - au bord du lac : la Banquise, la Mare, le Marais, le Sous-bois, le Jardin, le Pâturage (la glace
 *   fond en mare, la mare croupit en marais, le marais gagne la forêt, la forêt s'ouvre en jardin
 *   puis en prairie) ;
 * - au milieu : le Perchoir enneigé sous la Banquise, la Fontaine sous la Mare, le Sanctuaire, le
 *   Tatami (on y médite, on s'y entraîne), la Forge et la Centrale (le métal, puis le courant) ;
 * - au sud, la roche : le Cimetière, la Falaise, l'Éboulis à son pied, le Nid du dragon sur son
 *   plateau, la Dune, et la Coulée de lave tout à l'est.
 */
export const VALLEY_ORDER: readonly PokeType[] = [
  'ice', 'water', 'poison', 'bug', 'grass', 'normal',
  'flying', 'fairy', 'psychic', 'fighting', 'steel', 'electric',
  'ghost', 'dark', 'rock', 'dragon', 'ground', 'fire',
];
