import { ARENA_BALL, ATLAS_ROWS, BEDS, BLOB, CAMP_PROPS, CAVE, EXTRA, FENCES, FLOWERS, ESSENTIALS_BLOCKS, ESSENTIALS_PAVEMENTS, ESSENTIALS_SHEETS, FOUNTAIN, GYM, LANE, PROPS, SEA, TILE, TOWER, TREES, URN_SHEET, URN_TOP, VALLEY_ART, type SpriteDef, type Tile } from '../world/tiles';
import { hash2 } from '../core/rng';
import { loadImage } from './pmd';

// Atlas de travail : le tileset Pokémon, complété des tuiles extraites
// d'Essentials (cf. EXTRA, et ESSENTIALS_BLOCKS pour la fontaine et l'arène
// du Village), recopiées dans des cases vides.

export async function buildAtlas(tileset: HTMLImageElement): Promise<HTMLCanvasElement> {
  const atlas = document.createElement('canvas');
  atlas.width = tileset.width;
  atlas.height = tileset.height + ATLAS_ROWS * TILE;
  const g = atlas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(tileset, 0, 0);
  paintFlatSea(g);
  paintIce(g);

  // Les planches se chargent ensemble ; une absente laisse ses cases vides (sans planter).
  const load = (url: string) =>
    loadImage(url).catch((err: unknown) => {
      console.warn(err);
      return null;
    });
  const [extras, outside, gym, grave, fountain, caves, factory, urns] = await Promise.all([
    load(ESSENTIALS_PAVEMENTS),
    load(ESSENTIALS_SHEETS.outside),
    load(ESSENTIALS_SHEETS.gym),
    load(ESSENTIALS_SHEETS.grave),
    load(ESSENTIALS_SHEETS.fountain),
    load(ESSENTIALS_SHEETS.caves),
    load(ESSENTIALS_SHEETS.factory),
    load(URN_SHEET),
  ]);
  if (extras) {
    for (const extra of Object.values(EXTRA)) {
      const [fc, fr] = extra.from;
      const [tc, tr] = extra.to;
      g.drawImage(extras, fc * TILE, fr * TILE, TILE, TILE, tc * TILE, tr * TILE, TILE, TILE);
    }
  }
  // Blocs d'Essentials, réduits de moitié au plus proche (lissage coupé plus haut) : leurs
  // pixels étant doublés, on retombe exactement sur l'original en 16 px.
  const sheets = { outside, gym, grave, caves, factory };
  for (const b of ESSENTIALS_BLOCKS) {
    const src = sheets[b.sheet];
    if (!src) continue;
    const [w, h] = b.size;
    g.drawImage(src, b.from[0] * 32, b.from[1] * 32, w * 32, h * 32, b.to[0] * TILE, b.to[1] * TILE, w * TILE, h * TILE);
  }
  if (urns) g.drawImage(urns, 0, URN_TOP);
  if (fountain) composeJet(g, fountain);
  if (gym) composeMidLine(g);
  if (gym) composeBall(g);
  paintVoid(g);
  paintTower(g, !!grave);
  paintValley(g);
  return atlas;
}

/**
 * Les décors du vallon que ni le tileset ni Essentials n'ont (VALLEY_ART, 14 décembre 2026, le plan du
 * joueur) : des cerisiers en fleur, une grille de fer noir, une clôture d'acier, des cristaux violets.
 * Comme les étages de la tour, ce sont des dessins du tileset dont seule la couleur change.
 */
function paintValley(g: CanvasRenderingContext2D): void {
  const recolor = (from: readonly [number, number, number, number], to: readonly [number, number], palette: readonly string[], only: (r: number, gr: number, b: number) => boolean = () => true) => {
    const img = g.getImageData(...from);
    const d = img.data;
    // (Les ombres portées, translucides ou d'un gris bleuté, restent telles quelles.)
    const keep = new Uint8ClampedArray(d);
    const picked = (i: number) => d[i + 3] === 255 && only(keep[i], keep[i + 1], keep[i + 2]);
    const lums: number[] = [];
    for (let i = 0; i < d.length; i += 4) if (picked(i)) lums.push(lum(d, i));
    lums.sort((a, b) => a - b);
    gradientMap(img, palette.map(hexRgb), lums[Math.floor(lums.length * 0.02)] ?? 0, lums[Math.floor(lums.length * 0.98)] ?? 255);
    for (let i = 0; i < d.length; i += 4) if (!(keep[i + 3] === 255 && only(keep[i], keep[i + 1], keep[i + 2]))) d.set(keep.subarray(i, i + 4), i);
    g.putImageData(img, to[0], to[1]);
  };
  // Le feuillage seul (le vert y domine) : le tronc garde son bois.
  const leaf = (r: number, gr: number, b: number) => gr > r * 0.92 && gr > b;
  const pink = ['#8a3a5e', '#c9648f', '#ee9abb', '#ffc6da', '#ffe8f0'];
  [TREES.round[0], TREES.bigRound[0]].forEach((tree, k) => recolor(tree.rect, [VALLEY_ART.cherry[k].rect[0], VALLEY_ART.cherry[k].rect[1]], pink, leaf));
  const [fc, fr] = FENCES.wood.origin;
  const at = (b: { origin: Tile }) => [b.origin[0] * TILE, b.origin[1] * TILE] as const;
  recolor([fc * TILE, fr * TILE, 3 * TILE, 3 * TILE], at(VALLEY_ART.ironFence), ['#15131c', '#2c2a38', '#4a4859', '#6f6d80']);
  recolor([fc * TILE, fr * TILE, 3 * TILE, 3 * TILE], at(VALLEY_ART.steelFence), ['#3a4250', '#6d7888', '#a3aebb', '#dde5ec']);
  // Les champignons géants du Marais ; le grand est le même, doublé.
  const shroom = VALLEY_ART.mushrooms.map((m) => m.rect);
  recolor(PROPS.tallMushroom[0].rect, [shroom[0][0], shroom[0][1]], ['#2c1840', '#5d3383', '#9a5fc4', '#d6a6ea', '#f8eafc']);
  g.imageSmoothingEnabled = false;
  g.drawImage(g.canvas, ...shroom[0], ...shroom[1]);
  const violet = ['#35195e', '#6a3bb0', '#a474ec', '#d9b8ff', '#f6ecff'];
  [CAVE.crystal.rect, PROPS.iceCrystals[1].rect].forEach((rect, k) => recolor(rect, [VALLEY_ART.crystals[k].rect[0], VALLEY_ART.crystals[k].rect[1]], violet));
  // Ténèbres, Dragon et Psy : l'aiguille de roche, le cercle runique (les traits seuls, sans son dallage vert), la
  // torche à flamme mauve, des cristaux rouge sang, la statue ailée dorée.
  const spire = [640, 2784, 32, 64] as const;
  recolor(spire, [VALLEY_ART.spires.dark.rect[0], VALLEY_ART.spires.dark.rect[1]], ['#0d0a16', '#1c1729', '#322a45', '#514466', '#7d6a94']);
  recolor(spire, [VALLEY_ART.spires.dragon.rect[0], VALLEY_ART.spires.dragon.rect[1]], ['#17163a', '#2b2d62', '#454d8f', '#6f7fbe', '#b3c4ea']);
  const rune = (r: number, gr: number, b: number) => b > 150 && b > gr * 0.85 && b > r;
  const runes: Record<keyof typeof VALLEY_ART.circles, readonly string[]> = { dark: ['#5c1236', '#a81f52', '#f0508a'], psychic: ['#7a3fc0', '#b57cf0', '#ecd2ff'], dragon: ['#8a5a12', '#d69a2c', '#ffe08a'] };
  for (const [name, palette] of Object.entries(runes) as [keyof typeof runes, readonly string[]][]) {
    const [x, y] = VALLEY_ART.circles[name];
    recolor([126 * TILE, 0, 3 * TILE, 3 * TILE], [x * TILE, y * TILE], palette, rune);
    const src = g.getImageData(126 * TILE, 0, 3 * TILE, 3 * TILE).data;
    const img = g.getImageData(x * TILE, y * TILE, 3 * TILE, 3 * TILE);
    for (let i = 0; i < src.length; i += 4) img.data[i + 3] = rune(src[i], src[i + 1], src[i + 2]) ? 215 : 0;
    g.putImageData(img, x * TILE, y * TILE);
  }
  const [tx, ty] = VALLEY_ART.violetTorch.rect;
  recolor(CAMP_PROPS.torch.rect, [tx, ty], ['#5a1fa0', '#9a4cf0', '#d09cff', '#f4e4ff'], (r, gr, b) => r > 200 && b < 110 && gr > 60);
  // (Sa vasque, dorée comme la flamme, passe au bronze avec le reste de la torche.)
  const blood = ['#3a0a1e', '#7a1638', '#c02a58', '#f06a8e', '#ffd0dc'];
  [CAVE.crystal.rect, PROPS.iceCrystals[1].rect].forEach((rect, k) => recolor(rect, [VALLEY_ART.bloodCrystals[k].rect[0], VALLEY_ART.bloodCrystals[k].rect[1]], blood));
  CAVE.pebbles.forEach(({ rect }, k) => recolor(rect, [VALLEY_ART.pebbles[k].rect[0], VALLEY_ART.pebbles[k].rect[1]], ['#4e4038', '#75614f', '#9c856c', '#c4ad8e']));
  recolor(CAMP_PROPS.statue.rect, [VALLEY_ART.goldStatue.rect[0], VALLEY_ART.goldStatue.rect[1]], ['#4a2c10', '#8a5a1c', '#c8923a', '#f0cc6a', '#fff2b8']);
  paintBeds(g, recolor);
}

/**
 * Les couches du vallon (BEDS) : une par type. La paille du tileset, arrondie en nid (roundNest), aux couleurs du
 * type, et un ou deux petits décors du jeu dans les coins (des fleurs, des cailloux, des cristaux…), hors du
 * milieu, où l'on dort.
 */
function paintBeds(g: CanvasRenderingContext2D, recolor: (from: readonly [number, number, number, number], to: readonly [number, number], palette: readonly string[]) => void): void {
  const S = 3 * TILE;
  const hay = [CAMP_PROPS.hay.col, CAMP_PROPS.hay.row] as const;
  type Bed = { from: readonly [number, number]; palette?: readonly string[]; deco?: readonly (readonly [tile: Tile | SpriteDef, x: number, y: number])[] };
  const beds: Record<keyof typeof BEDS, Bed> = {
    normal: { from: hay },
    // Un nid de duvet.
    flying: { from: hay, palette: ['#8fa4c4', '#b9cbe4', '#dbe7f5', '#f3f8ff', '#ffffff'] },
    dragon: { from: hay, palette: ['#241a55', '#3f3390', '#6252c4', '#8f86ea', '#c9c4ff'], deco: [[CAVE.shards[0], 5, 10], [CAVE.shards[1 % CAVE.shards.length], 43, 44]] },
    bug: { from: hay, palette: ['#33501c', '#557a26', '#7ea233', '#a9c851', '#d5e88a'], deco: [[PROPS.mushrooms[0], 41, 13]] },
    grass: { from: hay, palette: ['#1d5a35', '#2f8048', '#4ba85c', '#7ecb78', '#b5eaa0'], deco: [[FLOWERS[3], 8, 14], [FLOWERS[0], 40, 14], [FLOWERS[5], 8, 46], [FLOWERS[1], 40, 46]] },
    poison: { from: hay, palette: ['#3c1a52', '#63307f', '#8f4fae', '#b97fd2', '#e2b9f0'], deco: [[PROPS.mushrooms[0], 8, 44]] },
    ghost: { from: hay, palette: ['#1d1a33', '#37335c', '#57538a', '#807cb8', '#b7b4e0'] },
    dark: { from: hay, palette: ['#0f0e14', '#1f1d28', '#34313f', '#4e4a5c', '#77728a'] },
    rock: { from: hay, palette: ['#4b4038', '#6e6054', '#938373', '#b7a893', '#d9ccb6'], deco: [[PROPS.rockSmall[0], 8, 14], [PROPS.rockSmall[1 % PROPS.rockSmall.length], 40, 46]] },
    ground: { from: hay, palette: ['#9c6a3c', '#c48e56', '#dcb077', '#eccb98', '#f9e6c0'] },
    ice: { from: hay, palette: ['#5fa3cf', '#8cc6e8', '#b6e0f6', '#dbf3fd', '#ffffff'], deco: [[CAVE.shards[0], 43, 12]] },
    // (Les tapis bordés, au cordeau, juraient avec le terrain : « les tatamis, ils rendent un peu chelou dans
    // l'intégration ». Tous les types ont maintenant un nid, rond, aux couleurs de leur sol.)
    fire: { from: hay, palette: ['#2a1a1a', '#5a2a20', '#94402a', '#d0683a', '#f6a45c'] },
    water: { from: hay, palette: ['#1f4a5e', '#2f6f80', '#4c9a9c', '#7fc4b4', '#c4ecd4'], deco: [[PROPS.reeds[2], 8, 16]] },
    electric: { from: hay, palette: ['#6a5210', '#a8841c', '#dcb42c', '#f6dc62', '#fff6c0'] },
    steel: { from: hay, palette: ['#3c4450', '#5e6876', '#8892a0', '#b4bec8', '#e2e8ee'] },
    psychic: { from: hay, palette: ['#4a2a74', '#7448a6', '#a274d0', '#ccaaec', '#f0e0ff'], deco: [[FLOWERS[1], 40, 46]] },
    fairy: { from: hay, palette: ['#a04a78', '#cc74a2', '#ec9ec4', '#ffc8e0', '#fff0f8'], deco: [[FLOWERS[3], 8, 46]] },
  };
  for (const [type, bed] of Object.entries(beds) as [keyof typeof BEDS, Bed][]) {
    const [x, y] = [BEDS[type][0] * TILE, BEDS[type][1] * TILE];
    const from = [bed.from[0] * TILE, bed.from[1] * TILE] as const;
    if (bed.palette) recolor([from[0], from[1], S, S], [x, y], bed.palette);
    else g.drawImage(g.canvas, from[0], from[1], S, S, x, y, S, S);
    for (const [d, cx, foot] of bed.deco ?? []) {
      const [sx, sy, w, h] = 'rect' in d ? d.rect : [d[0] * TILE, d[1] * TILE, TILE, TILE];
      // (Sans déborder de la couche : la case d'à côté dans l'atlas est la couche d'un autre type.)
      const dx = Math.max(0, Math.min(S - w, Math.round(cx - w / 2)));
      const dy = Math.max(0, Math.min(S - h, foot - h));
      g.drawImage(g.canvas, sx, sy, w, h, x + dx, y + dy, w, h);
    }
    roundNest(g, x, y, S, type);
  }
}

/**
 * Arrondit une couche (14 décembre 2026) : un carré de paille se voyait comme un tapis posé là. Ses coins s'effacent
 * en un bord irrégulier, brin par brin, et ses derniers pixels foncent : un nid creusé dans le sol.
 */
function roundNest(g: CanvasRenderingContext2D, x: number, y: number, S: number, type: string): void {
  const img = g.getImageData(x, y, S, S);
  const d = img.data;
  const salt = [...type].reduce((n, c) => n + c.charCodeAt(0), 0);
  const c = (S - 1) / 2;
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const i = (py * S + px) * 4;
      const r = (Math.abs((px - c) / c) ** 2.6 + Math.abs((py - c) / c) ** 2.6) ** (1 / 2.6);
      const edge = 0.97 - hash2(Math.floor((Math.atan2(py - c, px - c) + Math.PI) * 11), salt, 61) * 0.1;
      if (r > edge) d[i + 3] = 0;
      else if (r > edge - 0.07) for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] * 0.68);
    }
  }
  g.putImageData(img, x, y);
}

/**
 * La tour du temple (TOWER, world/tiles.ts) : le dallage du hall (LANE.paleCobble) recoloré pour
 * chaque étage, et l'escalier mauve d'Essentials passé à la pierre grise. Une « carte de dégradé » :
 * la luminosité de chaque pixel choisit sa teinte dans la palette ; le dessin des galets (joints,
 * reflets) reste celui d'origine, seule la couleur change.
 * `stairs` : la planche de la tour d'Essentials est arrivée (sinon les cases de l'escalier sont vides).
 */
function paintTower(g: CanvasRenderingContext2D, stairs: boolean): void {
  const cobble = LANE.paleCobble.map(([c, r]) => g.getImageData(c * TILE, r * TILE, TILE, TILE));
  // Les galets d'origine sont pâles et peu contrastés (luminosité ~180-230) : on étale leur plage
  // (2 % et 98 %, pour qu'un pixel isolé ne l'écrase pas) sur toute la palette.
  const [lo, hi] = lumRange(cobble);
  for (const [biome, tiles] of Object.entries(TOWER.floors) as [keyof typeof TOWER.floors, readonly Tile[]][]) {
    const pal = TOWER.palettes[biome].map(hexRgb);
    tiles.forEach(([c, r], k) => {
      const img = new ImageData(new Uint8ClampedArray(cobble[k].data), TILE, TILE);
      gradientMap(img, pal, lo, hi);
      g.putImageData(img, c * TILE, r * TILE);
    });
  }
  if (!stairs) return;
  const [x, y, w, h] = TOWER.stairs.rect;
  const img = g.getImageData(x, y, w, h);
  gradientMap(img, TOWER.stairsPalette.map(hexRgb), 40, 250);
  g.putImageData(img, x, y);
}

const lum = (d: Uint8ClampedArray, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** La plage de luminosité (2e et 98e centiles) des pixels opaques de ces images. */
function lumRange(imgs: readonly ImageData[]): [number, number] {
  const all: number[] = [];
  for (const img of imgs) for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3]) all.push(lum(img.data, i));
  all.sort((a, b) => a - b);
  return [all[Math.floor(all.length * 0.02)] ?? 0, all[Math.floor(all.length * 0.98)] ?? 255];
}

/** Recolore en place : la luminosité de chaque pixel (de lo à hi) parcourt la palette, de la plus sombre à la plus claire. */
function gradientMap(img: ImageData, pal: readonly (readonly [number, number, number])[], lo: number, hi: number): void {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const u = Math.min(1, Math.max(0, (lum(d, i) - lo) / (hi - lo))) * (pal.length - 1);
    const k = Math.min(pal.length - 2, Math.floor(u));
    const f = u - k;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(pal[k][c] * (1 - f) + pal[k + 1][c] * f);
  }
}

const hexRgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/**
 * Le jet de la fontaine (FOUNTAIN.jet) : chaque image de l'autotile Fountain1
 * (96 × 128 px) se lit comme un autotile de RPG Maker XP posé en colonne d'une
 * case de large sur deux de haut. La case du haut prend les quarts gauche et
 * droit de la rangée « bord haut » (y 32-64), celle du bas ceux de la rangée
 * « bord bas » (y 96-128) ; le reste de la planche (croix rouges) ne sert pas.
 * Chaque quart de 16 × 32 px devient 8 × 16 px une fois réduit.
 */
function composeJet(g: CanvasRenderingContext2D, sheet: HTMLImageElement): void {
  const frames = Math.min(FOUNTAIN.jet.length, Math.floor(sheet.width / 96));
  for (let f = 0; f < frames; f++) {
    const [c, r] = FOUNTAIN.jet[f];
    for (const [sy, row] of [[32, 0], [96, 1]]) {
      const dy = (r + row) * TILE;
      g.drawImage(sheet, f * 96, sy, 16, 32, c * TILE, dy, TILE / 2, TILE);
      g.drawImage(sheet, f * 96 + 80, sy, 16, 32, c * TILE + TILE / 2, dy, TILE / 2, TILE);
    }
  }
}

/**
 * Ligne médiane du terrain d'arène sur le sol nu (GYM.mid) : Essentials ne la
 * dessine qu'aux bords du terrain (GYM.midL), sur une rangée de pixels de part
 * et d'autre de la limite des cases. On reprend le sol nu et on y recopie
 * cette rangée de pixels du bord gauche, toute blanche.
 */
function composeMidLine(g: CanvasRenderingContext2D): void {
  const copy = (from: readonly number[], to: readonly number[], fy: number, ty: number, h: number) =>
    g.putImageData(g.getImageData(from[0] * TILE, from[1] * TILE + fy, TILE, h), to[0] * TILE, to[1] * TILE + ty);
  const [up, down] = GYM.mid;
  copy(GYM.floor, up, 0, 0, TILE);
  copy(GYM.floor, down, 0, 0, TILE);
  copy(GYM.midL[0], up, TILE - 1, TILE - 1, 1);
  copy(GYM.midL[1], down, 0, 0, 1);
}

/**
 * La Poké Ball tracée dans le sol (ARENA_BALL ; retour de test du 17 novembre 2026 : « tracée dans
 * le sol, du biome actuel ») : de l'emblème, seul le liseré blanc reste (le contour, la ligne qui
 * sépare les moitiés, l'anneau du centre), changé en un trait sombre et translucide, avec un
 * reflet clair d'un pixel dessous, comme gravé. Translucide, il prend la teinte de n'importe quel
 * sol : terre, sable, herbe, neige.
 */
function composeBall(g: CanvasRenderingContext2D): void {
  const [bc, br] = ARENA_BALL.tile;
  GYM.emblem.forEach((row, r) => row.forEach(([c, rr], col) => g.drawImage(g.canvas, c * TILE, rr * TILE, TILE, TILE, (bc + col) * TILE, (br + r) * TILE, TILE, TILE)));
  const w = ARENA_BALL.w * TILE;
  const h = ARENA_BALL.h * TILE;
  const img = g.getImageData(bc * TILE, br * TILE, w, h);
  const d = img.data;
  const line = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inside = Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) <= BALL_R;
      line[y * w + x] = inside && d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240 ? 1 : 0;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (line[y * w + x]) [d[i], d[i + 1], d[i + 2], d[i + 3]] = [40, 26, 12, 110];
      else if (y > 0 && line[(y - 1) * w + x]) [d[i], d[i + 1], d[i + 2], d[i + 3]] = [255, 250, 230, 70];
      else d[i + 3] = 0;
    }
  g.putImageData(img, bc * TILE, br * TILE);
}
/** Rayon (px) de la Poké Ball dans l'emblème, liseré blanc compris. */
const BALL_R = 22.2;

/** Le noir hors des murs de l'arène (GYM.void), comme autour des salles d'intérieur des jeux. */
function paintVoid(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#000';
  g.fillRect(GYM.void[0] * TILE, GYM.void[1] * TILE, TILE, TILE);
}

/**
 * Eau unie de l'Océan : la tuile d'eau du tileset porte un maillage de reflets
 * qui, répété sur toute une carte, chargeait l'image. Ici : le bleu de l'eau
 * des îlots (#5191af) et quelques pixels de reflet épars.
 */
function paintFlatSea(g: CanvasRenderingContext2D): void {
  const [c, r] = SEA.flat;
  const x0 = c * TILE;
  const y0 = r * TILE;
  g.fillStyle = '#5191af';
  g.fillRect(x0, y0, TILE, TILE);
  g.fillStyle = '#6aa6c4';
  for (const [x, y] of [[2, 3], [3, 3], [10, 6], [11, 6], [12, 6], [6, 11], [7, 11], [13, 13], [14, 13]]) g.fillRect(x0 + x, y0 + y, 1, 1);
}

/**
 * Glace de la Montagne glacée (BLOB.ice) : le tileset n'en a pas. On recopie
 * la plaque de neige (3×3 de bords, 28-30,15-17, et ses coins intérieurs,
 * 28-29,18-19) en recolorant chaque teinte en bleu glacier : la neige devient
 * la glace, son liseré sombre un bord plus profond. Puis deux traits de
 * reflet en biais, que la répétition des cases aligne en stries : c'est eux
 * qui disent « on glisse » (les jeux Pokémon marquent la glace ainsi).
 * Ajout : absent du jeu Godot.
 */
function paintIce(g: CanvasRenderingContext2D): void {
  const [ic, ir] = BLOB.ice.origin;
  const [nc, nr] = BLOB.ice.inner;
  // Teintes de la plaque de neige → glace (rgb exacts relevés sur la planche).
  const MAP: Record<string, [number, number, number]> = {
    '233,240,240': [156, 220, 238],
    '211,227,227': [184, 234, 248],
    '178,204,204': [118, 190, 222],
    '132,160,171': [86, 156, 200],
    '79,112,112': [52, 110, 152],
  };
  const BASE = MAP['233,240,240'].join();
  // Reflets : deux traits en biais par case, en coordonnées locales.
  const GLINT = new Set<string>();
  for (let i = 0; i < 5; i++) GLINT.add(`${2 + i},${7 - i}`);
  for (let i = 0; i < 3; i++) GLINT.add(`${10 + i},${14 - i}`);
  const copy = (sc: number, sr: number, dc: number, dr: number, w: number, h: number) => {
    const img = g.getImageData(sc * TILE, sr * TILE, w * TILE, h * TILE);
    const d = img.data;
    for (let y = 0; y < h * TILE; y++) {
      for (let x = 0; x < w * TILE; x++) {
        const i = (y * w * TILE + x) * 4;
        if (d[i + 3] === 0) continue;
        const key = `${d[i]},${d[i + 1]},${d[i + 2]}`;
        // Teinte imprévue (anticrénelage) : la plus proche par la luminosité.
        let rgb = MAP[key];
        if (!rgb) {
          const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
          rgb = l > 225 ? MAP['233,240,240'] : l > 200 ? MAP['211,227,227'] : l > 170 ? MAP['178,204,204'] : l > 120 ? MAP['132,160,171'] : MAP['79,112,112'];
        }
        if (rgb.join() === BASE && GLINT.has(`${x % TILE},${y % TILE}`)) rgb = [232, 250, 255];
        [d[i], d[i + 1], d[i + 2]] = rgb;
      }
    }
    g.putImageData(img, dc * TILE, dr * TILE);
  };
  copy(28, 15, ic, ir, 3, 3);
  copy(28, 18, nc, nr, 2, 2);
}
