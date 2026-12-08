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
// l'autre type est bâti aussi. Les libérés du type s'y installent.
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
  /** Ce qu'en dit un libéré qui y vit (run/camp.ts). */
  line: string;
}

/**
 * Les habitats, dans l'ordre de leurs parcelles au vallon (run/camp.ts, habitatPlot) : la rangée du
 * nord, au bord du lac, d'ouest en est, puis celle du sud. Ceux qui ont un fond (la salle du dojo
 * derrière le Tatami, la paroi de la Grotte) au nord : leur façade donne sur la promenade.
 */
export const HABITATS: readonly Habitat[] = [
  { type: 'normal', art: 128, name: 'Pâturage', desc: 'De la paille, des tonneaux et des rondins.', line: 'Un peu de paille, un tonneau d’eau fraîche : il ne m’en faut pas plus.' },
  { type: 'grass', art: 182, name: 'Jardin', desc: 'Des tournesols, des massifs et des bacs fleuris.', line: 'Je pousse mieux au soleil, entre les tournesols.' },
  { type: 'fighting', art: 68, name: 'Tatami', desc: 'La salle du dojo, son tatami, des mannequins.', line: 'Une série de plus. Le champion, lui, ne se repose pas.' },
  { type: 'water', art: 60, name: 'Mare', desc: 'Une mare, ses roseaux et ses nénuphars.', line: 'Une mare rien qu’à nous. Le lac, c’est trop grand pour moi.' },
  { type: 'ice', art: 131, name: 'Banquise', desc: 'De la glace, de la neige et des cristaux.', line: 'Enfin un coin où il ne fait jamais trop chaud.' },
  { type: 'flying', art: 18, name: 'Perchoir', desc: 'Une statue ailée, de grands arbres, des souches.', line: 'D’en haut de la statue, je vois tout le vallon.' },
  { type: 'fairy', art: 35, name: 'Fontaine', desc: 'Une fontaine au milieu des fleurs roses.', line: 'L’eau de la fontaine chante. Tu l’entends ?' },
  { type: 'psychic', art: 196, name: 'Sanctuaire', desc: 'Un cercle gravé, des urnes, des pierres pâles.', line: 'Le cercle m’aide à méditer. Je vois déjà ta prochaine run.' },
  { type: 'dark', art: 197, name: 'Grotte', desc: 'Une bouche de grotte sous la roche, des arbres creux.', line: 'La grotte est noire. C’est pour ça que je l’aime.' },
  { type: 'bug', art: 123, name: 'Sous-bois', desc: 'Des touffes hautes, une souche, des champignons.', line: 'Sous la souche, il fait frais et humide. Le paradis.' },
  { type: 'ground', art: 328, name: 'Dune', desc: 'Du sable, des cactus et des rochers.', line: 'Du sable chaud. C’est tout ce que je demandais.' },
  { type: 'rock', art: 74, name: 'Éboulis', desc: 'Des stalagmites et des rochers sur du gravier.', line: 'Une stalagmite pousse d’un doigt par siècle. Moi, je suis patient.' },
  { type: 'poison', art: 89, name: 'Marais', desc: 'De l’eau croupie et des champignons.', line: 'Ça sent mauvais ? Pour moi, ça sent bon.' },
  { type: 'fire', art: 126, name: 'Coulée de lave', desc: 'Un bassin de lave entre deux braseros.', line: 'La lave me tient chaud. Toi, ne t’approche pas trop.' },
  { type: 'electric', art: 125, name: 'Centrale', desc: 'Des lampadaires allumés, une borne, des étincelles.', line: 'Les lampadaires du vallon, c’est moi qui les allume.' },
  { type: 'steel', art: 208, name: 'Forge', desc: 'Des dalles, des piliers, une statue et des caisses.', line: 'Le métal, ça s’entretient. Un coup de chiffon chaque matin.' },
  { type: 'ghost', art: 94, name: 'Cimetière', desc: 'Des gargouilles, un arbre creux et des feux follets.', line: 'Les gargouilles ne bougent pas… le jour.' },
  { type: 'dragon', art: 149, name: 'Nid du dragon', desc: 'Un tertre rocheux et son cristal qui luit.', line: 'Ce cristal… il me rappelle le nid où je suis né.' },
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
