import { hash2 } from '../core/rng';
import type { BiomeId } from '../data/species';
import type { Ambiance } from './biomes';
import { blobTile, cleanThin, findExits, useGrid, type FlatDecor, type WorldMap } from './generate';
import type { Paving } from './town';
import { ALTAR_PROPS, ARENA_BALL, BLOB, CAMP_PROPS, CAVE, DARK_ART, DOJO_MAT, FENCES, FLOWERS, GHOST_ARCH, GRAVES, GROUND, GYM, LAMP, LANE, LILIES, PROPS, TILE, TOWER, TOWN_DECOR, TREES, VALLEY_ART, VOLCANIC, VOLCANO, type Blob, type SpriteDef, type Tile } from './tiles';

// L'arène d'un champion (ajout, retour de test : « de vraies arènes, un endroit
// précis pour chaque boss, toujours le même pour chaque biome… un cercle » ;
// puis « le sol d'arène, c'est pas top ; il faut du décor en rapport avec le
// biome »). generate() taille la clairière ronde (`arena`) avec la bordure de
// son biome (anneau d'eau au Lac, de lave au Volcan, montagnes aux Rocailleux,
// île de sable à la Plage) ; on la cerne ici d'un anneau de décor du lieu —
// palmiers à la Plage, rochers aux Rocailleux, rochers enneigés et cristaux en
// Montagne, arbres morts au Marais… —, ouvert seulement devant les quatre
// sorties, que deux torches encadrent. Le terrain reste le sol du biome.
// La graine est fixe par biome (main.ts) : on retrouve la même arène à chaque run.
// Exception, le Village : une arène d'intérieur, comme celles des jeux (buildGym).

/** Rayon de l'anneau de décor (cases ; l'axe vertical est un peu écrasé, comme la clairière). */
const RING_R = 10.4;
const RING_Y = 0.82;
/** Demi-ouverture (radians) laissée devant chaque sortie. */
const GAP = 0.32;

/**
 * L'anneau de chaque biome : de grosses pièces (`main`, qui ferment le cercle) en alternance
 * avec de petites (`fill`), et l'écart entre deux pièces le long de l'anneau (cases).
 */
const RING: Record<BiomeId, { main: readonly SpriteDef[]; fill: readonly SpriteDef[]; step: number }> = {
  prairie: { main: TREES.small, fill: [...TOWN_DECOR.bushes, ...PROPS.bunches], step: 2 },
  foret: { main: [...TREES.conifer.slice(0, 2), ...TREES.round.slice(2)], fill: [...PROPS.stump, ...PROPS.mushrooms], step: 2.4 },
  automne: { main: TREES.autumn, fill: [...PROPS.log, ...PROPS.mushrooms], step: 2.6 },
  village: { main: [LAMP], fill: [...TOWN_DECOR.bushes, ...TOWN_DECOR.pots], step: 2.2 },
  plage: { main: TREES.palm, fill: PROPS.rockSmall, step: 2.8 },
  ocean: { main: TREES.palm, fill: PROPS.rockSmall, step: 2.8 },
  lac: { main: TREES.roundB, fill: PROPS.reeds, step: 2.2 },
  marais: { main: [...TREES.dead, ...TREES.dark], fill: [...PROPS.mushrooms, ...PROPS.reeds], step: 2.6 },
  volcan: { main: PROPS.boulder, fill: [...TREES.dead, ...PROPS.rockSmall], step: 2.2 },
  rocailleux: { main: PROPS.boulder, fill: [...PROPS.rockSmall, ...PROPS.paleStones], step: 2.1 },
  glace: { main: [...PROPS.snowBoulder, ...TREES.snowy.slice(0, 2)], fill: [...PROPS.iceCrystals, ...PROPS.snowRocks], step: 2.2 },
};

/** Où se dresse le rocher du champion sur l'anneau (nord-est). */
const PODIUM_ANGLE = -Math.PI / 4;

/** Les quatre sorties (nord, est, sud, ouest), en angle. */
const EXITS = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

export function decorateArena(world: WorldMap, biome: BiomeId): void {
  if (biome === 'village') return buildGym(world);
  const { w, h } = world;
  const c = world.hub;
  const ring = RING[biome];
  const place = (sp: SpriteDef, x: number, y: number): boolean => {
    const cx = Math.floor(x);
    const cy = Math.floor(y - 0.05);
    const i = cy * w + cx;
    if (cx < 1 || cy < 1 || cx >= w - 1 || cy >= h - 1 || world.water[i] || world.blocked[i]) return false;
    world.objects.push({ sprite: sp, x: Math.round(x * TILE), y: Math.round(y * TILE), fades: sp.rect[3] > 40 });
    // Les grosses pièces ferment le cercle : on ne passe qu'aux sorties (un dash, oui).
    if (sp.trunk > 0) for (let dx = 0; dx < Math.max(1, Math.round(sp.trunk)); dx++) world.blocked[cy * w + cx + dx - Math.floor(sp.trunk / 2)] = 1;
    return true;
  };
  // Le long de l'anneau, pièce après pièce, sauf devant les sorties.
  const perimeter = Math.PI * 2 * RING_R * ((1 + RING_Y) / 2);
  const n = Math.round(perimeter / ring.step);
  const seed = biome.length * 7;
  // Le rocher du champion (retour de test du 17 novembre 2026 : « sur un piédestal, en hauteur, on
  // ne peut pas l'atteindre ») : il prend une place de l'anneau, au nord-est, bien en vue.
  const rock = biome === 'glace' ? PROPS.snowBoulder[0] : PROPS.boulder[0];
  const px = c.x + Math.cos(PODIUM_ANGLE) * RING_R;
  const py = c.y + Math.sin(PODIUM_ANGLE) * RING_R * RING_Y;
  world.objects.push({ sprite: rock, x: Math.round(px * TILE) + TILE / 2, y: Math.round(py * TILE), fades: false });
  for (let dy = -2; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) world.blocked[(Math.floor(py) + dy) * w + Math.floor(px) + dx] = 1;
  // (Juste devant le pied du rocher, au même endroit : trié après lui, le dresseur est dessiné dessus.)
  world.podium = { x: (Math.round(px * TILE) + TILE / 2) / TILE, y: Math.round(py * TILE) / TILE + 0.05 };
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 - Math.PI;
    if (EXITS.some((e) => Math.abs(Math.atan2(Math.sin(a - e), Math.cos(a - e))) < GAP)) continue;
    if (Math.abs(Math.atan2(Math.sin(a - PODIUM_ANGLE), Math.cos(a - PODIUM_ANGLE))) < 0.3) continue;
    const list = k % 2 === 0 ? ring.main : ring.fill;
    const sp = list[(k * 5 + seed) % list.length];
    place(sp, c.x + Math.cos(a) * RING_R, c.y + Math.sin(a) * RING_R * RING_Y);
  }
  // Deux torches à chaque entrée : on voit d'où l'on vient et où mènent les routes.
  for (const e of EXITS) {
    for (const side of [-1, 1]) {
      const a = e + side * (GAP + 0.05);
      place(CAMP_PROPS.torch, c.x + Math.cos(a) * RING_R, c.y + Math.sin(a) * RING_R * RING_Y);
    }
  }
  // L'emblème Poké Ball de l'arène du Village (Essentials, 3 × 4 cases), au sol au centre (retour de
  // test du 17 novembre 2026 : les Pokémon du champion y apparaissent ; « le même style de Poké Ball
  // que sur l'arène, mais au sol »).
  // (Détourée par l'atlas, ARENA_BALL : rien que la balle, posée sur le sol du biome.)
  for (let r = 0; r < ARENA_BALL.h; r++)
    for (let col = 0; col < ARENA_BALL.w; col++) world.decals.push({ tile: [ARENA_BALL.tile[0] + col, ARENA_BALL.tile[1] + r], x: Math.floor(c.x) - 1 + col, y: Math.floor(c.y) - 2 + r });
  ARENA_EXTRAS[biome]?.(world, place);
  world.objects.sort((a, b) => a.y - b.y);
}

type Place = (sp: SpriteDef, x: number, y: number) => boolean;

/**
 * Ce qui distingue une arène d'une autre au-delà de son anneau (retour de test du 17 novembre
 * 2026 : « la même pour la Prairie et le Lac ») : la Prairie, un tapis de fleurs au bord du
 * terrain et quatre massifs de tournesols ; le Lac, des nénuphars sur l'eau qui cerne l'arène et
 * des roseaux sur la rive. Tout vient du tileset.
 */
const ARENA_EXTRAS: Partial<Record<BiomeId, (world: WorldMap, place: Place) => void>> = {
  prairie: (world, place) => {
    // Le côté campagne (retour de test : « le bois, les champs, la paille ») : un enclos de bois
    // autour du terrain (coins et côtés du tileset), ouvert au milieu de chaque côté pour les
    // sorties ; de la paille et deux petits champs dans ses angles ; des fleurs, des tournesols et
    // des rondins dehors.
    const cx = Math.floor(world.hub.x);
    const cy = Math.floor(world.hub.y);
    const HW = 7;
    const HH = 6;
    const [fc, fr] = FENCES.wood.origin;
    for (let dy = -HH; dy <= HH; dy++)
      for (let dx = -HW; dx <= HW; dx++) {
        const edgeX = Math.abs(dx) === HW;
        const edgeY = Math.abs(dy) === HH;
        if (!edgeX && !edgeY) continue;
        // Les ouvertures : trois cases au milieu de chaque côté.
        if ((edgeY && !edgeX && Math.abs(dx) <= 1) || (edgeX && !edgeY && Math.abs(dy) <= 1)) continue;
        const x = cx + dx;
        const y = cy + dy;
        const i = y * world.w + x;
        if (world.water[i]) continue;
        const col = dx === -HW ? 0 : dx === HW ? 2 : 1;
        const row = dy === -HH ? 0 : dy === HH ? 2 : 1;
        world.objects.push({ sprite: { rect: [(fc + col) * TILE, (fr + row) * TILE, TILE, TILE], foot: TILE - 1, trunk: 1 }, x: x * TILE + TILE / 2, y: (y + 1) * TILE - 1, fades: false });
        world.blocked[i] = 1;
      }
    // Paille (nord-ouest, sud-est) et champs (nord-est, sud-ouest), dans les angles de l'enclos.
    const { col: hc, row: hr } = CAMP_PROPS.hay;
    for (const [x, y] of [[cx - HW + 1, cy - HH + 1], [cx + HW - 3, cy + HH - 3]]) {
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) world.decals.push({ tile: [hc + dx, hr + dy], x: x + dx, y: y + dy });
    }
    const { col: sc, row: sr } = CAMP_PROPS.soil;
    for (const [x, y] of [[cx + HW - 4, cy - HH + 1], [cx - HW + 1, cy + HH - 2]]) {
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 3; dx++) {
          world.decals.push({ tile: [sc + (dx === 0 ? 0 : dx === 2 ? 2 : 1), sr + (dy === 0 ? 0 : 2)], x: x + dx, y: y + dy });
          world.objects.push({ sprite: { ...CAMP_PROPS.crops[(dx + dy) % CAMP_PROPS.crops.length], grass: true }, x: (x + dx) * TILE + TILE / 2, y: (y + dy + 1) * TILE - 1, fades: false });
        }
    }
    // Dehors : des fleurs au pied de l'enclos, des tournesols et des rondins aux diagonales.
    for (let k = 0; k < 44; k++) {
      const t = k / 44;
      const side = Math.floor(t * 4);
      const u = (t * 4) % 1;
      const [x, y] =
        side === 0 ? [cx - HW + Math.floor(u * 2 * HW), cy - HH - 1] : side === 1 ? [cx + HW + 1, cy - HH + Math.floor(u * 2 * HH)] : side === 2 ? [cx + HW - Math.floor(u * 2 * HW), cy + HH + 1] : [cx - HW - 1, cy + HH - Math.floor(u * 2 * HH)];
      const i = y * world.w + x;
      if (k % 2 || world.blocked[i] || world.water[i] || world.path[i]) continue;
      world.flat.push({ tile: FLOWERS[(k * 3) % FLOWERS.length], x, y });
    }
    for (const a of DIAGONALS) {
      place(TOWN_DECOR.sunflowers, world.hub.x + Math.cos(a + 0.28) * (RING_R - 0.4), world.hub.y + Math.sin(a + 0.28) * (RING_R - 0.4) * RING_Y);
      place(PROPS.log[0], world.hub.x + Math.cos(a - 0.3) * (RING_R - 0.8), world.hub.y + Math.sin(a - 0.3) * (RING_R - 0.8) * RING_Y);
    }
  },
  lac: (world, place) => {
    // L'arène du Lac est cernée d'eau (generate.ts) : des nénuphars sur l'eau qui l'entoure, et des
    // roseaux le long de la rive.
    const c = world.hub;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      for (const r of [RING_R + 1.5, RING_R + 3]) {
        const x = Math.floor(c.x + Math.cos(a) * r);
        const y = Math.floor(c.y + Math.sin(a) * r * RING_Y);
        if (x < 1 || y < 1 || x >= world.w - 1 || y >= world.h - 1) continue;
        const i = y * world.w + x;
        if (world.water[i] && (k + Math.round(r)) % 3 === 0) world.lilies.push({ tile: LILIES.pond[k % LILIES.pond.length], x, y });
      }
      if (k % 4) continue;
      // Un roseau sur la dernière case de terre avant l'eau, en partant du centre.
      for (let r = INNER_R; r < RING_R + 4; r += 0.5) {
        const x = c.x + Math.cos(a) * r;
        const y = c.y + Math.sin(a) * r * RING_Y;
        const i = Math.floor(y) * world.w + Math.floor(x);
        if (!world.water[i]) continue;
        const back = r - 0.8;
        place(PROPS.reeds[k % 2], c.x + Math.cos(a) * back, c.y + Math.sin(a) * back * RING_Y);
        break;
      }
    }
  },
};

/** Rayon du bord du terrain (roseaux), et les quatre diagonales. */
const INNER_R = 7.6;
const DIAGONALS = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

/**
 * L'arène du Village (retour de test : « une vraie arène de dresseur, comme
 * quand tu entres dans une arène dans les jeux Pokémon ») : une salle
 * d'intérieur bâtie avec le jeu d'arène d'Essentials (GYM, world/tiles.ts) à
 * la place de la clairière que generate() a taillée. On en garde la taille de
 * carte, le carrefour et la graine ; tout le reste est refait ici.
 *
 *   - le noir tout autour, comme hors des murs dans les jeux ;
 *   - au nord, le mur de bois (dessus, façade à appliques) et son ombre au sol ;
 *     à l'ouest et à l'est, les murs vus de dessus ;
 *   - au centre, le terrain de combat : cadre blanc, ligne médiane et emblème
 *     Poké Ball, la ligne passant au carrefour (`hub`), le champion sur la ligne
 *     de fond (main.ts le pose à hub.y − 7,5) ;
 *   - au sud, le paillasson de l'entrée entre deux statues d'arène (celles du
 *     tileset du jeu), où l'on arrive ;
 *   - trois passages vers les routes de la carte du monde : une ouverture dans
 *     le mur nord et un couloir à l'ouest et à l'est (findExits les retrouve
 *     comme sorties, à partir de `reachable`).
 *
 * Le sol se pose par `world.paving`. Astuce : la première couche (le parquet)
 * couvre TOUTE la carte. Renderer.drawPaving ne trace ses joints qu'entre deux
 * cases de couches différentes, et une case appartient à la première couche
 * qui la contient : tout est donc « parquet » pour lui, et les couches
 * suivantes (noir, murs, lignes du terrain) se peignent par-dessus sans le
 * moindre joint. Les murs latéraux et le haut du paillasson, en partie
 * transparents, laissent ainsi voir le parquet dessous.
 *
 * `dojo` : la même salle de bois pour l'épreuve du Tatami (dojoRoom), plus petite, sans autre
 * issue que son paillasson, un grand tatami à la place du terrain de Ligue.
 */
function buildGym(world: WorldMap, dojo = false): void {
  const { w: W, h: H } = world;
  const N = W * H;
  const idx = (x: number, y: number) => y * W + x;
  // La salle est symétrique autour de la colonne cc + 0,5 : le terrain, l'emblème (3 cases)
  // et les passages (3 cases) ont un milieu de case, pas un joint.
  const cc = Math.floor(W / 2);
  /** La ligne médiane du terrain passe entre les rangées hy − 1 et hy. */
  const hy = Math.round(world.hub.y);
  // Le parquet : colonnes X0-X1, rangées Y0-Y1 (le mur nord occupe les trois rangées au-dessus,
  // le paillasson déborde d'une rangée au sud, sur le noir).
  const X0 = cc - (dojo ? 12 : 20);
  const X1 = cc + (dojo ? 12 : 20);
  const Y0 = dojo ? hy - 7 : 6;
  const Y1 = dojo ? hy + 6 : H - 3;
  // Le terrain : 23 × 18 cases autour du carrefour.
  const FX0 = cc - 11;
  const FX1 = cc + 11;
  const FY0 = hy - 9;
  const FY1 = hy + 8;

  const walk = new Uint8Array(N);
  const isVoid = new Uint8Array(N);
  const over: (Tile | null)[] = new Array(N).fill(null);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const room = x >= X0 && x <= X1 && y >= Y0 && y <= Y1;
      const north = !dojo && x >= cc - 1 && x <= cc + 1 && y < Y0;
      const side = !dojo && y >= hy - 1 && y <= hy + 1 && (x < X0 || x > X1);
      if (room || north || side) walk[idx(x, y)] = 1;
      else isVoid[idx(x, y)] = 1;
    }
  }
  /** Pose une tuile par-dessus le sol ; `base` : ce qui est dessous (le noir, ou le parquet là où la tuile est en partie transparente). */
  const set = (x: number, y: number, tile: Tile, base: 'void' | 'floor' = 'void') => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    over[idx(x, y)] = tile;
    isVoid[idx(x, y)] = base === 'void' ? 1 : 0;
  };
  /** Un pan de mur nord (dessus et façade) de x0 à x1, la façade sur les rangées y − 2 et y − 1. */
  const northWall = (x0: number, x1: number, y: number) => {
    for (let x = x0; x <= x1; x++) {
      if (walk[idx(x, y - 1)]) continue;
      const k = (x - x0) % GYM.face[0].length;
      set(x, y - 3, GYM.cap);
      set(x, y - 2, GYM.face[0][k]);
      set(x, y - 1, GYM.face[1][k]);
      if (walk[idx(x, y)]) set(x, y, GYM.shade, 'floor');
    }
  };
  /** Un mur latéral vu de dessus, sur la colonne x de y0 à y1 (une applique toutes les 5 cases). */
  const sideWall = (x: number, y0: number, y1: number, tiles: readonly Tile[]) => {
    for (let y = y0; y <= y1; y++) if (!walk[idx(x, y)]) set(x, y, tiles[(y - y0) % 5 === 2 ? 1 : 0], 'floor');
  };

  // Le mur nord, ouvert au milieu (le passage du nord), et ceux des couloirs de l'ouest et de l'est.
  northWall(X0 - 1, X1 + 1, Y0);
  if (dojo) {
    sideWall(X0 - 1, Y0, Y1, GYM.wallL);
    sideWall(X1 + 1, Y0, Y1, GYM.wallR);
    // Le grand tatami : cinq nattes sur quatre, bord à bord.
    for (let y = hy - 4; y < hy + 4; y++) for (let x = cc - 7; x <= cc + 7; x++) set(x, y, [DOJO_MAT.tile[0] + ((x - cc + 7) % DOJO_MAT.w), DOJO_MAT.tile[1] + ((y - hy + 4) % DOJO_MAT.h)], 'floor');
  } else {
    northWall(0, X0 - 1, hy - 1);
    northWall(X1 + 1, W - 1, hy - 1);
    // Les murs latéraux de la salle (interrompus par les couloirs) et ceux du passage du nord.
    sideWall(X0 - 1, Y0, hy - 4, GYM.wallL);
    sideWall(X0 - 1, hy + 2, Y1, GYM.wallL);
    sideWall(X1 + 1, Y0, hy - 4, GYM.wallR);
    sideWall(X1 + 1, hy + 2, Y1, GYM.wallR);
    sideWall(cc - 2, 0, Y0 - 4, GYM.wallL);
    sideWall(cc + 2, 0, Y0 - 4, GYM.wallR);
  }

  // Le terrain de combat, puis son emblème.
  for (let y = FY0; y <= FY1 && !dojo; y++) {
    for (let x = FX0; x <= FX1; x++) {
      const left = x === FX0;
      const right = x === FX1;
      const f = GYM.frame;
      let tile: Tile | null = null;
      if (y === FY0) tile = left ? f.tl : right ? f.tr : f.t;
      else if (y === FY1) tile = left ? f.bl : right ? f.br : f.b;
      else if (y === hy - 1 || y === hy) {
        const k = y === hy ? 1 : 0;
        tile = left ? GYM.midL[k] : right ? GYM.midR[k] : GYM.mid[k];
      } else if (left) tile = f.l;
      else if (right) tile = f.r;
      if (tile) set(x, y, tile, 'floor');
    }
  }
  if (!dojo) GYM.emblem.forEach((row, r) => row.forEach((tile, c) => set(cc - 1 + c, hy - 2 + r, tile, 'floor')));
  // Le paillasson de l'entrée : sa rangée du haut sur le parquet, celle du bas sur le noir.
  for (let c = 0; c < 3; c++) {
    set(cc - 1 + c, Y1, GYM.mat[0][c], 'floor');
    set(cc - 1 + c, Y1 + 1, GYM.mat[1][c]);
  }

  // Le sol en couches (cf. l'astuce plus haut) : parquet partout, le noir, puis une couche par tuile posée.
  const paving: Paving[] = [{ mask: new Uint8Array(N).fill(1), tile: GYM.floor }, { mask: isVoid, tile: GYM.void }];
  const layers = new Map<string, Paving>();
  for (let i = 0; i < N; i++) {
    const tile = over[i];
    if (!tile) continue;
    const key = tile.join();
    let p = layers.get(key);
    if (!p) layers.set(key, (p = { mask: new Uint8Array(N), tile }));
    p.mask[i] = 1;
  }
  paving.push(...layers.values());

  // Le décor : les statues d'arène de part et d'autre de l'entrée (le tileset du jeu en a une,
  // celle des arènes de Kanto), et des plantes en pot aux coins et de chaque côté des passages.
  const blocked = walk.map((v) => (v ? 0 : 1));
  const objects: WorldMap['objects'] = [];
  const place = (sp: SpriteDef, px: number, cx0: number, cx1: number, cy: number) => {
    objects.push({ sprite: sp, x: px, y: (cy + 1) * TILE - 1, fades: sp.rect[3] > 32 });
    for (let x = cx0; x <= cx1; x++) blocked[idx(x, cy)] = 1;
  };
  place(TOWN_DECOR.statue, (cc - 3) * TILE, cc - 4, cc - 3, Y1 - 1);
  place(TOWN_DECOR.statue, (cc + 4) * TILE, cc + 3, cc + 4, Y1 - 1);
  const plant = TOWN_DECOR.pots[0];
  const pots = dojo ? [[X0, Y1], [X1, Y1]] : [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1], [cc - 2, Y0], [cc + 2, Y0], [X0, hy - 2], [X0, hy + 2], [X1, hy - 2], [X1, hy + 2]];
  for (const [x, y] of pots) place(plant, x * TILE + TILE / 2, x, x, y);
  if (dojo) {
    // Deux torches de part et d'autre du maître, deux aux coins du tatami ; le matériel contre le mur du fond.
    for (const [x, y] of [[cc - 3, Y0 + 1], [cc + 3, Y0 + 1], [X0, hy], [X1, hy]]) place(CAMP_PROPS.torch, x * TILE + TILE / 2, x, x, y);
    for (const [x, k] of [[X0, 0], [X0 + 1, 1], [X1 - 1, 1], [X1, 0]]) place(CAMP_PROPS.barrels[k], x * TILE + TILE / 2, x, x, Y0);
  }
  objects.sort((a, b) => a.y - b.y);

  // On arrive sur le paillasson ; la zone atteignable et les sorties se recalculent sur la salle.
  closeRoom(world, { walk, blocked, objects, paving, spawn: { x: cc + 0.5, y: Y1 + 0.9 }, hub: { x: cc + 0.5, y: hy } });
  if (!dojo) world.exits = findExits(W, H, world.reachable, world.water, 'S');
  world.layoutName = dojo ? 'Dojo du vallon' : `Arène d'intérieur ${W}×${H}`;
  if (dojo) world.ambiance = DOJO_AMBIANCE;
}

/** Une carte refaite en salle close : on ne garde de la clairière que sa taille. Aucune sortie, à l'appelant d'en chercher. */
function closeRoom(world: WorldMap, room: { walk: Uint8Array; blocked: ArrayLike<number>; objects: WorldMap['objects']; paving: Paving[]; spawn: { x: number; y: number }; hub: { x: number; y: number } }): void {
  const { w: W, h: H } = world;
  const { walk, blocked, spawn } = room;
  const idx = (x: number, y: number) => y * W + x;
  const reachable = new Uint8Array(W * H);
  const queue = [idx(Math.floor(spawn.x), Math.floor(spawn.y))];
  reachable[queue[0]] = 1;
  while (queue.length) {
    const i = queue.pop()!;
    const x = i % W;
    const y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = idx(nx, ny);
      if (reachable[j] || blocked[j]) continue;
      reachable[j] = 1;
      queue.push(j);
    }
  }

  // Plus rien de la clairière : ni eau (l'anneau d'eau des arènes à mares), ni herbe, ni fleurs.
  world.water.fill(0);
  world.tall.fill(0);
  world.hide.fill(0);
  world.patch.fill(0);
  world.face.fill(0);
  world.path.set(walk);
  world.inside.set(walk);
  world.blocked.set(blocked);
  world.solid.set(walk.map((v) => (v ? 0 : 1)));
  world.reachable.set(reachable);
  world.cliff = null;
  world.cliff2 = null;
  world.stairs = [];
  world.objects = room.objects;
  world.flat = [];
  world.lilies = [];
  world.fountains = [];
  world.lanes = undefined;
  world.berries = [];
  world.chest = null;
  world.cave = null;
  world.front = null;
  world.paving = room.paving;
  world.spawn = spawn;
  world.hub = room.hub;
  world.entrySide = 'S';
  world.exits = [];
}

/** La lumière du dojo : des torches dans une salle de bois. */
const DOJO_AMBIANCE: Ambiance = { tint: '#ffb070', tintAlpha: 0.2, light: '#ffd9a0', lightAlpha: 0.08, desat: 0, vignette: 0.4, particles: 'motes', night: 0.42 };

/**
 * La salle de l'épreuve du Tatami (18 décembre 2026, run/dojotrial.ts ; demande du joueur : « le dojo s'ouvre avec le
 * combat et là tu as des épreuves »). `world` : une arène du Village, refaite en entier.
 */
export function dojoRoom(world: WorldMap): WorldMap {
  buildGym(world, true);
  return world;
}

/** L'Envers : presque rien n'y luit (run/ghosttrial.ts pose le noir par-dessus, sauf autour de soi). */
const UNDER_AMBIANCE: Ambiance = { tint: '#5a6ab8', tintAlpha: 0.45, light: '#8fb0ff', lightAlpha: 0.04, desat: 0.35, vignette: 0.3, particles: 'wisps', night: 0.7 };

/**
 * L'Envers (18 décembre 2026, run/ghosttrial.ts ; « il faut que le portail s'ouvre, et ça t'emmène quelque part ») : le
 * cimetière de l'autre côté, une île de cendre dans le noir, son arche au milieu. Des stèles, des arbres morts, des
 * gargouilles et des bouts de grille, semés au hasard (`seed`) : on ne l'apprend pas par cœur. `world` : une arène du
 * Village, refaite en entier.
 */
export function underRoom(world: WorldMap, seed: number): WorldMap {
  const { w: W, h: H } = world;
  const N = W * H;
  const idx = (x: number, y: number) => y * W + x;
  const cc = Math.floor(W / 2);
  const cy = Math.round(H / 2);
  const walk = new Uint8Array(N);
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cc);
      // Un bord qui ondule, sans île à part.
      const r = 1 + 0.07 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 9 + seed * 2.3);
      if (Math.abs((x + 0.5 - cc) / (21 * r)) ** 2.6 + Math.abs((y + 0.5 - cy) / (14.5 * r)) ** 2.6 < 1) walk[idx(x, y)] = 1;
    }
  const blocked = walk.map((v) => (v ? 0 : 1));
  const objects: WorldMap['objects'] = [];
  // L'arche, au milieu ; on en sort devant. (Ses sept cases barrent, la porte comprise : on la prend par devant.)
  const hub = { x: cc + 0.5, y: cy + 0.98 };
  objects.push({ sprite: GHOST_ARCH, x: hub.x * TILE, y: Math.round(hub.y * TILE), fades: true });
  for (let x = cc - 3; x <= cc + 3; x++) blocked[idx(x, cy)] = 1;
  const props: { sp: SpriteDef; n: number; gap: number }[] = [
    { sp: GRAVES[0], n: 16, gap: 2.6 },
    { sp: GRAVES[1], n: 16, gap: 2.6 },
    { sp: ALTAR_PROPS.tall, n: 4, gap: 3.4 },
    { sp: DARK_ART.tree, n: 3, gap: 4.5 },
    { sp: DARK_ART.spire, n: 5, gap: 3.4 },
    { sp: TREES.dead[0], n: 6, gap: 3 },
    { sp: VALLEY_ART.crystals[0], n: 4, gap: 3 },
  ];
  const taken: { x: number; y: number; gap: number }[] = [];
  let h = seed;
  for (const { sp, n, gap } of props)
    for (let done = 0, tries = 0; done < n && tries < 60 * n; tries++) {
      const x = 4 + Math.floor(hash2(h++, 7, seed) * (W - 8));
      const y = 4 + Math.floor(hash2(h++, 11, seed) * (H - 8));
      // Autour de la porte, rien : on en part vite, on y revient vite.
      if (Math.hypot((x - cc) / 1.2, y - cy) < 5.5 || taken.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.2) < Math.max(gap, p.gap))) continue;
      const half = Math.max(1, Math.round(sp.trunk));
      const x0 = x - Math.floor(half / 2);
      // Pas au bord : rien ne doit y enfermer un passage.
      if (![-2, -1, 0, 1, 2].every((dy) => [-2, 0, 2].every((dx) => walk[idx(x + dx, y + dy)]))) continue;
      objects.push({ sprite: sp, x: half % 2 ? x * TILE + TILE / 2 : x * TILE, y: (y + 1) * TILE - 1, fades: sp.rect[3] > 40 });
      for (let i = 0; i < half; i++) blocked[idx(x0 + i, y)] = 1;
      taken.push({ x, y, gap });
      done++;
    }
  objects.sort((a, b) => a.y - b.y);
  // De la cendre ; des dalles de basalte devant la porte, en parvis.
  const paved = (x: number, y: number) => Math.hypot((x + 0.5 - hub.x) / 5, (y + 0.5 - cy - 1.5) / 3) < 1;
  const paving: Paving[] = [
    { mask: walk.map((v) => (v ? 0 : 1)), tile: GYM.void },
    { mask: walk.map((v, i) => (v && !paved(i % W, Math.floor(i / W)) ? 1 : 0)), tile: GROUND.ash[0] },
    ...VALLEY_ART.paving.dark.map((tile, k) => ({ mask: walk.map((v, i) => (v && paved(i % W, Math.floor(i / W)) && (Math.floor(i / W) % 2) * 2 + (i % W % 2) === k ? 1 : 0)), tile })),
  ];
  closeRoom(world, { walk, blocked, objects, paving, spawn: { x: hub.x, y: hub.y + 1.3 }, hub });
  world.decals = [];
  world.layoutName = 'L’Envers du Cimetière';
  world.ambiance = UNDER_AMBIANCE;
  return world;
}

/** Une case (dx, dy depuis le pied du volcan, VOLCANO) que son cône cache. Il s'évase jusqu'à mi-pied, puis se referme devant. */
const underCone = (dx: number, dy: number): boolean => {
  const [x, y] = [Math.abs(dx + 0.5), dy + 0.5];
  return y > -8.6 && y < 0.3 && x < (y > -1.5 ? 5.3 - (y + 1.5) * 2.2 : 5.3 - (-1.5 - y) * 0.62);
};
/** Le lac de lave au pied du volcan : tout autour du cône, ses coulées s'y jettent. `w` : l'ondulation de son bord (-1 à 1). */
export const moat = (dx: number, dy: number, w: number): boolean => Math.hypot((dx + 0.5) / (7.5 + w * 0.6), (dy + 1.7) / (4 + w * 0.3)) < 1 && !underCone(dx, dy);

/** Le terrain de l'Éruption : le rouge du brasier, qui vient de la lave tout autour. */
const CRATER_AMBIANCE: Ambiance = { tint: '#ff7a4a', tintAlpha: 0.22, light: '#ffb070', lightAlpha: 0.06, desat: 0, vignette: 0.25, particles: 'embers', night: 0.4 };

/**
 * Le terrain de l'Éruption (18 décembre 2026, run/eruption.ts ; « tout le terrain s'agrandit, un terrain un peu imaginaire, et
 * le volcan lâche des trucs tout autour ») : une grande plaine de roche dans une mer de lave, le volcan au milieu, dont on
 * fait le tour. `hub` est le pied du cône. `world` : une arène du Village, refaite en entier.
 */
export function craterRoom(world: WorldMap): WorldMap {
  const { w: W, h: H } = world;
  const N = W * H;
  const cc = Math.floor(W / 2);
  const cy = Math.floor(H / 2);
  const hub = { x: cc + 0.5, y: cy + 2 };
  const land = new Uint8Array(N);
  const lava = new Uint8Array(N);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cc);
      const r = 1 + 0.05 * Math.sin(a * 4 + 1) + 0.04 * Math.sin(a * 9 + 2);
      const rock = Math.abs((x + 0.5 - cc) / (CRATER.rx * r)) ** 2.4 + Math.abs((y + 0.5 - cy) / (CRATER.ry * r)) ** 2.4 < 1;
      if (!rock || moat(x - cc, y - cy - 2, Math.sin(x * 1.1) * Math.cos(y * 0.9))) lava[y * W + x] = 1;
      land[y * W + x] = 1;
    }
  useGrid(W, H);
  cleanThin(lava, () => false);
  const walk = lava.map((v, i) => (v || underCone((i % W) - cc, Math.floor(i / W) - cy - 2) ? 0 : 1));
  const objects: WorldMap['objects'] = [{ sprite: VOLCANO.awake, x: hub.x * TILE, y: hub.y * TILE, fades: true }];
  // Ses rochers, au large : jamais contre la berge.
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      if (hash2(x, y, 183) > 0.05 || ![-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => lava[(y + dy) * W + x + dx]))) continue;
      objects.push({ sprite: VOLCANIC.rocks[Math.floor(hash2(x, y, 184) * VOLCANIC.rocks.length)], x: (x + 0.5) * TILE, y: (y + 0.85) * TILE, fades: false });
    }
  objects.sort((a, b) => a.y - b.y);
  closeRoom(world, { walk, blocked: walk.map((v) => (v ? 0 : 1)), objects, paving: [], spawn: { x: hub.x, y: hub.y + 5.5 }, hub });
  // (closeRoom fait du sol un chemin, et un chemin passe devant les allées.)
  world.path.fill(0);
  world.lanes = [{ mask: land, fill: VOLCANIC.floor }];
  world.decals = [];
  for (let i = 0; i < N; i++) if (lava[i]) world.decals.push({ tile: blobTile(lava, i % W, Math.floor(i / W), BLOB.lava), x: i % W, y: Math.floor(i / W) });
  world.lava = lava;
  world.chimneys = [{ x: hub.x * TILE, y: (hub.y - 7.2) * TILE, color: '#6b5a58', size: 2.1 }];
  world.layoutName = 'Le volcan réveillé';
  world.ambiance = CRATER_AMBIANCE;
  return world;
}
/** Ses demi-axes (cases). */
export const CRATER = { rx: 21, ry: 14.5 } as const;

/**
 * La tour du temple (run/room.ts, special `temple` ; meta/temple.ts, TEMPLE_FLOORS). Retour du 27
 * novembre 2026 : l'épreuve empruntait l'arène d'intérieur du Village, son parquet et ses lignes de
 * terrain (« faire aussi le décor, pas celui du village »). D'où le hall de pierre dans le noir : un
 * dallage de gros galets pâles, deux colonnades de statues le long des flancs, des torches entre
 * elles, et au fond, l'autel — la façade du temple de l'île (CAMP_PROPS.ruins), celle qu'on voit au
 * Repaire. On entre par le sud, comme dans l'arène ; aucune sortie (l'épreuve n'a pas de porte).
 *
 * Retour du 7 décembre 2026, quand les quatre premiers étages se jouaient dans l'arène de plein air
 * de leur biome (decorateArena) : « là, on change vraiment de biome, mais j'ai envie d'avoir
 * vraiment l'impression d'être dans la tour quand même ». Tous les étages sont maintenant ce hall :
 * même plan clos, mêmes colonnades, mêmes torches, le noir autour. Seul l'habillage suit le biome de
 * l'étage (TOWER_THEMES) : le dallage recoloré (TOWER.floors), le décor au pied des murs et des
 * colonnes, quatre massifs de part et d'autre du centre, la lumière et les particules. Au fond,
 * l'escalier qui monte à l'étage suivant ; le dernier étage, le sommet de Rayquaza, garde son autel.
 */
export function decorateTemple(world: WorldMap, biome: BiomeId): void {
  const theme = TOWER_THEMES[biome];
  const { w: W, h: H } = world;
  const N = W * H;
  const idx = (x: number, y: number) => y * W + x;
  const cc = Math.floor(W / 2);
  const X0 = cc - 15;
  const X1 = cc + 15;
  const Y0 = 4;
  const Y1 = H - 3;
  const walk = new Uint8Array(N);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) walk[idx(x, y)] = 1;

  const blocked = walk.map((v) => (v ? 0 : 1));
  const objects: WorldMap['objects'] = [];
  const place = (sp: SpriteDef, px: number, cx0: number, cx1: number, cy: number) => {
    objects.push({ sprite: sp, x: px, y: (cy + 1) * TILE - 1, fades: false });
    for (let x = cx0; x <= cx1; x++) blocked[idx(x, cy)] = 1;
  };
  // Le fond du dernier étage : l'autel, la façade du temple (7 cases). Aux autres, rien dans la
  // salle : l'escalier part du bord nord et monte vers le nord, hors de la salle, dans le noir
  // (run/landing.ts le dessine ; retour du 7 décembre 2026 : « pas juste passer à travers
  // l'escalier et se téléporter, c'est bizarre ; des escaliers classiques, à l'extérieur de la map,
  // qui montent vers l'étage suivant »). L'escalier d'Essentials posé dans la salle (TOWER.stairs) se
  // lisait comme un décor qu'on traversait.
  if (!theme) {
    place(CAMP_PROPS.ruins, cc * TILE + TILE / 2, cc - 3, cc + 3, Y0 + 3);
    for (let y = Y0; y < Y0 + 3; y++) for (let x = cc - 3; x <= cc + 3; x++) blocked[idx(x, y)] = 1;
  }
  // Les colonnades : une statue toutes les 5 rangées sur chaque flanc, une torche entre deux.
  const statues: number[] = [];
  for (let y = Y0 + 4; y <= Y1 - 2; y += 5) {
    statues.push(y);
    place(CAMP_PROPS.statue, (X0 + 1) * TILE + TILE / 2, X0 + 1, X0 + 1, y);
    place(CAMP_PROPS.statue, (X1 - 1) * TILE + TILE / 2, X1 - 1, X1 - 1, y);
    if (y + 2 <= Y1 - 2) {
      place(CAMP_PROPS.torch, (X0 + 1) * TILE + TILE / 2, X0 + 1, X0 + 1, y + 2);
      place(CAMP_PROPS.torch, (X1 - 1) * TILE + TILE / 2, X1 - 1, X1 - 1, y + 2);
    }
  }
  // Deux torches devant le fond, deux statues d'arène de part et d'autre de l'entrée.
  place(CAMP_PROPS.torch, (cc - 5) * TILE + TILE / 2, cc - 5, cc - 5, Y0 + 4);
  place(CAMP_PROPS.torch, (cc + 5) * TILE + TILE / 2, cc + 5, cc + 5, Y0 + 4);
  place(TOWN_DECOR.statue, (cc - 3) * TILE, cc - 4, cc - 3, Y1 - 1);
  place(TOWN_DECOR.statue, (cc + 4) * TILE, cc + 3, cc + 4, Y1 - 1);
  const spawn = { x: cc + 0.5, y: Y1 + 0.9 - 1 };

  // L'habillage de l'étage (rien au sommet : le hall reste tel qu'il était).
  const beds = new Uint8Array(N);
  const water = new Uint8Array(N);
  const ice = new Uint8Array(N);
  const snow = new Uint8Array(N);
  const flat: FlatDecor[] = [];
  if (theme) {
    const taken = new Uint8Array(N);
    const hubY = (Y0 + Y1 + 1) / 2;
    // Ce que le décor laisse libre : le centre (le gros des combats), l'allée de l'entrée et le pied de l'escalier.
    const reserved = (x: number, y: number) =>
      (Math.abs(x - cc) <= 5 && Math.abs(y + 0.5 - hubY) <= 5) || (Math.abs(x - cc) <= 3 && (y >= Y1 - 6 || y <= Y0 + 6));
    const free = (x: number, y: number) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1 && !blocked[idx(x, y)] && !taken[idx(x, y)] && !water[idx(x, y)] && !reserved(x, y);
    const span = (sp: SpriteDef) => Math.max(1, Math.round(sp.trunk));
    const prop = (sp: SpriteDef, x: number, y: number): boolean => {
      // Un objet de largeur paire se centre sur un joint (ses deux cases x − 1 et x), impaire sur sa case.
      const n = span(sp);
      const x0 = x - Math.floor(n / 2);
      for (let k = 0; k < n; k++) if (!free(x0 + k, y)) return false;
      objects.push({ sprite: sp, x: n % 2 ? x * TILE + TILE / 2 : x * TILE, y: (y + 1) * TILE - 1, fades: sp.rect[3] > 40 });
      for (let k = 0; k < n; k++) {
        taken[idx(x0 + k, y)] = 1;
        if (sp.trunk > 0) blocked[idx(x0 + k, y)] = 1;
      }
      return true;
    };
    /** Cases dans un rectangle (bornes comprises), dans un masque, et son reflet de l'autre côté de l'allée. */
    const box = (mask: Uint8Array, x0: number, y0: number, x1: number, y1: number) => {
      for (let y = Math.max(Y0, y0); y <= Math.min(Y1, y1); y++)
        for (let x = Math.max(X0, x0); x <= Math.min(X1, x1); x++) {
          mask[idx(x, y)] = 1;
          mask[idx(2 * cc - x, y)] = 1;
        }
    };
    /** Les cases dont le centre tombe dans l'ellipse (centre et rayons en cases), et son reflet. */
    const oval = (mask: Uint8Array, cx: number, cy: number, rx: number, ry: number) => {
      for (let y = Math.max(Y0, Math.floor(cy - ry)); y <= Math.min(Y1, Math.ceil(cy + ry)); y++)
        for (let x = Math.max(X0, Math.floor(cx - rx)); x <= Math.min(X1, Math.ceil(cx + rx)); x++) {
          if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 > 1) continue;
          mask[idx(x, y)] = 1;
          mask[idx(2 * cc - x, y)] = 1;
        }
    };
    theme.dress({
      W,
      cc,
      X0,
      X1,
      Y0,
      Y1,
      hubY,
      statues,
      beds,
      water,
      ice,
      snow,
      box,
      oval,
      free,
      prop,
      // La salle est symétrique autour de la colonne cc : un objet de largeur impaire se reflète
      // case pour case, un de largeur paire (centré sur un joint) d'une case plus loin.
      pair: (sp, x, y) => {
        prop(sp, x, y);
        prop(sp, span(sp) % 2 ? 2 * cc - x : 2 * cc + 1 - x, y);
      },
      flower: (x, y) => {
        for (const fx of [x, 2 * cc - x]) if (free(fx, y) && !flat.some((f) => f.x === fx && f.y === y)) flat.push({ tile: FLOWERS[Math.floor(hash2(fx, y, 41) * FLOWERS.length)], x: fx, y });
      },
      hash: (x, y, seed) => hash2(x, y, seed),
    });
    // Pas de parterre d'une case de large : l'herbe déchiquetée ne sait pas border les deux côtés
    // d'une case, et le moteur peint en chemin (du sable à la Prairie) une case d'herbe prise entre
    // deux dalles (renderer.ts, `bridged`). Le décor est pensé pour n'en laisser aucune.
    erodeThin(beds, W, H);
    // La lave bloque, comme dehors (generate.ts) : seuls ceux qui la traversent dehors la traversent ici.
    for (let i = 0; i < N; i++) if (water[i] && walk[i]) blocked[i] = 1;
  }
  objects.sort((a, b) => a.y - b.y);

  const decals: FlatDecor[] = [];
  // Le bord des parterres. Retour du 7 décembre 2026 sur la serre d'Électhor : « rendre un peu plus
  // beau les taches, les transitions entre le parterre de tournesols et le reste, parce que ça marche
  // pas trop bien ». Le carré d'herbe s'arrêtait net sur le dallage, joint sombre compris. On pose
  // sur les dalles qui le touchent (diagonales comprises, pour les coins) l'anneau d'herbe déchiquetée
  // du biome, celui qui borde déjà les allées pavées du Repaire (renderer.ts) : l'herbe mord sur la
  // pierre, recouvre le joint, et le jeu « blob » arrondit les coins. Le masque est « la pierre » :
  // tout sauf les parterres, le noir compris, pour qu'aucun liseré ne se dessine contre les murs.
  if (theme?.edge) {
    const stone = beds.map((v) => (v ? 0 : 1));
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (beds[idx(x, y)] || !walk[idx(x, y)]) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (beds[idx(x + dx, y + dy)]) near = true;
        if (near) decals.push({ tile: blobTile(stone, x, y, theme.edge), x, y });
      }
  }
  // Congères et nappes de glace : des plaques posées sur le dallage, en décalques (le sol se peint
  // sous les décalques ; un jeu « blob » ne sait pas tracer une bande d'une case, on les rogne).
  for (let i = 0; i < N; i++) if (ice[i]) snow[i] = 0;
  for (const [mask, blob] of [
    [snow, BLOB.snow],
    [ice, BLOB.ice],
  ] as const) {
    erodeThin(mask, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[idx(x, y)] && walk[idx(x, y)]) decals.push({ tile: blobTile(mask, x, y, blob), x, y });
  }

  // Le dallage, motif de 2 × 2 cases (un calque par tuile), et le noir tout autour. Les parterres
  // (`beds`) gardent le sol du biome, que le moteur peint partout sous le dallage.
  const floor = theme?.floor ?? LANE.paleCobble;
  const paving: Paving[] = floor.map((tile, k) => {
    const mask = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (walk[idx(x, y)] && !beds[idx(x, y)] && (y % 2) * 2 + (x % 2) === k) mask[idx(x, y)] = 1;
    return { mask, tile };
  });
  paving.unshift({ mask: walk.map((v) => (v ? 0 : 1)), tile: GYM.void });

  const reachable = new Uint8Array(N);
  const queue = [idx(Math.floor(spawn.x), Math.floor(spawn.y))];
  reachable[queue[0]] = 1;
  while (queue.length) {
    const i = queue.pop()!;
    const x = i % W;
    const y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = idx(nx, ny);
      if (reachable[j] || blocked[j]) continue;
      reachable[j] = 1;
      queue.push(j);
    }
  }
  // Une case libre que le décor aurait enfermée : on la bouche (rien n'y apparaîtrait, personne n'y
  // entrerait). Le décor est pensé pour n'en laisser aucune ; le message le dit si ça change.
  let sealed = 0;
  for (let i = 0; i < N; i++)
    if (walk[i] && !blocked[i] && !reachable[i]) {
      blocked[i] = 1;
      sealed++;
    }
  if (sealed && import.meta.env.DEV) console.warn(`Tour du temple (${biome}) : ${sealed} case(s) enfermée(s) par le décor`);

  world.water.set(water);
  world.tall.fill(0);
  world.hide.fill(0);
  // La glace où l'on glisse (entities/actor.ts, onIce : une plaque hors du chemin) ; partout
  // ailleurs, le « chemin », pour qu'on n'y glisse pas.
  world.patch.set(ice);
  world.face.fill(0);
  // L'emblème Poké Ball des arènes au sol, au centre de chaque étage (retour du 7 décembre 2026 :
  // « un symbole Poké Ball sur chaque étage, comme il y a dans toutes les arènes ») : là où se battent
  // les vagues, et où Roigada apparaît, l'étage vaincu (run/landing.ts). L'emblème est translucide
  // (un tiers d'opacité, fait pour l'herbe des arènes) : sur les dallages de la tour, glace comprise,
  // il disparaissait ; posé trois fois, il se lit sans trancher sur le sol.
  const hy = Math.floor((Y0 + Y1) / 2);
  for (let k = 0; k < 3; k++)
    for (let r = 0; r < ARENA_BALL.h; r++)
      for (let col = 0; col < ARENA_BALL.w; col++) decals.push({ tile: [ARENA_BALL.tile[0] + col, ARENA_BALL.tile[1] + r], x: cc - 1 + col, y: hy - 2 + r });
  world.path.set(walk.map((v, i) => (v && !beds[i] && !snow[i] && !ice[i] && !water[i] ? 1 : 0)));
  world.inside.set(walk);
  world.blocked.set(blocked);
  world.solid.set(walk.map((v) => (v ? 0 : 1)));
  world.reachable.set(reachable);
  world.cliff = null;
  world.cliff2 = null;
  world.stairs = [];
  world.objects = objects;
  world.flat = flat;
  world.decals = decals;
  world.lilies = [];
  world.fountains = [];
  world.lanes = undefined;
  world.berries = [];
  world.chest = null;
  world.cave = null;
  world.front = null;
  // L'escalier : trois cases de large, du bord nord de la salle (Y0) au bord de la carte, hors de la
  // salle (bloqué comme tout le noir) ; ouvert, il se débloque et se gravit (run/room.ts,
  // openStairs ; retour du 7 décembre 2026 : « que la personne monte la tour elle-même »).
  world.climb = theme ? { x: cc + 0.5, y: Y0, half: 1.5 } : null;
  world.paving = paving;
  world.spawn = spawn;
  world.hub = { x: cc + 0.5, y: (Y0 + Y1) / 2 };
  world.entrySide = 'S';
  world.exits = [];
  world.ambiance = theme?.ambiance ?? HALL_AMBIANCE;
  world.layoutName = theme ? `Tour du temple (${biome}) ${W}×${H}` : `Sommet de la tour ${W}×${H}`;
}

/** Rogne les cases d'une plaque qui n'ont de voisin ni à gauche et à droite, ni en haut et en bas. */
function erodeThin(mask: Uint8Array, W: number, H: number): void {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  for (let changed = true; changed; ) {
    changed = false;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!at(x, y)) continue;
        if ((at(x - 1, y) || at(x + 1, y)) && (at(x, y - 1) || at(x, y + 1))) continue;
        mask[y * W + x] = 0;
        changed = true;
      }
  }
}

/** La salle en construction, telle que l'habillage d'un étage la voit (cases ; la salle va de X0 à X1, de Y0 à Y1). */
interface TowerRoom {
  W: number;
  cc: number;
  X0: number;
  X1: number;
  Y0: number;
  Y1: number;
  /** Rangée du milieu de la salle. */
  hubY: number;
  /** Rangées des statues des colonnades (X0 + 1 et X1 − 1) ; une torche deux rangées plus bas. */
  statues: readonly number[];
  /** Parterres : le sol du biome à la place du dallage. */
  beds: Uint8Array;
  /** Lave (l'eau du biome) : elle bloque. */
  water: Uint8Array;
  /** Nappes de glace où l'on glisse, et congères (décalques sur le dallage). */
  ice: Uint8Array;
  snow: Uint8Array;
  /** Remplit un rectangle d'un masque, et son reflet. */
  box: (mask: Uint8Array, x0: number, y0: number, x1: number, y1: number) => void;
  /** Remplit une ellipse d'un masque, et son reflet. */
  oval: (mask: Uint8Array, cx: number, cy: number, rx: number, ry: number) => void;
  /** Case libre : dans la salle, ni bloquée, ni prise, ni réservée (le centre, l'entrée, le pied de l'escalier). */
  free: (x: number, y: number) => boolean;
  /** Pose un objet sur la case (x, y), s'il y a la place ; il bloque sa largeur (`trunk`) sur cette rangée. */
  prop: (sp: SpriteDef, x: number, y: number) => boolean;
  /** Le même objet, et son reflet de l'autre côté de l'allée centrale. */
  pair: (sp: SpriteDef, x: number, y: number) => void;
  /** Une fleur au sol (qui ondule), et son reflet. */
  flower: (x: number, y: number) => void;
  hash: (x: number, y: number, seed: number) => number;
}

/** L'habillage d'un étage de la tour : son dallage, sa lumière, et le décor de son biome. */
interface TowerTheme {
  floor: readonly Tile[];
  /** L'herbe déchiquetée qui fond les parterres (`beds`) dans le dallage, de la couleur du sol du biome. */
  edge?: Blob;
  ambiance: Ambiance;
  dress: (r: TowerRoom) => void;
}

/**
 * La lumière du sommet : celle du Village, à qui il empruntait son terrain, sans pollen (on est à
 * l'intérieur) : de la poussière dans la lumière des torches. Depuis le 8 décembre 2026 (« encore un
 * peu plus de suspense », Rayquaza au sommet), un ciel d'orage : bleu-gris, pénombre qui allume les
 * torches, bords noyés d'ombre.
 */
const HALL_AMBIANCE: Ambiance = { tint: '#7d8fb8', tintAlpha: 0.16, light: '#c8d8ff', lightAlpha: 0.05, desat: 0.12, vignette: 0.42, particles: 'motes', night: 0.4 };

/**
 * Les quatre premiers étages (meta/temple.ts). Le même squelette pour tous — colonnades, torches,
 * escalier, statues de l'entrée — et quatre places de massif autour du centre (X0 + 6 et son reflet,
 * Y0 + 9 et Y1 − 9) qui font un peu de couvert pendant les vagues. Une pénombre (`night`) pour
 * qu'on sente l'intérieur : les torches et les cristaux s'allument.
 */
const TOWER_THEMES: Partial<Record<BiomeId, TowerTheme>> = {
  // Artikodin : la salle gelée. Des congères contre les murs et dans les coins, deux nappes de
  // glace où l'on glisse, des cristaux qui luisent au pied des statues et de part et d'autre de
  // l'escalier, des rochers enneigés. Il neige dans la tour.
  glace: {
    floor: TOWER.floors.glace,
    ambiance: { tint: '#a8c8f0', tintAlpha: 0.18, light: '#e6f4ff', lightAlpha: 0.08, desat: 0.1, vignette: 0.45, particles: 'snow', night: 0.45 },
    dress: (r) => {
      for (let y = r.Y0; y <= r.Y1; y++) r.box(r.snow, r.X0, y, r.X0 + (r.hash(0, y >> 1, 3) > 0.5 ? 2 : 1), y);
      r.box(r.snow, r.X0, r.Y0, r.cc - 4, r.Y0 + 1);
      for (let x = r.X0 + 3; x < r.cc - 5; x += 3) if (r.hash(x, 0, 5) > 0.4) r.box(r.snow, x, r.Y0 + 2, x + 1, r.Y0 + 2);
      r.oval(r.snow, r.X0 + 2, r.Y0 + 2, 3.2, 2.6);
      r.oval(r.snow, r.X0 + 2.5, r.Y1, 3.6, 2.2);
      r.oval(r.ice, r.X0 + 6.5, r.hubY, 2.6, 4.2);
      // Les massifs : rocher enneigé, et des éclats de cristal autour.
      for (const y of [r.Y0 + 9, r.Y1 - 9]) {
        r.oval(r.snow, r.X0 + 6, y, 2.2, 1.6);
        r.pair(PROPS.snowBoulder[0], r.X0 + 6, y);
        r.pair(PROPS.iceCrystals[0], r.X0 + 4, y);
        r.pair(PROPS.iceCrystals[1], r.X0 + 7, y + 1);
      }
      r.pair(CAVE.crystal, r.cc - 4, r.Y0 + 2);
      r.statues.forEach((s, k) => {
        r.pair(PROPS.iceCrystals[k % 2], r.X0 + 2, s);
        r.pair(PROPS.snowRocks[k % 2], r.X0, s + 3);
      });
      r.pair(PROPS.snowBoulder[0], r.X0 + 3, r.Y0 + 1);
      r.pair(PROPS.snowRocks[1], r.X0 + 4, r.Y1 - 1);
    },
  },
  // Électhor : la serre. Des parterres d'herbe fleurie dans le dallage moussu (quatre massifs de
  // tournesols et d'hortensias, des plates-bandes le long du mur du fond et dans les coins de
  // l'entrée), des pots au pied des murs, des fleurs entre les dalles. Une lumière d'orage clair.
  prairie: {
    floor: TOWER.floors.prairie,
    edge: BLOB.ringGrass,
    ambiance: { tint: '#fff0c0', tintAlpha: 0.06, light: '#fff4c8', lightAlpha: 0.12, desat: 0, vignette: 0.35, particles: 'pollen', night: 0.32 },
    dress: (r) => {
      // Les deux massifs : des taches rondes (rangées de 3, 5, 5, 5 et 3 cases) plutôt que des
      // rectangles, bordées d'herbe déchiquetée (`edge`) — retour du 7 décembre 2026 sur les parterres.
      r.oval(r.beds, r.X0 + 6.5, r.Y0 + 9.5, 2.9, 2.4);
      r.oval(r.beds, r.X0 + 6.5, r.Y1 - 8.5, 2.9, 2.4);
      r.box(r.beds, r.X0 + 3, r.Y0, r.cc - 5, r.Y0 + 1);
      r.box(r.beds, r.X0 + 3, r.Y1 - 1, r.X0 + 7, r.Y1);
      r.pair(TOWN_DECOR.sunflowers, r.X0 + 6, r.Y0 + 10);
      r.pair(TOWN_DECOR.hydrangeas[0], r.X0 + 6, r.Y1 - 8);
      for (let x = r.X0 + 3; x <= r.cc - 5; x++) {
        if (x % 2) r.pair(x % 4 === 1 ? TOWN_DECOR.sunflower : TOWN_DECOR.bushes[(x >> 2) % 2], x, r.Y0 + 1);
      }
      r.pair(TOWN_DECOR.hydrangeas[1], r.X0 + 5, r.Y1);
      r.statues.forEach((s, k) => {
        r.pair(PROPS.bunches[0], r.X0 + 2, s);
        r.pair(TOWN_DECOR.pots[k % 3], r.X0, s + 3);
      });
      // Les fleurs : dans les parterres, et quelques-unes entre les dalles, le long des murs.
      for (let y = r.Y0; y <= r.Y1; y++)
        for (let x = r.X0; x < r.cc; x++) {
          const bed = r.beds[y * r.W + x];
          const edge = x <= r.X0 + 2 || y <= r.Y0 + 2;
          if ((bed && r.hash(x, y, 9) < 0.55) || (edge && r.hash(x, y, 9) < 0.08)) r.flower(x, y);
        }
    },
  },
  // Sulfura : la forge. Un dallage de basalte, des coulées de lave entre les colonnades et le
  // centre, deux bassins de part et d'autre de l'escalier, des rochers, deux troncs calcinés près
  // de l'entrée.
  // Des braises volent ; la lave luit (le biome du Volcan, ambiance lavaGlow).
  volcan: {
    floor: TOWER.floors.volcan,
    ambiance: { tint: '#8a3020', tintAlpha: 0.3, light: '#ff9040', lightAlpha: 0.08, desat: 0.15, vignette: 0.55, particles: 'embers', night: 0.5, lavaGlow: true },
    dress: (r) => {
      r.box(r.water, r.X0 + 3, r.Y0 + 6, r.X0 + 4, r.Y0 + 11);
      r.box(r.water, r.X0 + 3, r.Y1 - 11, r.X0 + 4, r.Y1 - 6);
      r.box(r.water, r.X0 + 5, r.Y0, r.X0 + 8, r.Y0 + 1);
      // (Le rocher brun seulement : PROPS.boulder[1] et CAVE.rocks[2] sont moussus.)
      for (const [k, y] of [r.Y0 + 9, r.Y1 - 9].entries()) {
        r.pair(PROPS.boulder[0], r.X0 + 7, y);
        r.pair(PROPS.rockSmall[k], r.X0 + 8, y + 1);
      }
      r.pair(PROPS.boulder[0], r.X0 + 3, r.Y0 + 2);
      r.pair(CAVE.rocks[0], r.X0 + 3, r.Y1 - 1);
      r.pair(TREES.dead[0], r.X0 + 6, r.Y1 - 3);
      r.statues.forEach((s, k) => {
        if (k % 2 === 0) r.pair(PROPS.rockSmall[(k >> 1) % 2], r.X0 + 2, s);
        r.pair(CAVE.pebbles[k % 2], r.X0, s + 3);
      });
    },
  },
  // Ho-Oh : le jardin d'automne. Une allée d'arbres roux dans leurs parterres d'herbe sèche, entre
  // les colonnades et le centre ; deux autres de part et d'autre de l'escalier ; des champignons,
  // des souches, des rondins. Les feuilles tombent dans la tour.
  automne: {
    floor: TOWER.floors.automne,
    edge: BLOB.ringDry,
    ambiance: { tint: '#ff9a50', tintAlpha: 0.18, light: '#ffc070', lightAlpha: 0.1, desat: 0, vignette: 0.4, particles: 'leaves', night: 0.38 },
    dress: (r) => {
      [r.Y0 + 6, r.Y0 + 12, r.Y0 + 18, r.Y0 + 24].forEach((y, k) => {
        r.box(r.beds, r.X0 + 3, y, r.X0 + 5, y + 1);
        r.pair(TREES.autumn[k % TREES.autumn.length], r.X0 + 4, y + 1);
        r.pair(PROPS.mushrooms[k % PROPS.mushrooms.length], r.X0 + 5, y);
      });
      r.box(r.beds, r.X0 + 6, r.Y0, r.X0 + 8, r.Y0 + 1);
      r.pair(TREES.autumn[1], r.X0 + 7, r.Y0 + 1);
      for (const y of [r.Y0 + 9, r.Y1 - 9]) {
        r.pair(PROPS.log[0], r.X0 + 8, y);
        r.pair(PROPS.stump[1], r.X0 + 6, y + 1);
      }
      r.pair(PROPS.log[0], r.X0 + 4, r.Y1 - 1);
      r.statues.forEach((s, k) => {
        r.pair(PROPS.bunches[1], r.X0 + 2, s);
        if (k % 2) r.pair(PROPS.stump[0], r.X0, s + 3);
        else r.pair(PROPS.mushrooms[k % 3], r.X0, s + 3);
      });
    },
  },
};
