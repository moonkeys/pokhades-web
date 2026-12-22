import { ARENA_BALL, ATLAS_ROWS, BLOB, CAVE, DARK_ART, EXTRA, FENCES, ESSENTIALS_BLOCKS, ESSENTIALS_PAVEMENTS, ESSENTIALS_SHEETS, FOUNTAIN, GHOST_ARCH, GYM, LANE, PLATES, PROPS, SEA, SKY, SNOW_PEAKS, TILE, TOWER, TREES, URN_SHEET, URN_TOP, VALLEY_ART, VOLCANIC, VOLCANO, type Tile } from '../world/tiles';
import { loadImage } from './pmd';
import { useLavaTexture } from '../render/lavaflow';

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
  const [extras, outside, gym, grave, fountain, caves, factory, interior, urns, ...plates] = await Promise.all([
    load(ESSENTIALS_PAVEMENTS),
    load(ESSENTIALS_SHEETS.outside),
    load(ESSENTIALS_SHEETS.gym),
    load(ESSENTIALS_SHEETS.grave),
    load(ESSENTIALS_SHEETS.fountain),
    load(ESSENTIALS_SHEETS.caves),
    load(ESSENTIALS_SHEETS.factory),
    load(ESSENTIALS_SHEETS.interior),
    load(URN_SHEET),
    ...PLATES.map((p) => load(p.url)),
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
  const sheets = { outside, gym, grave, caves, factory, interior };
  for (const b of ESSENTIALS_BLOCKS) {
    const src = sheets[b.sheet];
    if (!src) continue;
    const [w, h] = b.size;
    g.drawImage(src, b.from[0] * 32, b.from[1] * 32, w * 32, h * 32, b.to[0] * TILE, b.to[1] * TILE, w * TILE, h * TILE);
  }
  if (urns) g.drawImage(urns, 0, URN_TOP);
  PLATES.forEach((p, i) => plates[i] && g.drawImage(plates[i]!, p.x, p.y));
  // La lave du joueur (VOLCANIC) : ses bords prennent la place de ceux du tileset partout où BLOB.lava sert, et sa
  // texture anime la surface (render/lavaflow.ts).
  if (plates[PLATES.findIndex((p) => p.url.endsWith('volcanic.png'))]) {
    const [bo, bi, vo, vi] = [BLOB.lava.origin, BLOB.lava.inner!, VOLCANIC.blob.origin, VOLCANIC.blob.inner!];
    g.clearRect(bo[0] * TILE, bo[1] * TILE, 3 * TILE, 3 * TILE);
    g.clearRect(bi[0] * TILE, bi[1] * TILE, 2 * TILE, 2 * TILE);
    g.drawImage(atlas, vo[0] * TILE, vo[1] * TILE, 3 * TILE, 3 * TILE, bo[0] * TILE, bo[1] * TILE, 3 * TILE, 3 * TILE);
    g.drawImage(atlas, vi[0] * TILE, vi[1] * TILE, 2 * TILE, 2 * TILE, bi[0] * TILE, bi[1] * TILE, 2 * TILE, 2 * TILE);
    useLavaTexture(g.getImageData(...VOLCANIC.lava));
    paintVolcanicCliff(g);
    paintVolcanicShore(g);
    paintSnowPeaks(g);
  }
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
/**
 * La falaise de l'île du volcan (VOLCANIC.cliff) : celle de roche sombre (BLOB.cliffDark), dont le kaki tranchait sur la
 * roche du joueur. Le dessus du plateau (les teintes de sa case du milieu, d'un seul tenant depuis le centre) devient
 * transparent, sauf une bande de trois pixels le long du rebord : le sol de roche passe dessous. Le reste est repeint, par
 * tranches de luminosité, aux teintes de ce sol, assombries pour la paroi.
 */
function paintVolcanicCliff(g: CanvasRenderingContext2D): void {
  const [W, H, KEEP] = [3 * TILE, 5 * TILE, 3];
  const src = BLOB.cliffDark.origin;
  const img = g.getImageData(src[0] * TILE, src[1] * TILE, W, H);
  const d = img.data;
  const key = (j: number) => (d[j * 4] << 16) | (d[j * 4 + 1] << 8) | d[j * 4 + 2];
  const top = new Set<number>();
  for (let y = TILE; y < 2 * TILE; y++) for (let x = TILE; x < 2 * TILE; x++) top.add(key(y * W + x));
  // Le dessus : depuis le milieu du 3 × 3, et depuis les quatre coins du carré des coins rentrants (2 × 2, dessous).
  const seen = new Uint8Array(W * H);
  const flood = (sx: number, sy: number, y0: number, y1: number) => {
    const todo = [[sx, sy]];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      if (x < 0 || x >= W || y < y0 || y >= y1) continue;
      const j = y * W + x;
      if (seen[j] || d[j * 4 + 3] < 128 || !top.has(key(j))) continue;
      seen[j] = 1;
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  };
  flood(W / 2, W / 2, 0, W);
  for (const [x, y] of [[0, W], [2 * TILE - 1, W], [0, H - 1], [2 * TILE - 1, H - 1]]) flood(x, y, W, H);
  const rimNear = (x: number, y: number) => {
    const [y0, y1] = y < W ? [0, W] : [W, H];
    for (let dy = -KEEP; dy <= KEEP; dy++) {
      for (let dx = -KEEP; dx <= KEEP; dx++) {
        const [X, Y] = [x + dx, y + dy];
        if (X < 0 || X >= W || Y < y0 || Y >= y1) continue;
        if (!seen[Y * W + X] && d[(Y * W + X) * 4 + 3] > 128) return true;
      }
    }
    return false;
  };
  const clear = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (seen[y * W + x] && !rimNear(x, y)) clear[y * W + x] = 1;
  const lum = (j: number) => d[j * 4] * 0.3 + d[j * 4 + 1] * 0.59 + d[j * 4 + 2] * 0.11;
  const kept: number[] = [];
  for (let j = 0; j < W * H; j++) if (d[j * 4 + 3] > 128 && !clear[j]) kept.push(lum(j));
  kept.sort((a, b) => a - b);
  const RAMP = [[40, 30, 40], [56, 44, 54], [72, 58, 68], [88, 73, 83], [103, 88, 97], [118, 103, 111], [134, 119, 126], [156, 141, 147], [172, 158, 162]];
  const cuts = RAMP.map((_, i) => kept[Math.floor(((i + 1) / RAMP.length) * (kept.length - 1))]);
  for (let j = 0; j < W * H; j++) {
    if (d[j * 4 + 3] < 128) continue;
    if (clear[j]) {
      d[j * 4 + 3] = 0;
      continue;
    }
    let b = 0;
    while (b < RAMP.length - 1 && lum(j) > cuts[b]) b++;
    d.set(RAMP[b], j * 4);
  }
  const [ox, oy] = VOLCANIC.cliff.origin;
  g.clearRect(ox * TILE, oy * TILE, W, H);
  g.putImageData(img, ox * TILE, oy * TILE);
}

/**
 * Les sommets de la Banquise (SNOW_PEAKS) : le cône endormi du joueur. Sa roche passe au bleu glacier, la neige le coiffe jusqu'à une
 * ligne en dents, plus bas d'un sommet à l'autre, et accroche les arêtes claires en dessous. Le cratère disparaît sous une pointe
 * prise dans le flanc, juste au-dessous de lui.
 */
function paintSnowPeaks(g: CanvasRenderingContext2D): void {
  const rock = ['#2b3a55', '#4f6a8c', '#86a6c4', '#c8deee'].map(hexRgb);
  const snow = ['#8fb2d0', '#c4dcec', '#eef7fc', '#ffffff'].map(hexRgb);
  const [sx, sy, w, h] = VOLCANO.asleep.rect;
  const src = g.getImageData(sx, sy, w, h).data;
  const lums: number[] = [];
  for (let i = 0; i < src.length; i += 4) if (src[i + 3] === 255) lums.push(lum(src, i));
  if (!lums.length) return;
  lums.sort((a, b) => a - b);
  const [lo, hi] = [lums[Math.floor(lums.length * 0.02)], lums[Math.floor(lums.length * 0.98)]];
  // Sous le cratère (rangée 40), le flanc va de 60 à 132 px ; au-dessus, la pointe.
  const [LIP, AXIS, HALF] = [40, 95, 36];
  SNOW_PEAKS.forEach(({ rect }, n) => {
    const out = g.createImageData(w, h);
    const line = [46, 66, 88][n];
    // (Sa pointe penche d'un côté ou de l'autre, et n'a pas toujours la même hauteur.)
    const [lean, top] = [[-9, 7, -2][n], [2, 8, 0][n]];
    for (let y = 0; y < h; y++) {
      const up = Math.max(0, (LIP - y) / (LIP - top));
      const half = up > 1 ? -1 : HALF * (1 - up) + Math.sin(y * 0.9 + n * 2) * 1.6 * Math.min(1, up * 4) + 1.5;
      const axis = AXIS + lean * up;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (y < LIP && Math.abs(x - axis) > half) continue;
        const from = y < LIP ? (Math.min(h - 1, LIP + Math.round((LIP - y) * 0.7)) * w + Math.round(x - lean * up)) * 4 : i;
        if (!src[from + 3]) continue;
        let u = (lum(src, from) - lo) / (hi - lo);
        // La pointe : un versant au soleil, l'autre à l'ombre.
        if (y < LIP) u += (x < axis + Math.sin(y * 0.7) * 2 ? 0.25 : -0.22) * Math.min(1, up * 3);
        const edge = line + Math.sin(x * 0.35 + n) * 5 + Math.sin(x * 0.13 + 2 + n) * 9;
        const white = y < edge || u > 0.62 + (y - edge) / 150;
        const pal = white ? snow : rock;
        const v = Math.min(0.999, Math.max(0, white ? u * 0.8 + 0.35 : u)) * (pal.length - 1);
        const [k, f] = [Math.floor(v), v % 1];
        for (let c = 0; c < 3; c++) out.data[i + c] = pal[k][c] * (1 - f) + pal[k + 1][c] * f;
        out.data[i + 3] = src[from + 3];
      }
    }
    g.putImageData(out, rect[0], rect[1]);
  });
}

/**
 * Le bord de mer sur la roche du volcan (VOLCANIC.shore) : le sable de `BLOB.island` devient transparent (la roche
 * passe dessous), sauf ses deux pixels contre l'eau, repeints en roche mouillée. L'eau et l'écume restent.
 */
function paintVolcanicShore(g: CanvasRenderingContext2D): void {
  const parts = [[BLOB.island.origin, VOLCANIC.shore.origin, 3], [BLOB.island.inner!, VOLCANIC.shore.inner!, 2]] as const;
  for (const [from, to, n] of parts) {
    const w = n * TILE;
    const img = g.getImageData(from[0] * TILE, from[1] * TILE, w, w);
    const d = img.data;
    // (L'eau est bleue ; le sable, ses rides et ses grains blancs, non.)
    const sand = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= w || d[(y * w + x) * 4 + 2] <= d[(y * w + x) * 4] + 15;
    const out = new Uint8ClampedArray(d);
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        if (!sand(x, y)) continue;
        let near = 0;
        for (let r = 1; r <= 2 && !near; r++) {
          for (let dy = -r; dy <= r && !near; dy++) for (let dx = -r; dx <= r; dx++) if (!sand(x + dx, y + dy)) near = r;
        }
        const j = (y * w + x) * 4;
        if (near === 1) out.set([48, 38, 46, 255], j);
        else if (near === 2) out.set([72, 58, 68, 255], j);
        else out[j + 3] = 0;
      }
    }
    g.clearRect(to[0] * TILE, to[1] * TILE, w, w);
    g.putImageData(new ImageData(out, w, w), to[0] * TILE, to[1] * TILE);
  }
}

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
  // L'arche du Cimetière : celle des Ténèbres, ses traits de couleur seuls (la pierre est grise).
  const { arch } = DARK_ART;
  g.drawImage(g.canvas, ...arch.rect, ...GHOST_ARCH.rect);
  recolor(arch.rect, [GHOST_ARCH.rect[0], GHOST_ARCH.rect[1]], ['#123f5c', '#1f86b0', '#58d6f0', '#d8fbff'], (r, gr, b) => Math.max(r, gr, b) - Math.min(r, gr, b) > 45);
  // Ténèbres, Dragon et Psy : le cercle runique, les traits seuls, sans son dallage vert.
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
  // Le pavé des sanctuaires : les quatre cases du motif d'un seul tenant, sans quoi chacune prenait son propre contraste.
  const [pc, pr] = LANE.paleCobble[0];
  for (const [name, palette] of [['dark', ['#25222f', '#35323f', '#464354', '#575468']], ['dragon', ['#49536e', '#61708f', '#7b8aaa', '#97a5c2']]] as const) {
    const [x, y] = VALLEY_ART.paving[name][0];
    // (Deux cases libres à côté, le temps de repeindre.)
    const spare = [(VALLEY_ART.paving.dark[0][0] + 4) * TILE, VALLEY_ART.paving.dark[0][1] * TILE] as const;
    recolor([pc * TILE, pr * TILE, 2 * TILE, 2 * TILE], spare, palette);
    for (let i = 0; i < 4; i++) g.drawImage(g.canvas, spare[0] + (i % 2) * TILE, spare[1] + Math.floor(i / 2) * TILE, TILE, TILE, (x + i) * TILE, y * TILE, TILE, TILE);
    g.clearRect(...spare, 2 * TILE, 2 * TILE);
  }
  // La tranche de la plateforme du dragon : son pavé, de plus en plus sombre, et des pierres qui manquent tout en bas.
  SKY.rim.forEach((row, r) =>
    row.forEach(([x, y], i) => {
      const [sx, sy] = VALLEY_ART.paving.dragon[r * 2 + i];
      g.drawImage(g.canvas, sx * TILE, sy * TILE, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
      const img = g.getImageData(x * TILE, y * TILE, TILE, TILE);
      for (let p = 0; p < TILE * TILE; p++) {
        const py = Math.floor(p / TILE);
        const dark = 0.62 - (r * TILE + py) * 0.012;
        img.data[p * 4] *= dark;
        img.data[p * 4 + 1] *= dark;
        img.data[p * 4 + 2] *= dark * 1.12;
        // Le bas : des dents de trois pixels, de hauteurs inégales.
        const tooth = Math.floor((p % TILE) / 3) + i * 6;
        if (r && py > 5 + ((tooth * 7) % 10)) img.data[p * 4 + 3] = 0;
      }
      g.putImageData(img, x * TILE, y * TILE);
    }),
  );
  CAVE.pebbles.forEach(({ rect }, k) => recolor(rect, [VALLEY_ART.pebbles[k].rect[0], VALLEY_ART.pebbles[k].rect[1]], ['#4e4038', '#75614f', '#9c856c', '#c4ad8e']));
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
  g.fillStyle = '#7cc0f0';
  g.fillRect(SKY.tile[0] * TILE, SKY.tile[1] * TILE, TILE, TILE);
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
