// La fouille de la Mine de fer (21 décembre 2026, demande du joueur : « ça pourrait être une bonne manière de débloquer des
// Pokémon fossiles… tu as tout ce qu'il faut pour le refaire avec Pokémon Essentials »). Les données du jeu de fouille
// d'Essentials (Minigame_Mining, de Maruno) : la paroi de 13 × 10 cases, ce qui s'y cache, la forme de chaque objet dans
// la planche items.png (en cases de 32 px) et le fer qui ne se casse pas (irons.png). Les fossiles y sont trois fois plus
// fréquents que dans Essentials, et le reste réduit à ce qui sert ici : « qu'on puisse les avoir plus dans ce jeu-là ».

export const BOARD_W = 13;
export const BOARD_H = 10;

/** Objet, poids, case de la planche (x, y), largeur, hauteur, motif (1 : une case de l'objet). */
export type MineItem = readonly [id: string, weight: number, gx: number, gy: number, w: number, h: number, pattern: readonly number[]];

export const MINE_ITEMS: readonly MineItem[] = [
  ['DOMEFOSSIL', 60, 0, 3, 5, 4, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0]],
  ['HELIXFOSSIL', 15, 5, 3, 4, 4, [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0]],
  ['HELIXFOSSIL', 15, 9, 3, 4, 4, [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1]],
  ['HELIXFOSSIL', 15, 13, 3, 4, 4, [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0]],
  ['HELIXFOSSIL', 15, 17, 3, 4, 4, [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1]],
  ['OLDAMBER', 30, 21, 3, 4, 4, [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0]],
  ['OLDAMBER', 30, 25, 3, 4, 4, [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1]],
  ['ROOTFOSSIL', 15, 0, 7, 5, 5, [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0]],
  ['ROOTFOSSIL', 15, 5, 7, 5, 5, [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0]],
  ['ROOTFOSSIL', 15, 10, 7, 5, 5, [0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1]],
  ['ROOTFOSSIL', 15, 15, 7, 5, 5, [0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0]],
  ['SKULLFOSSIL', 60, 20, 7, 4, 4, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0]],
  ['ARMORFOSSIL', 60, 24, 7, 5, 4, [0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0]],
  ['CLAWFOSSIL', 15, 0, 12, 4, 5, [0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0]],
  ['CLAWFOSSIL', 15, 4, 12, 5, 4, [1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1]],
  ['CLAWFOSSIL', 15, 9, 12, 4, 5, [0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 0]],
  ['CLAWFOSSIL', 15, 13, 12, 5, 4, [1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1]],
  ['STARPIECE', 60, 0, 17, 3, 3, [0, 1, 0, 1, 1, 1, 0, 1, 0]],
  ['EVERSTONE', 60, 21, 20, 4, 2, [1, 1, 1, 1, 1, 1, 1, 1]],
  ['HARDSTONE', 100, 6, 24, 2, 2, [1, 1, 1, 1]],
  ['HEARTSCALE', 120, 8, 24, 2, 2, [1, 0, 1, 1]],
  ['REDSHARD', 50, 21, 22, 3, 3, [1, 1, 1, 1, 1, 0, 1, 1, 1]],
  ['GREENSHARD', 50, 25, 20, 4, 3, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1]],
  ['YELLOWSHARD', 50, 25, 23, 4, 3, [1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1]],
  ['BLUESHARD', 50, 26, 26, 3, 3, [1, 1, 1, 1, 1, 1, 1, 1, 0]],
];

/** Le fer : case de la planche, largeur, hauteur, motif. */
export const MINE_IRON: readonly (readonly [gx: number, gy: number, w: number, h: number, pattern: readonly number[]])[] = [
  [0, 0, 1, 4, [1, 1, 1, 1]],
  [1, 0, 2, 4, [1, 1, 1, 1, 1, 1, 1, 1]],
  [3, 0, 4, 2, [1, 1, 1, 1, 1, 1, 1, 1]],
  [3, 2, 4, 1, [1, 1, 1, 1]],
  [7, 0, 3, 3, [1, 1, 1, 1, 1, 1, 1, 1, 1]],
  [0, 5, 3, 2, [1, 1, 0, 0, 1, 1]],
  [0, 7, 3, 2, [0, 1, 0, 1, 1, 1]],
  [3, 5, 3, 2, [0, 1, 1, 1, 1, 0]],
  [3, 7, 3, 2, [1, 1, 1, 0, 1, 0]],
  [6, 3, 2, 3, [1, 0, 1, 1, 0, 1]],
  [8, 3, 2, 3, [0, 1, 1, 1, 1, 0]],
  [6, 6, 2, 3, [1, 0, 1, 1, 1, 0]],
  [8, 6, 2, 3, [0, 1, 1, 1, 0, 1]],
];

/** Un fossile ramène son Pokémon (la première fois) : Amonita, Kabuto, Ptéra, Lilia, Anorith, Kranidos, Dinoclier. */
export const FOSSILS: Readonly<Record<string, { species: number; name: string }>> = {
  HELIXFOSSIL: { species: 138, name: 'Nautile' },
  DOMEFOSSIL: { species: 140, name: 'Fossile Dôme' },
  OLDAMBER: { species: 142, name: 'Vieil Ambre' },
  ROOTFOSSIL: { species: 345, name: 'Fossile Racine' },
  CLAWFOSSIL: { species: 347, name: 'Fossile Griffe' },
  SKULLFOSSIL: { species: 408, name: 'Fossile Crâne' },
  ARMORFOSSIL: { species: 410, name: 'Fossile Armure' },
};
export const FOSSIL_SPECIES: readonly number[] = Object.values(FOSSILS).map((f) => f.species);

/** Le reste : des Baies, ou un matériau du Repaire (meta/crafting.ts, MATERIALS). */
export const TREASURES: Readonly<Record<string, { name: string; baies: number; mat?: string }>> = {
  STARPIECE: { name: 'Morceau d’Étoile', baies: 40 },
  EVERSTONE: { name: 'Pierre Stase', baies: 20 },
  HARDSTONE: { name: 'Pierre Dure', baies: 12, mat: 'smooth-rock' },
  HEARTSCALE: { name: 'Écaille Cœur', baies: 8, mat: 'heart-scale' },
  REDSHARD: { name: 'Tesson Rouge', baies: 15 },
  GREENSHARD: { name: 'Tesson Vert', baies: 15 },
  YELLOWSHARD: { name: 'Tesson Jaune', baies: 15 },
  BLUESHARD: { name: 'Tesson Bleu', baies: 15 },
};

/** Un objet ou un fer dans la paroi : son rang dans sa table, son coin. */
export interface MinePlaced {
  i: number;
  x: number;
  y: number;
  found?: boolean;
  flash?: number;
}
/** Une paroi entamée, telle qu'on la retrouve (Save.mine.open). */
export interface MineWall {
  layers: number[];
  items: MinePlaced[];
  irons: MinePlaced[];
  hits: number;
}

/** Les planches d'Essentials (Graphics/UI/Mining), servies sous assets/essentials/mining/. */
export const MINING_SHEETS = ['bg', 'cracks', 'cursor', 'hits', 'irons', 'items', 'tiles', 'toolicons', 'tools'] as const;
/** Les icônes des objets qu'on en rapporte (Graphics/Items). */
export const MINING_ICONS: readonly string[] = [...new Set(MINE_ITEMS.map((i) => i[0]))];

/**
 * Les filons à fouiller par run, à la Mine de fer (main.ts, Galeking) : il y en a six dans la grotte, on choisit (22 décembre
 * 2026, « t'as plein d'endroits où tu choisis un peu »).
 */
export const DIGS = 3;
export type SeamKind = 'fossil' | 'shard' | 'star';
const isFossil = (id: string) => id in FOSSILS;
/** Ce qu'un filon donne le plus : le poids de ses trésors, multiplié. */
export const SEAMS: Readonly<Record<SeamKind, { name: string; icon: string; rich: (id: string) => number }>> = {
  fossil: { name: 'Un filon de fossiles', icon: 'SKULLFOSSIL', rich: (id) => (isFossil(id) ? 2.5 : 0.7) },
  shard: { name: 'Un filon de tessons', icon: 'BLUESHARD', rich: (id) => (id.endsWith('SHARD') ? 4 : isFossil(id) ? 0.4 : 1) },
  star: { name: 'Un filon de pierres rares', icon: 'STARPIECE', rich: (id) => (['STARPIECE', 'EVERSTONE', 'HARDSTONE', 'HEARTSCALE'].includes(id) ? 3 : isFossil(id) ? 0.4 : 1) },
};
