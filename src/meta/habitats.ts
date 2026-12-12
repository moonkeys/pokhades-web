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
// l'autre type est bâti aussi. Les libérés du type s'y installent ; faute d'eux, des sauvages de
// passage (`visitors`) : retour du joueur, « qu'on puisse y retrouver un Pokémon ou deux qui
// traînent, voire trois […] sinon on comprend pas trop ».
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
  /**
   * Les sauvages de passage (run/camp.ts) : faute de libérés du type, ce sont eux qu'on y croise.
   * Que des espèces dont le projet a la planche PMD (public/game/data/pmd).
   */
  visitors: readonly number[];
}

/**
 * Les habitats, dans l'ordre de leurs zones au vallon (run/camp.ts, habitatCell) : trois rangées de
 * six, d'ouest en est, la rangée du nord au bord du lac. Retour du joueur (8 décembre 2026) : « la
 * glace tout à gauche, la lave tout à droite, tu traverses un désert, des champs électriques, un
 * marécage… » : chaque colonne a son climat, du froid (Perchoir enneigé, Banquise, Sanctuaire) au
 * volcan (Tatami, Coulée de lave, Nid du dragon), en passant par les eaux et la prairie, le
 * sous-bois et le marais, le jardin et la dune, la forge et la centrale. La rangée du milieu se
 * traverse d'un bout à l'autre : glace, hautes herbes, boue, sable, étincelles, lave.
 */
export const HABITATS: readonly Habitat[] = [
  { type: 'flying', art: 18, name: 'Perchoir', desc: 'Un piton enneigé, sa statue ailée, des sapins et des nids.', line: 'D’en haut du piton, je vois tout le vallon.', visitors: [16, 21, 163] },
  { type: 'water', art: 60, name: 'Mare', desc: 'Une grande mare, sa plage, ses roseaux et ses nénuphars.', line: 'Une mare rien qu’à nous. Le lac, c’est trop grand pour moi.', visitors: [54, 118, 158, 258, 7] },
  { type: 'bug', art: 123, name: 'Sous-bois', desc: 'Des hautes herbes, des arbres serrés, une hutte de mousse.', line: 'Sous la souche, il fait frais et humide. Le paradis.', visitors: [10, 13, 46, 265] },
  { type: 'grass', art: 182, name: 'Jardin', desc: 'Des tournesols, des massifs, des bacs et des fleurs partout.', line: 'Je pousse mieux au soleil, entre les tournesols.', visitors: [1, 43, 69, 152, 187, 252] },
  { type: 'steel', art: 208, name: 'Forge', desc: 'Des dalles, des piliers, des braseros et des étincelles.', line: 'Le métal, ça s’entretient. Un coup de chiffon chaque matin.', visitors: [304, 374, 208] },
  { type: 'fighting', art: 68, name: 'Tatami', desc: 'La salle du dojo, son grand tatami, trois mannequins.', line: 'Une série de plus. Le champion, lui, ne se repose pas.', visitors: [56, 66, 106, 236, 296] },
  { type: 'ice', art: 131, name: 'Banquise', desc: 'De la neige, de la glace, des cristaux et des tipis.', line: 'Enfin un coin où il ne fait jamais trop chaud.', visitors: [220, 225, 238, 361, 124] },
  { type: 'normal', art: 128, name: 'Pâturage', desc: 'Des hautes herbes à perte de vue, une grange, des paillasses.', line: 'Un peu de paille, un tonneau d’eau fraîche : il ne m’en faut pas plus.', visitors: [19, 52, 133, 241, 263] },
  { type: 'poison', art: 89, name: 'Marais', desc: 'De la boue, des mares croupies, des champignons géants.', line: 'Ça sent mauvais ? Pour moi, ça sent bon.', visitors: [23, 29, 41, 88, 109] },
  { type: 'ground', art: 328, name: 'Dune', desc: 'Du sable, des cactus, des palmiers et des rochers.', line: 'Du sable chaud. C’est tout ce que je demandais.', visitors: [27, 50, 231, 328] },
  { type: 'electric', art: 125, name: 'Centrale', desc: 'Des champs de lampadaires, une borne et des étincelles.', line: 'Les lampadaires du vallon, c’est moi qui les allume.', visitors: [25, 100, 179, 125] },
  { type: 'fire', art: 126, name: 'Coulée de lave', desc: 'Des coulées de lave, des braseros, des cailloux noircis.', line: 'La lave me tient chaud. Toi, ne t’approche pas trop.', visitors: [4, 37, 58, 77, 155, 218] },
  { type: 'psychic', art: 196, name: 'Sanctuaire', desc: 'Un dallage ancien, son cristal violet, des urnes.', line: 'Le cercle m’aide à méditer. Je vois déjà ta prochaine run.', visitors: [63, 79, 280, 196] },
  { type: 'fairy', art: 35, name: 'Fontaine', desc: 'Une fontaine au milieu d’un tapis de fleurs roses.', line: 'L’eau de la fontaine chante. Tu l’entends ?', visitors: [35, 39, 175, 209] },
  { type: 'ghost', art: 94, name: 'Cimetière', desc: 'Des stèles, des gargouilles, des arbres creux, des feux follets.', line: 'Les gargouilles ne bougent pas… le jour.', visitors: [92, 200, 94] },
  { type: 'rock', art: 74, name: 'Éboulis', desc: 'Des stalagmites, des rochers et du gravier.', line: 'Une stalagmite pousse d’un doigt par siècle. Moi, je suis patient.', visitors: [74, 95, 246] },
  { type: 'dark', art: 197, name: 'Falaise', desc: 'Une haute falaise de roche, des arbres sombres à son sommet.', line: 'À l’ombre de la falaise, personne ne me voit venir.', visitors: [197, 215, 261] },
  { type: 'dragon', art: 149, name: 'Nid du dragon', desc: 'Un plateau rocheux, son cristal qui luit, un nid de paille.', line: 'Ce cristal… il me rappelle le nid où je suis né.', visitors: [147, 148, 371] },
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
