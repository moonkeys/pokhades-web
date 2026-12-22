import { CAMP_PROPS, HUT_ART, type SpriteDef } from './tiles';
import type { Folk } from '../run/visit';

// Le village de la forêt (22 décembre 2026, quatrième retour du joueur : « on peut faire un vrai petit village de forêt avec
// les huttes… Il faudrait qu'on puisse rentrer dans les petites huttes… des Pokémon qui dorment, un petit décor, comme si
// c'était des maisons »). Cinq huttes, cinq intérieurs, chacun son usage : on reconnaît la maison d'un coup d'œil.
// Les places : en cases, depuis le coin nord-ouest du plancher (13 × 9) ; le pied des meubles, le point au sol des habitants.
// Contre le mur du fond, un meuble a son pied vers 1 ; un tableau, au-dessus du plancher (y négatif).

export const HUT_FLOOR = { w: 13, h: 9 } as const;

export interface Hut {
  title: string;
  /** Meuble, x, y ; `flat` : posé à plat ou au mur, on n'y bute pas. */
  things: readonly (readonly [sprite: SpriteDef, x: number, y: number, flat?: boolean])[];
  folk: readonly Folk[];
  /**
   * Une salle ronde peinte d'un bloc (sol et mur, world/houses.ts). Les places de ses meubles se comptent alors depuis le
   * milieu du sol, et non plus depuis le coin nord-ouest d'un plancher.
   */
  round?: SpriteDef;
}
const A = HUT_ART;

export const HUTS: readonly Hut[] = [
  {
    title: 'Le dortoir des Chenipan',
    things: [
      [A.rugs[1], 6.5, 3.4, true],
      [A.bed, 1.5, 2.6], [A.bed, 4, 2.6], [A.bed, 9, 2.6], [A.bed, 11.5, 2.6],
      [A.window, 6.5, -0.4, true],
      [A.whiteBed, 1.5, 6.4], [A.whiteBed, 11.5, 6.4],
      [A.dresser, 6.5, 0.9], [A.plants[0], 12.5, 8.8], [A.plants[1], 0.5, 8.8],
    ],
    folk: [
      { id: 10, x: 1.5, y: 2.7, perch: 10, sleeps: true, name: 'Chenipan' },
      { id: 13, x: 4, y: 2.7, perch: 10, sleeps: true, name: 'Aspicot' },
      { id: 265, x: 9, y: 2.7, perch: 10, sleeps: true, name: 'Chenipotte' },
      { id: 10, x: 11.5, y: 6.5, perch: 10, sleeps: true, name: 'Chenipan' },
      { id: 267, x: 6.5, y: 4.8, name: 'Charmillon', says: 'Chhht… Ils viennent de s’endormir. Ils ont rêvé tout haut de grands arbres et de feuilles tendres.' },
    ],
  },
  {
    title: 'La cuisine d’Ortide',
    things: [
      [A.sink, 2, 0.9], [A.stove, 4.6, 0.9], [A.cupboard, 7, 1], [A.dresser, 9.4, 0.9],
      [A.pictures[1], 11.6, -0.5, true],
      [A.rugs[0], 6.5, 3.6, true], [A.tables[1], 6.5, 5.6],
      [A.stool, 4.2, 5.4, true], [A.stool, 8.8, 5.4, true], [A.plants[0], 0.5, 8.8], [A.plants[2], 12.5, 1.4],
    ],
    folk: [
      { id: 44, x: 3.6, y: 2.4, name: 'Ortide', says: 'La soupe aux baies est presque prête. N’y trempe pas la patte, elle mord un peu.' },
      { id: 43, x: 8.8, y: 5.45, perch: 5, dir: 6, name: 'Mystherbe', says: 'J’ai fini mon assiette ! Bon. Presque.' },
      { id: 69, x: 11, y: 7.4, sleeps: true, name: 'Chétiflor' },
    ],
  },
  {
    title: 'La bibliothèque de Noarfang',
    things: [
      [A.shelves[0], 1.2, 1], [A.shelves[1], 3.4, 1], [A.shelves[1], 5.6, 1], [A.shelves[0], 9.6, 1], [A.shelves[1], 11.8, 1],
      [A.window, 7.6, -0.4, true],
      [A.rugs[3], 6.5, 3.2, true], [A.armchair, 3, 5], [A.roundTable, 6.5, 5.6], [A.redSofa, 10.6, 5],
      [A.plants[2], 0.5, 8.8], [A.plants[1], 12.5, 8.8],
    ],
    folk: [
      { id: 164, x: 8.2, y: 2.6, name: 'Noarfang', says: 'Hou… Chaque livre ici a été sauvé d’un feu. Lis-en un, repose-le, et souviens-t’en : c’est tout ce qu’ils demandent.' },
      { id: 163, x: 3, y: 5.05, perch: 6, sleeps: true, name: 'Hoothoot' },
      { id: 48, x: 9.4, y: 7.4, name: 'Mimitoss', says: 'Je ne sais pas lire. Mais je connais toutes les images.' },
    ],
  },
  {
    title: 'La maison de Migalos',
    things: [
      [A.pictures[0], 2, -0.5, true], [A.pictures[2], 10.6, -0.4, true], [A.window, 6.5, -0.4, true],
      [A.bigBed, 2, 2.8], [A.cupboard, 5, 1], [A.dresser, 11.4, 0.9],
      [A.rugs[2], 6.5, 3.4, true], [A.tables[2], 9.6, 5.8], [A.stool, 7.2, 5.6, true], [A.plants[1], 0.5, 8.8],
    ],
    folk: [
      { id: 13, x: 1.5, y: 2.82, perch: 10, sleeps: true, name: 'Aspicot' },
      { id: 265, x: 2.6, y: 2.84, perch: 8, sleeps: true, name: 'Chenipotte' },
      { id: 168, x: 6.4, y: 3.6, name: 'Migalos', says: 'Les rideaux, les tapis, les hamacs : tout est tissé main. Huit pattes, ça aide.' },
    ],
  },
  {
    title: 'La serre de Parasect',
    things: [
      [A.plants[0], 1, 1.4], [A.plants[1], 2.4, 1.4], [A.plants[2], 3.8, 1.4], [A.plants[1], 9.2, 1.4], [A.plants[0], 10.6, 1.4], [A.plants[2], 12, 1.4],
      [A.window, 6.5, -0.4, true], [A.sink, 6.5, 0.9],
      [A.rugs[1], 6.5, 3.4, true], [A.tables[0], 2.4, 5.6], [A.whiteBed, 11.4, 6.2],
      [A.plants[2], 0.5, 8.8], [A.plants[0], 12.5, 8.8],
    ],
    folk: [
      { id: 47, x: 6.4, y: 4, name: 'Parasect', says: 'Arrose. Attends. Arrose. Le reste, les plantes s’en occupent.' },
      { id: 46, x: 11.4, y: 6.3, perch: 10, sleeps: true, name: 'Paras' },
      { id: 187, x: 4.6, y: 7.2, name: 'Granivol', says: 'Moi, je ne reste pas. Dès qu’il y a du vent, je repars. Enfin… demain.' },
    ],
  },
];

/**
 * Les tipis (22 décembre 2026, demande du joueur : « il y a des endroits où il y a des tipis, tu peux faire aussi l'intérieur
 * des tipis ») : une tente ronde, un foyer au milieu. Ceux de la Banquise, puis ceux du camp ; ils se répètent s'il y en a plus.
 */
export interface Tent {
  title: string;
  /** Des paillasses plutôt que des lits : leur coin nord-ouest, en cases depuis le milieu de la tente. */
  mats: readonly (readonly [x: number, y: number])[];
  things: readonly (readonly [sprite: SpriteDef, x: number, y: number, flat?: boolean])[];
  folk: readonly Folk[];
}
const C = CAMP_PROPS;
export const TENTS: Readonly<Record<'ice' | 'camp', readonly Tent[]>> = {
  ice: [
    {
      title: 'Le tipi des pêcheurs',
      mats: [[-5, -2], [2, -2]],
      things: [[C.barrels[0], -1.4, -2.4], [C.barrels[1], -0.4, -2.7], [C.logs, 3.2, 3]],
      folk: [
        { id: 86, x: -3.5, y: -0.1, sleeps: true, name: 'Otaria' },
        { id: 220, x: 2.4, y: 2, dir: 6, name: 'Marcacrin', says: 'Je sens le poisson à travers la glace. Mais creuser, ça, non : c’est trop froid.' },
      ],
    },
    {
      title: 'Le tipi des veilleurs',
      mats: [[-5, -1]],
      things: [[A.rugs[2], 2.6, -2.4, true], [C.logs, -0.2, -2.6], [C.barrels[0], 4.6, 1.6]],
      folk: [
        { id: 361, x: 1.8, y: 1.4, dir: 6, name: 'Stalgamin', says: 'On raconte des histoires, le soir. Celles qui font peur tiennent chaud.' },
        { id: 459, x: -2, y: 2.2, dir: 2, name: 'Blizzi', says: 'Le feu ? Je le regarde de loin. De très loin.' },
      ],
    },
    {
      title: 'Le tipi des cadeaux',
      mats: [[2, -2]],
      things: [[A.cupboard, -2, -2.4], [C.barrels[1], -4.4, 0.6], [C.barrels[0], -4, 1.8]],
      folk: [
        { id: 225, x: -1.6, y: 1.8, dir: 1, name: 'Cadoizo', says: 'Chut ! J’emballe. Non, je ne dirai pas pour qui. Oui, c’est pour toi. Reviens plus tard.' },
      ],
    },
  ],
  camp: [
    {
      title: 'Le tipi des dormeurs',
      mats: [[-5, -2], [2, -2]],
      things: [[C.barrels[1], -0.6, -2.6], [C.logs, 0.8, 3.4]],
      folk: [
        { id: 216, x: -3.5, y: -0.1, sleeps: true, name: 'Teddiursa' },
        { id: 163, x: 2, y: 2, dir: 6, name: 'Hoothoot', says: 'Je monte la garde. La nuit, le jour aussi. Je dors quand, déjà ?' },
      ],
    },
    {
      title: 'Le tipi du lac',
      mats: [[2, -1]],
      things: [[A.rugs[3], -3.2, -2.4, true], [C.barrels[0], 0.6, -2.7], [C.barrels[1], 1.5, -2.5]],
      folk: [
        { id: 399, x: 3.5, y: 0.9, sleeps: true, name: 'Keunotor' },
        { id: 54, x: -2.4, y: 1.6, dir: 1, name: 'Psykokwak', says: 'Je suis entré pour chercher quelque chose. C’était quoi ? Coin… Assieds-toi, ça va me revenir.' },
      ],
    },
  ],
};
