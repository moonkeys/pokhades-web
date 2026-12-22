// Catalogue des éléments utilisés dans assets/tilesets/tileset pokemon.png
// (2240×2400, cases de 16 px). Les coordonnées de cases viennent de
// MapGenerator.gd / MapBase.gd quand elles y existent ; les rectangles des
// arbres et décors ont été relevés sur la planche (pixels, ombre portée
// comprise — elle est dessinée dans le tileset).

export const TILE = 16;

/** Case du tileset [colonne, ligne]. */
export type Tile = readonly [number, number];

/**
 * Jeu de bordures « blob » : un bloc 3×3 (coins, bords, centre) et, juste à
 * côté, un bloc 2×2 de coins intérieurs. Le coin intérieur (ic, ir) a l'herbe
 * en bas à droite, (ic+1, ir) en bas à gauche, (ic, ir+1) en haut à droite,
 * (ic+1, ir+1) en haut à gauche.
 * - `fill` absent : le jeu est « cuit » (la tuile centre EST le remplissage).
 * - `fill` présent : le jeu n'est qu'un anneau d'herbe autour d'un trou
 *   transparent ; on pose d'abord le remplissage, puis l'anneau par-dessus.
 */
export interface Blob {
  origin: Tile;
  /** Absent : le jeu n'a pas de coins intérieurs, on retombe sur la tuile centre. */
  inner?: Tile;
  /**
   * Rangement du bloc 2×2 de coins intérieurs, selon le jeu de tuiles :
   * - 'default' (sable, mares…) : encoche en bas-droite, bas-gauche, haut-droite, haut-gauche ;
   * - 'mirror' (îlots) : même chose, gauche et droite inversées ;
   * - 'outer' (rivage) : haut-gauche, haut-droite, bas-gauche, bas-droite.
   */
  corners?: 'default' | 'mirror' | 'outer';
  fill?: Tile;
}

/** Sprite posé dans le monde : rectangle source (px) et ligne du sol dans ce rectangle. */
export interface SpriteDef {
  rect: readonly [x: number, y: number, w: number, h: number];
  /** Distance (px) du haut du rectangle au point où l'objet touche le sol. */
  foot: number;
  /** Largeur bloquante au sol, en cases (0 = traversable). */
  trunk: number;
  /** Profondeur bloquante (px) au-dessus du point de contact ; par défaut, juste le pied. */
  depth?: number;
  /** Herbe : ondule au vent et recouvre les pieds de qui la traverse. */
  grass?: boolean;
  /** Bâtiment : abscisse (px, depuis le bord gauche du rectangle) du milieu de la porte. */
  door?: number;
  /** Lampadaire : s'allume la nuit. */
  light?: boolean;
  /** Cristal : luit de lui-même dans le noir, à cette couleur (« r,g,b »). */
  glow?: string;
  /** Où luit `glow` dans le rectangle (px) et sur quel rayon (px), si ce n'est pas tout le sprite : une flamme, une lanterne. */
  glowAt?: readonly [x: number, y: number, r: number];
  /**
   * Calque posé par-dessus, de même taille (coin haut-gauche dans le tileset) :
   * le chapeau de neige des arbres de la Montagne glacée, que le tileset
   * dessine à part, à côté de chaque modèle.
   */
  cap?: readonly [x: number, y: number];
  /** Cascade de lave : elle coule (render/lavaflow.ts). */
  flow?: boolean;
  /** Le rebord avant d'un nid : jamais translucide, même quand il couvre le joueur (il s'y niche). */
  over?: boolean;
  /** Il flotte : de combien de px il monte et descend, doucement. */
  float?: number;
  /** Il n'a pas d'ombre sur sa planche : le rendu lui en couche une au sol, de tant de px de profondeur (renderer.ts, `castOf`). */
  cast?: number;
  /** Posé dans l'eau : tant de px de sa base sont sous la surface, ses trois rangées d'écume remontées d'autant. */
  sink?: number;
  /** Décor animé : le coin de chaque image dans l'atlas, à `fps` ; la boucle reprend à `loop` (avant : une entrée, jouée une fois). */
  anim?: { readonly steps: readonly (readonly [x: number, y: number])[]; readonly fps: number; readonly loop?: number };
}

const t = (c: number, r: number): Tile => [c, r];
const sprite = (x: number, y: number, w: number, h: number, foot: number, trunk = 1): SpriteDef => ({
  rect: [x, y, w, h],
  foot,
  trunk,
});
const grass = (sp: SpriteDef): SpriteDef => ({ ...sp, grass: true });
/** Objet aligné sur la grille : (c, r) en cases, w × h cases. */
const gridSprite = (c: number, r: number, w: number, h: number, trunk = 0): SpriteDef =>
  sprite(c * TILE, r * TILE, w * TILE, h * TILE, h * TILE - 1, trunk);

// ── Sols de base ────────────────────────────────────────────────────────
export const GROUND = {
  /** Herbe claire (#b6e2a0) : la seule dont la couleur raccorde avec les anneaux de bordure. */
  grass: t(1, 20),
  grassFlowers: t(2, 20),
  /** Herbe sèche (#cfcc6c), raccorde avec l'anneau RING_DRY. */
  dry: t(15, 20),
  dryVariants: [t(13, 20)],
  sand: t(2, 16),
  /** Sable clair des îlots et du rivage (#fbfbdb), assorti à la berge du jeu « shore ». */
  paleSand: t(2, 26),
  dirt: t(17, 16),
  mud: t(23, 16),
  cobble: t(26, 16),
  /** Neige (#e9f0f0) : le centre de la plaque de neige 28-30,15-17. */
  snow: t(29, 16),
  /** Cendre grise mouchetée (Outside.png d'Essentials, recopiée par ESSENTIALS_BLOCKS). */
  ash: [t(133, 4)],
} as const;

// ── Bordures ────────────────────────────────────────────────────────────
export const BLOB = {
  /** Sable entouré d'herbe claire, déjà cuit (tile_chemin_terre du jeu = son centre). */
  sandPath: { origin: t(1, 15), inner: t(1, 18) },
  /** Anneau d'herbe claire aux bords déchiquetés, à poser sur un remplissage. */
  ringGrass: { origin: t(7, 15), inner: t(7, 18) },
  /** Anneau d'herbe sèche. */
  ringDry: { origin: t(10, 15), inner: t(10, 18) },
  /** Mare bleue à berge de terre ; transparente hors de la berge (se pose sur le sol). */
  pond: { origin: t(45, 25), inner: t(45, 28) },
  /** Lave à berge rocheuse (tile_water du Volcan dans le jeu 3D, ici la vraie lave du tileset). */
  lava: { origin: t(62, 25), inner: t(62, 28) },
  /** Eau croupie du Marais (tile_eau_sale). */
  swamp: { origin: t(66, 25), inner: t(66, 28) },
  /** Îlot de sable clair cerclé d'eau (l'eau est celle de la tuile unie 11,26). */
  island: { origin: t(1, 25), inner: t(1, 28), corners: 'mirror' },
  /** Eau turquoise à berge de sable clair (le sable autour est opaque) : le rivage de la Plage. */
  shore: { origin: t(22, 25), inner: t(22, 28), corners: 'outer' },
  /** Plateau rocheux à dessus brun (tile_cliff_origin du jeu 2D d'origine) : falaises du Volcan. */
  cliff: { origin: t(52, 32), inner: t(52, 35) },
  /** Le même plateau, dessus herbeux : falaises des biomes verts. */
  cliffGrass: { origin: t(55, 32), inner: t(55, 35) },
  /** Massif de roche grise-brune (le même dessin que `cliff`, sans dessus praticable) : les parois des grottes. */
  caveRock: { origin: t(7, 32), inner: t(7, 35) },
  /** Le même massif, coiffé de neige : falaises et plateaux de la Montagne glacée. */
  cliffSnow: { origin: t(4, 32), inner: t(4, 35) },
  /** Falaise de sable pâle : le bord de la Dune du vallon (run/valley.ts). */
  cliffSand: { origin: t(16, 32), inner: t(16, 35) },
  /** Falaise de roche sombre, violacée à sa base : le volcan et la Falaise du vallon. */
  cliffDark: { origin: t(64, 32), inner: t(64, 35) },
  /** Gravier gris aux bords déchiquetés (transparent autour) : le sentier de la Montagne glacée. */
  gravel: { origin: t(31, 15), inner: t(31, 18) },
  /**
   * La plaque de neige elle-même (son centre est GROUND.snow), transparente autour : les congères
   * posées sur le dallage de la tour du temple, à l'étage de la glace (world/arena.ts).
   */
  snow: { origin: t(28, 15), inner: t(28, 18) },
  /**
   * Glace : le tileset n'en a pas. atlas.ts la peint au chargement dans des
   * cases vides (101-105, 100-102), d'après la forme de la plaque de neige
   * (28,15), recolorée en bleu glacier avec des reflets.
   */
  ice: { origin: t(101, 100), inner: t(104, 100) },
} satisfies Record<string, Blob>;

export const withFill = (blob: Blob, fill: Tile): Blob => ({ ...blob, fill });

// ── Arbres ──────────────────────────────────────────────────────────────
// Rangées de 4 teintes du même modèle, de la plus claire à la plus sombre.
const row4 = (x: number, step: number, y: number, w: number, h: number, foot: number, trunk = 1) =>
  [0, 1, 2, 3].map((i) => sprite(x + i * step, y, w, h, foot, trunk));

export const TREES = {
  round: row4(22, 48, 3, 36, 45, 41),
  roundB: row4(308, 48, 3, 40, 45, 42),
  conifer: row4(21, 64, 64, 53, 69, 62),
  roundTall: row4(593, 48, 0, 46, 51, 47),
  hollow: row4(1168, 48, 0, 47, 56, 48),
  bigRound: row4(1172, 64, 67, 56, 65, 60, 2),
  bigLeaf: [sprite(405, 67, 54, 70, 57, 2), sprite(469, 67, 54, 70, 57, 2)],
  big: row4(789, 64, 67, 57, 71, 58, 2),
  /** Arbres feuillus en blocs 3×3 alignés (tile_sapin_origin & co.). */
  olive: [gridSprite(1, 9, 3, 3, 1), gridSprite(4, 9, 3, 3, 1), gridSprite(7, 9, 3, 3, 1), gridSprite(10, 9, 3, 3, 1)],
  small: [sprite(260, 146, 40, 46, 44), sprite(310, 147, 36, 45, 43), sprite(355, 147, 42, 45, 43)],
  pineSmall: [sprite(451, 149, 26, 43, 39), sprite(483, 150, 26, 42, 39)],
  palm: [sprite(662, 146, 36, 54, 42), sprite(717, 152, 53, 64, 51)],
  dark: [sprite(787, 146, 42, 49, 45), sprite(564, 147, 40, 47, 43)],
  dead: [sprite(1030, 148, 38, 47, 42)],
  coniferDark: [sprite(1080, 146, 49, 63, 62)],
  /** Géants moussus du Marais (6 cases de large). */
  moss: row4(1136, 96, 149, 83, 126, 107, 3),
  /** Feuillages d'automne : rouge, orange, olive-orangé. */
  autumn: [sprite(1456, 0, 47, 56, 48), sprite(1504, 0, 47, 56, 48), sprite(1552, 0, 47, 56, 48)],
  oliveCone: [sprite(1525, 148, 38, 44, 43)],
  /**
   * Montagne glacée : les feuillus et les conifères sombres, coiffés du
   * chapeau de neige que le tileset range juste après chaque rangée (un
   * chapeau partiel, puis un arbre entièrement blanc). Les chapeaux n'ont ni
   * tronc ni ombre : seuls, ils flottaient.
   */
  snowy: [
    ...[2, 3].map((i) => ({ ...sprite(22 + i * 48, 3, 36, 45, 41), cap: [214, 3] as const })),
    ...[2, 3].map((i) => ({ ...sprite(22 + i * 48, 3, 36, 45, 41), cap: [262, 3] as const })),
    ...[2, 3].map((i) => ({ ...sprite(21 + i * 64, 64, 53, 69, 62), cap: [277, 64] as const })),
    ...[2, 3].map((i) => ({ ...sprite(21 + i * 64, 64, 53, 69, 62), cap: [341, 64] as const })),
  ],
} as const;

// ── Décors ──────────────────────────────────────────────────────────────
/** Décors plats, cuits dans le sol (fleurs). */
export const FLOWERS: Tile[] = [t(10, 20), t(11, 20), t(12, 20), t(10, 21), t(11, 21), t(12, 21), t(11, 22), t(12, 22)];

/**
 * Herbe haute, comme dans les jeux GBA : une touffe pleine posée au sol
 * (`base`, qui ondule) et un calque de brins (`overlay`) redessiné PAR-DESSUS
 * le Pokémon qui s'y tient, pour lui cacher les pieds. Ne poser que le calque
 * donnait des brins coupés, sans touffe dessous.
 */
export interface TallGrassDef {
  base: Tile;
  overlay: Tile;
}

// ── Tuiles extraites d'Essentials (Graphics/Tilesets/Outside.png) ──────────
// public/game/assets/essentials/pavements.png ne contient que les revêtements
// utilisés (Outside 3,42 · 3,46 · 1,50 et le centre de l'autotile « White
// path », déjà réduits de moitié). Ils sont recopiés au chargement dans des
// cases VIDES du tileset (ligne 22, colonnes 23-26) : le reste du code parle
// toujours en coordonnées de tileset.
export const EXTRA = {
  brickGrey: { from: [0, 0] as Tile, to: t(23, 22) },
  brickBeige: { from: [1, 0] as Tile, to: t(24, 22) },
  herringLight: { from: [2, 0] as Tile, to: t(25, 22) },
  whitePath: { from: [3, 0] as Tile, to: t(26, 22) },
} as const;

/**
 * Ajout (retour de test : « plein de bâtiments où il n'y a pas de chemin… varier
 * les types de sol, un truc assez smooth ») : les sols des allées du Repaire
 * (WorldMap.lanes), une tuile ou un motif 2 × 2. Ce sont les centres des
 * plaques du tileset : l'anneau d'herbe déchiquetée (BLOB.ringGrass) posé
 * par-dessus leur fait un bord doux, comme au chemin de terre du camp.
 */
export const LANE = {
  /** Gros galets clairs, motif de 2 × 2 cases. */
  paleCobble: [t(46, 15), t(47, 15), t(46, 16), t(47, 16)],
  redBrick: [t(44, 16)],
  gravel: [t(32, 16)],
  cobble: [t(26, 16)],
  planks: [t(23, 16)],
  sand: [t(2, 16)],
  squares: [t(41, 16)],
  brickBeige: [EXTRA.brickBeige.to],
} as const satisfies Record<string, readonly Tile[]>;

/** Chevrons du tileset principal, pour les places (gris-beige et doré). */
export const PLAZA_TILES = { herringGrey: t(38, 16), herringGold: t(35, 16) } as const;

export const TALL_GRASS = {
  /**
   * Touffe feuillue façon Rouge Feu / Vert Feuille (3,20), sur fond
   * transparent : c'était déjà l'herbe haute du jeu Godot en 2D
   * (MapBase.tile_tg). Même tuile en base et en calque : le calque n'en
   * redessine que le bas, sur les pieds.
   */
  green: { base: t(3, 20), overlay: t(3, 20) },
} satisfies Record<string, TallGrassDef>;

/** Effet de terrain des jeux (Essentials, Graphics/Animations) : planche 4 × 2 cases de 192 px, dessinée en ×2. */
export const FIELD_FX = {
  // Copie suivie par git de Graphics/Animations/Overworld dust and grass.png (dossier Essentials ignoré).
  url: '/game/assets/fx/overworld_dust_grass.png',
  cell: 192,
  cols: 4,
  /** Images de la planche : poussière (0-2), herbe qui gicle (3-5). */
  dust: [0, 1, 2],
  grass: [3, 4, 5],
} as const;

export const ESSENTIALS_PAVEMENTS = '/game/assets/essentials/pavements.png';

// ── Planches entières d'Essentials, recopiées dans l'atlas ─────────────────
// (scripts/import-assets.ts les copie telles quelles.) Les cases d'Essentials
// font 32 px, mais leurs pixels sont doublés (graphismes GBA agrandis ×2) :
// réduites de moitié au plus proche, elles redeviennent exactement des cases
// de 16 px du style du tileset, sans rien perdre. src/assets/atlas.ts les
// recopie dans des cases VIDES de l'atlas (colonnes 112-139, rangées 0-14,
// relevées transparentes) : la suite du code parle en coordonnées d'atlas.
export const ESSENTIALS_SHEETS = {
  outside: '/game/assets/essentials/tilesets/Outside.png',
  gym: '/game/assets/essentials/tilesets/Gyms interior.png',
  /** Le cercle magique de l'Autel maudit (run/altar.ts). */
  grave: '/game/assets/essentials/tilesets/Graveyard tower interior.png',
  /** Les stalagmites des grottes et leurs éboulis : les pics de la fureur du gardien (combat/fury.ts). */
  caves: '/game/assets/essentials/tilesets/Caves.png',
  /** Les machines de l'usine : la Centrale du vallon (POWER_PLANT). */
  factory: '/game/assets/essentials/tilesets/Factory interior.png',
  /** Les meubles, les murs et le plancher des maisons : les huttes de la forêt (HUT_ART). */
  interior: '/game/assets/essentials/tilesets/Interior general.png',
  /** Autotile animé du jet de la fontaine : 5 images de 96 px de large côte à côte. */
  fountain: '/game/assets/essentials/autotiles/Fountain1.png',
} as const;

/** Blocs recopiés : coin haut-gauche dans la planche (cases de 32 px), taille en cases, destination dans l'atlas. */
export const ESSENTIALS_BLOCKS: readonly { sheet: 'outside' | 'gym' | 'grave' | 'caves' | 'factory' | 'interior'; from: Tile; size: readonly [w: number, h: number]; to: Tile }[] = [
  // Bassin rond de la fontaine (Outside.png, colonnes 5-7, rangées 140-142).
  { sheet: 'outside', from: t(5, 140), size: [3, 3], to: t(112, 0) },
  // Jeu d'arène « terrain jaune » (Gyms interior.png, colonnes 0-7, rangées 74-85) : murs de
  // bois, sol, terrain de combat et son emblème Poké Ball.
  { sheet: 'gym', from: t(0, 74), size: [8, 12], to: t(112, 3) },
  // Paillasson rouge de l'entrée d'arène (Gyms interior.png, colonnes 3-5, rangées 142-143).
  { sheet: 'gym', from: t(3, 142), size: [3, 2], to: t(120, 3) },
  // Tatami du Dojo (Gyms interior.png, colonnes 5-7, rangées 139-140 : six nattes bordées de vert).
  { sheet: 'gym', from: t(5, 139), size: [3, 2], to: t(123, 0) },
  // Cercle magique de l'Autel maudit (Graveyard tower interior.png, colonnes 0-2, rangées 7-9).
  { sheet: 'grave', from: t(0, 7), size: [3, 3], to: t(126, 0) },
  // Dallage vert de la tour (colonnes 0-3, rangées 3-6), sous l'Autel.
  { sheet: 'grave', from: t(0, 3), size: [4, 4], to: t(129, 0) },
  // Gargouilles sur socle et urnes (colonnes 4-7, rangées 0-2), autour de l'Autel.
  { sheet: 'grave', from: t(4, 0), size: [4, 3], to: t(133, 0) },
  // L'escalier qui monte de la même planche (colonnes 2-7, rangées 12-14, et le haut de sa rampe,
  // colonnes 4-5 de la rangée 11, entre deux cases vides marquées d'une croix) : le fond des étages
  // de la tour du temple (TOWER.stairs). L'atlas le passe ensuite à la pierre grise.
  { sheet: 'grave', from: t(2, 12), size: [6, 3], to: t(120, 6) },
  { sheet: 'grave', from: t(4, 11), size: [2, 1], to: t(122, 5) },
  // Les pics de la fureur du gardien (8 décembre 2026, « parmi les sprites, il y a des trucs que tu
  // peux récupérer pour créer les pièges ») : dans Caves.png, chaque grotte a sa colonne de rochers
  // (colonnes 5-6) : un gros rocher, la pointe d'une stalagmite (6, r), des éboulis (5, r + 1) et le
  // corps de la stalagmite (6, r + 1). Roche brune, glace, roche moussue, roche grise.
  { sheet: 'caves', from: t(5, 21), size: [2, 2], to: t(130, 9) },
  { sheet: 'caves', from: t(5, 120), size: [2, 2], to: t(132, 9) },
  { sheet: 'caves', from: t(5, 151), size: [2, 2], to: t(134, 9) },
  { sheet: 'caves', from: t(5, 172), size: [2, 2], to: t(136, 9) },
  // La cendre de la Coulée de lave et du Cimetière (9 décembre 2026, « un sol de cendre ») : le
  // terrain gris moucheté d'Outside.png (colonne 2 de la rangée 27, le milieu de sa plaque : la seule
  // case sans bord ni touffe), dans une case vide de l'atlas.
  { sheet: 'outside', from: t(2, 27), size: [1, 1], to: t(133, 4) },
  // Les gemmes des grottes : le Nid du dragon (VALLEY_ART).
  { sheet: 'caves', from: t(1, 8), size: [6, 1], to: t(56, 174) },
  // La Centrale du vallon (12 décembre 2026, retour du joueur : « on dirait pas vraiment une centrale
  // électrique ») : les machines de Factory interior.png (colonnes 0-7, rangées 18-24 : le générateur,
  // le réacteur au bouton rouge, la turbine, les bonbonnes). POWER_PLANT. (Les cases barrées de la
  // planche d'usine viennent avec, sans servir.)
  { sheet: 'factory', from: t(0, 18), size: [8, 7], to: t(124, 16) },
  // L'intérieur de la Centrale (21 décembre 2026, quatrième retour du joueur : « j'aimerais juste qu'on rentre dans la
  // centrale »). Factory interior.png, colonnes 0-7, rangées 4-6 : la grande tôle rivetée du sol (3 × 3 cases, colonnes 1-3)
  // et le mur de l'usine, sa corniche de tôle et sa façade à bandeau crème (colonnes 5-7). PLANT_ROOM.
  { sheet: 'factory', from: t(0, 4), size: [8, 3], to: t(16, 157) },
  // Les huttes de la forêt (22 décembre 2026, « comme si c'était des maisons ») : Interior general.png, par bandes de huit
  // colonnes. HUT_ART dit d'où vient chaque meuble.
  { sheet: 'interior', from: t(0, 138), size: [8, 17], to: t(24, 157) },
  { sheet: 'interior', from: t(0, 157), size: [8, 6], to: t(32, 157) },
  { sheet: 'interior', from: t(0, 173), size: [8, 2], to: t(32, 163) },
  { sheet: 'interior', from: t(0, 132), size: [8, 2], to: t(32, 165) },
  { sheet: 'interior', from: t(0, 212), size: [8, 6], to: t(40, 157) },
  { sheet: 'interior', from: t(0, 14), size: [8, 2], to: t(40, 163) },
  { sheet: 'interior', from: t(0, 59), size: [8, 2], to: t(40, 165) },
  { sheet: 'interior', from: t(0, 95), size: [8, 9], to: t(48, 157) },
  // Le vallon dessiné par le joueur (14 décembre 2026, run/valley.ts) : la centrale à quatre cheminées
  // d'Outside.png et ses cuves, la haie taillée, le bac fleuri. Dans les rangées ajoutées sous l'atlas
  // (ATLAS_ROWS) : les cases vides du tileset commençaient à manquer. VALLEY_ART.
  { sheet: 'outside', from: t(0, 472), size: [8, 6], to: t(0, 150) },
  { sheet: 'outside', from: t(1, 478), size: [5, 1], to: t(1, 156) },
  { sheet: 'outside', from: t(0, 144), size: [3, 2], to: t(9, 150) },
  { sheet: 'outside', from: t(4, 83), size: [1, 3], to: t(13, 150) },
  { sheet: 'outside', from: t(5, 83), size: [2, 2], to: t(14, 150) },
  { sheet: 'outside', from: t(5, 85), size: [3, 1], to: t(14, 152) },
  { sheet: 'outside', from: t(5, 137), size: [3, 2], to: t(18, 150) },
];

/**
 * Un meuble d'Interior general.png, d'après son rectangle sur la planche (px, à l'échelle double d'Essentials) : `row`, la
 * première rangée de sa bande, et `to`, où ESSENTIALS_BLOCKS l'a posée.
 */
const inside = (row: number, to: Tile) => (x: number, y: number, w: number, h: number, trunk = 0, depth?: number): SpriteDef => ({ rect: [to[0] * TILE + x / 2, to[1] * TILE + (y - row * 32) / 2, w / 2, h / 2], foot: h / 2 - 1, trunk, depth });
const homeA = inside(138, t(24, 157));
const homeC = inside(157, t(32, 157));
const homeP = inside(173, t(32, 163));
const homeW = inside(132, t(32, 165));
const homeT = inside(212, t(40, 157));
const homeR = inside(95, t(48, 157));
/** À plat, le coin haut en son y : on marche dessus. */
const flatRug = (s: SpriteDef): SpriteDef => ({ ...s, foot: 0, trunk: 0 });
/** L'intérieur des huttes (world/trialrooms.ts, hutRoom). */
export const HUT_ART = {
  floor: t(40, 165),
  wall: [t(43, 163), t(43, 164)] as readonly Tile[],
  shelves: [homeA(2, 4504, 60, 56, 2), homeA(98, 4504, 62, 56, 2)] as readonly SpriteDef[],
  cupboard: homeA(66, 4600, 46, 56, 1),
  dresser: homeA(128, 4674, 64, 56, 2),
  sink: homeA(34, 4740, 62, 50, 2),
  stove: homeA(160, 4740, 64, 50, 2),
  bed: homeA(24, 4828, 50, 68, 1, 28),
  bigBed: homeA(120, 4828, 80, 68, 3, 28),
  whiteBed: homeA(24, 4896, 50, 64, 1, 26),
  sofa: homeC(66, 5042, 94, 46, 3),
  redSofa: homeC(162, 5042, 94, 46, 3),
  armchair: homeC(128, 5104, 64, 48, 2),
  stool: homeC(194, 5124, 30, 30),
  plants: [homeP(66, 5540, 30, 60, 1), homeP(96, 5540, 32, 60, 1), homeP(129, 5538, 32, 62, 1)] as readonly SpriteDef[],
  pictures: [homeW(2, 4242, 28, 28), homeW(42, 4242, 44, 28), homeW(136, 4248, 46, 24)] as readonly SpriteDef[],
  window: homeA(112, 4432, 48, 32),
  tables: [homeT(2, 6786, 92, 60, 3, 16), homeT(98, 6786, 92, 62, 3, 16), homeT(34, 6850, 92, 62, 3, 16)] as readonly SpriteDef[],
  roundTable: homeT(194, 6786, 60, 62, 2, 14),
  rugs: [flatRug(homeR(6, 3046, 84, 84)), flatRug(homeR(6, 3142, 84, 84)), flatRug(homeR(0, 3232, 96, 96)), flatRug(homeR(96, 3232, 96, 96))] as readonly SpriteDef[],
} as const;

/** Le ciel autour de la plateforme du dragon (world/trialrooms.ts, skyRoom) : un bleu uni, et la tranche de la dalle
 * sur deux rangées de deux cases (le pavé des dragons assombri, qui s'effrite en bas) ; l'atlas les peint (paintValley). */
export const SKY = { tile: t(16, 161), rim: [[t(17, 161), t(18, 161)], [t(19, 161), t(20, 161)]] as readonly (readonly Tile[])[] } as const;

/** La salle de la Centrale (world/trialrooms.ts, plantRoom) : ses tôles et son mur, recopiés par ESSENTIALS_BLOCKS. */
export const PLANT_ROOM = {
  /** La tôle du sol, 3 × 3 cases : [rangée][colonne]. */
  plate: [0, 1, 2].map((r) => [0, 1, 2].map((c) => t(17 + c, 157 + r))) as readonly (readonly Tile[])[],
  /** Le mur : la corniche, puis la façade sur deux rangées ; un panneau de 3 cases. */
  wall: [0, 1, 2].map((r) => [0, 1, 2].map((c) => t(21 + c, 157 + r))) as readonly (readonly Tile[])[],
} as const;

/** Les rangées vides ajoutées sous l'atlas (le tileset en a 150), pour les décors du vallon. */
export const ATLAS_ROWS = 193;

/**
 * Les décors du vallon (run/valley.ts, 14 décembre 2026) : ceux recopiés par ESSENTIALS_BLOCKS, ceux
 * relevés sur le tileset, et ceux que l'atlas recolore (paintValley, assets/atlas.ts) : le tileset n'a
 * ni cerisier, ni grille de fer, ni cristal violet.
 */
export const VALLEY_ART = {
  /** La centrale à quatre cheminées (8 × 7 cases), et trois cuves. */
  plant: { ...gridSprite(0, 150, 8, 7, 8), depth: 52 } as SpriteDef,
  vats: { ...gridSprite(9, 150, 3, 2, 3), depth: 14 } as SpriteDef,
  /** La haie taillée : montant (haut, milieu, bas), quatre coins, traverse (gauche, milieu, droite). */
  hedge: {
    v: [t(13, 150), t(13, 151), t(13, 152)],
    tl: t(14, 150),
    tr: t(15, 150),
    bl: t(14, 151),
    br: t(15, 151),
    h: [t(14, 152), t(15, 152), t(16, 152)],
  },
  flowerBed: gridSprite(18, 150, 3, 2, 3),
  /** Deux cerisiers en fleur, peints par l'atlas d'après deux feuillus du tileset. */
  cherry: [sprite(0, 2528, 36, 45, 41), sprite(64, 2528, 56, 65, 60, 2)],
  /** Les champignons géants du Marais, violets (le tileset ne les a qu'en gris) : deux tailles. */
  mushrooms: [sprite(208, 2528, 16, 32, 31), sprite(224, 2528, 32, 64, 62, 2)],
  /** La clôture de bois repeinte en fer noir (le Cimetière) et en acier (la Centrale). */
  ironFence: { origin: t(9, 153) },
  steelFence: { origin: t(12, 153) },
  /** Les cristaux violets du Sanctuaire. */
  crystals: [{ ...sprite(144, 2528, 30, 29, 28, 2), glow: '190,130,255' }, { ...sprite(176, 2528, 16, 32, 31), glow: '190,130,255' }] as SpriteDef[],
  /** La grange au toit rouge du Pâturage. */
  barn: { ...sprite(861, 1390, 97, 112, 82, 5), depth: 36 } as SpriteDef,
  /** La coulée de lave, comme une cascade. */
  lavaFall: { ...sprite(949, 409, 40, 66, 65, 0), flow: true } as SpriteDef,
  /** Le portique de bois nu (l'arche du départ, sans son lierre) : l'entrée du dojo. */
  gate: sprite(1104, 1006, 62, 50, 49, 0),
  /** Voie ferrée : traverse horizontale (deux rangées) et verticale (deux colonnes). */
  rails: { h: [t(70, 56), t(70, 57)], v: [t(67, 57), t(68, 57)] },
  /** Passerelles de planches : lattes en travers d'un passage nord-sud, d'un passage est-ouest. */
  planks: { ns: t(39, 57), ew: t(36, 57) },
  /** Le dessus des falaises de roche : le sol de la montagne, et celui du volcan. */
  rock: t(8, 33),
  darkRock: t(65, 33),
  /** Les galets clairs (LANE.paleCobble) repeints : en pierre violette pour les Ténèbres et le Cimetière, en pierre bleue pour les dragons. */
  paving: { dark: [t(56, 176), t(57, 176), t(58, 176), t(59, 176)], dragon: [t(56, 177), t(57, 177), t(58, 177), t(59, 177)] },
  /** Cercles runiques de 3 × 3 cases, à plat, sous une urne. */
  circles: { dark: t(46, 174), psychic: t(49, 174), dragon: t(52, 174) },
  /** Les cailloux des grottes (CAVE.pebbles), en pierre brune : bleus, ils juraient sur le sable et la terre. */
  pebbles: [{ rect: [1088, 2784, 13, 12], foot: 11, trunk: 0 }, { rect: [1104, 2784, 10, 8], foot: 7, trunk: 0 }] as SpriteDef[],
  /** Les gemmes du trésor des dragons (Caves.png) : elles brillent, on marche dessus. */
  gems: ['255,110,80', '255,215,80', '110,255,110', '130,230,255', '160,140,255', '200,110,255'].map((glow, i) => ({ rect: [896 + i * 16, 2784, 16, 16], foot: 13, trunk: 0, glow })) as SpriteDef[],
} as const;

/**
 * Les urnes à nectar du vallon, une par type (14 décembre 2026). Le joueur les a fait peindre par Gemini
 * (ASSETS-GEMINI.md : « il faudrait faire vraiment un truc plus unique pour les urnes »). Ses deux planches
 * de 2000 × 1500, l'une pleine, l'autre vide (« comme ça, tu t'embêtes pas à redessiner dessus »), ont été ramenées à
 * la grille du jeu, 20 × 28 px par urne (28 × 39 d'abord : « est-ce qu'on peut réduire la taille des urnes », elles
 * dépassaient les Pokémon), dans assets/valley/urns.png : une colonne de 24 px par type, dans l'ordre de ses
 * planches. Les pleines ont deux rangées de plus en haut : la flamme du Spectre et les bulles du Poison dépassent du col.
 */
export const URN_SHEET = '/game/assets/valley/urns.png';
export const URN_TOP = 174 * TILE;
const URN_ORDER = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'] as const;
/** La lueur de chaque nectar, dans le col et autour de l'urne. */
export const URN_GLOW: Record<(typeof URN_ORDER)[number], string> = {
  fire: '255,130,40', water: '70,220,230', grass: '120,235,90', electric: '255,226,80', ice: '130,210,255', rock: '235,170,70',
  ground: '235,180,110', poison: '205,90,240', psychic: '255,90,200', ghost: '110,220,255', dark: '200,50,130', steel: '255,200,130',
  dragon: '255,130,70', fairy: '255,180,220', flying: '110,220,255', bug: '255,190,60', fighting: '255,170,70', normal: '255,210,130',
};
/** Chaque urne, pleine (`lit`, qui luit la nuit) ou vide. */
export const URNS = Object.fromEntries(
  URN_ORDER.map((type, i) => [type, { lit: { ...sprite(i * 24 + 2, URN_TOP, 20, 30, 29, 1), glow: URN_GLOW[type] }, empty: sprite(i * 24 + 2, URN_TOP + 31, 20, 28, 27, 1) }]),
) as Record<(typeof URN_ORDER)[number], { lit: SpriteDef; empty: SpriteDef }>;

/**
 * Les planches du joueur, peintes par Gemini d'après ASSETS-GEMINI.md (14 décembre 2026) : le sanctuaire des Ténèbres,
 * celui des Psy, le Nid du dragon et les dix-huit nids. Découpées et ramenées à l'échelle des Pokémon dans
 * assets/valley/, elles se rangent côte à côte sous l'atlas (`x`, en px, dans les rangées 179 et suivantes).
 */
const PLATES_TOP = 179 * TILE;
export const PLATES = [
  { url: '/game/assets/valley/dark.png', x: 0, y: PLATES_TOP },
  { url: '/game/assets/valley/psychic.png', x: 416, y: PLATES_TOP },
  { url: '/game/assets/valley/dragon.png', x: 1024, y: PLATES_TOP },
  { url: '/game/assets/valley/nests.png', x: 0, y: PLATES_TOP + 128 },
  { url: '/game/assets/valley/decor.png', x: 1120, y: PLATES_TOP + 128 },
  { url: '/game/assets/valley/volcano.png', x: 0, y: PLATES_TOP + 328 },
  // (Calée sur les cases : le pont se pose case par case.)
  { url: '/game/assets/valley/bridge.png', x: 1552, y: PLATES_TOP + 336 },
  { url: '/game/assets/valley/volcanic.png', x: 1744, y: PLATES_TOP + 336 },
  // Les décors générés sur Gemini (scripts/gemini/pack.mjs), sous les sommets enneigés.
  { url: '/game/assets/valley/gemini.png', x: 0, y: 239 * TILE },
  // Les meubles des maisons d'habitat (scripts/gemini/meubles.mjs, world/houses.ts).
  { url: '/game/assets/valley/meubles.png', x: 0, y: 250 * TILE },
  // Les façades des maisons et leurs salles rondes (scripts/gemini/maisons.mjs, world/houses.ts).
  { url: '/game/assets/valley/maisons.png', x: 0, y: 286 * TILE },
] as const;
const plate = (n: number, x: number, w: number, h: number, foot: number, trunk: number, more: Partial<SpriteDef> = {}): SpriteDef => ({ ...sprite(PLATES[n].x + x, PLATES[n].y, w, h, foot, trunk), ...more });
/** Les images d'un décor animé, rangées côte à côte sur sa planche, tous les `step` px. */
const strip = (n: number, x: number, step: number, count: number): [number, number][] => Array.from({ length: count }, (_, i) => [PLATES[n].x + x + i * step, PLATES[n].y]);
/**
 * Les décors dans la DA d'Essentials, générés sur Gemini (22 décembre 2026, scripts/gemini/) : un pixel du dessin pour un
 * pixel du jeu. Les rectangles sont ceux qu'imprime pack.mjs.
 */
const berg = (x: number, w: number, h: number, fps: number, sink: number): SpriteDef =>
  plate(8, x, w, h, h - 2, 3, {
    rect: [PLATES[8].x + x, PLATES[8].y + 128, w, h],
    depth: 20,
    sink,
    anim: { steps: Array.from({ length: 4 }, (_, i): [number, number] => [PLATES[8].x + x + i * (w + 2), PLATES[8].y + 128]), fps },
  });
export const GEMINI_ART = {
  hay: plate(8, 0, 32, 24, 23, 2, { cast: 5 }),
  hut: plate(8, 51, 64, 57, 53, 4, { depth: 28, cast: 13 }),
  log: plate(8, 117, 64, 28, 25, 4, { cast: 6 }),
  stump: plate(8, 183, 64, 51, 48, 3, { depth: 20, cast: 9 }),
  mushroom: plate(8, 249, 32, 40, 39, 1, { cast: 6 }),
  cart: plate(8, 283, 29, 24, 23, 2, { cast: 4 }),
  mine: plate(8, 314, 64, 45, 44, 0),
  forge: plate(8, 380, 42, 80, 78, 3, { depth: 20, cast: 10, glow: '255,150,60', glowAt: [20, 68, 18] }),
  arch: plate(8, 424, 57, 64, 62, 0, { cast: 7 }),
  gateOpen: plate(8, 549, 80, 58, 56, 0, { cast: 5 }),
  tombs: [plate(8, 631, 13, 22, 21, 1, { cast: 3 }), plate(8, 646, 11, 22, 21, 1, { cast: 3 }), plate(8, 659, 15, 22, 21, 1, { cast: 3 }), plate(8, 676, 13, 22, 21, 1, { cast: 3 })],
  deadTree: plate(8, 691, 48, 62, 60, 1, { cast: 8 }),
  icebergs: [berg(0, 46, 38, 2.2, 10), berg(192, 52, 31, 1.8, 9), berg(408, 49, 35, 2, 10), berg(612, 34, 23, 2.6, 7)],
} as const;
/** Le sanctuaire des Ténèbres. (Son grain faisait 5 px juste : l'arche est au pixel près, le reste réduit de moitié.) */
export const DARK_ART = {
  /** L'arche en croissant de lune. `foot` : le pied de ses piliers, on marche sur ses marches ; valley.ts barre les piliers. */
  arch: plate(0, 0, 109, 127, 102, 0, { glow: '170,80,255', glowAt: [54, 52, 70] }),
  /** L'Absol d'obsidienne, tourné vers la gauche, puis vers la droite. */
  statues: [plate(0, 111, 36, 60, 59, 2, { glow: '255,50,50', glowAt: [10, 18, 7] }), plate(0, 149, 36, 60, 59, 2, { glow: '255,50,50', glowAt: [26, 18, 7] })],
  spire: plate(0, 187, 32, 62, 59, 2, { glow: '255,60,40', glowAt: [16, 32, 30] }),
  brazier: plate(0, 221, 40, 51, 48, 2, { glow: '190,90,255', glowAt: [20, 18, 46] }),
  tree: plate(0, 263, 83, 85, 82, 1, { glow: '255,70,60', glowAt: [59, 57, 32] }),
  altar: plate(0, 348, 46, 43, 42, 3, { glow: '190,110,255', glowAt: [23, 6, 28] }),
} as const;
/**
 * L'arche du Cimetière (18 décembre 2026, run/ghosttrial.ts) : celle des Ténèbres, ses runes et ses veines repeintes en feu
 * spectral (assets/atlas.ts, paintValley), dans la place libre à droite des Dragons. Derrière elle, la porte et la lune ;
 * sans lueur à elle : fermée, elle est éteinte.
 */
export const GHOST_ARCH: SpriteDef = sprite(1760, PLATES_TOP, 109, 127, 102, 0);
/** Le Sanctuaire psychique : le grand cristal sur son anneau, les colonnes à l'œil d'or et leurs sœurs brisées. */
export const PSYCHIC_ART = {
  /** L'anneau gravé seul : le cristal flotte au-dessus (14 décembre 2026 : « le cristal là qui flotte, tu peux le faire flotter un peu »). */
  ring: plate(1, 0, 78, 90, 88, 5, { depth: 30 }),
  crystal: plate(1, 80, 78, 90, 87, 0, { float: 2.6, glow: '190,110,255', glowAt: [39, 30, 58] }),
  column: plate(1, 160, 28, 74, 72, 2),
  broken: plate(1, 190, 28, 73, 71, 2),
  /** Le chapiteau et les éclats d'une colonne brisée, en lévitation au-dessus d'elle. */
  bits: plate(1, 220, 28, 73, 70, 0, { float: 1.4 }),
  /** La sphère armillaire, l'étoile mauve en son cœur. */
  sphere: plate(1, 250, 50, 59, 57, 1, { glow: '200,130,255', glowAt: [25, 21, 26] }),
  basin: plate(1, 302, 64, 47, 45, 4, { depth: 28, glow: '150,110,255', glowAt: [32, 18, 42], anim: { steps: strip(1, 302, 66, 4), fps: 5 } }),
  /** Le coussin : un petit Psy y dort (`CUSHION_TOP` px au-dessus du sol), on s'y assoit, on ne marche pas dessus. */
  cushion: plate(1, 566, 34, 24, 21, 2),
} as const;
export const CUSHION_TOP = 11;
/**
 * Le volcan du joueur (15 décembre 2026, « voilà tout ce qu'il faut pour le tileset du biome volcan ») : cinq images
 * Gemini, au grain de 7,8 px, ramenées au pixel du jeu dans assets/valley/volcanic.png. Son bassin de lave, découpé en un
 * jeu « blob » de 3 × 3 cases et ses quatre coins rentrants, tirés du profil de son bord (l'atlas le pose à la place de
 * BLOB.lava : la lave du vallon, des runs et des arènes) ; son sol de roche, 5 × 5 cases qui se raccordent (83 px chez
 * lui, 80 ici) ; sa texture de lave, 128 px, que render/lavaflow.ts anime ; ses vingt-cinq rochers, posés dans la lave.
 */
const VX = PLATES[7].x / TILE;
const VY = PLATES[7].y / TILE;
const ROCK_RECTS = [
  [12, 147, 15, 13], [50, 144, 20, 16], [89, 141, 22, 19], [128, 139, 24, 21], [166, 137, 27, 23],
  [8, 174, 23, 18], [46, 173, 28, 19], [84, 170, 32, 22], [124, 168, 32, 24], [162, 166, 35, 26],
  [7, 205, 26, 19], [44, 200, 31, 24], [83, 198, 34, 26], [123, 198, 33, 26], [161, 196, 37, 28],
  [4, 230, 31, 26], [43, 229, 33, 27], [83, 229, 34, 27], [122, 231, 36, 25], [162, 231, 35, 25],
  [8, 275, 23, 13], [45, 272, 29, 16], [86, 273, 28, 15], [125, 273, 29, 15], [168, 274, 24, 14],
] as const;
export const VOLCANIC = {
  blob: { origin: t(VX, VY), inner: t(VX, VY + 3) } as Blob,
  floor: Array.from({ length: 25 }, (_, i) => t(VX + 3 + (i % 5), VY + Math.floor(i / 5))),
  lava: [PLATES[7].x + 128, PLATES[7].y, 128, 128] as const,
  /**
   * La falaise de l'île du volcan : `BLOB.cliffDark` repeinte aux teintes de ce sol, le dessus évidé pour laisser voir la
   * roche (assets/atlas.ts, paintVolcanicCliff). Retour du 15 décembre 2026 : « la transition entre les falaises et le
   * sol du biome volcan se voit beaucoup trop ».
   */
  cliff: { origin: t(VX + 13, VY + 8), inner: t(VX + 13, VY + 11) } as Blob,
  /**
   * Le bord de mer sur cette roche : `BLOB.island` (du sable cerné d'écume), son sable évidé, ourlé de deux pixels de roche
   * mouillée (assets/atlas.ts, paintVolcanicShore). Là où la lave rejoint la mer, la roche va jusqu'à l'écume.
   */
  shore: { origin: t(VX + 3, VY + 5), inner: t(VX + 6, VY + 5) } as Blob,
  /** (Leur pied : le milieu de l'anneau de lave à leur base.) */
  rocks: ROCK_RECTS.map(([x, y, w, h]) => sprite(PLATES[7].x + x, PLATES[7].y + y, w, h, h - 3, 0)),
} as const;
/**
 * Le pont de pierre du joueur, sur la lave : à plat, de 12 × 6 cases dès `tile` (garde-corps du fond, deux rangées de
 * tablier, garde-corps de devant, son arche) ; `front`, le garde-corps de devant seul, passe devant qui le traverse.
 */
export const STONE_BRIDGE = {
  tile: t(PLATES[6].x / TILE, PLATES[6].y / TILE),
  cols: 12,
  rows: 6,
  /** Le tablier et ses deux garde-corps, posé comme un décor plat (valley.ts le décale d'une demi-case). */
  deck: sprite(PLATES[6].x, PLATES[6].y, 192, 96, 0, 0),
  front: { ...sprite(PLATES[6].x, PLATES[6].y + 96, 192, 96, 64, 0), over: true } as SpriteDef,
} as const;
/** Le Nid du dragon. */
export const DRAGON_ART = {
  /** Dracolosse en or patiné, tourné vers la gauche, puis vers la droite. */
  statues: [plate(2, 240, 58, 75, 73, 2), plate(2, 300, 58, 75, 73, 2)],
  skull: plate(2, 360, 66, 57, 53, 4, { depth: 20 }),
  hoard: plate(2, 428, 66, 51, 47, 3, { depth: 20, glow: '255,210,90', glowAt: [33, 22, 38] }),
  eggs: plate(2, 496, 44, 34, 31, 2),
  /** Le croc de roche, penché vers la gauche, puis vers la droite. */
  fangs: [plate(2, 542, 52, 71, 67, 3, { glow: '60,230,220', glowAt: [28, 38, 26] }), plate(2, 596, 52, 71, 67, 3, { glow: '60,230,220', glowAt: [24, 38, 26] })],
  /** Les colonnes du Sanctuaire, repeintes en pierre bleu nuit et or : « tu peux rajouter des colonnes aussi là, pour les dragons ». */
  column: plate(2, 650, 28, 74, 72, 2),
  /** (Les colonnes brisées flottent, comme celles du Sanctuaire : retour du 18 décembre 2026.) */
  broken: plate(2, 680, 28, 73, 71, 2, { float: 1.4 }),
} as const;
/** Les décors de sa planche du 14 décembre 2026 : la grange, la Centrale, la fontaine, le rapace, le portail du dojo. */
export const DECOR_ART = {
  barn: plate(4, 0, 108, 120, 118, 6, { depth: 44 }),
  tower: plate(4, 110, 64, 92, 88, 4, { depth: 30 }),
  pylon: plate(4, 176, 54, 100, 97, 3),
  statue: plate(4, 232, 70, 77, 75, 2, { depth: 20 }),
  /** `foot` : le pied de ses piliers ; on passe dessous (valley.ts barre les piliers). */
  gate: plate(4, 304, 104, 89, 86, 0),
  fountain: plate(4, 598, 88, 91, 88, 5, { depth: 44, anim: { steps: strip(4, 598, 90, 4), fps: 6 } }),
} as const;
/**
 * Le volcan (24 images) : il s'éveille (1 à 12), puis coule sans fin ; un cycle sur trois, il gicle (20 à 22).
 * Endormi tant que la Coulée de lave n'est pas bâtie.
 */
const cone = (i: number): [number, number] => [PLATES[5].x + (i % 8) * 192, PLATES[5].y + Math.floor(i / 8) * 152];
const CALM = [12, 13, 14, 15, 16, 17, 18, 22, 23];
/** (Au grain de sa planche, 190 px de large : le double d'une maison. À 150, il se perdait sur son île.) */
const CONE = [190, 150, 138, 10] as const;
export const VOLCANO = {
  asleep: { ...sprite(...cone(0), ...CONE), depth: 78 } as SpriteDef,
  awake: {
    ...sprite(...cone(12), ...CONE),
    depth: 78,
    glow: '255,120,40',
    glowAt: [95, 32, 80],
    anim: { steps: [...Array.from({ length: 12 }, (_, i) => cone(i)), ...CALM.map(cone), ...CALM.map(cone), ...Array.from({ length: 12 }, (_, i) => cone(12 + i))], fps: 5, loop: 12 },
  } as SpriteDef,
} as const;

/**
 * Les sommets enneigés qui ferment le sud de la Banquise (18 décembre 2026 : « au sud, c'est toute une montagne de neige qui empêche
 * de passer plus loin »). Le volcan du joueur, repeint en glace et en neige, son cratère refermé en pointe, sous trois hauteurs de
 * neige (assets/atlas.ts, paintSnowPeaks), dans les dix dernières rangées de l'atlas.
 */
export const SNOW_PEAKS: readonly SpriteDef[] = [0, 1, 2].map((i) => sprite(i * 192, 229 * TILE, 190, 150, 138, 10));

/**
 * Un nid : son fond, au sol, et son rebord avant, dessiné par-dessus celui qui y dort (14 décembre 2026, retour du joueur :
 * « souvent, les Pokémon, ils dépassent un peu des nids, c'est un peu chelou […] ils sont sur le rebord »). `at` : le
 * milieu du creux dans l'image (px), `r` : ses demi-axes.
 */
export interface Nest {
  base: SpriteDef;
  rim: SpriteDef | null;
  at: readonly [x: number, y: number];
  r: readonly [rx: number, ry: number];
}
/** (Le fond se trie par son haut : il passe sous tous ceux qui marchent dessus. Le rebord, juste devant le creux.) */
const nest = (n: number, x: number, y: number, w: number, h: number, rim: readonly [x: number, y: number] | null, at: readonly [number, number], r: readonly [number, number]): Nest => ({
  base: { ...sprite(PLATES[n].x + x, PLATES[n].y + y, w, h, 3, 0) },
  rim: rim && { ...sprite(PLATES[n].x + rim[0], PLATES[n].y + rim[1], w, h, Math.round(at[1] + r[1] + 1), 0), over: true },
  at,
  r,
});
/** Le nid géant du dragon, et celui de branches du Perchoir. */
export const GREAT_NESTS = {
  dragon: nest(2, 0, 0, 118, 96, [120, 0], [58, 42], [32, 21]),
  flying: nest(4, 410, 0, 92, 69, [504, 0], [45.9, 30.8], [25.6, 15.3]),
} as const;

/** Les machines de la Centrale du vallon (run/camp.ts), recopiées par ESSENTIALS_BLOCKS. */
export const POWER_PLANT = {
  /** Le générateur à bobines (2 × 3 cases). */
  generator: gridSprite(124, 17, 2, 3, 2),
  /** Le réacteur au dôme et au bouton rouge (2 × 3 cases). */
  reactor: gridSprite(127, 17, 2, 3, 2),
  /** La grande turbine sous son capot (3 × 4 cases). */
  turbine: gridSprite(129, 16, 3, 4, 3),
  /** Les pupitres de l'usine : l'armoire à voyants, l'oscilloscope et ses manettes ; les caisses jaunes, une puis deux. */
  consoles: [gridSprite(124, 21, 1, 2, 1), gridSprite(125, 21, 1, 2, 1), gridSprite(126, 21, 1, 2, 1)],
  cases: [gridSprite(129, 20, 1, 1, 1), gridSprite(130, 20, 1, 2, 1)],
  /** Deux bonbonnes de gaz l'une sur l'autre (1 × 3 cases). */
  tanks: gridSprite(127, 20, 1, 3, 1),
} as const;

/**
 * Le nid de chaque type (14 décembre 2026 : « il faut adapter chaque tatami pour chaque type », puis « les tatamis, ils
 * rendent un peu chelou dans l'intégration ») : la planche du joueur, 60 px de large, et 48 px là où la place manque.
 * Pour chacun, dans l'ordre de sa planche : la hauteur de l'image, le milieu du creux, ses demi-axes, en grand puis en petit.
 */
const HOLLOWS = [
  [[40, 31, 15, 15.4, 9.2], [32, 24.8, 12, 12.3, 7.3]], [[45, 30.7, 20.6, 15.6, 8.8], [36, 24.6, 16.5, 12.5, 7.1]], [[47, 30.5, 24, 16.3, 9.4], [37, 24.4, 19.2, 13, 7.5]],
  [[44, 31, 20.8, 14, 8.1], [35, 24.8, 16.6, 11.2, 6.4]], [[44, 30.1, 17.1, 16.1, 10.3], [35, 24.1, 13.7, 12.9, 8.2]], [[43, 30.4, 19.3, 13, 7.6], [34, 24.3, 15.4, 10.4, 6]],
  [[44, 30, 17.3, 18.3, 11.5], [35, 24, 13.8, 14.7, 9.2]], [[47, 29.8, 23, 16.1, 8], [38, 23.8, 18.4, 12.8, 6.4]], [[44, 30.3, 19.1, 15.7, 8.5], [35, 24.3, 15.3, 12.6, 6.8]],
  [[49, 30.3, 22.9, 18.4, 10.2], [39, 24.2, 18.3, 14.7, 8.2]], [[46, 30, 21.8, 15.1, 8.8], [37, 24, 17.5, 12.1, 7]], [[47, 30.1, 21.6, 14.1, 7.9], [37, 24.1, 17.3, 11.3, 6.3]],
  [[44, 30, 20.1, 15.5, 8.7], [36, 24, 16.1, 12.4, 7]], [[47, 29.7, 23.4, 16.4, 9.5], [38, 23.7, 18.7, 13.1, 7.6]], [[47, 29.9, 22.8, 15.1, 8.8], [38, 23.9, 18.2, 12, 7]],
  [[48, 31.1, 20.1, 15.6, 9.7], [38, 24.8, 16.1, 12.5, 7.8]], [[47, 30.2, 22.9, 16.7, 10], [38, 24.2, 18.3, 13.3, 8]], [[47, 30.8, 22.6, 15.5, 8.7], [38, 24.7, 18, 12.4, 7]],
] as const;
export const BEDS = Object.fromEntries(
  (['fire', 'water', 'grass', 'electric', 'ice', 'rock', 'ground', 'poison', 'psychic', 'ghost', 'dark', 'steel', 'dragon', 'fairy', 'flying', 'bug', 'fighting', 'normal'] as const).map((type, i) => [
    type,
    // (La toile du Spectre n'a pas de rebord : on dort dessus.)
    HOLLOWS[i].map(([h, x, y, rx, ry], small) => nest(3, i * 62, small ? 104 : 0, small ? 48 : 60, h, type === 'ghost' ? null : [i * 62, small ? 149 : 52], [x, y], [rx, ry])),
  ]),
) as unknown as Record<keyof typeof URNS, readonly [big: Nest, small: Nest]>;

/**
 * Les stalagmites des pièges à pics (combat/fury.ts), une par roche : la pointe au-dessus du corps
 * (une stalagmite de deux cases de haut), et les éboulis qu'elle laisse en se brisant. Recopiées
 * de Caves.png par ESSENTIALS_BLOCKS.
 */
export type StoneKind = 'brown' | 'ice' | 'moss' | 'grey';
const stone = (c: number) => ({ tip: t(c + 1, 9), body: t(c + 1, 10), rubble: t(c, 10) });
export const STALAGMITES: Record<StoneKind, { tip: Tile; body: Tile; rubble: Tile }> = {
  brown: stone(130),
  ice: stone(132),
  moss: stone(134),
  grey: stone(136),
};
/**
 * Une stalagmite debout d'un seul sprite (sa pointe est juste au-dessus de son corps dans l'atlas) :
 * l'Éboulis du vallon des habitats (run/camp.ts, 8 décembre 2026). Elle bloque sa case.
 */
export const stalagmiteSprite = (kind: StoneKind): SpriteDef => ({
  rect: [STALAGMITES[kind].tip[0] * TILE, STALAGMITES[kind].tip[1] * TILE, TILE, 2 * TILE],
  foot: 2 * TILE - 1,
  trunk: 1,
});

/**
 * Décors de sol des salles spéciales, pris dans Essentials (retour de test du 16 novembre
 * 2026 : pas de décor dessiné à la main) : coin haut-gauche dans l'atlas, taille en cases.
 */
export const DOJO_MAT = { tile: t(123, 0), w: 3, h: 2 } as const;
export const ALTAR_CIRCLE = { tile: t(126, 0), w: 3, h: 3 } as const;
export const ALTAR_FLOOR = { tile: t(129, 0), w: 4, h: 4 } as const;
/**
 * La Poké Ball des arènes en plein air (retours de test du 17 novembre 2026) : tracée dans le sol
 * du biome, le liseré de l'emblème de l'arène du Village (GYM.emblem) changé en trait gravé par
 * l'atlas (assets/atlas.ts, composeBall).
 */
export const ARENA_BALL = { tile: t(137, 0), w: 3, h: 4 } as const;
/** Objets de l'Autel, dans les cases d'atlas des gargouilles (un sprite = une colonne). */
export const ALTAR_PROPS = {
  /** Gargouille sur haute colonne (3 cases). */
  tall: sprite(133 * TILE, 0, TILE, 3 * TILE, 3 * TILE - 1, 1),
  /** Gargouilles sur socle (2 cases). */
  statues: [sprite(134 * TILE, TILE, TILE, 2 * TILE, 2 * TILE - 1, 1), sprite(135 * TILE, TILE, TILE, 2 * TILE, 2 * TILE - 1, 1)],
  /** Urnes, dorée et violette. */
  urns: [sprite(136 * TILE, TILE, TILE, TILE, TILE - 1, 1), sprite(136 * TILE, 2 * TILE, TILE, TILE, TILE - 1, 1)],
};
/**
 * Les stèles gravées du tileset (9 décembre 2026, « des tombes » au Cimetière) : la bleue et la grise
 * à plaque dorée, deux cases de large, posées parmi les meubles de ville (vers 1410,947).
 */
export const GRAVES: readonly SpriteDef[] = [sprite(1410, 947, 29, 29, 27, 2), sprite(1441, 947, 30, 30, 28, 2)];
/** La salle d'entraînement au toit rouge du tileset, derrière le tatami du Dojo. */
export const DOJO_HALL: SpriteDef = { rect: [208, 2111, 96, 80], foot: 79, trunk: 5, depth: 40 };

/**
 * Fontaine de place (retour de test : la fontaine peinte au pixel était « trop
 * chelou ») : le bassin rond d'Essentials (3 × 3 cases) et son jet, l'autotile
 * Fountain1 dont l'atlas compose les 5 images (une colonne de 1 × 2 cases,
 * posée sur la colonne du milieu du bassin). Le reflet descend le long du jet.
 */
export const FOUNTAIN = {
  basin: t(112, 0),
  w: 3,
  h: 3,
  /** Images du jet (case du haut ; celle du bas est juste dessous). */
  jet: [t(115, 0), t(116, 0), t(117, 0), t(118, 0), t(119, 0)] as readonly Tile[],
  /** Décalage du jet dans le bassin (cases). */
  jetDx: 1,
  /** Durée d'une image (s) : RPG Maker XP fait tourner ses autotiles à 0,4 s ; un peu plus vif ici. */
  frameTime: 0.25,
} as const;

/** Case d'une tuile du jeu d'arène, d'après sa place dans Gyms interior.png. */
const gym = (c: number, r: number): Tile => t(112 + c, 3 + r - 74);

/**
 * L'arène d'intérieur du champion du Village (world/arena.ts, buildGym) : les
 * murs de bois et le terrain jaune à emblème Poké Ball d'Essentials (les
 * arènes de la 4e génération). Chaque tuile se pose par `world.paving`.
 */
export const GYM = {
  /** Le noir autour de la salle, comme hors des murs dans les jeux (peint par l'atlas). */
  void: t(120, 0),
  floor: gym(6, 80),
  /** Le même sol, assombri : la rangée au pied du mur nord, dans son ombre. */
  shade: gym(1, 83),
  /** Dessus du mur, contre le noir. */
  cap: gym(3, 74),
  /**
   * Façade du mur nord sur deux rangées, motif de 3 cases (lambris et appliques) : les
   * colonnes 0-2 se raccordent sans couture (0 → 1 → 2 → 0) ; la 3e porte déjà le
   * chambranle de la porte d'Essentials, on la laisse.
   */
  face: [
    [gym(0, 75), gym(1, 75), gym(2, 75)],
    [gym(0, 76), gym(1, 76), gym(2, 76)],
  ] as readonly (readonly Tile[])[],
  /** Murs latéraux vus de dessus (le bois à gauche, à droite), nu puis à applique. */
  wallL: [gym(0, 77), gym(0, 78)] as readonly Tile[],
  wallR: [gym(2, 77), gym(2, 78)] as readonly Tile[],
  /** Cadre du terrain (liseré blanc, coins à plot vert). */
  frame: { tl: gym(5, 79), t: gym(6, 79), tr: gym(7, 79), l: gym(5, 80), r: gym(7, 80), bl: gym(5, 81), b: gym(6, 81), br: gym(7, 81) },
  /**
   * Ligne médiane : elle court à cheval sur deux rangées (un pixel de chaque
   * côté). Bords gauche et droit d'Essentials ; entre eux, le sol nu avec la
   * ligne, composé par l'atlas à partir de ces bords (Essentials n'a pas cette tuile).
   */
  midL: [gym(0, 80), gym(0, 81)] as readonly Tile[],
  midR: [gym(4, 80), gym(4, 81)] as readonly Tile[],
  mid: [t(121, 0), t(121, 1)] as readonly Tile[],
  /** Emblème Poké Ball au centre (3 × 4 cases, la ligne médiane entre la 2e et la 3e rangée). */
  emblem: [79, 80, 81, 82].map((r) => [gym(1, r), gym(2, r), gym(3, r)]) as readonly (readonly Tile[])[],
  /** Paillasson de l'entrée (3 × 2 cases) : la rangée du bas déborde sur le noir. */
  mat: [
    [t(120, 3), t(121, 3), t(122, 3)],
    [t(120, 4), t(121, 4), t(122, 4)],
  ] as readonly (readonly Tile[])[],
} as const;

/** Les quatre cases (motif de 2 × 2, comme LANE.paleCobble) d'une rangée de l'atlas, à partir de la colonne c. */
const cobbleRow = (c: number, r: number): readonly Tile[] => [t(c, r), t(c + 1, r), t(c + 2, r), t(c + 3, r)];

/**
 * La tour du temple (world/arena.ts, decorateTemple). Retour du 7 décembre 2026, après les étages
 * bâtis comme des arènes de plein air : « je ferais bien encore le décor tour qu'il y avait avant,
 * mais du coup chaque décor tour pour chaque biome : t'as un biome, mais faut toujours voir qu'on
 * est dans la tour ». Le dallage du hall (LANE.paleCobble) reste celui de toute la tour, mais
 * l'atlas le recolore aux couleurs de chaque étage (assets/atlas.ts, paintTower) : la même pierre,
 * glacée, moussue, de basalte, de grès ocre. Au fond, l'escalier vers l'étage d'au-dessus.
 */
export const TOWER = {
  /** Le dallage de chaque étage, dans des cases vides de l'atlas (une rangée par étage). */
  floors: {
    glace: cobbleRow(126, 9),
    prairie: cobbleRow(126, 10),
    volcan: cobbleRow(126, 11),
    automne: cobbleRow(126, 12),
  },
  /**
   * Leurs teintes, de la plus sombre à la plus claire : la luminosité du dallage d'origine (des
   * galets pâles, de faible contraste) s'y répartit. Des teintes proches, pour garder la douceur
   * du dallage du hall : seule la couleur change.
   */
  palettes: {
    glace: ['#6f97b8', '#a6c9e0', '#cfe6f3', '#effafe'],
    prairie: ['#6f8a58', '#9db57e', '#c3d4a2', '#e2ebca'],
    volcan: ['#2a2224', '#3e3230', '#56443c', '#6e584a'],
    automne: ['#8a6634', '#b08a44', '#d0ac5e', '#e8cc86'],
  },
  /**
   * L'escalier qui monte à l'étage suivant (6 × 4 cases, recopié de Graveyard tower interior par
   * ESSENTIALS_BLOCKS, passé au gris par l'atlas) : on le voit au fond de chaque étage, à la place
   * de l'autel du hall. La rampe fait 70 px de large au milieu du rectangle : il bloque 5 cases.
   */
  stairs: { rect: [120 * TILE, 5 * TILE, 6 * TILE, 4 * TILE], foot: 4 * TILE - 1, trunk: 5 } as SpriteDef,
  /** Les teintes de pierre grise de l'escalier (l'original est mauve, celui de la tour de Lavanville). */
  stairsPalette: ['#3c3a44', '#6c6a76', '#a4a2ac', '#d4d2d8', '#f4f2f4'],
} as const;

export const PROPS = {
  // (3,20) et (3,21) servent d'herbe haute : la fougère décorative n'en garde qu'une autre.
  fern: [gridSprite(7, 22, 1, 1)],
  leafy: [gridSprite(8, 22, 1, 1), gridSprite(9, 22, 1, 1), gridSprite(3, 23, 1, 1), gridSprite(4, 23, 1, 1)],
  mushrooms: [gridSprite(3, 22, 1, 1), gridSprite(4, 22, 1, 1), gridSprite(26, 20, 1, 1)],
  tallMushroom: [gridSprite(4, 12, 1, 2)],
  /** Roseaux sur 2 cases (24-25, 20-21) + une touffe basse (26,21) : n'en poser qu'une case les coupait. */
  reeds: [grass(gridSprite(24, 20, 1, 2)), grass(gridSprite(25, 20, 1, 2)), grass(gridSprite(26, 21, 1, 1))],
  /** Touffes hautes sur 2 cases (verte, olive) : n'en poser qu'une case les coupait. */
  bunches: [grass(gridSprite(16, 20, 1, 2)), grass(gridSprite(17, 20, 1, 2))],
  sprouts: [gridSprite(18, 20, 1, 1), gridSprite(19, 22, 1, 1), gridSprite(19, 23, 1, 1)],
  log: [gridSprite(1, 12, 2, 1, 2)],
  stump: [gridSprite(3, 12, 1, 1, 1), gridSprite(6, 12, 1, 1, 1)],
  // Seulement les rochers « de terre » : les gris cerclés de bleu clair (22-25, 39-42) sont des
  // rochers dans l'eau, et la boule blanche (24,37) est de la neige.
  rockSmall: [gridSprite(22, 37, 1, 1, 1), gridSprite(22, 38, 1, 1, 1)],
  boulder: [gridSprite(22, 41, 2, 2, 2), gridSprite(26, 41, 2, 2, 2)],
  cactus: [sprite(616, 145, 32, 47, 43)],
  /** Montagne glacée : rocher coiffé de neige, boule de neige, gros rocher enneigé. */
  snowRocks: [gridSprite(23, 37, 1, 1, 1), gridSprite(24, 37, 1, 1, 1)],
  snowBoulder: [gridSprite(22, 43, 2, 2, 2)],
  /** Rochers pâles (gris et vert d'eau), gros et petits. */
  paleRocks: [gridSprite(56, 39, 2, 2, 2), gridSprite(58, 39, 2, 2, 2)],
  paleStones: [gridSprite(56, 41, 1, 1, 1), gridSprite(57, 41, 1, 1, 1), gridSprite(58, 41, 1, 1, 1), gridSprite(59, 41, 1, 1, 1)],
  /** Cristaux de glace bleus : ils luisent la nuit, comme ceux des grottes. */
  iceCrystals: [{ ...gridSprite(67, 38, 1, 1, 1), glow: '150,220,255' }, { ...gridSprite(68, 38, 1, 2, 1), glow: '150,220,255' }],
  /** Rochers qui émergent de l'eau (cerclés d'écume) : gros et petit. */
  waterRocks: [gridSprite(22, 39, 2, 2, 2), gridSprite(23, 38, 1, 1, 1)],
};

/** Mer : eau unie (sous les îlots de l'Océan) et vagues dont la dernière rangée déferle en écume vers le sud. */
export const SEA = {
  calm: t(11, 26),
  /** Eau unie peinte au chargement (cf. atlas.ts), même teinte que l'eau qui cerne les îlots. */
  flat: t(27, 22),
  /** Colonnes 55-56, rangées 25-27 : houle ; rangée 28 : ressac blanc sur le sable. */
  waves: [t(55, 25), t(56, 26), t(55, 27)],
  surf: [t(55, 28), t(56, 28)],
} as const;

// ── Bâtiments ───────────────────────────────────────────────────────────
// Rectangles relevés sur la planche, ombre portée comprise. La base bloque
// sur toute la largeur du mur ; le toit, lui, se traverse par-derrière.
// `door` : position de la porte, relevée à l'œil sur chaque modèle (souvent
// décentrée, à gauche) : c'est elle, pas le milieu du toit, qui fait face à la rue.
const building = (x: number, y: number, w: number, h: number, foot: number, door: number): SpriteDef => ({
  rect: [x, y, w, h],
  foot,
  trunk: Math.max(2, Math.round((w - 18) / TILE)),
  depth: 44,
  door,
});

/** Clôture en cadre 3×3 : coins, côtés horizontaux (haut/bas) et verticaux (gauche/droite). */
export interface FenceSet {
  origin: Tile;
}
export const FENCES = {
  white: { origin: t(74, 62) },
  wood: { origin: t(74, 65) },
} satisfies Record<string, FenceSet>;

/**
 * Styles de village : une famille de maisons de même forme (simple et double,
 * plusieurs couleurs), leur Centre Pokémon et leur Boutique, et l'habillage
 * assorti. Chaque village tire un style : deux villages ne se ressemblent pas,
 * mais les maisons d'un même village vont ensemble.
 */
export interface TownStyle {
  name: string;
  houses: SpriteDef[];
  center: SpriteDef;
  mart: SpriteDef;
  /** Rues (rectangulaires) et place centrale. */
  street: Tile;
  plaza: Tile;
  fence: FenceSet;
}

const CLASSIC_CENTER = building(561, 1090, 88, 118, 94, 40);
const CLASSIC_MART = building(660, 1104, 74, 94, 80, 18);

export const TOWN_STYLES: TownStyle[] = [
  {
    name: 'Chalets',
    // Chalets à cheminée, rouges et bleus, simples et doubles.
    houses: [building(548, 1245, 82, 111, 83, 19), building(548, 1389, 82, 111, 83, 14), building(643, 1253, 106, 98, 89, 22), building(643, 1397, 106, 98, 89, 19)],
    center: CLASSIC_CENTER,
    mart: CLASSIC_MART,
    street: EXTRA.brickGrey.to,
    plaza: PLAZA_TILES.herringGold,
    fence: FENCES.white,
  },
  {
    name: 'Longères',
    // Longères à toit plat, vertes et rouges, simples et doubles.
    houses: [building(765, 1246, 79, 107, 82, 22), building(861, 1246, 97, 107, 82, 41), building(765, 1390, 79, 107, 82, 22), building(861, 1390, 97, 107, 82, 41)],
    center: building(929, 1112, 87, 91, 72, 37),
    mart: building(1024, 1113, 73, 90, 71, 12),
    street: EXTRA.brickBeige.to,
    plaza: PLAZA_TILES.herringGrey,
    fence: FENCES.wood,
  },
  {
    name: 'Pignons',
    // Maisons hautes à pignon, orange, bleues et vertes.
    houses: [
      building(1152, 1230, 72, 130, 98, 22),
      building(1232, 1241, 73, 112, 86, 19),
      building(1312, 1241, 73, 112, 86, 21),
      building(1392, 1245, 73, 106, 82, 22),
      building(1152, 1374, 72, 130, 98, 20),
      building(1232, 1386, 73, 111, 86, 20),
      building(1312, 1386, 73, 111, 86, 20),
      building(1392, 1390, 73, 105, 82, 20),
    ],
    center: building(1280, 1103, 90, 115, 84, 40),
    mart: building(1377, 1124, 69, 81, 63, 22),
    street: EXTRA.whitePath.to,
    plaza: EXTRA.herringLight.to,
    fence: FENCES.white,
  },
  {
    name: 'Cottages',
    // Cottages roses et orange à lucarne.
    houses: [building(1760, 1393, 74, 110, 81, 22), building(1840, 1393, 73, 110, 81, 37), building(1920, 1394, 75, 109, 81, 39), building(2000, 1394, 74, 109, 81, 37)],
    center: CLASSIC_CENTER,
    mart: CLASSIC_MART,
    street: EXTRA.brickGrey.to,
    plaza: EXTRA.herringLight.to,
    fence: FENCES.white,
  },
  {
    name: 'Chaumières',
    // Hameau rustique : chaumières et huttes rondes (la terre battue est réservée aux allées).
    houses: [building(547, 1541, 79, 123, 91, 18), building(648, 1541, 78, 123, 91, 47), building(743, 1540, 125, 124, 92, 64), building(1258, 1559, 66, 85, 71, 29)],
    center: CLASSIC_CENTER,
    mart: CLASSIC_MART,
    street: EXTRA.brickBeige.to,
    plaza: PLAZA_TILES.herringGold,
    fence: FENCES.wood,
  },
];

/** Décor de ville (rectangles relevés sur la planche, ombre comprise). */
export const TOWN_DECOR = {
  /** Massifs fleuris rouges et bleus. */
  bushes: [sprite(1312, 712, 16, 26, 25), sprite(1328, 712, 16, 26, 25)],
  /** Bacs à plantes de 3 cases : garni, en pousses, vide. */
  planters: [sprite(1314, 738, 46, 30, 28, 3), sprite(1362, 777, 46, 23, 21, 3), sprite(1314, 777, 46, 23, 21, 3)],
  pots: [sprite(1362, 738, 14, 30, 28), sprite(1378, 749, 14, 19, 17), sprite(1394, 750, 14, 18, 16)],
  /** Hortensias bleus et roses (3 cases). */
  hydrangeas: [sprite(1410, 706, 44, 29, 29, 0), sprite(1410, 738, 44, 29, 29, 0)],
  /** Massif de tournesols (3 × 3 cases) et tournesol seul (1 × 2,5 cases). */
  sunflowers: sprite(1408, 768, 48, 48, 47, 3),
  sunflower: sprite(1456, 776, 16, 40, 39),
  /** Le même, semé en champ : il ondule au vent, on le traverse (le champ de tournesols du potager). */
  sunflowerField: grass(sprite(1456, 776, 16, 40, 39, 0)),
  /** Bac vide, où l'on plante nos fleurs pour en faire un bac fleuri. */
  planterEmpty: sprite(1314, 777, 46, 23, 21, 3),
  /** Panneau d'affichage (place), petit panneau de bois (devant les maisons), grand panneau (entrée du village). */
  board: sprite(1360, 808, 16, 24, 24),
  sign: gridSprite(88, 55, 1, 1, 1),
  townSign: gridSprite(84, 55, 2, 2, 2),
  /** Long banc jaune (3 cases) : le banc vert à dossier se lisait comme un panneau, un « kiosque ». */
  bench: sprite(1425, 850, 47, 13, 12, 3),
  statue: sprite(1357, 998, 23, 41, 40, 2),
  /** Pilier de pierre coiffé d'une Poké Ball (entrée de ville), table ronde de terrasse, petit tabouret de bois. */
  gatePost: sprite(1281, 927, 15, 33, 32, 1),
  cafeTable: sprite(1312, 831, 31, 27, 26, 2),
  /**
   * Petit siège jaune, assorti à la table ronde (le « tabouret » d'avant était
   * en fait un écriteau de bois : retour de test, « ça passe pas »).
   */
  seat: sprite(1409, 850, 15, 13, 12, 0),
  /** Grand panneau vert à plan (celui des parcs) : la carte des expéditions de Démolosse. */
  mapBoard: sprite(1362, 837, 46, 27, 26, 3),
  /** Deux caisses de bois empilées (les provisions du départ des missions). */
  crates: sprite(1409, 880, 15, 32, 31, 1),
};

/**
 * Mobilier d'intérieur (planche, vers 750 × 1030) : meubles bas à deux portes
 * et à tiroirs, haut buffet, bols de soupe, plateau de fioles. La buvette de
 * Kangourex en fait son comptoir (retour de test : l'étal rayé « ne fait pas
 * très bar »).
 */
export const BAR = {
  cabinets: [sprite(754, 1041, 12, 15, 14, 1), sprite(786, 1041, 12, 15, 14, 1)],
  dresser: sprite(770, 1029, 12, 27, 26, 1),
  bowls: [sprite(752, 1057, 16, 15, 14, 0), sprite(769, 1059, 14, 13, 12, 0), sprite(785, 1059, 14, 13, 12, 0)],
  tray: sprite(817, 1052, 15, 20, 19, 0),
};

/**
 * Accessoires du Repaire (planche relevée par composantes connexes) : torche
 * allumée, arche de lierre du départ, auvent rayé du tuteur, ordinateur et
 * borne de soin de l'équipe, stèles des améliorations, tonneaux, panneau
 * d'affichage, rondins et palissade.
 */
export const CAMP_PROPS = {
  torch: { ...sprite(1009, 1007, 14, 48, 47, 1), light: true } as SpriteDef,
  arch: sprite(1040, 1006, 62, 50, 49, 0),
  awning: sprite(496, 960, 64, 64, 62, 4),
  pc: sprite(1410, 947, 29, 29, 28, 2),
  healer: sprite(1393, 963, 15, 29, 28, 1),
  tablet: sprite(912, 896, 39, 60, 59, 2),
  barrels: [sprite(1393, 920, 15, 24, 23, 1), sprite(1409, 920, 15, 24, 23, 1)],
  board: sprite(1344, 888, 32, 24, 23, 2),
  logs: sprite(497, 880, 63, 17, 16, 4),
  palisade: sprite(496, 896, 64, 47, 46, 4),
  /** Tipi des dormeurs, hutte de chaume (l'équipe), hutte de mousse (l'étude d'Alakazam). `depth` : la base bloque sur 2 cases. */
  tepee: { ...sprite(463, 2118, 55, 73 + 17, 73, 3), depth: 26 } as SpriteDef,
  thatchHut: { ...sprite(1258, 1559, 66, 85, 71, 3), depth: 30 } as SpriteDef,
  mossHut: { ...sprite(1340, 1561, 71, 83, 71, 4), depth: 30 } as SpriteDef,
  /** Puits couvert de chaume. */
  well: { ...sprite(466, 1985, 48, 75, 62, 3), depth: 20 } as SpriteDef,
  /** Statue ailée (près de l'étude). */
  statue: sprite(155, 1985, 28, 66, 46, 1),
  /** Ponton de bois sur pilotis, avec son échelle : l'embarcadère du passeur. */
  jetty: { ...sprite(272, 785, 80, 87, 87, 5), depth: 58 } as SpriteDef,
  /** Ruines couvertes de lierre : le temple de l'île du lac. */
  ruins: { ...sprite(669, 2055, 121, 175, 136, 7), depth: 60 } as SpriteDef,
  /** Boîte aux lettres rouge : le poste du messager. */
  mailbox: sprite(1458, 890, 12, 22, 21, 1),
  stump: sprite(264, 197, 32, 30, 27, 2),
  /**
   * Petites pierres grises (les cailloux du relevé des rochers), en anneau
   * autour du feu de camp : le tileset n'a pas de foyer tout fait. Trois
   * variantes, pour que le cercle ne se répète pas ; traversables.
   */
  hearth: [sprite(897, 658, 15, 14, 13, 0), sprite(913, 659, 15, 13, 12, 0), sprite(897, 674, 15, 14, 13, 0)],
  /** Paillasse : carré de paille de 3 × 3 cases (cases 13-15, rangées 21-23), posée au sol. */
  hay: { col: 13, row: 21, size: 3 },
  /** Terre battue du terrain d'entraînement : 3 × 2 cases (cases 16-18, rangées 22-23). */
  dirt: { col: 16, row: 22, w: 3, h: 2 },
  /** Atelier du bâtisseur : la maison de bois sur pilotis, et son porche (ombre à droite comprise). */
  workshop: { ...sprite(706, 1825, 110, 128, 111, 5), depth: 40 } as SpriteDef,
  /** Chaumières de la clairière défrichée (celles du hameau rustique, TOWN_STYLES « Chaumières »). */
  cottages: [building(547, 1541, 79, 123, 91, 18), building(648, 1541, 78, 123, 91, 47)],
  /** Le hameau de l'est : la grande chaumière du hameau rustique, et un cottage orange à lucarne (TOWN_STYLES). */
  hamlet: [building(743, 1540, 125, 124, 92, 64), building(1840, 1393, 73, 110, 81, 37)],
  /** Atelier de l'artisan : la maison de briques aux outils croisés sur la porte (ajout, meta/crafting.ts). */
  atelier: building(265, 1810, 107, 130, 108, 48),
  /** Terre labourée du champ : un carré de 3 × 3 cases (cases 22-24, rangées 15-17), étiré par ses bords. */
  soil: { col: 22, row: 15 },
  /** Ce qui pousse dans le champ : deux pousses, un chou, une rosette ; traversables. */
  crops: [gridSprite(18, 20, 1, 1), gridSprite(19, 22, 1, 1), gridSprite(4, 23, 1, 1), gridSprite(7, 22, 1, 1)],
  /**
   * Les fleurs du potager, d'une case, par stade : semis, pousse, boutons
   * (blancs, bleus, roses), puis en fleur (blanches, orange, bleues).
   */
  garden: {
    seedling: gridSprite(19, 23, 1, 1),
    sprout: gridSprite(19, 22, 1, 1),
    buds: [gridSprite(10, 20, 1, 1), gridSprite(11, 20, 1, 1), gridSprite(12, 20, 1, 1)],
    blooms: [gridSprite(11, 21, 1, 1), gridSprite(12, 21, 1, 1), gridSprite(12, 22, 1, 1)],
    /** Fleurs seules des massifs (bleue, rose) et tournesol : les plantes rares. */
    blue: sprite(1457, 704, 14, 24, 23),
    pink: sprite(1457, 736, 14, 25, 24),
  },
};

/** Flamme du feu de camp : planche d'animation d'Essentials, cases de 192 px, base à 185 px. */
export const CAMPFIRE = { url: '/game/assets/essentials/animations/fire5.png', cell: 192, base: 185, frames: [2, 3, 4, 3] } as const;

/** Lampadaire sur 3 cases (tête, mât, socle). */
export const LAMP: SpriteDef = { ...gridSprite(37, 60, 1, 3, 1), light: true };

/** Coffre fermé (MapBase.tile_chest_closed), posé sur l'île du Lac. */
export const CHEST = gridSprite(88, 61, 1, 1, 1);
/** Le même, ouvert (couvercle relevé, intérieur gris) : un coffre de grotte déjà pillé. */
export const CHEST_OPEN = gridSprite(90, 61, 1, 1, 1);

/**
 * Grottes (planche relevée à la main, pixels) : les bouches creusées dans
 * une paroi, dont le trou noir s'ouvre en bas au centre — brune (Volcan…)
 * et coiffée d'herbe (Rocailleux, falaises herbeuses) —, la sortie baignée
 * de lumière qu'on voit de l'intérieur, et le mobilier souterrain : éclats
 * de cristal bleu qui luisent, gros cristal, éboulis et rochers.
 * `trunk` 0 sur les bouches : c'est la paroi derrière qui bloque, et le
 * joueur doit pouvoir s'avancer dans le trou.
 */
export const CAVE = {
  /** `snow` : la bouche coiffée de neige, à glaçons (Montagne glacée). */
  mouth: { rock: sprite(100, 600, 40, 40, 39, 0), grass: sprite(100, 648, 40, 40, 39, 0), snow: sprite(148, 648, 40, 40, 39, 0) },
  /** Le jour au bout du trou : une lueur pâle, qu'on repère de loin dans le noir. */
  exit: { ...sprite(20, 680, 40, 40, 39, 0), glow: '255,236,190' } as SpriteDef,
  shards: [
    { ...sprite(400, 610, 13, 14, 13, 0), glow: '110,190,255' },
    { ...sprite(384, 624, 15, 16, 15, 1), glow: '110,190,255' },
    { ...sprite(384, 641, 15, 15, 14, 1), glow: '110,190,255' },
  ] as SpriteDef[],
  pebbles: [sprite(400, 628, 13, 12, 11, 0), sprite(402, 647, 10, 8, 7, 0)],
  crystal: { ...sprite(417, 627, 30, 29, 28, 2), glow: '90,170,255' } as SpriteDef,
  rocks: [sprite(448, 656, 32, 32, 31, 2), sprite(484, 645, 24, 27, 26, 1), sprite(416, 657, 32, 31, 30, 2)],
  /**
   * La grille de la cellule du prisonnier : la palissade à claire-voie du
   * tileset (six barreaux de bois liés d'encre, jours transparents), 3 cases
   * de large. Ni le tileset ni Essentials n'ont de barreaux de prison ; on
   * l'emploie en herse, que run/cave.ts relève. `trunk` 0 : ce sont les cases
   * de la cellule que la grotte bloque, tant qu'elle est fermée.
   */
  bars: sprite(561, 896, 46, 48, 47, 0),
};

/** Monture Surf du jeu (assets/cs/surf.png) : 4 colonnes × 4 directions de 64 px. */
export const SURF = {
  url: '/game/assets/cs/surf.png',
  frame: 64,
  /** Lignes de la planche, cf. HubPlayer._SURF_ROWS. */
  rows: { down: 0, left: 1, right: 2, up: 3 },
  /** Dernière ligne opaque (pieds de la monture) et centre horizontal, mesurés sur la planche. */
  foot: 56,
  center: 32,
} as const;

/** Nénuphars posés sur l'eau (cuits dans le sol). */
// Variantes détourées : celles de la colonne 39-40 portent leur propre fond d'eau, d'une autre teinte.
export const LILIES = { pond: [t(67, 30), t(68, 29), t(68, 30)], swamp: [t(67, 30), t(68, 29)] } as const;
