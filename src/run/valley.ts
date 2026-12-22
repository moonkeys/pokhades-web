import { hash2 } from '../core/rng';
import { HABITATS, type Habitat, type PokeType } from '../meta/habitats';
import { blobTile, CAMP_X, cleanThin, useGrid, type AmbientZone, type WorldMap } from '../world/generate';
import { GEMINI_ART, GHOST_ARCH, ALTAR_PROPS, BEDS, BLOB, CAMP_PROPS, CAVE, CUSHION_TOP, DARK_ART, DECOR_ART, DOJO_HALL, DOJO_MAT, DRAGON_ART, FENCES, FLOWERS, GRAVES, GREAT_NESTS, GROUND, GYM, LAMP, LANE, LILIES, PLANT_ROOM, POWER_PLANT, PROPS, PSYCHIC_ART, SEA, SNOW_PEAKS, stalagmiteSprite, TALL_GRASS, TILE, TOWN_DECOR, TREES, URNS, VALLEY_ART, STONE_BRIDGE, VOLCANIC, VOLCANO, type Blob, type Nest, type SpriteDef, type Tile } from '../world/tiles';
import * as HOUSE from '../world/houses';
import { moat } from '../world/arena';
import type { Haunt } from './habits';
import type { Placer, Spot } from './placement';

// ── Le vallon des habitats, d'après le plan du joueur (14 décembre 2026) ─────────────────────────────
//
// Les versions d'avant (une grille de rectangles le 8 décembre, des zones libres tirées d'un bruit le 13)
// étaient dessinées par le code. Le joueur a demandé « juste le plan global, sans les nouveaux habitats […]
// je vais faire des annotations dessus pour te dire ce que je veux vraiment », puis l'a rendu, dessiné à
// l'échelle du jeu : ce fichier est ce plan, relevé case par case. Plus rien n'y est tiré au sort, que les
// petits décors semés dans chaque zone.
//
//   - à l'ouest, du nord au sud : le Pâturage et le Jardin côte à côte, le Tatami, la Falaise et le
//     Cimetière à son pied ; au milieu, le Sous-bois, la Mare à sa gauche, le Marais au sud ;
//   - au centre, une route pavée descend du lac à la neige ; à l'est de la route, la Fontaine, la Centrale,
//     puis la lave, son pont et son volcan ;
//   - à l'est, une montagne d'un seul tenant, par étages et par escaliers : la Mine au pied, l'Éboulis, le
//     Nid du dragon, et le Perchoir enneigé au sommet ; le Sanctuaire sur son flanc ouest ;
//   - au sud, le désert d'un bord à l'autre, la Dune sur son plateau, puis la plage ;
//   - au large, la Banquise, sur l'autre rive : on y va par un chemin de glace, en glissant ; une montagne de neige ferme le sud ;
//   - entre les deux et à l'est, l'océan, fermé au large par une ceinture de rochers. La lave s'y jette. « C'est pas grave si le hub n'est pas
//     un espace rectangulaire » : le pays a la forme de sa côte.
//
// Deux sortes de zones. Le relief (la montagne, la falaise, la lave, la dune, la banquise) est du paysage :
// il est là dès que le vallon s'ouvre, avec ses escaliers, et bâtir l'habitat le peuple. On peut donc aller
// partout, quel que soit l'ordre où l'on bâtit (avant, les étages se calculaient d'après les voisines bâties,
// et un vallon à moitié bâti sur quarante coupait la montagne). Les autres zones sont de la forêt, qu'on
// défriche en bâtissant, comme le reste du camp.
//
// Tout est en cases, compté depuis le feu de camp.

export const HUB = { x: CAMP_X, y: 19 } as const;

/** Une zone du plan : un rectangle (bord droit et bas exclus), un ovale ; `relief` : du paysage, là d'office. */
interface Zone {
  rect?: readonly [x0: number, y0: number, x1: number, y1: number];
  oval?: readonly [x: number, y: number, rx: number, ry: number];
  /** Un second rectangle, pour ce qu'aucune autre zone ne veut : un pays en équerre (la Dune, la Falaise). */
  more?: readonly [x0: number, y0: number, x1: number, y1: number];
  relief?: boolean;
  /** Ce que le bord ondule, en cases (0 : tiré au cordeau, pour ce qui est bâti). */
  wave?: number;
  /** Où planter le piquet « à bâtir », au bord du chemin. */
  sign: readonly [number, number];
}

/** Les zones, dans l'ordre où on les cherche : la première qui contient une case l'emporte. */
const ZONES: Record<PokeType, Zone> = {
  // (Et onze rangées de plus au sud, 22 décembre 2026 : « l'espace psy, il faudrait que tu l'agrandisses, on n'a pas de place du
  // tout ». Il n'y avait là que de la roche nue, au pied de la montagne.)
  psychic: { rect: [31, 31, 44.5, 49.5], more: [33, 49.5, 44.5, 60.5], relief: true, wave: 1, sign: [35.5, 59.6] },
  // (Jusqu'au coin nord-est, 18 décembre 2026 : « tu peux agrandir la surface qui va vers le nord-est et que ça finisse là ».)
  // (Et quatre rangées rendues au dragon, dont la terrasse remonte : 22 décembre 2026.)
  flying: { rect: [33, -1, 90, 27.6], more: [33, 27.6, 46, 31], relief: true, wave: 1, sign: [42.5, 32.8] },
  // (Le Nid du dragon prend cinq rangées à l'Éboulis : « la partie dragon, il faudra la faire plus grande ».)
  // (Puis la montagne déborde à l'est, 14 décembre 2026 : « l'espace des dragons est tout petit […] que ça déborde sur la
  // droite » ; sa terrasse passe de neuf cases de large à vingt-cinq.)
  dragon: { rect: [44.5, 27.6, 90, 48.5], relief: true, wave: 1, sign: [58.6, 51.6] },
  rock: { rect: [44.5, 48.5, 90, 59.5], relief: true, wave: 1, sign: [45.6, 61.6] },
  // (Et toute la plaine sous la Centrale, jusqu'à la lave, 21 décembre 2026, quatrième retour du joueur : « la zone des
  // Pokémon métalliques, elle est très petite », « décaler toutes les autres zones à droite encore plus vers la droite, et
  // agrandir la zone métallique », « une transition entre la zone électrique et la zone métallique ». Le volcan recule de
  // huit cases vers la mer ; la plaine de cendre devient le dépôt de la Mine de fer, que les rails relient à la galerie.)
  steel: { rect: [34, 59.5, 90, 70.5], more: [8, 70.5, 38, 106], relief: true, wave: 1, sign: [38.5, 62] },
  // (Et vers le nord-ouest, 21 décembre 2026 : « une plus grande ferme… elle s'étale vers le nord, mais surtout vers la
  // gauche ; tu la décales un peu gauche-nord ». La forêt de l'ouest devient un grand pré, le champ et le verger.)
  // (Encore, le soir même : « tu peux encore agrandir sur la gauche ». Le bord de la carte est à deux pas : la ferme descend
  // donc tout le long de l'ouest, jusqu'au sanctuaire de Noctali.)
  normal: { rect: [-47, 46, -26, 57], more: [-65, 34, -47, 77], sign: [-38.6, 60.6] },
  grass: { rect: [-23, 46, -1, 57], sign: [-10.4, 60.6] },
  fairy: { rect: [8, 46, 33, 62], sign: [18, 60.4] },
  fighting: { rect: [-47, 61, -26, 77], sign: [-26.6, 78.6] },
  // (Deux rangées de plus au sud, une à l'est, 22 décembre 2026 : « tu peux encore l'agrandir un peu, il est tout petit ». Et
  // l'usine et ses tours sont passées sur la clôture du nord : toute la cour est libre.)
  electric: { rect: [8, 66, 34, 86.8], sign: [9.4, 66.8] },
  fire: { rect: [38, 70.5, 70, 105.5], relief: true, wave: 1, sign: [34.5, 97.6] },
  // (Plus haute de quatre rangées, 18 décembre 2026 : « agrandir l'espèce de désert […] en largeur et pas forcément en longueur ».)
  // (Puis tout le sud de l'île, 18 décembre 2026 : « le coin avec le sable peut prendre toute la largeur […] c'est un désert qui mène
  // à la plage ».)
  ground: { rect: [11, 105.5, 62, 121], more: [-33, 115.5, 62, 140], relief: true, wave: 1, sign: [20.4, 123.4] },
  // (Deux fois plus large, « qu'ils s'étalent un peu plus sur la gauche », et le Cimetière juste à son pied, dans le même
  // axe : « qu'il se fasse une bonne jonction du coup avec le côté ténèbres et spectre ».)
  // (Et à l'est, la place de l'ancienne Mare, où il ne restait que de la forêt : « tu peux agrandir leur espace », 18 décembre 2026.)
  dark: { rect: [-62, 78.5, -39.5, 102], more: [-41, 81, -27.5, 102], relief: true, wave: 0.8, sign: [-44.4, 102.2] },
  // (Le lagon, au sud-ouest, à la place de la Banquise sous le Cimetière : « tu peux supprimer l'espèce de petit lac […] tu
  // remplaces par une plage et tout ce qu'il faut pour le Pokémon Eau », 18 décembre 2026. Sur la plage, jamais en forêt.)
  water: { rect: [-66, 123, -33, 140], relief: true, wave: 1, sign: [-31, 124.6] },
  // (Jusqu'au pré de l'est, 21 décembre 2026 : « j'aurais bien quand même une plus grande forêt ».)
  bug: { rect: [-22, 61, 5, 99], wave: 1.4, sign: [-14, 60.8] },
  ghost: { rect: [-61, 99, -28, 123], sign: [-38, 103.9] },
  poison: { rect: [-24, 101, 0, 115], wave: 0.8, sign: [1.4, 105.6] },
  // (De l'autre côté de l'océan, 18 décembre 2026 : « t'as une espèce de chemin de glace, tu glisses tout le long, tu traverses l'eau,
  // et là t'arrives sur la banquise. C'est encore plus logique ».)
  ice: { rect: [-80, 148, 100, 171], relief: true, wave: 1, sign: [9.6, 131.6] },
};
const ORDER = Object.keys(ZONES) as PokeType[];
/** Le sable clair de la plage : celui des îlots, dont les bords portent leur écume. */
const BEACH: Tile = [BLOB.island.origin[0] + 1, BLOB.island.origin[1] + 1];

/** Le milieu du décor de chaque zone, et le coin où flânent ses habitants (centre, demi-axes). */
const SPOTS: Record<PokeType, { at: readonly [number, number]; floor: readonly [x: number, y: number, rx: number, ry: number] }> = {
  psychic: { at: [37.5, 46], floor: [37.5, 49.4, 4, 1] },
  flying: { at: [52, 18.5], floor: [51.5, 20.4, 4, 0.8] },
  dragon: { at: [61.5, 38], floor: [61.5, 44.4, 7, 1.2] },
  rock: { at: [61, 54], floor: [60, 54, 8, 1.2] },
  steel: { at: [22, 94], floor: [22, 97.4, 6, 1.2] },
  normal: { at: [-36.5, 51.5], floor: [-38, 54, 5.5, 1.4] },
  grass: { at: [-12, 51.5], floor: [-12, 55.4, 8, 0.6] },
  fairy: { at: [20.5, 54], floor: [20.5, 58, 5, 0.8] },
  fighting: { at: [-36.5, 69], floor: [-36.5, 73.6, 7, 0.8] },
  electric: { at: [20, 75], floor: [19, 80, 6, 1] },
  fire: { at: [60, 88], floor: [48.5, 88, 1.4, 5] },
  ground: { at: [36, 111], floor: [34, 111.6, 9, 1.4] },
  dark: { at: [-50.5, 86], floor: [-48, 92.4, 7, 1.4] },
  // (Restés à l'ancienne Mare, les Eau flânaient au sec sur la Falaise : « encore des Pokémon qui n'ont pas été déplacés ».)
  water: { at: [-48.5, 129], floor: [-47, 125.3, 8, 0.8] },
  bug: { at: [-10.5, 78], floor: [-10.5, 78, 5, 3] },
  ghost: { at: [-45, 112], floor: [-42, 112.6, 9, 0.8] },
  poison: { at: [-12, 108], floor: [-12, 106.4, 5, 0.6] },
  ice: { at: [4, 162], floor: [-14, 156.6, 7, 0.9] },
};

/**
 * Les routes, là dès que le vallon s'ouvre : elles longent les zones, si bien qu'aucune n'en coupe une autre.
 * À l'ouest, le sentier qui contourne le lac depuis le coin du savant ; à l'est, celui qui passe au pied de la
 * montagne, par le Sanctuaire ; au milieu, le débarcadère de Lokhlass, devant la Fontaine.
 */
const DIRT: readonly (readonly (readonly [number, number])[])[] = [
  [[-20, 21], [-29, 24], [-36, 30], [-37, 37], [-33, 42], [-26.5, 45.4], [-24.4, 50], [-24.4, 58.8]],
  [[-41, 58.8], [-24.4, 58.8], [-10, 58.8], [2, 58.8]],
  [[-24.4, 58.8], [-24.4, 70], [-24.4, 80], [-21, 86], [-20.6, 94], [-25.6, 101], [-26, 108], [-26, 113.4]],
  [[-50, 102.2], [-41, 102.6], [-33, 102.2], [-25.6, 101]],
  [[-36.4, 77.6], [-36.4, 79.2], [-30, 79.6], [-24.4, 79]],
  [[18, 21], [26, 23], [32.4, 27], [34.2, 33], [35.6, 37]],
  [[20.5, 43.6], [20.5, 52], [20.5, 63.4]],
  [[3.5, 96], [3.5, 105], [3.5, 115]],
  [[5, 94.6], [9, 94.6]],
  [[2, 108], [-1.4, 108]],
  // Le village de la forêt (22 décembre 2026) : la ronde de la place, ses quatre chemins, et le pas de chaque porte (VILLAGE).
  [[-11.5, 74.6], [-8.2, 76], [-7.6, 78.4], [-9, 80.6], [-11.5, 81.4], [-14.2, 80.4], [-15.4, 78], [-14.6, 75.8], [-11.5, 74.6]],
  [[-12, 58.8], [-11, 65], [-12.2, 70], [-11.5, 74.6]],
  [[-7.6, 79.4], [-2, 80], [2, 80]],
  [[-24.4, 80], [-19, 79.4], [-15.4, 78.6]],
  [[-11.5, 81.4], [-10, 87], [-10.4, 93], [-8, 99.6]],
  [[-17, 73.8], [-15.6, 75], [-14.4, 76]],
  [[-6, 72.6], [-7, 74.4], [-8.4, 76]],
  [[-17, 85.2], [-13.6, 85.6], [-10.6, 85]],
  [[-4, 89.2], [-7, 89.8], [-10.2, 89.4]],
];
/** Les huttes du village, le pied de leur porte. (world/huts.ts, HUTS : ce qu'il y a dedans, dans le même ordre.) */
const VILLAGE: readonly (readonly [x: number, y: number])[] = [
  [-17, 73],
  [-6, 72],
  [-3, 79],
  [-17, 84.5],
  [-4, 88.5],
];
/**
 * Où se bâtissent les huttes de chaque habitat (le pied de leur porte), dans l'ordre d'achat. Choisies une à une (22 décembre
 * 2026, retour du joueur : « les huttes, tu les as vraiment mis à des endroits random, genre sur les chemins et tout. Ça va pas
 * du tout ») : adossées à un bord, la porte vers la place, hors des routes, des passages et du circuit de la course.
 */
const HUT_LOTS: Record<PokeType, readonly (readonly [x: number, y: number])[]> = {
  psychic: [[35.2, 57.5], [44, 57.5]],
  flying: [[76, 13.9], [54, 26]],
  dragon: [[79, 34], [79, 45.5]],
  rock: [[80, 53.6], [74, 53.6]],
  steel: [[72, 64], [78, 64]],
  normal: [[-54, 71.9], [-49, 71.9]],
  grass: [[-20, 56.9], [-4, 56.9]],
  fairy: [[12, 58.9], [29, 58.9]],
  fighting: [[-43, 73.9], [-30, 73.9]],
  electric: [[25, 80.9], [21, 85.5]],
  fire: [[51.6, 81.9], [65, 92.4]],
  ground: [[23, 116], [56, 113]],
  dark: [[-44, 93.9], [-57, 93.9]],
  water: [[-30.5, 134.4], [-60, 131.9]],
  bug: [[-17, 66], [-5, 66]],
  ghost: [[-43, 119.4], [-38, 109.9]],
  poison: [[-21.4, 113.5], [-3, 113.5]],
  ice: [[-4, 155.9], [13, 155.9]],
};
/** Sa façade ; à défaut, le décor du jeu le plus proche du lieu. */
const frontOf = (type: PokeType): SpriteDef => (HOUSE as { HOUSE_FRONTS?: Partial<Record<PokeType, SpriteDef>> }).HOUSE_FRONTS?.[type] ?? (type === 'ice' || type === 'ground' || type === 'flying' ? CAMP_PROPS.tepee : type === 'bug' || type === 'grass' ? GEMINI_ART.hut : CAMP_PROPS.thatchHut);
/** La grande route pavée, du lac à la lave, et celle qui file à la mine entre la Fontaine et la Centrale. */
const PAVED: readonly (readonly [number, number, number, number])[] = [
  [1, 46, 6, 97],
  [6, 62, 36, 65],
];
const TRAIL_R = 1.15;

/** Le débarcadère de Lokhlass (run/camp.ts) : la colonne où chercher la rive sud, et d'où remonter. */
export const VALLEY_LANDING = { x: 20, y: 47 } as const;

/**
 * Les escaliers : l'étage où ils montent, et où ils donnent à peu près ; chacun se taille dans le rebord sud le
 * plus proche (vu de dessus, un escalier du jeu ne descend que vers le sud). Le joueur : « massif montagneux
 * relié par escaliers ». Du Sanctuaire au Perchoir, trois volées ; de la Mine au Nid du dragon, deux.
 */
const STAIRS: readonly (readonly [level: number, x: number, y: number])[] = [
  [1, 41, 31], [2, 48, 29], [3, 51.5, 23],
  [1, 51, 59], [2, 61.5, 48],
  [1, -50, 98],
  [1, 60, 96],
  [1, 17, 120], [1, 44, 120],
];
/**
 * Les marches taillées dans le bord nord de la Dune (14 décembre 2026, retour du joueur : « je peux passer du sable au
 * volcan, mais je peux pas faire l'inverse […] il faudra un escalier qui permette de monter dans les deux sens »).
 * Vues de derrière : une seule rangée, qui monte vers le sud.
 */
const NORTH_STEPS: readonly (readonly [x: number, y: number])[] = [[19, 107], [30, 107], [48, 107]];
/** Les marches vers le sable : au bout de la route, à la porte sud du Cimetière, au bout du sentier et du Marais (colonnes de gauche). */
const SNOW_STEPS = [2, 4, -51, -26, -8] as const;

/** Bruit de valeur lisse (0 à 1) : le réseau de hash2, interpolé en douceur. */
export function smoothNoise(x: number, y: number, salt: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const v = (a: number, b: number) => hash2(ix + a, iy + b, salt + 4277);
  return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sy) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sy;
}
const wave = (x: number, y: number, salt: number) => (smoothNoise(x / 4.5, y / 4.5, salt) - 0.5) * 2;

/** Un tracé lissé (spline de Catmull-Rom passant par ses points), un point par quart de case. */
export function smoothLane(pts: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const steps = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 4));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push([...pts[pts.length - 1]] as [number, number]);
  return out;
}

/**
 * La côte (14 décembre 2026) : l'océan à l'est de `x` et au sud de `y`, au coin arrondi ; au nord-est, une anse s'arrête à
 * `north`. Rend la distance (en cases) de la case à la mer, vers l'intérieur des terres ; négative au large.
 */
const COAST = { x: 75.6, y: 135.4, north: 77, far: 152, r: 10 } as const;
/** Le chemin de glace, de la plage au lac de la Banquise ; `grow` : avec la neige de ses bords. Droit : on y glisse d'une traite. */
const ICE_WAY = { x0: 2, x1: 7, y0: 132, y1: 160 } as const;
const iceWay = (x: number, y: number, grow = 0) => x >= ICE_WAY.x0 - grow && x < ICE_WAY.x1 + grow && y >= ICE_WAY.y0 && y < ICE_WAY.y1;
/** Le pied de la montagne de neige, qui ferme la carte au sud. */
const SNOW_WALL = 170;
function inland(x: number, y: number): number {
  const a = COAST.x - x - 0.5 + wave(x / 1.3, y / 1.3, 131) * 1.5;
  const b = COAST.y - y - 0.5 + wave(x / 1.6, y / 1.6, 137) * 1.9;
  const { r } = COAST;
  const d = a < r && b < r ? r - Math.hypot(r - a, r - b) : Math.min(a, b);
  // (L'autre rive, celle de la Banquise.)
  const far = y + 0.5 - COAST.far + wave(x / 1.5, y / 1.5, 141) * 2;
  return Math.max(d, far, COAST.north - y - 0.5 + wave(x / 1.3, y / 1.3, 139));
}
/** Les glaces à la dérive et les îlots du large (centre, demi-axes) : on y monte à la nage. */
const FLOES: readonly (readonly [number, number, number, number])[] = [[-38, 143, 3.4, 2], [-14, 145.4, 2.6, 1.7], [21, 143.4, 4.4, 2.3], [34, 146, 2.8, 1.8], [55, 143.6, 3.6, 2.1]];
const floeAt = (x: number, y: number) => FLOES.some(([cx, cy, rx, ry]) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1);
const seaAt = (x: number, y: number) => inland(x, y) < 0 && !floeAt(x, y) && !iceWay(x, y, 1);
/** La plage, entre le pied de la montagne, l'île du volcan, la Dune et la mer. */
const beachAt = (x: number, y: number) => y >= 69 && y < 140 && x >= 58 && !seaAt(x, y) && zoneAt(x, y) === null;

const inZone = (z: Zone, x: number, y: number, salt: number): boolean => {
  const w = z.wave ?? 0;
  const px = x + 0.5 + (w ? wave(x, y, salt) * w : 0);
  const py = y + 0.5 + (w ? wave(x, y, salt + 17) * w : 0);
  if (z.oval) return Math.hypot((px - z.oval[0]) / z.oval[2], (py - z.oval[1]) / z.oval[3]) < 1;
  const [x0, y0, x1, y1] = z.rect!;
  return px >= x0 && px < x1 && py >= y0 && py < y1;
};
const zoneCache = new Map<number, PokeType | null>();
/** L'habitat à qui revient la case (x, y), comptée depuis le feu ; null sur une route ou dans la forêt. */
function zoneAt(x: number, y: number): PokeType | null {
  const key = (y + 200) * 1024 + x + 200;
  let hit = zoneCache.get(key);
  if (hit === undefined) zoneCache.set(key, (hit = // (Les reliefs ondulent ensemble : chacun de son côté, ils laissaient des trous d'herbe entre deux.)
    iceWay(x, y, 1) && y >= 134 ? 'ice' : inland(x, y) < 0 ? null : (ORDER.find((t, i) => inZone(ZONES[t], x, y, 300 + (ZONES[t].relief ? 0 : i * 41))) ?? ORDER.find((t) => ZONES[t].more && inZone({ ...ZONES[t], rect: ZONES[t].more }, x, y, 300)) ?? null)));
  return hit;
}

let roads: Map<number, number> | null = null;
const cellKey = (x: number, y: number) => (y + 200) * 1024 + x + 200;
/** La distance (en cases) de chaque case proche d'un chemin de terre à son tracé ; 0 sur le pavé. */
function roadMap(): Map<number, number> {
  if (roads) return roads;
  roads = new Map();
  const near = (k: number, d: number) => roads!.set(k, Math.min(d, roads!.get(k) ?? Infinity));
  for (const pts of DIRT) {
    for (const [px, py] of smoothLane(pts)) {
      for (let y = Math.floor(py - 3); y <= Math.floor(py + 3); y++) {
        for (let x = Math.floor(px - 3); x <= Math.floor(px + 3); x++) near(cellKey(x, y), Math.hypot(x + 0.5 - px, y + 0.5 - py));
      }
    }
  }
  for (const [x0, y0, x1, y1] of PAVED) for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) near(cellKey(x, y), x >= x0 && x < x1 && y >= y0 && y < y1 ? 0 : 1.9);
  return roads;
}
const onPaved = (x: number, y: number) => PAVED.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);

/** L'habitat à qui revient une case de la carte (null : une route, la forêt, le camp). */
export const valleyZone = (mx: number, my: number): PokeType | null => zoneAt(Math.floor(mx) - HUB.x, Math.floor(my) - HUB.y);
/** Le ciel de la montagne, en cases de la carte : la volée de Piafabec le traverse (run/flock.ts). */
export const MOUNTAIN_SKY = { x: HUB.x + 33, y: HUB.y - 1, w: 57, h: 50 } as const;
/** Est-on au vallon (passé le lac, ou sur la montagne de l'est) ? La caméra y prend du recul (main.ts). */
export const inValley = (mx: number, my: number): boolean => my - HUB.y > 43.5 || valleyZone(mx, my) !== null;
/** Le bord du désert, d'un bout à l'autre, et son coude au pied du Cimetière : toujours ouvert. */
const ledgeOpen = (x: number, y: number) => (x >= -28 && x < 14 && y >= 115 && y < 120) || (x >= -61 && x < -28 && y >= 121 && y < 127) || (x >= -31 && x < -25 && y >= 115 && y < 127);

/** Cette case de la carte est-elle ouverte (generate, `open`) : une zone bâtie, un relief, une route ou son bas-côté ? */
export function valleyOpen(habitats: readonly string[]): ((x: number, y: number) => boolean) | undefined {
  if (!habitats.length) return undefined;
  return (mx, my) => {
    const x = mx - HUB.x;
    const y = my - HUB.y;
    // (Au bord du lac, les chemins rejoignent la berge ; au nord, le Perchoir commence plus haut que le lac.)
    const t = zoneAt(x, y);
    if (t && (ZONES[t].relief ? reliefOpen(t, x, y) : habitats.includes(t))) return true;
    // (Et le bord du désert, d'un bout à l'autre : sa marche et sa paroi, sandEdge ; la mer, et sa plage.)
    if (ledgeOpen(x, y) || inland(x, y) < 0 || beachAt(x, y)) return true;
    return (roadMap().get(cellKey(x, y)) ?? 9) < 2.4;
  };
}
/** Au nord-ouest du Perchoir, la montagne laisse sa place au Hameau du lac : elle recule en biais. */
const reliefOpen = (t: PokeType, x: number, y: number) => t !== 'flying' || x + 0.5 > flank(y) - 2.6;

/** Le flanc ouest de la montagne, par rangée : en biais au nord (le Hameau du lac est là), droit, puis en retrait derrière le Sanctuaire. */
const flank = (y: number) => (y < 20 ? 37 + (20 - y) * 0.76 : y < 35 ? 37 : 45.5);

/** L'étage voulu d'une case, avant les terrasses (reliefOf recule ce qui serait trop raide). */
function levelAt(x: number, y: number): number {
  // (Les deux sanctuaires et le volcan ont le bord plus net : à l'ondulation des autres, une dent de roche poussait à côté
  // de chaque escalier.)
  const calm = x < -38 || y > 78 ? 0.35 : x > 44 && y > 40 ? 0.6 : 1;
  const px = x + 0.5 + wave(x, y, 71) * 0.9 * calm;
  const py = y + 0.5 + wave(x, y, 83) * 0.7 * calm;
  // La montagne : trois terrasses au Perchoir, deux sous le Nid du dragon, une à l'Éboulis.
  // (Des ovales emboîtés, un peu carrés : en rectangles, la première version faisait une pyramide à degrés.)
  const oval = (cx: number, cy: number, rx: number, ry: number) => Math.abs((px - cx) / rx) ** 2.5 + Math.abs((py - cy) / ry) ** 2.5 < 1;
  // (À l'est, plus de pied de montagne ni de sentier : chaque terrasse file jusqu'au bord de la carte, et le vallon finit sur
  // ses falaises. Retour du 18 décembre 2026 : « c'est pas obligé de remettre un étage 0, tu peux laisser ça finir sur les
  // falaises » ; et pour les Vol, « agrandir encore les falaises […] vers le nord-est ».)
  const east = (cx: number, cy: number, rx: number, ry: number) => (px > cx ? Math.abs((py - cy) / ry) < 1 : oval(cx, cy, rx, ry));
  const ridge = (x0: number, y0: number, y1: number) => px > x0 && py > y0 && py < y1;
  // (Trois terrasses larges au Perchoir, au lieu de quatre corniches : tout leur flanc ouest était hors d'atteinte,
  // et les Vol s'entassaient au sommet, « tous au même endroit ». Elles s'étirent en crêtes vers le nord-est.)
  if (oval(51.6, 17.8, 6.6, 5) || ridge(56, 5, 16)) return 3;
  if (oval(50.6, 19.8, 9.8, 8.8) || ridge(54, 1, 23) || east(61.5, 38.4, 14.6, 10.2)) return 2;
  // (Celle du dragon gagne quatre rangées au nord le 22 décembre 2026 : « elle est trop petite encore, les Pokémon ici n'ont pas
  // beaucoup d'espace non plus ».)
  // (Et un palier droit au sud-ouest : l'escalier du Sanctuaire ne se taille pas dans un rebord en biais.)
  if (px > 38 && px < 46 && py > 24 && py < 31) return 1;
  if (oval(50.6, 21.6, 13.6, 12.6) || ridge(52, -3, 30) || east(61.5, 44.8, 17, 14.8)) return 1;
  // La Falaise, au-dessus du Cimetière : un seul plateau, d'un bout à l'autre (deux marches n'y laissaient rien loger).
  // (Deux ovales depuis le 18 décembre 2026 : elle gagne l'est, sous le sentier du Tatami.)
  // (Son pied recule de deux cases devant le Cimetière, plus encore à droite : « il y a un petit couloir […] il faudrait agrandir
  // l'espace, là, sur la droite ».)
  if (oval(-50.5, 88.2, 10.6, 10.2) || oval(-39.4, 89.2, 11, 8)) return 1;
  // Le socle du volcan, sur son île (le cône lui-même est un décor : VOLCANO).
  // (Plus petit que son île : on en fait le tour à pied, entre la roche et la lave. Remonté avec le volcan.)
  // (Reculé d'une case et demie vers l'est le 18 décembre 2026 : « laisser plus de place entre l'arrivée du pont et l'île, tu ne
  // peux pas passer quand tu veux remonter directement ».)
  // (Et de huit cases de plus le 21 décembre 2026, avec toute sa lave : la plaine du dépôt de l'Acier prend sa place.)
  if (oval(60.9, 86.8, 9.5, 9.4)) return 1;
  // Le plateau de la Dune.
  if (px > 12.6 && px < 61 && y >= 107 && py > 106.4 + Math.max(0, 15 - px) && y < 120) return 1;
  return 0;
}

/** La rivière de lave : son tracé autour du volcan, et sa demi-largeur. */
// (Ses deux bras se jettent dans la mer, à l'est : le volcan est une vraie île.)
const LAVA = { line: [[82, 81.4], [75, 78.2], [68, 74.9], [59, 73.4], [51.6, 75], [46, 80], [41.8, 86], [41, 90], [41, 94], [41, 98.4], [44.8, 101.4], [54, 102.2], [64, 101.6], [72, 100], [82, 98.4]], r: 2.5 } as const;
/** Le pied du volcan (VOLCANO), au milieu de son île. */
export const VENT = { x: 60, y: 86.2 } as const;
/** Le pont de pierre : sa rangée de garde-corps, ses colonnes. */
// (Deux cases plus à l'ouest depuis le 18 décembre 2026 : son arche tombe au milieu du flot, et l'on débarque au large.)
const BRIDGE = { x0: 35, x1: 35 + STONE_BRIDGE.cols, y: 92 } as const;
/** Le bord du désert, en contrebas : la rangée du rebord (il serpente d'une case). Devant le Cimetière, il descend de six rangées. */
const sandEdge = (x: number) => (x < -28 ? 122 : SNOW_STEPS.some((s) => Math.abs(x - s) < 5) ? 115 : 115 + (smoothNoise(x / 7, 3.3, 97) > 0.58 ? 1 : 0));

/**
 * L'ambiance de chaque zone (WorldMap.zones, renderer.ts) : une teinte posée en douceur sur son cadre, et ses
 * particules, là seulement où elles disent quelque chose du lieu (retour du 13 décembre 2026 : « toujours un
 * peu les mêmes types de particules […] un peu trop too much »).
 */
const ZONE_LOOK: Record<PokeType, Pick<AmbientZone, 'tint' | 'alpha' | 'particles' | 'density' | 'mist'>> = {
  // (Des nuages qui passent, en haut de la montagne : « tu peux mettre des petits nuages quand tu montes un peu ».)
  flying: { tint: '#d0e2ff', alpha: 0.1, particles: 'feathers', mist: { color: '#ffffff', alpha: 0.42 } },
  water: { tint: '#a8d0ff', alpha: 0.1 },
  bug: { tint: '#5d8a62', alpha: 0.18, particles: 'fireflies' },
  grass: { tint: '#fff0b0', alpha: 0.08, particles: 'pollen' },
  steel: { tint: '#9aa4b8', alpha: 0.12, particles: 'dust', density: 0.5 },
  fighting: { tint: '#ff9a5a', alpha: 0.08 },
  ice: { tint: '#b8d4ff', alpha: 0.14, particles: 'snow' },
  normal: { tint: '#fff4d6', alpha: 0.05 },
  poison: { tint: '#5a7a52', alpha: 0.22, particles: 'bubbles', mist: { color: '#c4e0a4', alpha: 0.4 } },
  ground: { tint: '#ffd890', alpha: 0.1, particles: 'sand' },
  electric: { tint: '#fff3a0', alpha: 0.08, particles: 'sparks' },
  fire: { tint: '#ff7a4a', alpha: 0.2, particles: 'embers' },
  psychic: { tint: '#b89aff', alpha: 0.14, particles: 'glints' },
  fairy: { tint: '#ffc8e4', alpha: 0.1, particles: 'petals', density: 1.8 },
  ghost: { tint: '#5a4a8a', alpha: 0.24, particles: 'wisps', mist: { color: '#ece6ff', alpha: 0.8 } },
  rock: { tint: '#d8c8a8', alpha: 0.1, particles: 'dust' },
  dark: { tint: '#2a1c4c', alpha: 0.28, particles: 'wisps', density: 0.6, mist: { color: '#8a78b4', alpha: 0.28 } },
  dragon: { tint: '#a080e0', alpha: 0.12, mist: { color: '#f0ecff', alpha: 0.3 } },
};

/**
 * Où l'on dort : le bas du creux d'un nid (le ventre du dormeur s'y pose), sa demi-largeur en px, et sa hauteur au-dessus
 * du sol pour un coussin. Les trop gros n'y tiennent pas ; libre, le joueur s'y niche ([E], run/camp.ts).
 */
export interface Bed extends Spot {
  half: number;
  top?: number;
}
/**
 * Un habitat bâti, où run/camp.ts loge ses habitants : `floor`, le coin où ils flânent (centre et demi-axes),
 * leurs couches (BEDS), leur mare, leurs mannequins, et leur urne à nectar.
 */
export interface ValleyHome {
  habitat: Habitat;
  at: Spot;
  floor: { x: number; y: number; rx: number; ry: number };
  beds: Bed[];
  pond: Spot | null;
  dummies: Spot[];
  urn: Spot | null;
  /** Où se tient le référent de l'habitat, qui lance son épreuve (18 décembre 2026) ; null tant qu'il n'en a pas. */
  trial: Spot | null;
  /** Le pied de l'arche du Cimetière (18 décembre 2026, run/ghosttrial.ts), dont la porte s'ouvre sur l'Envers. */
  portal?: Spot;
  /** Le trou de la tombe, au Sanctuaire (run/trials/minds.ts, Enigme). */
  hole?: Spot;
  /** Le pied de l'arche de Noctali, à la Falaise : elle s'ouvre sur son jeu, de l'autre côté (21 décembre 2026). */
  arch?: Spot;
  /** La bouche de la Mine de fer : on y entre pour fouiller la paroi (ui/mining.ts, 21 décembre 2026). */
  dig?: Spot;
  /** Les portes des huttes de la forêt : on y entre (main.ts, `enterHut`). */
  huts?: readonly Spot[];
  /** Les coureurs de Libégon, au bord de la ligne : l'espèce, vers où il regarde, ce qu'il dit. */
  crew?: readonly (Spot & { id: number; dir: number; says: string })[];
  /** Les portes des huttes achetées, aux meubles de leur type (world/houses.ts), et combien l'habitat peut en porter. */
  houses?: Spot[];
  lots?: number;
  /** La porte de la Centrale : Élekable l'ouvre, on y entre (main.ts, `gate`). */
  plant?: Spot;
  /** La voie du wagonnet, de la mine au dépôt ; son tapis roulant ; les câbles des pylônes (run/railway.ts). */
  rails?: Spot[];
  belt?: { x0: number; x1: number; y: number };
  wires?: Spot[][];
  /** La bouche de la grotte de Grolem : on y entre pour son jeu (21 décembre 2026). */
  cave?: Spot;
  /** Le pré clos de la ferme, où l'on rentre le troupeau (run/trials/meadows.ts) : son coin, sa taille, sa porte. */
  pen?: { x: number; y: number; w: number; h: number; gate: Spot };
  /** Les arbres à baies du potager de la ferme (planches d'Essentials, dessinées par le Repaire) : leur case. */
  orchard?: { x: number; y: number; berry: string }[];
  /** Où vont ses habitants, selon leur type (run/habits.ts) : le bord de la lave, l'herbe haute, la glace, ou toute la zone. */
  haunts: Haunt[];
}
/** Ce que le camp prête au vallon : poser un décor (son pied, en cases), et la réserve de places. */
export interface ValleyTools {
  put: (sp: SpriteDef, x: number, y: number, blocks?: boolean) => void;
  place: Placer;
  /** Les huttes achetées, par habitat (Save.huts). */
  huts?: Partial<Record<PokeType, number>>;
}

/** Les cases qu'on atteint à pied depuis le feu de camp (ni eau, ni obstacle). */
function walkable(world: WorldMap): Uint8Array {
  const W = world.w;
  const seen = new Uint8Array(W * world.h);
  const queue: number[] = [];
  // (Le feu barre sa case : on part de toutes les cases libres autour.)
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) queue.push((HUB.y + dy) * W + HUB.x + dx);
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    if (k < W || k >= W * (world.h - 1) || seen[k] || !world.inside[k] || world.blocked[k] || world.water[k]) continue;
    seen[k] = 1;
    queue.push(k + 1, k - 1, k + W, k - W);
  }
  return seen;
}

/**
 * Le vallon entier, posé sur la carte du Repaire : sols, relief, routes, puis les habitats bâtis et leurs urnes.
 * Rend les habitats bâtis. Le hasard vient de hash2 : le reste du camp garde ses tirages.
 */
export function buildValley(world: WorldMap, habitats: readonly string[], t: ValleyTools): ValleyHome[] {
  return habitats.length ? new Valley(world, habitats, t).build() : [];
}

class Valley {
  private readonly W: number;
  private readonly H: number;
  /** Les cases ouvertes par le vallon (les autres sont au camp, ou à la forêt). */
  private readonly mine: Uint8Array;
  /** Rebords, parois, escaliers et leurs abords : ni sol ni décor n'y va. */
  private readonly rim: Uint8Array;
  /** Les cases réservées : on y marche, mais rien ne s'y pose (couches, passerelles, rives). */
  private readonly kept = new Set<number>();
  private readonly snow: Uint8Array;
  private readonly sea: Uint8Array;
  /** La roche du volcan (soils) : son bord de mer est de roche, pas de sable (VOLCANIC.shore). */
  private ashen: Uint8Array = new Uint8Array(0);
  private readonly ring: readonly number[];
  private draws = 0;
  private salt = 0;

  constructor(
    private readonly world: WorldMap,
    private readonly habitats: readonly string[],
    private readonly t: ValleyTools,
  ) {
    this.W = world.w;
    this.H = world.h;
    const N = this.W * this.H;
    this.mine = new Uint8Array(N);
    this.rim = new Uint8Array(N);
    this.snow = new Uint8Array(N);
    this.sea = new Uint8Array(N);
    const W = this.W;
    this.ring = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
  }

  /** L'indice d'une case comptée depuis le feu. */
  private k(x: number, y: number): number {
    return (y + HUB.y) * this.W + x + HUB.x;
  }
  /** Parcourt un rectangle de cases (comptées depuis le feu, bords droit et bas exclus), dans la carte. */
  private each(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number, k: number) => void): void {
    for (let y = Math.max(1 - HUB.y, Math.floor(y0)); y < Math.min(this.H - 1 - HUB.y, Math.ceil(y1)); y++) {
      for (let x = Math.max(1 - HUB.x, Math.floor(x0)); x < Math.min(this.W - 1 - HUB.x, Math.ceil(x1)); x++) fn(x, y, this.k(x, y));
    }
  }
  private all(fn: (x: number, y: number, k: number) => void): void {
    this.each(-HUB.x, -HUB.y, this.W, this.H, fn);
  }
  private mask(test: (x: number, y: number, k: number) => boolean): Uint8Array {
    const m = new Uint8Array(this.W * this.H);
    this.all((x, y, k) => {
      if (test(x, y, k)) m[k] = 1;
    });
    return m;
  }
  private rnd(): number {
    return hash2(this.draws++, this.salt, 4243);
  }
  private height(k: number): number {
    return (this.world.cliff?.[k] ?? 0) + (this.world.cliff2?.[k] ?? 0);
  }
  private block(k: number, solid = true): void {
    this.world.blocked[k] = 1;
    if (solid) this.world.solid[k] = 1;
    this.world.tall[k] = 0;
  }
  private unblock(k: number): void {
    this.world.blocked[k] = this.world.solid[k] = 0;
  }
  private put(sp: SpriteDef, x: number, y: number, blocks = true): void {
    // Calé sur les cases qu'il barre (14 décembre 2026, retour du joueur : « il y a beaucoup de murs invisibles ») :
    // un pied posé à cheval bloquait une case de plus, vide à l'œil, à côté ou au-dessous de lui.
    if (blocks && sp.trunk >= 1) {
      x = Math.round(x - sp.trunk / 2) + sp.trunk / 2;
      const under = y - Math.floor(y - 0.05);
      if (under < 0.5) y = Math.floor(y - 0.05) - 0.02;
    }
    this.t.put(sp, HUB.x + x, HUB.y + y, blocks);
  }
  private decal(tile: Tile, x: number, y: number): void {
    this.world.decals.push({ tile, x: x + HUB.x, y: y + HUB.y });
  }

  build(): ValleyHome[] {
    const { world } = this;
    world.tallGrass = TALL_GRASS.green;
    world.zones = [];
    world.chimneys = [];
    world.lanes ??= [];
    world.faces ??= [];
    this.clear();
    this.ocean();
    this.soils();
    this.relief();
    // Au pied est de la montagne, un passage toujours libre, du nord du Perchoir à la mine, en contournant les dragons.
    for (const [x0, y0, x1, y1] of [[60, 2, 64, 31], [60, 26, 84, 31], [78, 26, 84, 66]] as const) {
      this.each(x0, y0, x1, y1, (_x, _y, k) => {
        if (this.mine[k] && !this.height(k) && !this.rim[k]) this.kept.add(k);
      });
    }
    this.lava();
    this.paths();
    this.snowfield();
    this.frozenWoods();
    this.iceRoad();
    this.snowRange();
    this.icebergs();
    this.beach();
    const before = walkable(world);
    const built = HABITATS.filter((h) => this.habitats.includes(h.type));
    const homes = built.map((h) => {
      const { at, floor } = SPOTS[h.type];
      const home: ValleyHome = {
        habitat: h,
        at: { x: at[0], y: at[1] },
        floor: { x: floor[0], y: floor[1], rx: floor[2], ry: floor[3] },
        beds: [],
        pond: null,
        dummies: [],
        urn: null,
        trial: null,
        haunts: [],
      };
      this.salt = 9100 + HABITATS.indexOf(h) * 7;
      this.draws = 0;
      this.houses(home);
      new Plot(this, home).decorate();
      // (En équerre, la Dune et la ferme ont deux cadres : un seul teintait aussi leurs voisins.)
      const z = ZONES[h.type];
      const frames = z.rect && z.more ? [z.rect, z.more].map(([x0, y0, x1, y1]) => ({ x: x0 + HUB.x, y: y0 + HUB.y, w: x1 - x0, h: Math.min(y1, COAST.y) - y0 })) : [this.bounds(h.type)];
      for (const b of frames) world.zones!.push({ ...b, ...ZONE_LOOK[h.type] });
      return home;
    });
    // Une zone à bâtir : un piquet de bois au bord du chemin ; et si c'est du relief, quelques pierres ou
    // sapins, pour que la montagne nue ne fasse pas un aplat.
    for (const [i, h] of HABITATS.entries()) {
      if (this.habitats.includes(h.type)) continue;
      this.put(TOWN_DECOR.sign, ...ZONES[h.type].sign);
      if (!ZONES[h.type].relief) continue;
      this.salt = 9400 + i * 7;
      this.draws = 0;
      new Plot(this, { habitat: h, at: { x: 0, y: 0 }, floor: { x: 0, y: 0, rx: 0, ry: 0 }, beds: [], pond: null, dummies: [], urn: null, trial: null, haunts: [] }).wild();
    }
    const reach = this.clearWay(homes, before);
    this.urns(homes, reach);
    this.wildMargins(reach);
    this.freeBeds(homes);
    this.openGaps();
    const open = walkable(world);
    for (const home of homes) home.haunts = this.haunts(home, open);
    for (const home of homes) home.trial ??= this.keeperAt(home, open);
    // La neige est posée avant tout autre décor de sol (sous la glace, les rebords, les couches), d'un seul tenant.
    const under: { tile: Tile; x: number; y: number }[] = [];
    useGrid(this.W, this.H);
    cleanThin(this.snow, () => false);
    const dry = this.sea.map((v) => (v ? 0 : 1));
    for (let i = 0; i < this.snow.length; i++) {
      const [x, y] = [i % this.W, (i / this.W) | 0];
      // La mer (ses rides d'écume près du bord, unie au large), et sous chaque case de côte : la neige a des bords à jour ; ailleurs, le sable des îlots, qui porte déjà
      // son liseré d'écume.
      const shore = !this.sea[i] && [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => x + dx >= 0 && x + dx < this.W && y + dy >= 0 && y + dy < this.H && this.sea[i + dx + dy * this.W]));
      if (this.sea[i]) under.push({ tile: inland(x - HUB.x, y - HUB.y) + smoothNoise(x / 3, y / 3, 149) * 2 > -2.4 ? SEA.calm : SEA.flat, x, y });
      else if (shore) under.push({ tile: this.snow[i] ? SEA.calm : blobTile(dry, x, y, this.ashen[i] ? VOLCANIC.shore : BLOB.island), x, y });
      if (this.snow[i]) under.push({ tile: blobTile(this.snow, x, y, BLOB.snow), x, y });
    }
    world.decals.unshift(...under);
    // Les repères reviennent aux cases de la carte.
    const back = (s: Spot): Spot => ({ x: s.x + HUB.x, y: s.y + HUB.y });
    return homes.map((h) => ({ ...h, at: back(h.at), floor: { ...h.floor, ...back(h.floor) }, beds: h.beds.map((b) => ({ ...b, ...back(b) })), pond: h.pond && back(h.pond), dummies: h.dummies.map(back), urn: h.urn && back(h.urn), houses: h.houses?.map(back), trial: h.trial && back(h.trial), portal: h.portal && back(h.portal), hole: h.hole && back(h.hole), arch: h.arch && back(h.arch), dig: h.dig && back(h.dig), cave: h.cave && back(h.cave), plant: h.plant && back(h.plant), huts: h.huts?.map(back), crew: h.crew?.map((c) => ({ ...c, ...back(c) })), rails: h.rails?.map(back), belt: h.belt && { x0: h.belt.x0 + HUB.x, x1: h.belt.x1 + HUB.x, y: h.belt.y + HUB.y }, wires: h.wires?.map((w) => w.map(back)), pen: h.pen && { ...h.pen, ...back(h.pen), gate: back(h.pen.gate) }, orchard: h.orchard?.map((t) => ({ ...t, ...back(t) })), haunts: h.haunts.map((s) => ({ ...back(s), ...(s.look && { look: back(s.look) }) })) }));
  }

  /**
   * Les endroits où vont les habitants d'une zone (14 décembre 2026, run/habits.ts), tous atteints à pied : les Feu
   * au bord de la lave, les Insecte dans l'herbe haute, les Glace sur leur lac, les autres autour du coin où
   * ils flânent. Une soixantaine au plus, réparties. (Rien de son type : toute la zone.)
   */
  private haunts(home: ValleyHome, open: Uint8Array): Haunt[] {
    const { world, W, H } = this;
    const type = home.habitat.type;
    const f = home.floor;
    // D'un seul tenant, sans sortir de la zone : celles d'un passage à l'écart ne servent à rien, on n'y va pas.
    const mine = new Uint8Array(W * H);
    const todo: number[] = [];
    let start = -1;
    let least = Infinity;
    this.all((x, y, k) => {
      if (!open[k] || this.rim[k] || zoneAt(x, y) !== type) return;
      mine[k] = 1;
      const d = Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y);
      if (d < least) [start, least] = [k, d];
    });
    // (Les Vol se passent d'escalier : toutes les terrasses sont à eux. Sans ça, ils restaient au sommet, « tous au
    // même endroit ».)
    // (Et les Sol, du plateau de la Dune au désert qui l'entoure.)
    if (type === 'flying' || type === 'ground') for (let k = 0; k < mine.length; k++) mine[k] *= 2;
    else if (start >= 0) todo.push(start);
    while (todo.length) {
      const k = todo.pop()!;
      if (mine[k] !== 1) continue;
      mine[k] = 2;
      todo.push(k + 1, k - 1, k + W, k - W);
    }
    const wide: Haunt[] = [];
    const own: Haunt[] = [];
    this.all((x, y, k) => {
      if (mine[k] !== 2) return;
      const s: Haunt = { x: x + 0.5, y: y + 0.85 };
      const d = Math.hypot(s.x - f.x, (s.y - f.y) * 1.2);
      // (Pas sur les rondes de passage : l'urne et les couches gardent leur place.)
      if ([home.urn, ...home.beds].some((b) => b && Math.hypot(b.x - s.x, b.y - s.y) < 1.3)) return;
      if (d < (type === 'flying' ? 24 : 12)) wide.push(s);
      if (type === 'fire' && d < 24 && world.lava) {
        const look = [[2, 0], [-2, 0], [0, 2], [0, -2]].find(([dx, dy]) => x + HUB.x + dx >= 0 && x + HUB.x + dx < W && y + HUB.y + dy < H && world.lava![k + dx + dy * W]);
        if (look) own.push({ ...s, look: { x: s.x + look[0], y: s.y + look[1] } });
      } else if (type === 'bug' && world.tall[k] && d < 18) own.push(s);
      else if (type === 'ice' && world.ice?.[k]) own.push(s);
    });
    const pool = own.length >= 6 ? own : wide;
    if (type === 'flying') {
      // Autant de perchoirs à chaque étage : chacun sa terrasse, du pied au sommet.
      // (Jamais au pied : « un Pokémon de vol […] tout en bas de la colline, il ne devrait pas l'être », 18 décembre 2026.)
      const tiers = [1, 2, 3].map((l) => pool.filter((s) => this.height(this.k(Math.floor(s.x), Math.floor(s.y))) === l)).filter((t) => t.length);
      const each = Array.from({ length: 16 }, (_, n) => tiers.map((t) => t[Math.floor((((n * 0.618) % 1) * t.length))]));
      return [...new Set(tiers.flatMap((_, l) => each.map((row) => row[l])))];
    }
    const step = Math.max(1, Math.ceil(pool.length / 60));
    return pool.filter((_, i) => i % step === 0);
  }

  /** Le cadre (en cases de la carte) des cases d'une zone. */
  private bounds(type: PokeType): { x: number; y: number; w: number; h: number } {
    let [ax, ay, bx, by] = [Infinity, Infinity, -Infinity, -Infinity];
    this.all((x, y) => {
      if (zoneAt(x, y) !== type) return;
      [ax, ay, bx, by] = [Math.min(ax, x), Math.min(ay, y), Math.max(bx, x + 1), Math.max(by, y + 1)];
    });
    return { x: ax + HUB.x, y: ay + HUB.y, w: bx - ax, h: by - ay };
  }

  /** Les cases du vallon : rien n'y reste de ce que la carte y avait semé. */
  private clear(): void {
    const { world, mine } = this;
    const open = valleyOpen(this.habitats)!;
    this.all((x, y, k) => {
      if (!world.inside[k] || world.water[k] || !open(x + HUB.x, y + HUB.y)) return;
      // (Au nord du lac, les sentiers traversent le camp : on n'y ôte que ce qui barre le chemin.)
      if (y < 22 && x < 34 && (roadMap().get(cellKey(x, y)) ?? 9) > 1.6) return;
      mine[k] = 1;
      this.unblock(k);
      world.tall[k] = 0;
    });
    const on = (o: { x: number; y: number }) => {
      const [x, y] = [Math.floor(o.x / TILE), Math.floor((o.y - 1) / TILE)];
      return x >= 0 && y >= 0 && x < this.W && y < this.H && mine[y * this.W + x] === 1;
    };
    world.objects = world.objects.filter((o) => !on(o));
    world.flat = world.flat.filter((f) => !mine[f.y * this.W + f.x]);
  }

  /**
   * L'océan (seaAt), jusqu'au bord de la carte : on y nage partout, jusqu'à une ceinture de rochers au large (« et c'est
   * bloqué autour par des rochers dans l'eau »). Quelques récifs entre les glaces.
   */
  private ocean(): void {
    const { world, W, H, sea } = this;
    useGrid(W, H);
    for (let i = 0; i < sea.length; i++) sea[i] = seaAt((i % W) - HUB.x, ((i / W) | 0) - HUB.y) ? 1 : 0;
    cleanThin(sea, () => false);
    world.sea = sea;
    world.pools ??= new Uint8Array(W * H);
    const rim = (x: number, y: number) => Math.min(x, y, W - 1 - x, H - 1 - y) - 3.2 + wave(x, y, 151) * 1.3;
    const belt: number[] = [];
    for (let i = 0; i < sea.length; i++) {
      if (!sea[i]) continue;
      const [x, y] = [i % W, (i / W) | 0];
      this.mine[i] = 0;
      world.water[i] = world.pools[i] = 1;
      world.tall[i] = world.path[i] = 0;
      const d = rim(x, y);
      world.inside[i] = world.reachable[i] = d >= 0 ? 1 : 0;
      if (d >= 0) this.unblock(i);
      else this.block(i);
      if (d < 0 && [1, -1, W, -W].some((s) => sea[i + s] && rim((i + s) % W, ((i + s) / W) | 0) >= 0)) belt.push(i);
    }
    // (Plus rien de la forêt qui poussait là, ni les arbres du bord, qui dépassent de la carte.)
    const on = (o: { x: number; y: number }) => {
      const x = Math.min(W - 1, Math.max(0, Math.floor(o.x / TILE)));
      const y = Math.min(H - 1, Math.max(0, Math.floor((o.y - 1) / TILE)));
      return sea[y * W + x] === 1;
    };
    world.objects = world.objects.filter((o) => !on(o));
    world.flat = world.flat.filter((f) => !sea[f.y * W + f.x]);
    const [big, small] = PROPS.waterRocks;
    const rock = (sp: SpriteDef, x: number, y: number) => world.objects.push({ sprite: sp, x: x * TILE + (sp === big ? TILE : TILE / 2), y: (y + 1) * TILE, fades: false });
    let last = -9;
    for (const i of belt) {
      const [x, y] = [i % W, (i / W) | 0];
      const roll = hash2(x, y, 157);
      // (Jetés en vrac, à une case près : alignés, ils faisaient un mur.)
      const [jx, jy] = [Math.floor(hash2(x, y, 158) * 3) - 1, Math.floor(hash2(x, y, 159) * 3) - 1];
      // (Serrés, sans trou, et un second rang par endroits : « mettre plus de cailloux sur l'eau […] pour le délimiter, pour
      // vraiment faire blocage », 18 décembre 2026.)
      if (roll < 0.45 && Math.abs(i - last) > 1 && (i - last) % W !== 0) {
        rock(big, x, y);
        last = i;
      } else rock(small, x, y);
      if (hash2(x, y, 160) < 0.55) rock(hash2(x, y, 161) < 0.3 ? big : small, x + jx, y + jy);
    }
    this.all((x, y, i) => {
      if (!sea[i] || !world.inside[i] || hash2(x, y, 163) > 0.012 || inland(x, y) > -3) return;
      const sp = hash2(x, y, 164) < 0.5 ? big : small;
      const cells = sp === big ? [i, i + 1] : [i];
      if (cells.some((c) => !sea[c] || !world.inside[c])) return;
      rock(sp, x + HUB.x, y + HUB.y);
      for (const c of cells) this.block(c, false);
    });
  }

  /** Le sol du relief : la roche de la montagne, celle du volcan et de la Falaise, la cendre, le sable. */
  private soils(): void {
    const { world, mine } = this;
    const of = (types: readonly PokeType[], grow = 0) =>
      this.mask((x, y, k) => {
        if (!mine[k]) return false;
        const z = zoneAt(x, y);
        if (z && types.includes(z)) return true;
        // (Un sol passe un peu sous la neige d'à côté : sinon un liseré d'herbe les séparait.)
        return grow > 0 && z !== null && ZONES[z].relief === true && [-grow, 0, grow].some((dx) => [-grow, 0, grow].some((dy) => types.includes(zoneAt(x + dx, y + dy) as PokeType)));
      });
    const rock = of(['dragon', 'rock', 'steel', 'psychic', 'flying']);
    // (La roche suit la lave jusqu'à la mer, de part et d'autre : retour du 15 décembre 2026, « quand la lave se jette
    // dans la mer, il n'y a pas de transition ». Elle ne coulait plus que sur le sable.)
    const fire = of(['fire']);
    const lavaLine = smoothLane(LAVA.line);
    const ash = (this.ashen = this.mask((x, y, k) => Boolean(fire[k] || (mine[k] && beachAt(x, y) && lavaLine.some(([px, py]) => Math.hypot(x + 0.5 - px, y + 0.5 - py) < LAVA.r + 2.4 + wave(x, y, 57) * 0.8)))));
    // Le désert finit en plage : le sable clair, sur cinq cases le long de l'eau, au bord qui ondule.
    const strand = this.mask((x, y, k) => mine[k] === 1 && y > 116 && zoneAt(x, y) === 'ground' && inland(x, y) < 5 + wave(x, y, 59) * 1.4);
    // (Ni sable au-dessus du rebord : il en restait une tache dans l'herbe du Marais.)
    const high = this.mask((x, y) => x < 12 && y < sandEdge(x));
    const sand = of(['ground'], 1).map((v, k) => (strand[k] || high[k] ? 0 : v));
    const dark = of(['dark']);
    // La plage : le sable clair des îlots, qui passe un peu sous la neige et sous la cendre d'à côté.
    const shore = this.mask((x, y, k) => mine[k] === 1 && !dark[k] && !rock[k] && !sand[k] && !ash[k] && (strand[k] === 1 || (y >= 69 && y < 140 && x >= 58) || zoneAt(x, y) === 'water'));
    // Les sols du relief se touchent sans herbe entre eux (lanes.edge), et la neige compte avec eux.
    const edge = this.mask((x, y, k) => Boolean(rock[k] || ash[k] || sand[k] || dark[k] || shore[k] || this.sea[k] || onPaved(x, y) || (mine[k] && ['ice', 'ghost'].includes(zoneAt(x, y) ?? ''))));
    world.lanes!.push({ mask: rock, fill: [VALLEY_ART.rock], edge }, { mask: dark, fill: [VALLEY_ART.darkRock], edge }, { mask: ash, fill: VOLCANIC.floor, edge }, { mask: sand, fill: LANE.sand, edge }, { mask: shore, fill: [BEACH], edge });
    // (Plus de neige au Perchoir, 18 décembre 2026 : « il faut pas forcément mettre de la neige au niveau de l'espace pour
    // les oiseaux […] c'est pas forcément le type, c'est juste vol ». La roche de la montagne, et des nuages en haut.)
  }

  /**
   * Les étages (levelAt). Pour chacun, comme les plateaux des runs : un rebord de roche autour de tout ce qui est à
   * cet étage ou plus haut, qu'on ne franchit pas, et sous son bord sud une rangée de paroi (WorldMap.faces) ; le
   * dessus se parcourt (WorldMap.cliff, cliff2 : la hauteur du sol). Puis les escaliers (STAIRS), chacun taillé
   * dans le rebord sud le plus proche de sa place, là où il donne bien sur l'étage du dessous.
   */
  private relief(): void {
    const { world, W, H, mine, rim } = this;
    const level = new Uint8Array(W * H);
    this.all((x, y, k) => {
      if (mine[k]) level[k] = levelAt(x, y);
    });
    // Les terrasses : à deux cases (trois au sud, la paroi en prend une) de plus bas, un cran de plus au plus.
    for (const v of [2, 3, 4]) {
      const was = level.slice();
      this.all((_x, _y, k) => {
        if (was[k] < v) return;
        let low = v;
        for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) low = Math.min(low, was[k + dy * W + dx] ?? 0);
        if (low < v - 1) level[k] = Math.min(level[k], v - 1);
      });
    }
    useGrid(W, H);
    const masks: Uint8Array[] = [];
    const rims: Uint8Array[] = [];
    const wall = new Uint8Array(W * H);
    for (let l = 1; l <= 4; l++) {
      const m = level.map((v, k) => (v >= l && (l === 1 || masks[l - 1][k]) ? 1 : 0));
      cleanThin(m, () => false);
      const r = new Uint8Array(W * H);
      for (let k = W; k < m.length - W; k++) {
        if (!m[k]) continue;
        if (this.ring.some((d) => !m[k + d])) r[k] = wall[k] = 1;
        if (!m[k + W]) wall[k + W] = 1;
      }
      masks[l] = m;
      rims[l] = r;
    }
    const height = (k: number) => masks.reduce((n, m) => n + (m?.[k] ?? 0), 0);
    const cut = new Set<number>();
    const steps: { x: number; y: number; l: number }[] = [];
    for (const [l, sx, sy] of STAIRS) {
      let best: { x: number; y: number; d: number } | null = null;
      this.each(sx - 14, sy - 9, sx + 14, sy + 9, (x, y, k) => {
        const ok = [k, k + 1].every((n) => rims[l][n] && !masks[l][n + W] && masks[l][n - W] && !wall[n - W] && mine[n + 2 * W] && !wall[n + 2 * W] && height(n + 2 * W) === l - 1 && !cut.has(n));
        const d = Math.hypot(x + 1 - sx, y + 1 - sy);
        if (ok && (!best || d < best.d)) best = { x, y, d };
      });
      const b = best as { x: number; y: number; d: number } | null;
      if (!b) {
        console.warn('Vallon : pas de place pour l’escalier', l, sx, sy);
        continue;
      }
      steps.push({ x: b.x, y: b.y, l });
      for (const dx of [0, 1]) for (const dy of [0, 1]) cut.add(this.k(b.x + dx, b.y + dy));
    }
    // Ceux du nord : la seule rangée du rebord, ouverte sur deux cases, là où le haut et le bas sont dégagés.
    const back: { x: number; y: number }[] = [];
    for (const [sx, sy] of NORTH_STEPS) {
      let best: { x: number; y: number; d: number } | null = null;
      this.each(sx - 8, sy - 3, sx + 8, sy + 4, (x, y, k) => {
        const ok = [k, k + 1].every((n) => rims[1][n] && !masks[1][n - W] && mine[n - W] && !wall[n - W] && masks[1][n + W] && !wall[n + W] && !cut.has(n));
        const d = Math.hypot(x + 1 - sx, y - sy);
        if (ok && (!best || d < best.d)) best = { x, y, d };
      });
      const b = best as { x: number; y: number; d: number } | null;
      if (!b) {
        console.warn('Vallon : pas de place pour les marches du nord', sx, sy);
        continue;
      }
      back.push(b);
      for (const dx of [0, 1]) cut.add(this.k(b.x + dx, b.y));
    }
    world.cliff ??= new Uint8Array(W * H);
    world.cliff2 ??= new Uint8Array(W * H);
    masks.forEach((m, l) => {
      this.all((x, y, k) => {
        if (!m[k]) return;
        if (l === 1) world.cliff![k] = 1;
        else world.cliff2![k] = l - 1;
        const tile = blobTile(m, x + HUB.x, y + HUB.y, rockOf(x, y));
        if (rims[l][k]) {
          rim[k] = 1;
          this.decal(tile, x, y);
        }
        if (m[k + W]) return;
        rim[k + W] = 1;
        if (!cut.has(k + W)) world.faces!.push({ tile, x: x + HUB.x, y: y + 1 + HUB.y });
      });
    });
    // Le bord du désert : le pays s'arrête à une marche, en contrebas (le joueur : « accessible par un
    // escalier central »). Un rebord et sa paroi, sans étage : tout le sud aurait dû monter d'un cran.
    const ledge = this.mask((x, y) => x < 14 && y <= sandEdge(x));
    cleanThin(ledge, () => false);
    this.each(-HUB.x + 3, 112, 12, 126, (x, y, k) => {
      if (!ledge[k] || !this.ring.some((d) => !ledge[k + d])) return;
      if (ledge[k + W]) {
        // (Le coude, entre le Cimetière et le Marais : un rebord sans paroi.)
        if (!world.inside[k]) return;
        rim[k] = 1;
        this.decal(blobTile(ledge, x + HUB.x, y + HUB.y, x < -27 ? BLOB.cliffSand : BLOB.cliffGrass), x, y);
        return;
      }
      const step = SNOW_STEPS.some((s) => x === s || x === s + 1);
      // (Au-dessus du lagon, la marche est de sable.)
      const tile = blobTile(ledge, x + HUB.x, y + HUB.y, x < -27 ? BLOB.cliffSand : BLOB.cliffGrass);
      for (const n of [k, k + W]) if (world.inside[n]) rim[n] = 1;
      if (world.inside[k]) this.decal(tile, x, y);
      if (!world.inside[k + W]) return;
      if (step) [k, k + W].forEach((n) => cut.add(n));
      else world.faces!.push({ tile, x: x + HUB.x, y: y + 1 + HUB.y });
    });
    world.ledge = new Uint8Array(W * H);
    for (let k = 0; k < rim.length; k++) {
      if (!rim[k]) continue;
      world.ledge[k] = 1;
      if (cut.has(k)) this.unblock(k);
      else this.block(k);
      world.tall[k] = 0;
    }
    for (const { x, y, l } of steps) this.stair(x, y, l, 1);
    for (const { x, y } of back) {
      // (On monte en allant vers le sud : la hauteur part de 0, en haut du dessin, et gagne un étage.)
      world.stairs.push({ x: x + HUB.x, y: y + HUB.y, rows: 1, level: 0, rise: -1 });
      for (const sx of [x, x + 1]) for (const sy of [y - 2, y - 1, y + 1, y + 2]) if (!rim[this.k(sx, sy)]) this.kept.add(this.k(sx, sy));
      for (const sy of [y - 0.6, y + 1.9]) this.t.place.take({ x: x + 1 + HUB.x, y: sy + HUB.y });
    }
    for (const x of SNOW_STEPS) this.stair(x, sandEdge(x), 0, 0);
    this.drop((k) => rim[k] === 1);
  }
  /** Un escalier de deux cases sur deux, et ses abords, en haut et en bas, qui restent dégagés. */
  private stair(x: number, y: number, level: number, rise: number): void {
    const { world, rim, t } = this;
    world.stairs.push({ x: x + HUB.x, y: y + HUB.y, rows: 2, level, rise });
    t.place.take({ x: x + 1 + HUB.x, y: y + 2.9 + HUB.y });
    t.place.take({ x: x + 1 + HUB.x, y: y - 0.4 + HUB.y });
    for (const sx of [x, x + 1]) {
      for (const sy of [y - 2, y - 1, y + 2, y + 3]) {
        const n = this.k(sx, sy);
        if (!rim[n]) this.kept.add(n);
      }
    }
  }
  /** Ôte les décors dont le pied tombe sur ces cases. */
  private drop(hit: (k: number) => boolean): void {
    const { world, W } = this;
    world.flat = world.flat.filter((f) => !hit(f.y * W + f.x));
    world.objects = world.objects.filter((o) => {
      const [x, y] = [Math.floor(o.x / TILE), Math.floor((o.y - 1) / TILE)];
      return x < 0 || y < 0 || x >= W || y >= this.H || !hit(y * W + x);
    });
  }

  /** La rivière de lave autour du volcan, son cratère, la coulée qui en descend, et le pont de pierre. */
  private lava(): void {
    const { world, W, mine, rim } = this;
    const line = smoothLane(LAVA.line);
    const onBridge = (x: number, y: number) => x >= BRIDGE.x0 && x < BRIDGE.x1 && y > BRIDGE.y && y < BRIDGE.y + 3;
    // (Ses deux bras vont jusqu'à la mer, et s'y jettent. Droite et sans ondulation sous le pont, de la largeur de son arche : « la lave
    // est mal placée par rapport au pont », 18 décembre 2026. Elle y passait de biais, vide à gauche, débordant à droite.)
    const { sea } = this;
    const river = this.mask((x, y, k) => Boolean(mine[k]) && !rim[k] && !world.cliff?.[k] && (zoneAt(x, y) === 'fire' || beachAt(x, y)) && line.some(([px, py]) => Math.hypot(x + 0.5 - px, y + 0.5 - py) < LAVA.r + (Math.abs(y - BRIDGE.y - 2) < 6 ? 0.45 : wave(x, y, 53) * 0.5)));
    useGrid(W, this.H);
    world.lava = new Uint8Array(W * this.H);
    cleanThin(river, () => false);
    // L'embouchure : la langue de lave s'arrête une case avant l'eau, arrondie, sur la roche qui l'a suivie jusque-là ; la
    // vapeur monte de son bout, et la roche figée fait des récifs au large. (Elle entrait dans la mer coupée droit, sans
    // berge : « il n'y a pas de transition ».)
    const wet = (k: number) => this.ring.some((d) => sea[k + d]) || sea[k];
    for (let k = 0; k < river.length; k++) if (river[k] && wet(k)) river[k] = 0;
    cleanThin(river, () => false);
    const flow = river;
    // Le lac de lave au pied du volcan, où finissent toutes ses coulées, celles des flancs aussi (18 décembre 2026 : « mets
    // la lave autour du volcan un peu plus, elle jette pas toujours dans la lave »). Rien sous le cône (underCone) : quand il
    // s'efface devant le joueur, ou sous la lueur de la nuit, la lave se voyait « sur le volcan ».
    const pool = this.mask((x, y, k) => Boolean(mine[k]) && this.height(k) === 1 && !rim[k] && !this.ring.some((d) => rim[k + d]) && moat(x - VENT.x, y - VENT.y, wave(x, y, 61)));
    cleanThin(pool, () => false);
    this.all((x, y, k) => {
      if (!pool[k]) return;
      world.lava![k] = 1;
      this.decal(blobTile(pool, x + HUB.x, y + HUB.y, BLOB.lava), x, y);
      this.block(k);
      world.tall[k] = 0;
    });
    this.all((x, y, k) => {
      if (!river[k]) return;
      // (Sous le tablier du pont, la lave ne vit pas : sa lueur de nuit, repeinte par-dessus tout, le voilait de rose.)
      // (Ni derrière ses culées, de part et d'autre de l'arche.)
      const pier = y === BRIDGE.y + 4 && Math.abs(x + 0.5 - (BRIDGE.x0 + BRIDGE.x1) / 2) > 2.6;
      if (!(x >= BRIDGE.x0 && x < BRIDGE.x1 && ((y >= BRIDGE.y && y <= BRIDGE.y + 3) || pier))) world.lava![k] = 1;
      // (Sans fond de lave dessous : il dépassait, en carrés rouges, au dos des berges arrondies.)
      this.decal(blobTile(flow, x + HUB.x, y + HUB.y, BLOB.lava), x, y);
      if (onBridge(x, y)) this.kept.add(k);
      else this.block(k);
      world.tall[k] = 0;
      // Au bout de la langue, la roche se fige en récifs dans l'eau.
      if (river[k + 1] || !sea[k + 2]) return;
      // (Sans vapeur : « tu peux enlever la fumée entre l'eau et la lave », 18 décembre 2026.)
      if (hash2(x, y, 167) < 0.6 && sea[k + 3]) {
        world.objects.push({ sprite: PROPS.waterRocks[1], x: (x + 2.5 + Math.floor(hash2(x, y, 168) * 2) + HUB.x) * TILE, y: (y + 1 + HUB.y) * TILE, fades: false });
      }
    });
    // (Dessiné d'un seul tenant, une demi-case plus haut que ses cases : le tablier est sous les pieds, on ne monte plus sur le
    // garde-corps du haut, et l'on passe derrière celui du bas. Retour du 18 décembre 2026 : « on a l'impression que dès qu'il y
    // a la rambarde on est coincé alors que techniquement il faut aller derrière ».)
    this.put(STONE_BRIDGE.deck, (BRIDGE.x0 + BRIDGE.x1) / 2, BRIDGE.y - 0.5, false);
    this.put(STONE_BRIDGE.front, (BRIDGE.x0 + BRIDGE.x1) / 2, BRIDGE.y + 3.5, false);
    // Ses rochers (VOLCANIC.rocks), au large des berges et loin du pont : on ne les croise qu'au milieu du flot.
    this.all((x, y, k) => {
      if (!river[k] || hash2(x, y, 181) > 0.07 || Math.abs(y - BRIDGE.y - 2) < 5) return;
      if (![-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => river[k + dx + dy * W]))) return;
      const rock = VOLCANIC.rocks[Math.floor(hash2(x, y, 182) * VOLCANIC.rocks.length)];
      world.objects.push({ sprite: rock, x: (x + 0.5 + HUB.x) * TILE, y: (y + 0.85 + HUB.y) * TILE, fades: false });
    });
    // Le volcan du joueur (VOLCANO), sur son socle : endormi tant que la Coulée de lave n'est pas bâtie, il fume ; puis il
    // s'éveille sous nos yeux.
    const lit = this.habitats.includes('fire');
    // (Remonté de deux cases le 15 décembre 2026, « remonter un peu le volcan » : son cratère touche le fond de l'île.)
    this.put(lit ? VOLCANO.awake : VOLCANO.asleep, VENT.x, VENT.y);
    // (Remonté encore le 18 décembre 2026 : « tu peux le mettre encore un peu plus au nord ».)
    world.chimneys!.push({ x: (VENT.x + HUB.x) * TILE, y: (VENT.y - 7.2 + HUB.y) * TILE, color: lit ? '#6b5a58' : '#8d8682', size: lit ? 2.1 : 1.2 });
    // Le pont du joueur (STONE_BRIDGE) : garde-corps, tablier de deux rangées, garde-corps et son arche, la lave dessous.
    for (let x = BRIDGE.x0; x < BRIDGE.x1; x++) {
      if (!river[this.k(x, BRIDGE.y + 4)]) this.block(this.k(x, BRIDGE.y + 4));
      for (const y of [BRIDGE.y, BRIDGE.y + 3]) this.block(this.k(x, y));
      for (const y of [BRIDGE.y + 1, BRIDGE.y + 2]) {
        this.unblock(this.k(x, y));
        this.kept.add(this.k(x, y));
      }
    }
  }

  /** Les chemins de terre, et la grande route pavée. */
  private paths(): void {
    const { world, mine, rim } = this;
    const dist = roadMap();
    const paved = this.mask((x, y, k) => onPaved(x, y) && Boolean(world.inside[k]) && !world.water[k]);
    this.all((x, y, k) => {
      if (paved[k]) this.unblock(k);
      const d = dist.get(cellKey(x, y)) ?? 9;
      if (d >= TRAIL_R || paved[k] || !world.inside[k] || world.water[k] || rim[k]) return;
      // (Sur la roche, la neige et la cendre, pas de chemin de terre : on y marche partout.)
      const z = zoneAt(x, y);
      if (z && ZONES[z].relief) return;
      // Le débarcadère descend à travers la Fontaine, pavée une fois bâtie ; le parvis du Cimetière est de cendre.
      if ((z === 'fairy' || z === 'ghost') && this.habitats.includes(z)) return;
      world.path[k] = 1;
      world.tall[k] = 0;
      if (mine[k]) this.unblock(k);
    });
    world.lanes!.push({ mask: paved, fill: LANE.paleCobble, edge: this.mask((x, y, k) => world.path[k] === 1 || (mine[k] === 1 && ZONES[zoneAt(x, y) ?? 'normal'].relief === true)) });
    this.drop((k) => paved[k] === 1 || (mine[k] === 1 && world.path[k] === 1));
  }

  /** La neige : la Banquise sur son autre rive, son chemin, et les glaces à la dérive. */
  private snowfield(): void {
    const { mine } = this;
    this.all((x, y, k) => {
      if (mine[k] && y >= 115 && (zoneAt(x, y) === 'ice' || floeAt(x, y))) this.snow[k] = 1;
    });
  }

  /**
   * La montagne de neige, au sud de la Banquise : trois rangs de sommets serrés, à la place de la forêt. On n'y entre pas : le pays
   * s'arrête à leur pied.
   */
  private snowRange(): void {
    const { world } = this;
    // (Les arbres du bord, qui dépassent de la carte, avec les autres.)
    world.objects = world.objects.filter((o) => (o.y - 1) / TILE - HUB.y < SNOW_WALL + 2);
    for (let row = 0; row < 3; row++) {
      for (let x = -70 + (row % 2) * 4.2; x < 92; x += 8.4) {
        const roll = (n: number) => hash2(Math.round(x * 10), row, 6200 + n);
        world.objects.push({ sprite: SNOW_PEAKS[Math.floor(roll(0) * SNOW_PEAKS.length)], x: (x + roll(1) * 2.6 + HUB.x) * TILE, y: (SNOW_WALL + 9.2 + row * 3.6 + roll(2) * 1.6 + HUB.y) * TILE, fades: false });
      }
    }
  }
  /** Des icebergs qui flottent au large, entre la plage et la Banquise : jamais sur le chemin de glace. */
  private icebergs(): void {
    const { world, W } = this;
    const at: [number, number][] = [];
    for (let tries = 0; at.length < 16 && tries < 4000; tries++) {
      const roll = (n: number) => hash2(tries, n, 6400);
      const x = Math.floor(-60 + roll(0) * 142);
      const y = Math.floor(136 + roll(1) * 40);
      let open = true;
      for (let dy = -3; dy <= 1 && open; dy++) {
        for (let dx = -4; dx <= 4 && open; dx++) {
          const i = x + dx + HUB.x + (y + dy + HUB.y) * W;
          open = !!world.sea![i] && !!world.inside[i] && !world.blocked[i] && !iceWay(x + dx, y + dy);
        }
      }
      if (!open || at.some(([px, py]) => Math.hypot(px - x, py - y) < 10)) continue;
      at.push([x, y]);
      this.put(GEMINI_ART.icebergs[Math.floor(roll(2) * 4)], x, y + 0.98);
    }
  }
  /** Des cases de glace : on y glisse. */
  freeze(m: Uint8Array): void {
    const ice = (this.world.ice ??= new Uint8Array(m.length));
    for (let i = 0; i < m.length; i++) if (m[i]) ice[i] = 1;
  }
  /**
   * Le chemin de glace, de la plage à la Banquise, là dès que le vallon s'ouvre (18 décembre 2026, « tu glisses tout le long, tu
   * traverses l'eau »). Rien dessus ; de part et d'autre, un liseré de neige, puis l'eau.
   */
  private iceRoad(): void {
    const { kept, ring } = this;
    const way = this.mask((x, y) => iceWay(x, y) && y < 157);
    useGrid(this.W, this.H);
    this.all((x, y, k) => {
      if (!way[k]) return;
      this.decal(blobTile(way, x + HUB.x, y + HUB.y, BLOB.ice), x, y);
      for (const d of [0, ...ring]) kept.add(k + d);
    });
    this.freeze(way);
  }

  /** La plage, à l'est : des palmiers, des rochers pâles, des galets. Elle est là d'office, elle n'est à personne. */
  private beach(): void {
    const { world, W, sea } = this;
    this.salt = 9600;
    this.draws = 0;
    this.all((x, y, k) => {
      if (!this.mine[k] || !beachAt(x, y) || world.blocked[k] || world.lava?.[k] || this.kept.has(k) || this.rim[k] || this.snow[k]) return;
      // (Jamais au bord de l'eau ni de la lave : on prend son élan, on sort où l'on veut.)
      const near = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => sea[k + dx + dy * W] || world.lava?.[k + dx + dy * W] || world.blocked[k + dx + dy * W]));
      const roll = this.rnd();
      if (near || (x + y) % 2) return;
      // (Ni palmier ni galet clair sur la roche qui suit la lave jusqu'à la mer : des cailloux seulement.)
      if (this.ashen[k] && roll < 0.08) return;
      if (roll < 0.05) this.put(TREES.palm[Math.floor(this.rnd() * 2)], x + 0.5, y + 0.95);
      else if (roll < 0.08) this.put(PROPS.paleStones[Math.floor(this.rnd() * 4)], x + 0.5, y + 0.95);
      else if (roll < 0.13) this.put(VALLEY_ART.pebbles[Math.floor(this.rnd() * 2)], x + 0.5, y + 0.8, false);
    });
  }

  /**
   * La forêt gelée (13 décembre 2026, retour du joueur : « des arbres gelés […] ça prend une grande partie du
   * territoire ») : sur l'autre rive, la neige va jusqu'au bord de la carte, et les arbres y sont des sapins enneigés.
   */
  private frozenWoods(): void {
    const { world, W, H, mine, snow } = this;
    for (let k = (146 + HUB.y) * W; k < snow.length; k++) if (!world.water[k] && !world.path[k] && !mine[k]) snow[k] = 1;
    world.flat = world.flat.filter((f) => !snow[f.y * W + f.x] || mine[f.y * W + f.x]);
    const woods = new Set<SpriteDef>(Object.entries(TREES).flatMap(([n, v]) => (n === 'snowy' || n === 'dead' || n === 'palm' ? [] : (v as readonly SpriteDef[]))));
    // (Ceux du bord dépassent de la carte : on regarde la case du bord la plus proche.)
    const inMap = (v: number, n: number) => Math.floor(Math.min(n - 2.5, Math.max(1.5, v)));
    for (const o of world.objects) {
      if (!woods.has(o.sprite) || !snow[inMap((o.y - 1) / TILE, H) * W + inMap(o.x / TILE, W)]) continue;
      o.sprite = TREES.snowy[Math.floor(hash2(Math.floor(o.x), Math.floor(o.y), 6151) * TREES.snowy.length)];
    }
  }

  /**
   * Aucun arbre ne pousse devant un nid (22 décembre 2026, retour du joueur : « tu as un nid qui est superposé sur un autre
   * asset, ça va pas du tout ») : ceux de la forêt et des lisières, plantés sans le connaître, s'en vont s'ils le couvrent.
   */
  private freeBeds(homes: readonly ValleyHome[]): void {
    const { world, W } = this;
    const trees = new Set<SpriteDef>([...Object.values(TREES).flat(), GEMINI_ART.deadTree] as SpriteDef[]);
    const beds = homes.flatMap((h) => h.beds.map((b) => ({ x: (b.x + HUB.x) * TILE, y: (b.y + HUB.y) * TILE, half: b.half + 12 })));
    world.objects = world.objects.filter((o) => {
      if (!trees.has(o.sprite)) return true;
      const [, , w, h] = o.sprite.rect;
      const [x0, y0] = [o.x - w / 2 + 3, o.y - o.sprite.foot + 3];
      if (!beds.some((b) => Math.min(x0 + w - 6, b.x + b.half) - Math.max(x0, b.x - b.half) > 4 && Math.min(y0 + h - 6, b.y + 13) - Math.max(y0, b.y - 24) > 3)) return true;
      const half = o.sprite.trunk / 2;
      for (let x = Math.floor(o.x / TILE - half + 0.1); x <= Math.floor(o.x / TILE + half - 0.1); x++) this.unblock(Math.floor(o.y / TILE - 0.05) * W + x);
      return false;
    });
  }

  /**
   * Une fois le décor semé, rend à chaque habitat l'accès qu'il avait sans lui (`before`) : si un arbre ou un rocher a
   * bouché le seul passage, on ôte ceux du chemin le plus court, en en touchant le moins possible. Rend ce qu'on atteint.
   */
  private clearWay(homes: readonly ValleyHome[], before: Uint8Array): Uint8Array {
    const { world, W } = this;
    const foot = (o: WorldMap['objects'][number]): number[] => {
      const [ox, oy, half] = [o.x / TILE, o.y / TILE, o.sprite.trunk / 2];
      const rows = Math.max(1, Math.ceil((o.sprite.depth ?? 6) / TILE));
      const out: number[] = [];
      for (let r = 0; r < rows; r++) for (let x = Math.floor(ox - half + 0.1); x <= Math.floor(ox + half - 0.1); x++) out.push((Math.floor(oy - 0.05) - r) * W + x);
      return out;
    };
    let reach = walkable(world);
    for (const home of homes) {
      const f = home.floor;
      let [goal, score] = [-1, Infinity];
      this.each(f.x - 8, f.y - 6, f.x + 8, f.y + 6, (x, y, k) => {
        if (!before[k] || world.blocked[k] || world.water[k] || zoneAt(x, y) !== home.habitat.type) return;
        const d = Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y);
        if (d < score) [goal, score] = [k, d];
      });
      if (goal < 0 || reach[goal]) continue;
      const over = new Map<number, WorldMap['objects'][number][]>();
      for (const o of world.objects) if (o.sprite.trunk) for (const k of foot(o)) over.set(k, [...(over.get(k) ?? []), o]);
      // Du but à ce qu'on atteint, un décor à ôter compte pour vingt pas.
      const cost = new Map<number, number>([[goal, 0]]);
      const prev = new Map<number, number>();
      const todo = new Set([goal]);
      let end = -1;
      while (todo.size) {
        let k = -1;
        for (const n of todo) if (k < 0 || cost.get(n)! < cost.get(k)!) k = n;
        todo.delete(k);
        if (reach[k]) {
          end = k;
          break;
        }
        for (const n of [k + 1, k - 1, k + W, k - W]) {
          if (!before[n] || world.water[n] || (world.blocked[n] && !over.has(n))) continue;
          const c = cost.get(k)! + (world.blocked[n] ? 20 : 1);
          if (c >= (cost.get(n) ?? Infinity)) continue;
          cost.set(n, c);
          prev.set(n, k);
          todo.add(n);
        }
      }
      if (end < 0) continue;
      const gone = new Set<WorldMap['objects'][number]>();
      for (let k: number | undefined = end; k !== undefined; k = prev.get(k)) if (world.blocked[k]) for (const o of over.get(k) ?? []) gone.add(o);
      for (const o of gone) for (const k of foot(o)) if (before[k]) this.unblock(k);
      world.objects = world.objects.filter((o) => !gone.has(o));
      reach = walkable(world);
    }
    return reach;
  }

  /**
   * Les urnes à nectar (Save.habitatLures), tout le décor en place : une par habitat, à la place voulue (home.urn) ou
   * au bout du coin où l'on flâne, toujours sur une case de la zone qu'on atteint à pied, la plus proche.
   */
  private urns(homes: readonly ValleyHome[], reach: Uint8Array): void {
    const { world, W } = this;
    for (const home of homes) {
      const f = home.floor;
      const want = home.urn ?? { x: Math.floor(f.x + f.rx + 0.5) + 0.5, y: Math.floor(f.y) + 0.9 };
      let best: { x: number; y: number; d: number } | null = null;
      this.each(want.x - 16, want.y - 14, want.x + 16, want.y + 14, (x, y, k) => {
        if (!reach[k] || this.rim[k] || world.path[k] || zoneAt(x, y) !== home.habitat.type) return;
        // Devant elle, la case d'où on lui parle ; et de quoi passer d'un côté au moins.
        if (!reach[k + W] || (!(reach[k - 1] && reach[k + W - 1]) && !(reach[k + 1] && reach[k + W + 1]))) return;
        // (Haute de deux cases et demie : ni lampadaire devant elle, ni tronc collé à son flanc.)
        const [ux, uy] = [(x + 0.5 + HUB.x) * TILE, (y + 0.9 + HUB.y) * TILE];
        const hidden = world.objects.some((o) => {
          const [, , w, h] = o.sprite.rect;
          return Math.abs(o.x - ux) < w / 2 + 11 && o.y > uy - 10 && o.y - Math.min(h, o.sprite.foot) < uy - 4;
        });
        // (Et, si elle peut, sans masquer ce qui se trouve juste derrière elle : un banc, une stèle.)
        const hides = world.objects.some((o) => o.sprite.trunk > 0 && Math.abs(o.x - ux) < o.sprite.rect[2] / 2 + 9 && o.y <= uy - 10 && o.y > uy - 30);
        const d = Math.hypot(x + 0.5 - want.x, y + 0.9 - want.y) + (hidden ? 7 : 0) + (hides ? 0.4 : 0) + (home.beds.some((s) => Math.hypot(s.x - x - 0.5, s.y - y - 0.9) < 1.6) ? 6 : 0);
        if (!best || d < best.d) best = { x: x + 0.5, y: y + 0.9, d };
      });
      const at = (best as Spot | null) ?? want;
      // Son urne à elle, vide : le camp la remplit quand un nectar y est posé (camp.ts).
      this.put(URNS[home.habitat.type].empty, at.x, at.y);
      home.urn = { x: at.x, y: at.y };
    }
  }

  /**
   * Les huttes d'un habitat (HUT_LOTS), celles qu'on a achetées à son référent. Leurs places sont réservées d'avance, bâties ou
   * non : le décor semé autour ne bouge pas quand on en achète une. Chaque habitat a sa façade (world/houses.ts, HOUSE_FRONTS).
   */
  private houses(home: ValleyHome): void {
    const { type } = home.habitat;
    const lots = HUT_LOTS[type];
    for (const [x, y] of lots) this.each(x - 3, y - 4, x + 3, y + 1.4, (_x, _y, k) => this.kept.add(k));
    home.lots = lots.length;
    home.houses = lots.slice(0, this.t.huts?.[type] ?? 0).map(([x, y]) => {
      this.put(frontOf(type), x, y);
      return { x, y };
    });
  }

  /**
   * La place du référent d'un habitat (18 décembre 2026 : « un Pokémon référent pour chaque habitat, lui il sera tout le
   * temps là ») quand son décor ne lui en donne pas une : à deux pas de l'urne, bien en vue, les cases autour libres.
   */
  private keeperAt(home: ValleyHome, open: Uint8Array): Spot | null {
    const { world, W } = this;
    const u = home.urn ?? home.at;
    let best: (Spot & { d: number }) | null = null;
    this.each(u.x - 9, u.y - 7, u.x + 9, u.y + 8, (x, y, k) => {
      if (zoneAt(x, y) !== home.habitat.type || this.rim[k] || world.ice?.[k]) return;
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (!open[k + dx + dy * W] || world.water[k + dx + dy * W]) return;
      const at = { x: x + 0.5, y: y + 0.7 };
      const from = Math.hypot(at.x - u.x, at.y - u.y);
      if (from < 1.9) return;
      const [px, py] = [(at.x + HUB.x) * TILE, (at.y + HUB.y) * TILE];
      const hidden = world.objects.some((o) => Math.abs(o.x - px) < o.sprite.rect[2] / 2 + 10 && o.y > py + 2 && o.y - o.sprite.foot < py - 2);
      // (Sur le côté de l'urne plutôt que derrière, et pas sur un nid.)
      const d = from + (hidden ? 6 : 0) + (at.y < u.y - 0.6 ? 2 : 0) + (Math.abs(at.x - u.x) < 1.6 ? 1 : 0) + (home.beds.some((b) => Math.hypot(b.x - at.x, b.y - at.y) < 2) ? 5 : 0) + (world.tall[k] ? 1 : 0);
      if (!best || d < best.d) best = { ...at, d };
    });
    const b = best as Spot | null;
    return b && { x: b.x, y: b.y };
  }

  /**
   * Ce que rien n'atteint à pied, au sol, entre un rebord et la forêt : quelques arbres, clairsemés. (On barrait
   * tout, et les arbres n'en montraient que la moitié : des murs invisibles, depuis qu'un dash saute les
   * corniches. Maintenant, seul le pied de chaque arbre arrête ; `traps`, debug/valley.ts, vérifie qu'on en ressort.)
   */
  private wildMargins(reach: Uint8Array): void {
    const { world, mine, rim } = this;
    this.all((x, y, k) => {
      if (!mine[k] || world.blocked[k] || world.water[k] || reach[k] || rim[k] || this.height(k) || this.kept.has(k)) return;
      const z = zoneAt(x, y);
      // (Sur une glace à la dérive, un sapin au milieu, jamais au bord : il avait le pied dans l'eau.)
      if (floeAt(x, y) && [-1, 1, -this.W, this.W, this.W - 1, this.W + 1].some((d) => world.water[k + d])) return;
      // Derrière la Falaise, trois cases sans issue entre la roche et la forêt : des arbres serrés, en entier.
      // (Et juste au-dessus, quand le Tatami n'est pas bâti.)
      const shut = z === 'dark' || (x < -39 && y >= 77 && y < 80);
      if (!shut && (x % 3 || y % 3 || hash2(x, y, 5087) > 0.5)) return;
      const trees = this.snow[k] ? TREES.snowy : z === 'fire' || z === 'dark' ? TREES.dead : z === 'ground' ? PROPS.cactus : [...TREES.conifer, ...TREES.round];
      this.block(k, shut);
      world.objects.push({ sprite: trees[Math.floor(hash2(x, y, 5099) * trees.length)], x: (x + HUB.x) * TILE + TILE / 2, y: (y + 1 + HUB.y) * TILE - 1, fades: true });
    });
  }

  /**
   * Les bandes de forêt entre deux zones (14 décembre 2026, retour du joueur : « beaucoup de murs invisibles entre les
   * différents biomes »). Hors des cases ouvertes, la carte est barrée d'un bloc, arbre ou pas : une bande de deux
   * ou trois cases d'herbe et d'arbres espacés arrêtait net. On y passe entre les troncs : celles qu'on
   * traverse en cinq cases au plus, et l'herbe nue au bord de la forêt.
   */
  private openGaps(): void {
    const { world, W } = this;
    const GAP = 6;
    const was = world.inside.slice();
    const ground = (k: number) => was[k] === 1;
    const covered = new Uint8Array(W * this.H);
    const trunks = new Set<number>();
    for (const o of world.objects) {
      const [, , w, h] = o.sprite.rect;
      const [x0, y0] = [(o.x - w / 2) / TILE, (o.y - o.sprite.foot) / TILE];
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.H, y0 + h / TILE); y++) {
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x0 + w / TILE); x++) {
          const part = (Math.min(x + 1, x0 + w / TILE) - Math.max(x, x0)) * (Math.min(y + 1, y0 + h / TILE) - Math.max(y, y0));
          if (part > 0.4) covered[y * W + x] = 1;
        }
      }
      const half = o.sprite.trunk / 2;
      const row = Math.floor(o.y / TILE - 0.05);
      if (o.sprite.trunk > 0) for (let x = Math.floor(o.x / TILE - half + 0.1); x <= Math.floor(o.x / TILE + half - 0.1); x++) trunks.add(row * W + x);
    }
    const opened = new Uint8Array(W * this.H);
    const open = (k: number) => {
      opened[k] = world.inside[k] = world.reachable[k] = 1;
      this.unblock(k);
      if (trunks.has(k)) this.block(k, false);
    };
    const span = (k: number, d: number) => {
      let n = 1;
      for (const s of [d, -d]) {
        let i = 1;
        while (i <= GAP && !ground(k + s * i)) {
          if (world.water[k + s * i]) return Infinity;
          i++;
        }
        if (i > GAP) return Infinity;
        n += i - 1;
      }
      return n;
    };
    // (Au sud du lac, et entre le camp et la montagne : sans quoi, sauté du Perchoir au nord, on tournait en rond.)
    this.each(-HUB.x + GAP + 1, 3, W - HUB.x - GAP - 1, this.H - HUB.y - GAP - 1, (x, y, k) => {
      if (was[k] || world.water[k] || (y < 43 && x < 36)) return;
      if (Math.min(span(k, 1), span(k, W)) < GAP) open(k);
    });
    // L'herbe nue au bord de la forêt : de proche en proche, trois cases au plus.
    for (let n = 0; n < 3; n++) {
      const next: number[] = [];
      this.each(-HUB.x + 3, 22, W - HUB.x - 3, this.H - HUB.y - 3, (_x, _y, k) => {
        if (!world.inside[k] && !world.water[k] && !covered[k] && [1, -1, W, -W].some((d) => world.inside[k + d])) next.push(k);
      });
      for (const k of next) open(k);
    }
    // Une case ouverte seule entre des troncs et un rebord est un piège : on y saute, on n'en sort plus. Refermée.
    const reach = walkable(world);
    for (let k = 0; k < opened.length; k++) {
      if (!opened[k] || reach[k] || world.blocked[k]) continue;
      world.inside[k] = world.reachable[k] = 0;
      this.block(k);
    }
  }

  // ── Ce que chaque parcelle (Plot) emprunte ──

  /** Une case où poser quelque chose : dans la zone, à pied, ni eau, ni chemin, ni obstacle, ni réservée. */
  free(type: PokeType, x: number, y: number): boolean {
    const k = this.k(x, y);
    const w = this.world;
    return zoneAt(x, y) === type && this.mine[k] === 1 && !w.water[k] && !w.path[k] && !w.blocked[k] && !this.kept.has(k) && !this.rim[k];
  }
  get api() {
    return {
      world: this.world,
      place: this.t.place,
      rim: this.rim,
      kept: this.kept,
      k: (x: number, y: number) => this.k(x, y),
      each: this.each.bind(this),
      mask: this.mask.bind(this),
      rnd: () => this.rnd(),
      put: this.put.bind(this),
      decal: this.decal.bind(this),
      block: this.block.bind(this),
      unblock: this.unblock.bind(this),
      drop: this.drop.bind(this),
      grid: () => useGrid(this.W, this.H),
      noise: (x: number, y: number) => hash2(x, y, this.salt),
      bounds: (type: PokeType) => {
        const b = this.bounds(type);
        return { x0: b.x - HUB.x, y0: b.y - HUB.y, x1: b.x - HUB.x + b.w, y1: b.y - HUB.y + b.h };
      },
    };
  }
}

/** La roche d'un rebord, d'après l'endroit. */
function rockOf(x: number, y: number): Blob {
  const z = zoneAt(x, y);
  // (Toute la Falaise, même là où son bord sort de la zone : la roche changeait de teinte au milieu.)
  if (x < -26 && y > 77 && y < 104) return BLOB.cliffDark;
  if (z === 'ground') return BLOB.cliffSand;
  if (z === 'ice') return BLOB.cliffSnow;
  if (z === 'fire') return VOLCANIC.cliff;
  if (z === 'dark') return BLOB.cliffDark;
  return BLOB.caveRock;
}

/**
 * Le décor d'un habitat bâti. Que des sprites et des tuiles du jeu (retour de test du 16 novembre 2026 : pas de
 * décor dessiné à la main), placés d'après le plan du joueur.
 */
class Plot {
  private readonly api: Valley['api'];
  private readonly type: PokeType;

  constructor(
    private readonly v: Valley,
    private readonly home: ValleyHome,
  ) {
    this.api = v.api;
    this.type = home.habitat.type;
  }

  decorate(): void {
    this[this.type]();
  }
  /** Le relief d'un habitat pas encore bâti : de quoi l'habiller, sans rien de ce qu'on bâtira. */
  wild(): void {
    const t = this.type;
    const stones = [...PROPS.rockSmall, CAVE.rocks[1], ...PROPS.boulder];
    if (t === 'ice') {
      this.scatter(TREES.snowy, 26, { gap: 3 });
      this.scatter([...PROPS.snowRocks, ...PROPS.snowBoulder], 16, { gap: 2.4 });
    } else if (t === 'flying') {
      this.scatter([...TREES.conifer, ...TREES.pineSmall], 12, { gap: 3 });
      this.scatter(stones, 8, { gap: 2.4 });
    } else if (t === 'water') {
      this.scatter(TREES.palm, 8, { gap: 3 });
      this.scatter(PROPS.paleStones, 8, { gap: 2.2 });
      this.scatter(VALLEY_ART.pebbles, 6, { blocks: false, gap: 1 });
    } else if (t === 'ground') {
      this.scatter(PROPS.cactus, 18, { gap: 3 });
      this.scatter(stones, 12, { gap: 2.4 });
    } else {
      this.scatter(t === 'fire' || t === 'dark' ? TREES.dead : stones, t === 'fire' ? 7 : 3, { gap: 3 });
      this.scatter(stones, t === 'fire' ? 8 : 5, { gap: 2.2, where: this.edge });
      this.scatter(VALLEY_ART.pebbles, 5, { blocks: false, gap: 1 });
    }
  }

  private free(x: number, y: number): boolean {
    return this.v.free(this.type, x, y);
  }
  private put(sp: SpriteDef, x: number, y: number, blocks = true): void {
    this.api.put(sp, x, y, blocks);
  }
  /** Un sol tiré au cordeau ou non : `test` dit quelles cases (parmi les libres de la zone), bordé d'herbe. */
  private lane(test: (x: number, y: number) => boolean, fill: readonly Tile[], edge?: Uint8Array): Uint8Array {
    const { world } = this.api;
    const m = this.api.mask((x, y, k) => zoneAt(x, y) === this.type && !world.water[k] && !this.api.rim[k] && !world.path[k] && test(x, y));
    this.api.grid();
    cleanThin(m, () => false);
    world.lanes!.push({ mask: m, fill, edge });
    return m;
  }
  /**
   * Un terrain bordé posé par-dessus le sol (glace, bassin, flaque). `swim` : de l'eau, où l'on nage et qui scintille
   * comme le lac (14 décembre 2026, retour du joueur : « il y a des endroits où il y a de l'eau, elle n'est pas animée,
   * on peut pas nager dedans » ; c'étaient des obstacles peints).
   */
  private blob(m: Uint8Array, b: Blob, swim = false): Uint8Array {
    const { world } = this.api;
    this.api.grid();
    cleanThin(m, () => false);
    const b0 = this.api.bounds(this.type);
    this.api.each(b0.x0, b0.y0, b0.x1, b0.y1, (x, y, k) => {
      if (!m[k]) return;
      if (b.fill) this.api.decal(b.fill, x, y);
      this.api.decal(blobTile(m, x + HUB.x, y + HUB.y, b), x, y);
      if (!swim) return;
      world.pools ??= new Uint8Array(world.water.length);
      world.water[k] = world.pools[k] = 1;
      world.tall[k] = 0;
      this.api.unblock(k);
    });
    world.flat = world.flat.filter((f) => !m[f.y * world.w + f.x]);
    return m;
  }
  /** Des ovales réunis, au bord un peu bruité, dans la zone. */
  private ovals(list: readonly (readonly [x: number, y: number, rx: number, ry: number])[], noise = 0.25): Uint8Array {
    const { world, rim, kept } = this.api;
    return this.api.mask((x, y, k) => zoneAt(x, y) === this.type && !rim[k] && !kept.has(k) && !world.path[k] && !world.water[k] && list.some(([cx, cy, rx, ry]) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1 + (this.api.noise(x, y) - 0.5) * noise));
  }
  /** Réserve des cases : on y marche, rien ne s'y pose. */
  private keep(x0: number, y0: number, x1: number, y1: number): void {
    this.api.each(x0, y0, x1, y1, (_x, _y, k) => this.api.kept.add(k));
  }
  /** Un grand décor cacherait-il un habitant (le coin où l'on flâne, une couche) ? Retour du 12 décembre 2026. */
  private hides(sp: SpriteDef, at: Spot): boolean {
    if (sp.foot < TILE * 1.5) return false;
    const [x0, x1] = [at.x - sp.rect[2] / TILE / 2, at.x + sp.rect[2] / TILE / 2];
    const [y0, y1] = [at.y - sp.foot / TILE, at.y - 0.2];
    const f = this.home.floor;
    const nx = Math.min(Math.max(f.x, x0), x1) - f.x;
    const ny = Math.min(Math.max(f.y, y0), y1) - f.y;
    if ((nx / (f.rx + 1)) ** 2 + (ny / (f.ry + 0.8)) ** 2 <= 1) return true;
    return this.home.beds.some((b) => b.x > x0 - 0.6 && b.x < x1 + 0.6 && b.y > y0 - 0.4 && b.y < y1 + 0.8);
  }
  private taken(x: number, y: number, r: number): boolean {
    return this.api.place.occupied({ x: x + HUB.x, y: y + HUB.y }, r);
  }
  /** Sème `n` décors tirés de `pick`, sur des cases libres (là où `where` le veut), à `gap` cases de tout autre. */
  private scatter(pick: readonly SpriteDef[], n: number, o: { gap?: number; blocks?: boolean; where?: (x: number, y: number) => boolean } = {}): void {
    const { rnd } = this.api;
    const b = this.api.bounds(this.type);
    const gap = o.gap ?? 1.6;
    for (let k = 0, tries = 0; k < n && tries < n * 60; tries++) {
      const x = Math.floor(b.x0 + rnd() * (b.x1 - b.x0));
      const y = Math.floor(b.y0 + rnd() * (b.y1 - b.y0));
      const sp = pick[Math.floor(rnd() * pick.length)];
      const span = Math.max(1, sp.trunk);
      const left = x - Math.floor((span - 1) / 2);
      let ok = true;
      for (let dx = 0; dx < span && ok; dx++) ok = this.free(left + dx, y);
      const at = { x: left + span / 2, y: y + 0.9 };
      if (!ok || (o.where && !o.where(x, y)) || this.taken(at.x, at.y, gap) || this.hides(sp, at)) continue;
      this.put(sp, at.x, at.y, o.blocks ?? true);
      k++;
    }
  }
  /** Des fleurs à plat (elles ondulent) sur `n` cases libres. */
  private flowers(n: number, pick: readonly Tile[] = FLOWERS, where: (x: number, y: number) => boolean = () => true): void {
    const { rnd, world } = this.api;
    const b = this.api.bounds(this.type);
    for (let k = 0, tries = 0; k < n && tries < n * 20; tries++) {
      const x = Math.floor(b.x0 + rnd() * (b.x1 - b.x0));
      const y = Math.floor(b.y0 + rnd() * (b.y1 - b.y0));
      if (!this.free(x, y) || !where(x, y) || this.taken(x + 0.5, y + 0.9, 0.9)) continue;
      if (world.flat.some((f) => f.x === x + HUB.x && f.y === y + HUB.y)) continue;
      world.flat.push({ tile: pick[Math.floor(rnd() * pick.length)], x: x + HUB.x, y: y + HUB.y });
      k++;
    }
  }
  private tallGrass(where: (x: number, y: number) => boolean): void {
    const b = this.api.bounds(this.type);
    this.api.each(b.x0, b.y0, b.x1, b.y1, (x, y, k) => {
      if (this.free(x, y) && where(x, y) && !this.taken(x + 0.5, y + 0.9, 0.8)) this.api.world.tall[k] = 1;
    });
  }
  /** Une clôture en cadre, une case par poteau ; `gap` : les ouvertures. */
  private fence(x0: number, y0: number, x1: number, y1: number, set: { origin: Tile }, gap: (x: number, y: number) => boolean = () => false): void {
    const [c, r] = set.origin;
    this.api.each(x0, y0, x1 + 1, y1 + 1, (x, y, k) => {
      const col = x === x0 ? 0 : x === x1 ? 2 : 1;
      const row = y === y0 ? 0 : y === y1 ? 2 : 1;
      if ((col === 1 && row === 1) || gap(x, y)) return;
      this.post([c + col, r + row], x, y, k);
    });
  }
  /** Une case de clôture ou de haie. */
  private post(tile: Tile, x: number, y: number, k = this.api.k(x, y)): void {
    const { world } = this.api;
    if (!world.inside[k] || world.water[k] || world.path[k] || this.api.rim[k]) return;
    world.objects.push({ sprite: { rect: [tile[0] * TILE, tile[1] * TILE, TILE, TILE], foot: TILE - 1, trunk: 1 }, x: (x + HUB.x) * TILE + TILE / 2, y: (y + 1 + HUB.y) * TILE - 1, fades: false });
    // (Un dash passe au travers : « quand on dash, on doit pouvoir traverser les barrières ».)
    this.api.block(k, false);
  }
  /** Une haie taillée sur ces cases : chaque case prend la pièce que veulent ses voisines. */
  private hedge(cells: readonly (readonly [number, number])[]): void {
    const set = new Set(cells.map(([x, y]) => cellKey(x, y)));
    const a = VALLEY_ART.hedge;
    for (const [x, y] of cells) {
      const [n, s, w, e] = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => set.has(cellKey(x + dx, y + dy)));
      const tile = e && s && !w && !n ? a.tl : w && s && !e && !n ? a.tr : e && n && !w && !s ? a.bl : w && n && !e && !s ? a.br : w || e ? a.h[!w ? 0 : !e ? 2 : 1] : a.v[!n ? 0 : !s ? 2 : 1];
      this.post(tile, x, y);
    }
  }
  /**
   * La place de l'urne (14 décembre 2026, retour du joueur : « je veux vraiment qu'elles soient placées de manière
   * stratégique, parce que des fois, elles sont juste dans une entrée un peu random »). Une seule règle pour les
   * dix-huit : au bout de l'axe par où l'on entre, au point fort de la zone. Rien d'autre ne se pose autour (`r`, en cases).
   */
  private urnAt(x: number, y: number, r = 1.8): void {
    this.home.urn = { x, y };
    this.api.each(x - r - 1, y - r - 1, x + r + 1, y + r + 2, (cx, cy, k) => {
      if (Math.hypot(cx + 0.5 - x, cy + 0.2 - y) < r + 0.4) this.api.kept.add(k);
    });
  }
  /** Un cercle runique de trois cases (VALLEY_ART.circles), à plat, centré sur la case (x, y). */
  private circle(name: keyof typeof VALLEY_ART.circles, x: number, y: number): void {
    const [c, r] = VALLEY_ART.circles[name];
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
      this.api.decal([c + dx, r + dy], x - 1 + dx, y - 1 + dy);
      this.api.kept.add(this.api.k(x - 1 + dx, y - 1 + dy));
    }
  }
  /**
   * Au bord de la zone (à deux cases d'un rebord ou du voisin) ? Les rochers s'y tiennent : semés partout, « il y a trop
   * de rochers qui gênent le chemin quand je me balade ».
   */
  private readonly edge = (x: number, y: number): boolean =>
    [-2, -1, 0, 1, 2].some((dy) => [-2, -1, 0, 1, 2].some((dx) => this.api.rim[this.api.k(x + dx, y + dy)] === 1 || zoneAt(x + dx, y + dy) !== this.type));
  /** Le nid de son type (BEDS), au plus près de (x, y). */
  private bed(x: number, y: number): void {
    const [big, small] = BEDS[this.type];
    // Au Combat, le nid se pose sur le tatami, dont les cases sont déjà réservées.
    if (this.type === 'fighting') return this.lay(small, 3, 3, Math.round(x - 1.5), Math.round(y - 1.5));
    // Le grand, sur quatre cases, ou le petit, sur trois, là où la place manque.
    if (!this.bedOf(big, 4, 3, x, y, 4)) this.bedOf(small, 3, 3, x, y, 8);
  }
  private bedOf(den: Nest, w: number, h: number, x: number, y: number, far: number): boolean {
    const x0 = Math.round(x - w / 2);
    const y0 = Math.round(y - h / 2);
    for (let r = 0; r < far; r++) {
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
          const [bx, by] = [x0 + ox, y0 + oy];
          let ok = !this.taken(bx + w / 2, by + h / 2, w / 2 + 0.4);
          for (let yy = 0; yy < h && ok; yy++) for (let xx = 0; xx < w && ok; xx++) ok = this.free(bx + xx, by + yy);
          if (!ok) continue;
          this.lay(den, w, h, bx, by);
          return true;
        }
      }
    }
    return false;
  }
  /**
   * Pose un nid sur `w` × `h` cases, leur coin en (bx, by) : son fond au sol, son rebord avant par-dessus celui qui y dort
   * (`Nest`). On marche dessus (13 décembre 2026 : « il faudra pouvoir marcher dessus ») ; rien d'autre ne s'y pose.
   */
  private lay(den: Nest, w: number, h: number, bx: number, by: number): void {
    const { world, kept } = this.api;
    this.api.each(bx, by, bx + w, by + h, (_x, _y, k) => {
      world.tall[k] = 0;
      kept.add(k);
    });
    world.flat = world.flat.filter((f) => f.x - HUB.x < bx || f.x - HUB.x >= bx + w || f.y - HUB.y < by || f.y - HUB.y >= by + h);
    const [, , nw, nh] = den.base.rect;
    const [cx, top] = [bx + w / 2, by + (h - nh / TILE) / 2];
    this.put(den.base, cx, top + den.base.foot / TILE, false);
    if (den.rim) this.put(den.rim, cx, top + den.rim.foot / TILE, false);
    const s: Bed = { x: cx + (den.at[0] - nw / 2) / TILE, y: top + (den.at[1] + den.r[1] * (den.rim ? 0.8 : 0.5)) / TILE, half: den.r[0] };
    this.api.place.take({ x: s.x + HUB.x, y: s.y + HUB.y });
    this.home.beds.push(s);
  }

  // ── À l'ouest ──

  /** Pâturage : un pré clos de bois, la grange au toit rouge au fond, des meules, une barrière au sud. */
  private normal(): void {
    // La cour : l'enclos de la grange, ouvert au sud, et à l'ouest sur le grand pré.
    this.fence(-46, 47, -27, 56, FENCES.wood, (x, y) => (y === 56 && x >= -39 && x <= -37) || (x === -46 && y >= 50 && y <= 52));
    this.put(DECOR_ART.barn, -37, 51.4);
    this.keep(-39, 52, -35, 57);
    for (const [x, y] of [[-43.5, 50.2], [-30, 49.8], [-30.6, 53.4]] as const) this.hay(x, y);
    this.bed(-43.4, 54.2);
    this.bed(-33, 54);
    this.put(CAMP_PROPS.barrels[0], -41.4, 51.4);
    this.put(CAMP_PROPS.barrels[1], -32.6, 51.2);
    this.put(CAMP_PROPS.logs, -29.6, 55.4);
    // Au milieu du pré, entre la barrière et la grange, sur son rond de terre battue.
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) this.api.decal([CAMP_PROPS.dirt.col + dx, CAMP_PROPS.dirt.row + dy], -39 + dx, 53 + dy);
    this.urnAt(-37.5, 54.4);
    // L'ouest de la ferme (21 décembre 2026, retours du joueur : « elle s'étale vers le nord, mais surtout vers la gauche »,
    // puis « encore agrandir sur la gauche », « le potager, tu peux le rendre mieux, tu mets pas des herbes dedans », et le
    // « kiosque » — le puits couvert et la hutte ronde — retiré). Du nord au sud : le potager de baies, la bergerie, le pré.
    this.berryPatch();
    // La bergerie : le pré clos de barrière blanche où l'on rentre le troupeau (le jeu d'Écrémeuh s'y joue, sur place).
    // Sa porte est à l'est, face au chemin de la cour ; Écrémeuh l'attend à côté.
    const [px0, py0, px1, py1] = [-64, 47, -54, 59];
    this.fence(px0, py0, px1, py1, FENCES.white, (x, y) => x === px1 && y >= 51 && y <= 53);
    this.home.pen = { x: px0, y: py0, w: px1 - px0 + 1, h: py1 - py0 + 1, gate: { x: px1 + 0.5, y: 52.5 } };
    this.keep(px1 - 1, 50, -47, 54);
    for (const [x, y] of [[-61.5, 50.5], [-61.5, 56]] as const) this.hay(x, y);
    this.put(CAMP_PROPS.barrels[0], -57.4, 49.4);
    this.home.trial = { x: -51, y: 49.4 };
    // Le grand pré, au sud : la ferme du fermier contre la lisière, ses meules, son bois ; le reste, de l'herbe où les
    // moutons se sauvent.
    this.put(CAMP_PROPS.cottages[0], -59.5, 66.9);
    this.keep(-62, 67, -57, 70);
    this.hay(-54.5, 64.5);
    this.put(CAMP_PROPS.logs, -63, 71.4);
    this.put(TOWN_DECOR.crates, -56.4, 67.2);
    this.put(CAMP_PROPS.barrels[1], -55.4, 67.4);
    this.bed(-50.5, 61.2);
    this.bed(-61, 74);
    this.scatter([TREES.round[2], TREES.round[3]], 5, { gap: 3.4, where: (x, y) => y > 62 && (x < -60 || x > -51) });
    this.tallGrass((x, y) => y > 72 && smoothNoise(x / 3, y / 3, 7) > 0.5);
    this.flowers(24);
  }
  /**
   * Le potager de baies, au nord de la ferme : deux carrés de terre labourée, et dessus des arbres à baies d'Essentials en
   * rangs (Characters/berrytree_*, ceux des runs, run/berries.ts), une sorte par rang. Le Repaire les dessine (camp.ts,
   * `orchard`) ; leur case barre.
   */
  private berryPatch(): void {
    const rows = ['ORANBERRY', 'CHERIBERRY', 'SITRUSBERRY', 'NANABBERRY', 'MAGOBERRY', 'LEPPABERRY'];
    const trees: { x: number; y: number; berry: string }[] = [];
    this.fence(-64, 34, -48, 45, FENCES.white, (x, y) => y === 45 && x >= -57 && x <= -55);
    for (const [n, [x0, y0, x1, y1]] of ([[-63, 36, -57, 43], [-55, 36, -49, 43]] as const).entries())
      this.api.each(x0, y0, x1 + 1, y1 + 1, (x, y, k) => {
        const col = x === x0 ? 0 : x === x1 ? 2 : 1;
        const row = y === y0 ? 0 : y === y1 ? 2 : 1;
        this.api.decal([CAMP_PROPS.soil.col + col, CAMP_PROPS.soil.row + row], x, y);
        this.api.kept.add(k);
        // Un arbre une case sur deux, sur trois rangs de trois.
        if ((x - x0) % 2 === 1 && (y - y0) % 2 === 1 && y < y1) {
          trees.push({ x, y, berry: rows[n * 3 + Math.floor((y - y0) / 2)] });
          this.api.block(k);
        }
      });
    this.home.orchard = trees;
    this.keep(-57, 44, -55, 47);
  }
  /** Une meule : la paille du tileset en ballot de trois cases. */
  private hay(x: number, y: number): void {
    this.api.each(x - 1.5, y - 1.5, x + 1.5, y + 1.5, (_cx, _cy, k) => this.api.kept.add(k));
    this.put(GEMINI_ART.hay, x, y + 0.98);
  }
  /** Jardin : deux moitiés de part et d'autre d'une allée, des rangs de tournesols et de fleurs en terre labourée. */
  private grass(): void {
    this.lane((x) => x >= -13 && x < -10, LANE.sand, this.api.world.path.slice());
    this.keep(-13, 46, -10, 57);
    // Au fond de l'allée, entre les deux rangs de tournesols.
    this.urnAt(-11.5, 48.9);
    const blooms = CAMP_PROPS.garden;
    for (const [x0, x1] of [[-21, -15], [-9, -3]] as const) {
      for (let x = x0; x <= x1; x++) this.put(TOWN_DECOR.sunflowerField, x + 0.5, 48.9, false);
      // Deux planches de deux rangs : la terre du potager, puis ses fleurs, une sorte par planche. (La troisième
      // a laissé sa place aux couches : personne n'avait où dormir au Jardin.)
      for (const [n, y] of [49, 51].entries()) {
        this.api.each(x0, y, x1 + 1, y + 2, (x, cy, k) => {
          const col = x === x0 ? 0 : x === x1 ? 2 : 1;
          this.api.decal([CAMP_PROPS.soil.col + col, CAMP_PROPS.soil.row + (cy === y ? 0 : 2)], x, cy);
          this.api.kept.add(k);
          const pick = [blooms.blooms, blooms.buds, [blooms.pink, blooms.blue]][(n + (x0 > -15 ? 1 : 0)) % 3];
          if ((x + cy) % 2 === 0) this.put(pick[Math.floor(this.api.rnd() * pick.length)], x + 0.5, cy + 0.95, false);
        });
      }
    }
    // (Un nid de chaque côté de l'allée ; les coins du fond sont aux huttes, HUT_LOTS.)
    this.bed(-15.4, 55);
    this.bed(-7.6, 55);
    this.scatter(TOWN_DECOR.pots, 4);
    this.flowers(26);
  }
  /** Tatami : une cour de sable fermée, la salle au toit rouge au fond, trois tatamis, des mannequins, le portique. */
  private fighting(): void {
    const { home } = this;
    this.lane((x, y) => x >= -46 && x < -27 && y >= 62 && y < 76, LANE.sand, this.api.world.path.slice());
    this.fence(-46, 62, -27, 75, FENCES.wood, (x, y) => y === 75 && x >= -39 && x <= -34);
    this.put(DECOR_ART.gate, -36, 75.96, false);
    // (Ses piliers et ses murets arrêtent ; on passe au milieu.)
    for (const x of [-39, -38, -35, -34]) this.api.block(this.api.k(x, 75));
    this.put(DOJO_HALL, -36.4, 67);
    this.keep(-39, 67, -34, 77);
    // (Celui du milieu, plus court : le tatami d'honneur, devant la salle, porte l'urne.)
    for (const x0 of [-44, -38, -33]) {
      const w = 3;
      for (let dy = 0; dy < (x0 === -38 ? 2 : 4); dy++) {
        for (let dx = 0; dx < w; dx++) {
          this.api.decal([DOJO_MAT.tile[0] + dx, DOJO_MAT.tile[1] + (dy % 2)], x0 + dx, 68 + dy);
          this.api.kept.add(this.api.k(x0 + dx, 68 + dy));
        }
      }
    }
    home.dummies = [{ x: -43.5, y: 65.6 }, { x: -30.5, y: 65.6 }, { x: -40.2, y: 66 }];
    home.floor = { x: -36.5, y: 73.6, rx: 3, ry: 0.8 };
    this.bed(-42.5, 68.2);
    this.bed(-31.5, 68.2);
    for (const x of [-38.8, -33.2]) this.put(CAMP_PROPS.torch, x, 78.4);
    for (const x of [-45, -28]) this.put(CAMP_PROPS.torch, x + 0.4, 64.4);
    this.urnAt(-36.5, 69.4);
    // Mackogneur, le maître du dojo (18 décembre 2026, run/dojotrial.ts) : au pied de la salle, à droite de sa porte, entre
    // le tatami de l'urne et celui d'à côté. (Sous le portique, son toit lui passait sur la tête.)
    this.home.trial = { x: -34, y: 68.3 };
  }
  /**
   * Falaise : le sanctuaire de la lune noire, avec les décors peints par le joueur (DARK_ART). On monte entre deux Absol
   * d'obsidienne ; au bout de l'allée, l'urne sur son cercle de runes, entre deux brasiers, et derrière elle
   * l'arche en croissant de lune, flanquée d'aiguilles veinées de rouge. L'autel d'un côté, l'arbre à la lanterne de l'autre.
   */
  private dark(): void {
    const { arch, statues, spire, brazier, tree, altar } = DARK_ART;
    const X = -50.5;
    // L'allée, de l'escalier à l'arche, et le parvis de l'urne : des dalles sur la roche noire.
    const all = this.api.mask(() => true);
    this.lane((x, y) => (x >= -52 && x < -49 && y >= 82 && y < 100) || Math.hypot((x + 0.5 - X) / 4.6, (y + 0.5 - 85.8) / 3.2) < 1, VALLEY_ART.paving.dark, all);
    // (Au fond du plateau, ses cornes par-dessus la forêt : « monte-le beaucoup plus haut, sinon il prend trop de place ».)
    this.put(arch, X, 81.98, false);
    this.home.arch = { x: X, y: 81.98 };
    // (Ses deux piliers seuls arrêtent : on passe dessous, et l'on marche sur ses marches.)
    // (Sur deux rangées : on marchait sur leurs pieds.)
    for (const x of [-54, -53, -52, -50, -49, -48]) for (const y of [80, 81]) this.api.block(this.api.k(x, y));
    this.keep(-54, 78, -47, 86);
    this.circle('dark', -51, 85);
    this.urnAt(X, 86, 2);
    this.keep(-52, 84, -49, 100);
    for (const side of [-1, 1]) {
      this.put(spire, X + side * 5.6, 83.9);
      this.put(spire, X + side * 8, 87.4);
      this.put(brazier, X + side * 3.5, 88.98);
      this.put(statues[side < 0 ? 1 : 0], X + side * 3, 96.2);
    }
    // À l'est, là où dormait l'ancienne Mare (18 décembre 2026, « tu peux agrandir leur espace ») : une allée part du parvis vers
    // un second cercle, l'autel au milieu, entre quatre aiguilles et deux brasiers.
    const east = -36.5;
    this.lane((x, y) => (y >= 87 && y < 89 && x >= -48 && x < east) || Math.hypot((x + 0.5 - east) / 3.8, (y + 0.5 - 88) / 2.8) < 1, VALLEY_ART.paving.dark, all);
    this.keep(-48, 87, -40, 89);
    this.circle('dark', -37, 87);
    this.put(altar, east, 88.4);
    for (const side of [-1, 1]) {
      this.put(spire, east + side * 4, 85.4);
      this.put(brazier, east + side * 3.2, 91.4);
    }
    this.bed(-36.5, 83.8);
    this.bed(-35.6, 94);
    // Le couloir, au pied du plateau, jusqu'au sentier de l'est : rien n'y pousse.
    this.api.each(-62, 98, -24, 103, (_x, _y, k) => this.api.kept.add(k));
    // (L'arbre à la lanterne au bout de l'allée de l'est : sa place à l'ouest est à une hutte.)
    this.put(tree, -31.6, 88.4);
    this.bed(-40, 94.6);
    this.scatter([GEMINI_ART.deadTree], 3, { gap: 3.4, where: this.edge });
    this.scatter(TREES.dead, 4, { gap: 2.6, where: this.edge });
    this.scatter(VALLEY_ART.crystals.slice(1), 7, { gap: 2, where: this.edge });
    this.scatter(PROPS.mushrooms, 10, { blocks: false, gap: 1 });
  }
  /**
   * Cimetière, au pied de la Falaise et dans son axe : en bas de l'escalier des Ténèbres, un parvis de cendre entre deux
   * brasiers et deux aiguilles ; la grille de fer noir ; une allée de dalles entre les stèles, jusqu'aux marches de la
   * Banquise ; au croisement, la grande gargouille et l'urne à ses pieds.
   */
  private ghost(): void {
    const X = -50;
    const all = this.api.mask(() => true);
    this.lane(() => true, GROUND.ash, all);
    const avenue = (x: number, y: number) => x >= -52 && x < -48 && y >= 99 && y < 122;
    const cross = (x: number, y: number) => y >= 111 && y < 114 && x >= -59 && x < -28;
    this.lane((x, y) => avenue(x, y) || cross(x, y) || (x >= -57 && x < -54 && y >= 107 && y < 111) || Math.hypot((x + 0.5 - X) / 4.4, (y + 0.5 - 112.5) / 3.2) < 1, VALLEY_ART.paving.dark, all);
    this.api.each(-61, 98, -28, 123, (x, y, k) => {
      if (avenue(x, y) || cross(x, y) || y < 104 || (x > -33 && y < 107)) this.api.kept.add(k);
    });
    this.fence(-60, 104, -30, 121, VALLEY_ART.ironFence, (x, y) => ((y === 104 || y === 121) && x >= -52 && x < -48) || (x === -30 && y >= 111 && y < 114));
    // (Plus de brasiers ni d'aiguilles devant la grille : ils bouchaient le couloir.)
    for (const side of [-1, 1]) {
      this.put(ALTAR_PROPS.statues[side < 0 ? 0 : 1], X + side * 2.5, 120.9);
    }
    this.put(ALTAR_PROPS.tall, -50.5, 111.9);
    this.urnAt(-50.5, 113.4, 1.4);
    // Quatre carrés de stèles, en rangs ; par endroits, la tombe manque : un arbre mort, un nid de toile.
    let n = 0;
    for (const y of [107.9, 110.4, 116.4, 119]) {
      for (const x of [-58, -55, -45, -42, -39, -36, -33]) {
        n++;
        if ((y === 116.4 || y === 119) && (x === -58 || x === -55 || x === -36 || x === -33)) continue;
        if (y === 107.9 && (x === -36 || x === -33)) continue;
        // (À l'ouest, au bout de l'allée : l'arche.)
        if (y < 111 && x < -54) continue;
        // (Deux carrés laissés aux huttes, HUT_LOTS.)
        if ((y > 116 && x > -46 && x < -41) || (y < 111 && x > -41)) continue;
        if (hash2(x, Math.floor(y), 173) < 0.12) continue;
        this.put(GEMINI_ART.tombs[(n + Math.floor(y)) % 4], x, y);
      }
    }
    // La grille, ouverte, dans l'entrée du nord : ses piliers sur les cases de la clôture, on passe au milieu.
    this.put(GEMINI_ART.gateOpen, X, 104.98, false);
    this.bed(-56, 117.6);
    this.bed(-34.5, 117.6);
    // Le portail (18 décembre 2026 : « une espèce de portail, il faut qu'il s'ouvre ») : l'arche au bout de l'allée, qui n'y
    // menait à rien ; Ectoplasma à côté, et rien devant.
    // (Adossée à la grille, dans le renfoncement au pied du plateau : « tu remontes un peu le portail », « t'as un encart derrière
    // qui est fait exprès ». Ses trois rangées barrent : on ne marche plus sur ses pieds, ni derrière.)
    const [gx, gy] = [-55.5, 107.98];
    this.put(GHOST_ARCH, gx, gy, false);
    this.api.each(gx - 3.5, 104.5, gx + 3.5, 113.9, (_x, y, k) => {
      this.api.kept.add(k);
      if (y < gy) this.api.block(k);
    });
    this.home.portal = { x: gx, y: gy };
    this.home.trial = { x: -52.6, y: 109.4 };
    this.put(DARK_ART.tree, -34, 108.9);
    this.scatter([GEMINI_ART.deadTree], 3, { gap: 3.2 });
    this.scatter([...TREES.dead, ...TREES.hollow], 4, { gap: 2.4 });
    this.scatter(VALLEY_ART.crystals.slice(1), 5, { gap: 1.8 });
    this.scatter(PROPS.mushrooms, 7, { blocks: false, gap: 1 });
  }

  // ── Au milieu ──

  /** Sous-bois : des bosquets serrés, l'herbe haute entre eux, deux huttes de mousse, des troncs et une grosse souche. */
  private bug(): void {
    // Le village (22 décembre 2026, quatrième retour du joueur : « un vrai petit chemin, un vrai petit village de forêt, avec les
    // huttes », « il faudrait qu'on puisse rentrer dans les petites huttes »). La place au milieu, autour de l'urne ; les chemins
    // de terre (DIRT) y arrivent des quatre côtés ; cinq huttes, la porte sur le chemin. On y entre : ValleyHome.huts,
    // world/huts.ts dit ce qu'il y a dedans, dans le même ordre.
    this.home.huts = VILLAGE.map(([x, y]) => ({ x, y }));
    for (const [n, [x, y]] of VILLAGE.entries()) {
      this.put(n % 2 ? CAMP_PROPS.thatchHut : GEMINI_ART.hut, x, y);
      this.put(LAMP, x + 2.6, y + 0.4);
    }
    this.bed(-15, 91);
    this.bed(-3.4, 94.6);
    const roads = roadMap();
    const beside = (x: number, y: number) => roads.get(cellKey(x, y)) ?? 9;
    // Les chemins, la place et le devant des portes restent nus ; de même la grande route pavée et ses bas-côtés, à l'est
    // (21 décembre 2026 : « le chemin, il est superposé alors que le sol n'est pas le bon »).
    this.api.each(-24, 58, 8, 100, (x, y, k) => {
      if (beside(x, y) < 1.7 || onPaved(x, y) || onPaved(x - 1, y) || onPaved(x + 1, y) || Math.hypot(x + 0.5 + 11.5, y + 0.5 - 78) < 4.4) this.api.kept.add(k);
    });
    // L'urne au milieu de la place, dans un rond de champignons ; de quoi s'asseoir autour.
    this.urnAt(-11.5, 77.9, 3);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.35;
      this.put(PROPS.mushrooms[i % 2], -11.5 + Math.cos(a) * 1.7, 77.7 + Math.sin(a) * 1.3, false);
    }
    this.put(CAMP_PROPS.well, -19.5, 77.4);
    this.put(CAMP_PROPS.stump, -14.8, 74.9);
    this.put(CAMP_PROPS.logs, -15, 80.9);
    this.put(CAMP_PROPS.stump, -5.4, 92.4);
    this.put(TOWN_DECOR.crates, -5.2, 74.6);
    this.put(CAMP_PROPS.barrels[1], -19.6, 85.6);
    // La souche géante et les troncs creux d'abord : après les arbres, il ne restait plus la place.
    this.scatter([GEMINI_ART.stump], 2, { gap: 4, where: (x, y) => beside(x, y) > 2 && VILLAGE.every(([hx, hy]) => Math.hypot(x - hx, y - hy) > 6) });
    this.scatter([GEMINI_ART.log], 3, { gap: 4, where: (x, y) => beside(x, y) > 2 && VILLAGE.every(([hx, hy]) => Math.hypot(x - hx, y - hy) > 6) });
    this.scatter([...TREES.small, TREES.round[2], TREES.round[3], ...TREES.conifer.slice(1)], 52, { gap: 1.9, where: (x, y) => beside(x, y) > 2.2 && VILLAGE.every(([hx, hy]) => Math.hypot(x - hx, y - hy - 0.5) > 3) });
    this.scatter(TREES.pineSmall, 16, { gap: 1.7 });
    this.scatter(PROPS.log, 2, { gap: 2 });
    this.scatter(PROPS.stump, 5);
    this.scatter(PROPS.mushrooms, 18, { blocks: false, gap: 1 });
    this.scatter(PROPS.bunches, 16, { blocks: false, gap: 1.1 });
    this.tallGrass((x, y) => smoothNoise(x / 4, y / 4, 23) > 0.34);
  }
  /** Mare : un étang dans sa plage, ses nénuphars, ses roseaux, et le ponton de planches à l'est. */
  /**
   * Le lagon (18 décembre 2026, retour du joueur : « tu remplaces la partie en bas à gauche de la banquise par une plage et
   * tout ce qu'il faut pour le Pokémon Eau, genre un bel habitat ») : une plage de sable entre le Cimetière et la mer, un
   * lagon où l'on nage, ses nénuphars et ses roseaux ; un ponton part de la rive est, et finit sur une plate-forme où
   * l'attend l'urne. Des palmiers et des galets pâles sur le sable.
   */
  private water(): void {
    const { home } = this;
    // Tarpaud, sur la plage, face au large. (Son jeu, depuis le 21 décembre 2026, se joue de l'autre côté, dans un bassin : run/trials/meadows.ts, Ballons.)
    home.trial = { x: -50.5, y: 134.5 };
    this.keep(-53, 133, -48, 135);
    const { world, k, kept } = this.api;
    const W = world.w;
    const pool = this.ovals([[-48.5, 129.6, 9.2, 3.7]], 0.12);
    this.api.grid();
    cleanThin(pool, () => false);
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i]) continue;
      world.water[i] = 1;
      this.api.unblock(i);
    }
    const deep = [...pool.keys()].filter((i) => pool[i] && [1, -1, W, -W].every((d) => world.water[i + d]));
    for (const [n, i] of deep.filter((i, j) => j % 7 === 2 && Math.abs((i % W) - HUB.x + 47) > 3).slice(0, 7).entries()) world.lilies.push({ tile: LILIES.pond[n % LILIES.pond.length], x: i % W, y: (i / W) | 0 });
    // Le ponton : on y marche, au-dessus de l'eau. (Au bout, une plate-forme au milieu du lagon : l'urne s'y voit de toute la plage.)
    for (let x = -50; x < -37; x++) {
      for (const y of x < -46 ? [128, 129, 130] : [129, 130]) {
        const i = k(x, y);
        if (!pool[i] && x < -41) continue;
        world.water[i] = 0;
        this.api.unblock(i);
        kept.add(i);
        this.pier.push([x, y]);
      }
    }
    for (const [x, y] of this.pier) this.api.decal(VALLEY_ART.planks.ew, x, y);
    home.pond = { x: -54, y: 129.5 };
    this.bed(-58, 125.6);
    this.bed(-38.5, 125.4);
    this.bed(-43.4, 134);
    this.urnAt(-48.5, 129.9);
    this.scatter(PROPS.reeds, 12, { blocks: false, gap: 1, where: (x, y) => [1, -1, W, -W].some((d) => world.water[k(x, y) + d]) });
    this.scatter(TREES.palm, 9, { gap: 2.8 });
    this.scatter(PROPS.paleStones, 8, { gap: 2 });
    this.scatter(VALLEY_ART.pebbles, 8, { blocks: false, gap: 1 });
  }
  private readonly pier: [number, number][] = [];
  /** Marais : la boue, des mares croupies où l'on nage, des champignons géants, et les passerelles qui le traversent. */
  private poison(): void {
    const { kept, unblock, k, world } = this.api;
    this.lane(() => true, [GROUND.mud], world.path.slice());
    // Les passerelles, comme sur le plan : une croix, et un bras qui repart au sud.
    const walk = new Map<number, [number, number, Tile]>();
    const strip = (x0: number, y0: number, x1: number, y1: number, tile: Tile) => {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (zoneAt(x, y) === 'poison') walk.set(k(x, y), [x, y, tile]);
    };
    strip(-25, 107, 0, 109, VALLEY_ART.planks.ew);
    strip(-13, 101, -11, 107, VALLEY_ART.planks.ns);
    strip(-19, 109, -17, 113, VALLEY_ART.planks.ns);
    strip(-8, 109, -6, 115, VALLEY_ART.planks.ns);
    // Au croisement, une plate-forme : l'urne y est, au carrefour des passerelles.
    strip(-15, 106, -10, 110, VALLEY_ART.planks.ew);
    for (const i of walk.keys()) kept.add(i);
    const pools = this.ovals([[-18.8, 103.7, 4.4, 2.3], [-5.4, 103.8, 4.6, 2.3], [-12.6, 112, 3.8, 2.1]], 0.15);
    this.blob(pools, BLOB.swamp, true);
    for (const [i, [x, y, tile]] of walk) {
      unblock(i);
      this.api.decal(tile, x, y);
    }
    const W = world.w;
    let n = 0;
    for (let i = W; i < pools.length - W && n < 7; i++) {
      if (!pools[i] || !pools[i - 1] || !pools[i + 1] || !pools[i - W] || !pools[i + W] || hash2(i, 3, 3) > 0.35) continue;
      world.lilies.push({ tile: LILIES.swamp[n++ % LILIES.swamp.length], x: i % W, y: (i / W) | 0 });
    }
    this.bed(-21.6, 105.6);
    this.bed(-9.6, 112.8);
    this.urnAt(-12.5, 107.9, 1.4);
    this.scatter([GEMINI_ART.mushroom], 5, { gap: 3 });
    this.scatter(VALLEY_ART.mushrooms.slice(1), 3, { gap: 2.6 });
    this.scatter([VALLEY_ART.mushrooms[0], PROPS.tallMushroom[0]], 9, { gap: 1.5 });
    this.scatter(TREES.dead, 3, { gap: 2.6 });
    this.scatter(PROPS.mushrooms, 14, { blocks: false, gap: 0.9 });
    this.scatter(PROPS.reeds, 10, { blocks: false, gap: 1 });
  }

  // ── Au centre-est ──

  /** Fontaine : un square à la française, quatre parterres d'eau et de fleurs, des haies, des cerisiers. */
  private fairy(): void {
    const [cx, cy] = [20, 53];
    // Les deux allées en croix et le rond de la fontaine, pavés comme la grande route.
    const ways = (x: number, y: number) => (x >= cx - 1 && x < cx + 2) || (y >= cy - 1 && y < cy + 2) || Math.hypot((x + 0.5 - cx - 0.5) / 6.2, (y + 0.5 - cy - 0.5) / 4.6) < 1;
    const road = this.api.mask((x, y) => onPaved(x, y));
    this.lane(ways, LANE.paleCobble, road);
    this.api.each(8, 46, 33, 62, (x, y, i) => {
      if (ways(x, y)) this.api.kept.add(i);
    });
    // La grande fontaine du joueur, au milieu du rond.
    this.put(DECOR_ART.fountain, cx + 0.5, cy + 1.98);
    // La haie du tour, ouverte au bout de chaque allée.
    const hedge: [number, number][] = [];
    const [x0, y0, x1, y1] = [9, 46, 31, 60];
    for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (x < cx - 1 || x > cx + 1) hedge.push([x, y]);
    for (let y = y0 + 1; y < y1; y++) for (const x of [x0, x1]) if (y < cy - 1 || y > cy + 1) hedge.push([x, y]);
    this.hedge(hedge);
    // Au nord, dans chaque quart, un bassin et ses massifs ; au sud, les huttes (HUT_LOTS) et leurs nids.
    const pools = this.ovals([[12.5, 50, 2.9, 2], [28.5, 50, 2.9, 2]], 0);
    this.blob(pools, BLOB.pond, true);
    for (const [x, y] of [[16, 48.9], [25.6, 48.9], [16.4, 59.6], [24.8, 59.6]] as const) this.put(TOWN_DECOR.hydrangeas[1], x, y, false);
    for (const [x, y] of [[12.5, 47.9], [28.5, 47.9]] as const) this.put(TOWN_DECOR.hydrangeas[0], x, y - 0.1, false);
    for (const [x, y] of [[16.4, 47.9], [24.8, 47.9], [10.4, 61.6], [31, 61.6]] as const) this.put(VALLEY_ART.cherry[1], x, y);
    this.put(GEMINI_ART.arch, cx + 0.5, 46.9, false);
    this.bed(16.4, 56.4);
    this.bed(24.6, 56.4);
    // Sur l'allée du portique, face à la fontaine, entre les deux bancs.
    this.urnAt(20.5, 49, 1.2);
    for (const [x, y] of [[15.5, 51.4], [25.5, 51.4]] as const) this.put(TOWN_DECOR.bench, x, y);
    this.scatter([CAMP_PROPS.garden.pink], 22, { gap: 0.9, blocks: false });
    this.flowers(34, FLOWERS.slice(3));
  }
  /**
   * Centrale : une enceinte d'acier sur dalles grises, l'usine à quatre cheminées, ses cuves, ses machines, ses pylônes.
   * L'usine est posée SUR la clôture du nord, qu'elle cache, ses tours de refroidissement à côté (22 décembre 2026, retour du
   * joueur : « je veux que c'est comme si la base de la centrale touchait la barrière ; là, c'est comme si c'était le haut de la
   * centrale qui touchait la barrière »). La clôture est descendue de trois rangées pour ça : au-dessus, il faut la hauteur du
   * bâtiment avant la grande allée. Dans la cour libérée, un terrain d'arène électrique, l'urne sur son emblème, les machines
   * et les nids autour. On entre à pied par la porte de l'usine : « j'aimerais qu'on rentre dans la centrale ».
   */
  private electric(): void {
    const { home } = this;
    const [X0, Y0, X1, Y1] = [9, 70, 32, 85];
    this.lane((x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1, LANE.squares, this.api.mask((x, y) => onPaved(x, y)));
    // Trois portes : la route à l'ouest, la voie ferrée à l'est, le dépôt de l'Acier au sud.
    this.fence(X0, Y0, X1, Y1, VALLEY_ART.steelFence, (x, y) => ((x === X0 || x === X1) && y >= 78 && y <= 80) || (y === Y1 && x >= 17 && x <= 19));
    this.keep(8, 78, 13, 81);
    this.keep(29, 78, 34, 81);
    this.keep(17, 83, 20, 87);
    // (Descendue de huit pixels de plus, 22 décembre 2026 : « tu l'as trop montée, il faut que tu la descendes encore un peu plus de
    // quelques pixels vers le bas ». Son pied passe devant la clôture, qu'elle cache en entier.)
    const [PX, PY] = [18, 71.5];
    this.put(VALLEY_ART.plant, PX, PY);
    // (La rangée de la clôture reste fermée derrière elle.)
    for (let x = X0; x <= X1; x++) this.api.block(this.api.k(x, 70));
    // Sa porte, au milieu du bas : on y entre quand Élekable l'ouvre (main.ts, `gate`).
    home.plant = { x: PX, y: PY + 0.1 };
    this.keep(15, 71, 21, 75);
    // Ses quatre cheminées fument (la bouche de chacune, sur le dessin : toutes les deux cases).
    for (let i = 0; i < 4; i++) this.api.world.chimneys!.push({ x: (PX + HUB.x) * TILE - 56 + i * 32, y: (PY + HUB.y) * TILE - 106, color: '#dfe4ee' });
    // Les deux tours de refroidissement et leur panache, sur la même ligne.
    for (const x of [26, 30]) {
      this.put(DECOR_ART.tower, x, PY);
      this.api.world.chimneys!.push({ x: (x + HUB.x) * TILE, y: (PY - 5.1 + HUB.y) * TILE, color: '#f2f5fa', size: 2 });
    }
    // Les pylônes, de part et d'autre de l'usine et aux coins du bas ; leurs câbles, d'une tête à l'autre.
    const masts = [[12.5, 72.96], [23.5, 72.96], [30.5, 84.96], [11.5, 84.96]] as const;
    for (const [x, y] of masts) this.put(DECOR_ART.pylon, x, y);
    const tip = ([x, y]: readonly [number, number], dx: number, dy: number): Spot => ({ x: x + dx, y: y - dy });
    home.wires = ([[-1.5, 4.6], [1.5, 4.6], [0, 5.8]] as const).map(([dx, dy]) => [...masts, masts[0]].map((m) => tip(m, dx, dy)));
    // Le terrain d'arène électrique (Gyms interior.png), l'emblème au milieu : l'urne y est.
    const [cx, cy, w, h] = [18, 79, 4, 3] as const;
    for (let y = cy - h; y < cy + h; y++)
      for (let x = cx - w; x <= cx + w; x++) {
        const [left, right, top, low] = [x === cx - w, x === cx + w, y === cy - h, y === cy + h - 1];
        const f = GYM.frame;
        const mid = y === cy - 1 ? 0 : y === cy ? 1 : -1;
        this.api.decal(top ? (left ? f.tl : right ? f.tr : f.t) : low ? (left ? f.bl : right ? f.br : f.b) : mid >= 0 ? (left ? GYM.midL[mid] : right ? GYM.midR[mid] : GYM.mid[mid]) : left ? f.l : right ? f.r : GYM.floor, x, y);
      }
    GYM.emblem.forEach((row, r) => row.forEach((tile, c) => this.api.decal(tile, cx - 1 + c, cy - 2 + r)));
    this.keep(cx - w, cy - h, cx + w + 1, cy + h);
    this.urnAt(18.5, 79.6);
    home.trial = { x: 21.6, y: 76.6 };
    home.floor = { x: 18.5, y: 81.4, rx: 4, ry: 0.6 };
    // La salle des machines à ciel ouvert, à droite ; l'atelier, à gauche.
    this.put(POWER_PLANT.reactor, 30, 75.96);
    this.put(POWER_PLANT.generator, 27, 75.96);
    this.put(POWER_PLANT.tanks, 24.5, 76.96);
    for (const [n, x] of [10.5, 11.5, 12.5].entries()) this.put(POWER_PLANT.consoles[n], x, 76.96);
    // Sur la bande d'herbe, entre la clôture et l'allée.
    for (const [x, y] of [[10, 68.6], [32.6, 68.2]] as const) this.put(TREES.pineSmall[0], x, y);
    for (const [x, y] of [[14.5, 74.4], [21.5, 74.4], [13.4, 82.4], [31.4, 77.6]] as const) this.put(LAMP, x, y);
    for (const [x, y] of [[8.6, 77.8], [8.6, 81.9], [32.6, 77.8], [32.6, 81.9]] as const) this.put(TOWN_DECOR.gatePost, x, y);
    // (Les nids en dernier : ils prennent une place où rien n'est posé. Avant, une tour tombait sur l'un d'eux.)
    this.bed(14.6, 83.4);
    this.bed(21, 83.4);
  }
  /**
   * Coulée de lave : la lave, son pont, et sur l'île, le volcan ; l'urne l'attend là-haut. (La plaine de cendre devant le pont
   * est au dépôt de l'Acier depuis le 21 décembre 2026 : tout ici a reculé de huit cases vers la mer.)
   */
  private fire(): void {
    // Au pied du plateau, entre le pont et l'île.
    this.bed(46, 82.5);
    this.bed(46.5, 101.2);
    // En haut de l'escalier, au pied du volcan.
    this.urnAt(60.5, 92.4, 1.4);
    // Chartor, le gardien du volcan : en haut des marches, à gauche de l'urne, on ne le manque pas en arrivant.
    this.home.trial = { x: 56.5, y: 91.6 };
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.api.kept.add(this.api.k(56 + dx, 91 + dy));
    // (Plus de flambeaux au pont : « ils gênent beaucoup trop, enlève-les carrément », 18 décembre 2026. Et le passage au
    // pied du plateau reste nu, du pont jusqu'au nord de l'île.)
    this.keep(47, 78, 51, 97);
    this.scatter(TREES.dead, 3, { gap: 3 });
    this.scatter([...PROPS.boulder, CAVE.rocks[0], CAVE.rocks[2]], 6, { gap: 2.2, where: this.edge });
    this.scatter([...PROPS.rockSmall, CAVE.rocks[1], stalagmiteSprite('brown')], 8, { gap: 1.6, where: this.edge });
    this.scatter(VALLEY_ART.pebbles, 8, { blocks: false, gap: 1 });
  }

  // ── À l'est, la montagne ──

  /** Sanctuaire : un temple de méditation au flanc de la montagne, avec les décors peints par le joueur (PSYCHIC_ART). */
  private psychic(): void {
    const { home } = this;
    const { x, y } = home.at;
    this.lane((cx, cy) => Math.abs(cx + 0.5 - x) + Math.abs(cy + 0.5 - y) < 9 && Math.abs(cx + 0.5 - x) < 6 && Math.abs(cy + 0.5 - y) < 6, LANE.paleCobble, this.api.mask(() => true));
    // (Le sentier de l'est entre par le nord, contourne l'anneau par l'ouest, et ressort au sud.)
    // (Le nid d'abord : on marche dessus, il a sa place sur le passage.)
    this.bed(33.5, 34);
    this.keep(32, 31, 35, 39);
    this.keep(37, 49, 41, 61);
    // L'urne au cœur du cercle de runes ; derrière elle, le grand cristal en lévitation au-dessus de son anneau. La sphère
    // armillaire d'un côté, le bassin de l'autre ; les colonnes à l'œil d'or au fond, les brisées devant.
    const { ring, crystal, column, broken, bits, sphere, basin, cushion } = PSYCHIC_ART;
    const X = 37.5;
    // (Tout est descendu de quatre rangées, 22 décembre 2026 : le grand cristal flottait devant l'escalier de la tombe, « on peut même
    // pas rentrer dans l'escalier ». Il reste trois rangées nues entre les deux.)
    this.circle('psychic', 37, 46);
    this.urnAt(X, 47, 2);
    this.put(ring, X, 43.4);
    this.put(crystal, X, 43, false);
    for (const side of [-1, 1]) {
      this.put(column, X + side * 5, 45.4);
      this.put(broken, X + side * 5, 52.9);
      this.put(bits, X + side * 5, 52.95, false);
      // Les coussins : un petit Psy y dort (CUSHIONED, run/camp.ts), ou le joueur. (« On peut marcher dessus comme ça » : on
      // en fait maintenant le tour.)
      const [kx, ky] = [X + side * 2.5, 50.96];
      this.put(cushion, kx, ky);
      home.beds.push({ x: kx, y: ky + 0.02, half: 12, top: CUSHION_TOP });
    }
    // Derrière le grand cristal, l'escalier qui descend à la tombe, une stèle à côté, et Mentali qui le garde (18 décembre
    // 2026 : « un trou qui descend […] et tu tombes sur une tombe » ; un escalier depuis le 21 : « le trou, un peu chelou »).
    // On y descend avec elle (world/trialrooms.ts, tombRoom).
    // Ses deux volées partent des côtés : on y entre par la gauche, par la droite ou de face, plus rien n'y barre (22 décembre
    // 2026 : « t'as des escaliers qui vont sur les côtés, et tu peux rentrer que sur le centre, c'est un peu chelou »).
    home.hole = { x: 37.5, y: 34.4 };
    // (Une seule : à droite, elle tombait sur l'escalier de la montagne.)
    this.put(GRAVES[0], X - 4.4, 32.9);
    home.trial = { x: 41.4, y: 36.2 };
    this.keep(34, 31, 43, 39);
    this.put(sphere, 33.5, 48.9);
    this.put(basin, 42, 49.4);
    // (Un seul nid ici, et les coussins : le second passait derrière une colonne.)
    this.scatter([CAMP_PROPS.garden.blue], 12, { gap: 0.9, blocks: false, where: this.edge });
    this.scatter(PROPS.paleStones, 4, { gap: 1.4, where: this.edge });
  }
  /** Perchoir : le sommet enneigé, la statue ailée et l'urne à ses pieds, un nid sur chaque terrasse, des sapins. */
  private flying(): void {
    this.put(DECOR_ART.statue, 51.5, 16.9);
    this.keep(49, 17, 54, 23);
    this.urnAt(51.5, 18.9);
    this.bed(39.5, 18);
    // (Le grand nid de branches, sur la crête du nord-est depuis le 22 décembre 2026 : la terrasse du dragon a pris sa place, et
    // cette crête n'avait presque rien.)
    if (!this.bedOf(GREAT_NESTS.flying, 6, 5, 69, 10, 7)) this.bed(69, 10);
    this.bed(44, 27);
    this.bed(56, 18.4);
    // (Des pins et de la roche nue : plus de neige, 18 décembre 2026. Les crêtes du nord-est ont leurs nids.)
    this.bed(60, 12);
    this.bed(77.6, 6.4);
    this.bed(74, 18.6);
    this.bed(66, 19.4);
    this.bed(70, 25.4);
    // Des statues ailées aux deux bouts de la crête, des troncs où se percher, et des fleurs d'altitude (22 décembre 2026 : « un
    // peu de décor », « pas très vivant »).
    for (const [x, y] of [[63.5, 8.9], [74.5, 8.9], [60.5, 20.9], [79, 20.9]] as const) this.put(CAMP_PROPS.statue, x, y);
    for (const [x, y] of [[72, 13.9], [64, 14.9], [57, 27.9]] as const) this.put(PROPS.log[0], x, y);
    this.scatter([CAMP_PROPS.garden.blue, CAMP_PROPS.garden.pink], 26, { gap: 1.1, blocks: false });
    this.scatter(PROPS.sprouts, 30, { gap: 0.9, blocks: false });
    this.scatter([...TREES.conifer, ...TREES.pineSmall], 16, { gap: 2.6, where: this.edge });
    this.scatter([...PROPS.boulder, ...PROPS.rockSmall], 12, { gap: 2.2, where: this.edge });
    this.scatter([CAMP_PROPS.stump, ...PROPS.stump], 4, { gap: 2 });
    this.scatter(VALLEY_ART.pebbles, 8, { blocks: false, gap: 1 });
  }
  /**
   * Nid du dragon (« la partie dragon, je pense qu'on peut faire un peu mieux en décor »), avec les décors peints par le
   * joueur (DRAGON_ART) : on entre entre deux Dracolosse d'or ; l'urne sur son cercle doré, sous une colonnade
   * en demi-cercle ; au fond, le nid géant, un dragon dedans, entre deux crocs de roche ; le trésor d'un côté, le crâne de
   * l'autre. (« Tout est posé, c'est hyper serré, ça n'a pas de sens » : la terrasse a triplé, chaque chose a sa place.)
   */
  private dragon(): void {
    const { statues, skull, hoard, eggs, fangs, column, broken } = DRAGON_ART;
    const X = 61.5;
    // Le parvis : des dalles sous la colonnade, du haut de l'escalier au nid.
    this.lane((x, y) => (Math.abs(x + 0.5 - X) < 2 && y >= 41 && y < 49) || Math.hypot((x + 0.5 - X) / 6.4, (y + 0.5 - 42.6) / 3) < 1, VALLEY_ART.paving.dragon, this.api.mask(() => true));
    this.lay(GREAT_NESTS.dragon, 8, 6, 57, 33);
    this.circle('dragon', 61, 42);
    this.urnAt(X, 43, 2);
    // Drattak, au bord du grand nid : de là, il nous emporte (run/trials/sky.ts).
    this.home.trial = { x: 61.5, y: 40.3 };
    this.keep(60, 39, 63, 41);
    this.keep(60, 44, 63, 49);
    for (const side of [-1, 1]) {
      this.put(fangs[side < 0 ? 1 : 0], X + side * 6.5, 37.9);
      this.put(statues[side < 0 ? 1 : 0], X + side * 3, 46.6);
      // La colonnade, en demi-cercle ouvert sur le sud, et ses ruines.
      this.put(column, X + side * 6.5, 46.9);
      this.put(side < 0 ? broken : column, X + side * 9.5, 45.9);
      this.put(column, X + side * 12, 42.9);
      this.put(side < 0 ? column : broken, X + side * 12.5, 38.9);
    }
    this.put(skull, 52.5, 37.9);
    this.put(hoard, 70.5, 37.9);
    this.put(eggs, 57.4, 41.4);
    this.bed(54, 40.6);
    this.bed(69, 40.6);
    // (Et la place gagnée au nord et à l'est, 22 décembre 2026 : des nids, une arche de colonnes, de quoi se dégourdir les ailes.)
    this.bed(52, 33);
    this.bed(71, 33);
    this.bed(79.4, 39.4);
    for (const [x, y, k] of [[76, 33.9, 0], [76, 41.9, 1], [66.5, 31.9, 1], [56.5, 31.9, 0]] as const) this.put(k ? broken : column, x, y);
    const { gems } = VALLEY_ART;
    for (const [i, [x, y]] of ([[68, 38.6], [72.8, 38.8], [66.4, 41.2], [72, 40.6], [57, 44.4], [66.2, 44.4]] as const).entries()) this.put(gems[(i * 5) % gems.length], x, y, false);
    this.scatter(CAVE.shards, 8, { gap: 1.4, where: this.edge });
    this.scatter([...PROPS.boulder, ...PROPS.rockSmall], 6, { gap: 2.2, where: this.edge });
    this.scatter(VALLEY_ART.pebbles, 8, { blocks: false, gap: 1 });
  }
  /** Éboulis : des blocs, des stalagmites et des cailloux, dévalés du palier du dragon. */
  private rock(): void {
    // D'un escalier à l'autre, un passage large et net ; l'urne au fond du cirque, adossée à ses deux blocs.
    for (const [px, py] of smoothLane([[51, 59], [53, 56], [58, 53], [61.5, 49]])) this.keep(px - 1.5, py - 1, px + 1.5, py + 1);
    this.urnAt(68.5, 53.9);
    // Au pied des marches du dragon, dans la paroi, la bouche de la grotte aux rochers (18 décembre 2026, rockRoom), Grolem devant.
    let foot = 47;
    for (let y = 44; y < 52; y++) if (this.api.rim[this.api.k(57, y)]) foot = y + 1;
    this.put(CAVE.mouth.rock, 57.5, foot + 0.1, false);
    // (On y entre à pied quand Grolem l'a ouverte, comme dans la Mine de fer : « tu préfères rentrer dans le bâtiment ».)
    this.home.cave = { x: 57.5, y: foot + 0.1 };
    this.keep(55, foot, 61, foot + 3);
    this.home.trial = { x: 59.4, y: foot + 1.2 };
    this.put(PROPS.boulder[0], 67, 52.1);
    this.put(PROPS.boulder[0], 70, 52.1);
    this.bed(69, 56.8);
    this.bed(64, 56);
    this.scatter([...PROPS.boulder, CAVE.rocks[0], CAVE.rocks[2]], 8, { gap: 2.4, where: this.edge });
    this.scatter((['grey', 'brown', 'moss'] as const).map((n) => stalagmiteSprite(n)), 8, { gap: 2, where: this.edge });
    this.scatter([...PROPS.rockSmall, CAVE.rocks[1], ...PROPS.paleStones], 10, { gap: 1.6, where: this.edge });
    this.scatter(VALLEY_ART.pebbles, 10, { blocks: false, gap: 1 });
  }
  /**
   * Mine de fer : la galerie au pied de la falaise, sa voie ferrée, le minerai en caisses ; et depuis le 21 décembre 2026, le
   * dépôt, dans la plaine sous la Centrale : les rails y descendent de la galerie, longent la Centrale, et finissent dans une
   * cour de tôles, entre les cuves, les bonbonnes et les piles de caisses. L'urne et les nids y sont.
   */
  private steel(): void {
    const { world, k, kept, rim, decal } = this.api;
    // La bouche de la mine, dans la paroi de l'Éboulis : la dernière rangée de roche au-dessus de x = 56.
    const mx = 56;
    let my = 52;
    for (let y = 52; y < 66; y++) if (rim[k(mx, y)]) my = y + 1;
    this.put(GEMINI_ART.mine, mx + 1, my + 0.1, false);
    // (Elle mène à la fouille, 21 décembre 2026 : « débloquer des Pokémon fossiles ». On y entre à pied, comme dans la grotte de
    // Grolem.)
    this.home.dig = { x: mx + 1, y: my + 0.1 };
    const [h, v] = [VALLEY_ART.rails.h, VALLEY_ART.rails.v];
    const turn = 66;
    const [rx, ry] = [34, 87];
    // Trois virages (renderer.ts, paintBend), de trois cases de côté : « il manque les coudes dans les rails ». `c` : le centre
    // du tournant ; la voie s'y couche du côté (sx, sy).
    const bends = [{ x: mx - 1, y: turn - 1, sx: 1, sy: 1 }, { x: rx + 3, y: turn + 3, sx: -1, sy: -1 }, { x: rx - 1, y: ry - 1, sx: 1, sy: 1 }] as const;
    world.bends = bends.map((b) => ({ ...b, x: b.x + HUB.x, y: b.y + HUB.y }));
    const bent = (x: number, y: number) => bends.some((b) => (b.sx > 0 ? x >= b.x && x < b.x + 3 : x < b.x && x >= b.x - 3) && (b.sy > 0 ? y >= b.y && y < b.y + 3 : y < b.y && y >= b.y - 3));
    // (Rien le long du tapis : on y frappe ce qui passe.)
    this.keep(11, 100, 33, 105);
    for (const b of bends) this.keep(b.x - (b.sx < 0 ? 3 : 0), b.y - (b.sy < 0 ? 3 : 0), b.x + (b.sx > 0 ? 3 : 0), b.y + (b.sy > 0 ? 3 : 0));
    for (let y = my; y < turn; y++) for (const dx of [0, 1]) {
      kept.add(k(mx + dx, y));
      if (!bent(mx + dx, y)) decal(v[dx], mx + dx, y);
    }
    const lay = (x: number, y: number, tile: Tile) => {
      const i = k(x, y);
      if (bent(x, y)) return;
      if (zoneAt(x, y) !== 'steel' || world.blocked[i] || world.water[i]) return;
      decal(tile, x, y);
      kept.add(i);
    };
    for (let x = 34; x < mx + 2; x++) for (const dy of [0, 1]) lay(x, turn + dy, h[dy]);
    // Elle tourne au coin de la Centrale, descend le long de sa clôture, et file à l'ouest jusqu'au dépôt.
    for (let y = turn + 2; y < ry; y++) for (const dx of [0, 1]) lay(rx + dx, y, v[dx]);
    for (let x = 10; x < rx + 2; x++) for (const dy of [0, 1]) lay(x, ry + dy, h[dy]);
    this.put(CAMP_PROPS.torch, mx - 2.8, my + 1.2);
    this.put(CAMP_PROPS.torch, mx + 4.8, my + 1.2);
    // La forge et son atelier, à droite de la mine, contre la falaise (22 décembre 2026 : « il y a le four, là, je sais pas ce
    // qu'il fout là […] c'est mieux de le placer plus sur la droite, il y a pas mal d'espace là »). Une dalle de tôle, le minerai
    // d'un côté, ce qui en sort de l'autre ; plus à l'est, les huttes de l'habitat (HUT_LOTS).
    this.api.each(62, 62, 70, 65, (x, y, i) => {
      if (this.free(x, y)) decal(PLANT_ROOM.plate[(y - 62) % 3][(x - 62) % 3], x, y);
      kept.add(i);
    });
    this.put(GEMINI_ART.forge, 66.5, 62.98);
    this.put(TOWN_DECOR.crates, 63.5, 62.98);
    this.put(TOWN_DECOR.crates, 64.4, 63.2);
    this.put(CAMP_PROPS.barrels[0], 62.6, 63.4);
    this.put(POWER_PLANT.cases[1], 68.5, 62.98);
    this.put(POWER_PLANT.cases[0], 69.5, 62.98);
    this.put(LAMP, 61.4, 64.6);
    this.put(LAMP, 75, 64);
    // (Le wagonnet roule, 22 décembre 2026 : run/railway.ts le mène de la mine au dépôt, et l'on y monte.)
    const arc = (b: (typeof bends)[number], from: number, to: number): Spot[] =>
      Array.from({ length: 9 }, (_, i) => {
        const a = ((from + ((to - from) * i) / 8) * Math.PI) / 2;
        return { x: b.x + b.sx * Math.cos(a) * 2, y: b.y + b.sy * Math.sin(a) * 2 };
      });
    this.home.rails = [{ x: mx + 1, y: my + 2 }, ...arc(bends[0], 0, 1), ...arc(bends[1], 1, 0), ...arc(bends[2], 0, 1), { x: 10.8, y: ry + 1 }];
    this.put(TOWN_DECOR.crates, 46.5, my + 2);
    this.put(TOWN_DECOR.crates, 47.5, my + 2.2);
    this.put(CAMP_PROPS.barrels[0], 45.4, my + 2.4);
    this.put(CAMP_PROPS.barrels[1], 60.4, my + 2);
    this.put(CAMP_PROPS.barrels[0], 39.5, 63.6);
    this.put(CAMP_PROPS.barrels[1], 43.5, 63.6);
    this.put(VALLEY_ART.vats, 41, 69.9);
    // Le quai de la mine, au bord de la voie : des tôles, des lampes, le minerai qui attend le wagonnet.
    this.api.each(43, 63, 55, 66, (x, y, i) => {
      if (this.free(x, y)) decal(PLANT_ROOM.plate[(y - 63) % 3][(x - 43) % 3], x, y);
      kept.add(i);
    });
    for (const x of [38, 46, 54]) this.put(LAMP, x + 0.5, 65.9);
    this.put(POWER_PLANT.cases[1], 48.5, 65.4);
    // Le dépôt : une cour de tôles rivetées (celles de l'usine d'Essentials : les dalles de la Centrale s'y répétaient), l'urne
    // au milieu, Magnézone à côté ; derrière, l'alignement des machines ; devant, le tapis roulant qui emporte les caisses.
    const yard = (x: number, y: number) => x >= 13 && x < 31 && y >= 91 && y < 100;
    this.lane(yard, LANE.squares, this.api.mask((x, y) => yard(x, y) || onPaved(x, y)));
    this.api.each(13, 91, 31, 100, (x, y) => decal(PLANT_ROOM.plate[(y - 91) % 3][(x - 13) % 3], x, y));
    this.urnAt(22, 95.4);
    this.home.trial = { x: 25, y: 95.6 };
    this.keep(19, 91, 27, 98);
    this.put(POWER_PLANT.generator, 14, 92.96);
    this.put(VALLEY_ART.vats, 16.5, 92.6);
    this.put(POWER_PLANT.tanks, 28.5, 92.96);
    this.put(POWER_PLANT.consoles[0], 18.5, 92.6);
    this.put(POWER_PLANT.consoles[1], 27.5, 92.6);
    this.put(POWER_PLANT.reactor, 30, 92.96);
    this.home.belt = { x0: 12, x1: 32, y: 102 };
    this.keep(11, 101, 33, 103);
    // Une machine à chaque bout du tapis.
    // (Descendues d'une demi-case, 22 décembre 2026 : « le tapis roulant, il est un peu mal aligné entre les deux extrémités ».
    // Leur socle finit maintenant au ras de son longeron du bas.)
    for (const x of [10.5, 33.5]) {
      this.put(POWER_PLANT.turbine, x, 103.5);
      for (let cx = x - 1.5; cx < x + 1; cx++) for (const cy of [101, 102]) this.api.block(k(cx, cy));
    }
    // Ce qu'on range : les caisses du minerai le long des rails, les caisses jaunes, les tonneaux.
    // (Plus rien à l'est de la cour, 22 décembre 2026 : « des boîtes qui vont gêner le chemin entre les deux biomes, de lave et
    // d'acier ». Du dépôt au pont, le passage est nu.)
    this.keep(31, 89, 40, 101);
    for (const [x, y] of [[14.5, 90.4], [15.5, 90.6], [28.5, 90.6], [29.5, 90.4], [9.5, 92.4], [10.5, 92.6]] as const) this.put(TOWN_DECOR.crates, x, y);
    this.put(POWER_PLANT.cases[1], 9.5, 96.6);
    for (const [x, y, n] of [[16.6, 90.6, 0], [27.4, 90.6, 1], [10.6, 96.8, 1]] as const) this.put(CAMP_PROPS.barrels[n], x, y);
    for (const [x, y] of [[12.5, 94.4], [31.5, 94.4], [12.5, 99.9], [31.5, 99.9]] as const) this.put(LAMP, x, y);
    // (Les nids en dernier, là où rien n'est posé : « là, tu as un nid qui est superposé sur un autre asset, ça va pas du tout ».
    // On les posait avant les machines, et le générateur était tombé sur celui de droite.)
    this.bed(60, 63.4);
    this.bed(16, 97.4);
    this.bed(28.4, 97.4);
    // (Deux nids au dépôt, pas trois : le dernier mordait sur la turbine du tapis roulant.)
    this.scatter([stalagmiteSprite('grey'), CAVE.rocks[1], ...PROPS.rockSmall], 12, { gap: 2, where: this.edge });
    this.scatter([...PROPS.boulder, CAVE.rocks[0]], 6, { gap: 2.4, where: this.edge });
    this.scatter(VALLEY_ART.pebbles, 14, { blocks: false, gap: 1 });
  }

  // ── Au sud ──

  /** Dune : le désert, de la route à la plage, et son plateau ; l'oasis, l'urne au bord de l'eau, sous les palmiers ; des cactus, des rochers. */
  private ground(): void {
    this.urnAt(36.5, 113.4);
    this.blob(this.ovals([[37, 110.4, 4.2, 1.9]], 0.1), BLOB.pond, true);
    for (const [x, y] of [[31.5, 110.9], [42.5, 110.9], [33.5, 113.9], [40.5, 113.9]] as const) if (this.free(Math.floor(x), Math.floor(y))) this.put(TREES.palm[1], x, y);
    this.bed(24, 110.6);
    this.bed(49, 111.4);
    this.bed(-19, 120.4);
    this.bed(24, 126.4);
    this.bed(50, 126);
    // Le grand désert, au pied du plateau (18 décembre 2026) : une seconde oasis à l'ouest, et l'axe de la route, des marches au chemin
    // de glace, qui reste nu.
    this.keep(1, 116, 8, 136);
    // Libégon, au bord de la ligne de départ (22 décembre 2026, run/trials/race.ts) : la course part à ses pieds.
    // (Au pied du portique, le portique et le damier toujours là, les cinq coureurs autour : « il est un peu mal placé, il
    // faudrait une espèce de ligne de départ, pour donner envie ».)
    this.home.trial = { x: 9.6, y: 125.2 };
    this.keep(-5, 120, 15, 131);
    this.home.crew = [
      { id: 78, x: -1.6, y: 126.6, dir: 2, says: 'Je pars toujours en tête. La question, c’est qui me voit de plus loin.' },
      { id: 59, x: -2.8, y: 128.7, dir: 2, says: 'Reste dans mon dos, tu iras plus vite. Enfin, jusqu’à ce que je me retourne.' },
      { id: 310, x: -1.2, y: 130.6, dir: 3, says: 'Trois tops, et tu frappes le sol juste au signal. Je te donne le truc parce que tu ne me rattraperas pas.' },
      { id: 128, x: 11.6, y: 127.6, dir: 6, says: 'Moi, je ne double pas. Je traverse.' },
      { id: 111, x: 10.4, y: 129.8, dir: 5, says: 'Je suis lent au démarrage. Après aussi. Mais essaie de me pousser.' },
    ];
    for (const [x, y] of [[-1.9, 124.9], [-1.9, 121.9], [10.9, 121.9], [10.9, 124.9]] as const) this.put(CAMP_PROPS.torch, x, y);
    for (const [x, y] of [[-3.4, 122.9], [-3.4, 124.9], [13.4, 122.9], [13.6, 125.9], [13.6, 129.9]] as const) this.put(GEMINI_ART.hay, x, y);
    this.blob(this.ovals([[-9.5, 124.6, 4.6, 2.1]], 0.12), BLOB.pond, true);
    for (const [x, y] of [[-15.5, 124.9], [-6.5, 122.4], [-12.5, 128.4], [-5.5, 128.6]] as const) if (this.free(Math.floor(x), Math.floor(y))) this.put(TREES.palm[1], x, y);
    const strand = (x: number, y: number) => y > 121 && inland(x, y) < 6 && inland(x, y) > 1.6;
    this.scatter(TREES.palm, 16, { gap: 3.4, where: strand });
    this.scatter(PROPS.paleStones, 10, { gap: 2.4, where: strand });
    this.scatter(PROPS.cactus, 30, { gap: 3, where: (x, y) => !strand(x, y) });
    this.scatter(TREES.palm, 5, { gap: 3 });
    this.scatter([...PROPS.rockSmall, ...PROPS.boulder], 18, { gap: 2.6 });
    this.scatter(VALLEY_ART.pebbles, 26, { blocks: false, gap: 1 });
  }
  /**
   * Banquise, sur l'autre rive de l'océan (18 décembre 2026) : le chemin de glace y mène droit depuis la plage, et débouche sur
   * trois lacs gelés qui se touchent, où l'on glisse jusqu'au premier obstacle (WorldMap.ice, Actor.onIce) ; au milieu du grand,
   * un îlot de neige porte l'urne entre ses cristaux, et arrête la glissade. Des tipis, des sapins, la montagne au fond.
   */
  private ice(): void {
    const { kept } = this.api;
    const Y = 163;
    const isle = (x: number, y: number) => ((x + 0.5 - 4.5) / 2.6) ** 2 + ((y + 0.5 - Y) / 1.8) ** 2 < 1;
    const lake = this.ovals([[4.5, Y - 0.5, 14, 5.4], [-24, Y, 13, 3.6], [33, Y, 14, 3.8]], 0.2);
    this.api.each(-2, Y - 6, 12, Y + 7, (x, y, i) => {
      if (isle(x, y)) lake[i] = 0;
    });
    this.blob(lake, BLOB.ice);
    this.v.freeze(lake);
    for (let i = 0; i < lake.length; i++) if (lake[i]) kept.add(i);
    // (L'îlot, et la rive où l'on prend son élan, restent libres.)
    this.keep(2, 153, 7, Y + 3);
    this.urnAt(4.5, Y + 0.4);
    this.put(PROPS.iceCrystals[1], 2.6, Y - 0.1);
    this.put(PROPS.iceCrystals[1], 6.4, Y - 0.1);
    for (const [x, y] of [[-41, 160.4], [-10, 156.2], [-19, 155.6], [21, 156.6], [50, 159.4], [60, 164]] as const) if (this.free(Math.floor(x), Math.floor(y))) this.put(CAMP_PROPS.tepee, x, y);
    this.bed(-15, 157.2);
    this.bed(26, 157.6);
    this.bed(-42, 164.6);
    this.bed(55, 163);
    // La lisière de sapins enneigés, au pied de la montagne.
    for (let x = -60; x < 82; x += 2) {
      const at = { x: x + 0.5 + this.api.rnd() * 0.8, y: SNOW_WALL - 2.1 + Math.floor(this.api.rnd() * 2) };
      if (!this.free(Math.floor(at.x), Math.floor(at.y)) || this.taken(at.x, at.y, 1.5)) continue;
      this.put(TREES.snowy[4 + Math.floor(this.api.rnd() * 4)], at.x, at.y);
    }
    this.scatter(PROPS.iceCrystals, 26, { gap: 1.6 });
    this.scatter([...PROPS.snowRocks, ...PROPS.snowBoulder], 26, { gap: 2 });
    this.scatter(TREES.snowy, 60, { gap: 2, where: (x, y) => Math.abs(x - 5) > 18 && inland(x, y) > 1.6 });
  }
}
