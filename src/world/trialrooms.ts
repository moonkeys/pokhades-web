import type { BiomeId } from '../data/species';
import { BIOMES, GROTTE, type Ambiance } from './biomes';
import { blobTile, cleanThin, generate, useGrid, type WorldMap, type WorldObject } from './generate';
import { ALTAR_PROPS, BLOB, CAMP_PROPS, CAVE, DARK_ART, DRAGON_ART, GRAVES, GYM, HUT_ART, PLANT_ROOM, POWER_PLANT, PROPS, PSYCHIC_ART, SKY, TILE, TOWN_DECOR, VALLEY_ART, type Blob, type SpriteDef, type Tile } from './tiles';
import { HUT_FLOOR, type Hut, type Tent } from './huts';

// Les deux salles des jeux d'habitat qui en ont une (18 décembre 2026, run/trials/minds.ts) : la tombe sous le Sanctuaire
// (« un trou qui descend, et tu tombes sur une tombe ») et la grotte aux rochers de l'Éboulis. Taillées dans la roche
// pleine comme les grottes des runs (world/cave.ts), dont elles prennent le biome : parois, ombres et nuit viennent avec.

/** Les six dalles de la tombe, depuis le référent (world.hub), en cases : une ronde devant le gisant. */
export const SLABS: readonly { x: number; y: number }[] = [
  { x: -2.9, y: 2.6 },
  { x: 2.9, y: 2.6 },
  { x: 5.6, y: 5.8 },
  { x: 2.9, y: 9 },
  { x: -2.9, y: 9 },
  { x: -5.6, y: 5.8 },
];
/** Le damier des rochers : ses cases (deux de la carte chacune), et son coin depuis le référent. */
export const ROCK_ROOM = { cols: 9, rows: 6, x: -4.5, y: -13.6 } as const;

const TOMB_AMBIANCE: Ambiance = { tint: '#5a3a9a', tintAlpha: 0.42, light: '#c8a0ff', lightAlpha: 0.05, desat: 0.1, vignette: 0.5, particles: 'motes', night: 0.72 };
const ROCK_AMBIANCE: Ambiance = { tint: '#6a5038', tintAlpha: 0.3, light: '#ffd8a0', lightAlpha: 0.05, desat: 0.05, vignette: 0.45, particles: 'motes', night: 0.5 };

/** Le jour au bout d'un couloir : rien que sa lueur ; la nappe de lumière est peinte par le jeu (render/marker.ts, drawDaylight). */
const DAY: SpriteDef = { rect: [0, 0, 1, 1], foot: 1, trunk: 0, glow: '255,240,200', glowAt: [0, -10, 74] };

/** Une salle creusée : `open` dit où est le sol ; `put` y pose un objet (pied en cases). */
function carve(W: number, H: number, open: (x: number, y: number) => boolean) {
  const N = W * H;
  const idx = (x: number, y: number) => y * W + x;
  useGrid(W, H);
  const floor = new Uint8Array(N);
  const inner = (x: number, y: number) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inner(x, y) && open(x, y)) floor[idx(x, y)] = 1;
  cleanThin(floor, inner, 'grow');
  const rock = floor.map((v) => (v ? 0 : 1));
  const blocked = rock.slice();
  const objects: WorldObject[] = [];
  const put = (sprite: SpriteDef, x: number, y: number, block = sprite.trunk > 0) => {
    objects.push({ sprite, x: Math.round(x * TILE), y: Math.round(y * TILE), fades: sprite.rect[3] > 40 });
    if (!block) return;
    const half = Math.max(1, sprite.trunk) / 2;
    for (let cx = Math.floor(x - half + 0.25); cx <= Math.floor(x + half - 0.25); cx++) blocked[idx(cx, Math.floor(y - 0.1))] = 1;
  };
  return { floor, rock, blocked, objects, put, idx };
}

function finish(W: number, H: number, r: ReturnType<typeof carve>, o: { hub: { x: number; y: number }; spawn: { x: number; y: number }; ambiance: Ambiance; name: string; paving: WorldMap['paving']; seed: number; /** Pas de parois de roche : la salle peint ses murs elle-même (la Centrale). */ bare?: boolean }): WorldMap {
  const N = W * H;
  const zero = () => new Uint8Array(N);
  const reachable = zero();
  const todo = [r.idx(Math.floor(o.spawn.x), Math.floor(o.spawn.y))];
  reachable[todo[0]] = 1;
  while (todo.length) {
    const i = todo.pop()!;
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      if (reachable[j] || r.blocked[j]) continue;
      reachable[j] = 1;
      todo.push(j);
    }
  }
  r.objects.sort((a, b) => a.y - b.y);
  return {
    w: W, h: H, biome: GROTTE, seed: o.seed,
    inside: zero().fill(1),
    path: zero(), patch: zero(), water: zero(), tall: zero(), hide: zero(),
    cliff: o.bare ? zero() : r.rock, cliff2: null, stairs: [], face: zero(),
    blocked: r.blocked, solid: r.rock.slice(), reachable, objects: r.objects, flat: [], decals: [], lilies: [],
    spawn: o.spawn, entrySide: 'S', exits: [], hub: o.hub, ambiance: o.ambiance,
    paving: o.paving, townStyle: null, townLayout: null, fountains: [], cave: null, front: null, layout: null, layoutName: o.name,
  };
}

/** La tombe : une chambre ronde de dalles violettes, le gisant au fond entre ses cristaux, des stèles le long des murs. */
export function tombRoom(): WorldMap {
  const [W, H] = [46, 36];
  const hub = { x: 23, y: 12 };
  const mid = { x: hub.x, y: hub.y + 5.4 };
  const r = carve(W, H, (x, y) => Math.abs((x + 0.5 - mid.x) / 10.5) ** 2.6 + Math.abs((y + 0.5 - mid.y) / 8.6) ** 2.6 < 1 || (Math.abs(x + 0.5 - hub.x) < 2 && y > mid.y && y < mid.y + 11));
  // Le gisant, sous son cristal.
  r.put(DARK_ART.altar, hub.x, hub.y - 1.2);
  r.put(PSYCHIC_ART.crystal, hub.x, hub.y - 1.4, false);
  for (const s of [-1, 1]) {
    r.put(GRAVES[0], hub.x + s * 4.5, hub.y - 0.6);
    r.put(GRAVES[1], hub.x + s * 6.5, hub.y + 0.4);
    r.put(PSYCHIC_ART.column, hub.x + s * 8, hub.y + 3);
    r.put(PSYCHIC_ART.broken, hub.x + s * 8.5, hub.y + 8.9);
    r.put(PSYCHIC_ART.bits, hub.x + s * 8.5, hub.y + 8.95, false);
    r.put(VALLEY_ART.crystals[1], hub.x + s * 9.5, hub.y + 5.9);
    r.put(ALTAR_PROPS.statues[s < 0 ? 0 : 1], hub.x + s * 5.5, hub.y + 12.6);
  }
  // Le jour qui tombe du trou, là où l'on atterrit.
  const spawn = { x: hub.x, y: mid.y + 8.4 };
  r.put(DAY, hub.x, mid.y + 11, false);
  const paved = r.floor.map((v, i) => (v && Math.hypot(((i % W) + 0.5 - mid.x) / 9, (Math.floor(i / W) + 0.5 - mid.y) / 7) < 1 ? 1 : 0));
  return finish(W, H, r, {
    hub, spawn, ambiance: TOMB_AMBIANCE, name: 'La tombe du Sanctuaire', seed: 4204,
    paving: VALLEY_ART.paving.dark.map((tile, k) => ({ mask: paved.map((v, i) => (v && (Math.floor(i / W) % 2) * 2 + ((i % W) % 2) === k ? 1 : 0)), tile })),
  });
}

/** La grotte aux rochers : une salle droite, vide en son milieu (le jeu y pose ses rochers), l'entrée et Grolem en bas. */
export function rockRoom(): WorldMap {
  const [W, H] = [44, 34];
  const gx = 13;
  const gy = 8;
  const [w, h] = [ROCK_ROOM.cols * 2, ROCK_ROOM.rows * 2];
  const hub = { x: gx - ROCK_ROOM.x, y: gy - ROCK_ROOM.y };
  const r = carve(W, H, (x, y) => (x >= gx && x < gx + w && y >= gy && y < gy + h + 4) || (x >= gx + 7 && x < gx + 12 && y < gy + h + 9 && y >= gy + h));
  for (const x of [gx + 0.5, gx + w - 0.5]) r.put(CAMP_PROPS.torch, x, gy + h + 1.9);
  for (const x of [gx + 6.5, gx + 12.5]) r.put(CAMP_PROPS.torch, x, gy + h + 3.9);
  r.put(CAVE.shards[1], gx + 1.5, gy + h + 3.9);
  r.put(CAVE.shards[2], gx + w - 1.5, gy + h + 3.9);
  r.put(PROPS.mushrooms[0], gx + w - 3.5, gy + h + 3.9);
  r.put(DAY, gx + 9.5, gy + h + 8.9, false);
  // (On arrive en haut du couloir ; la sortie est à son bout, deux pas et demi plus bas : HabitatTrial, EXIT_DROP.)
  return finish(W, H, r, { hub, spawn: { x: gx + 9.5, y: gy + h + 5.6 }, ambiance: ROCK_AMBIANCE, name: 'La grotte aux rochers', seed: 4205, paving: [] });
}

/**
 * La Centrale, dedans : six passerelles de tôle dans le noir, trois par trois, que rien ne relie que les téléporteurs
 * (run/trials/plant.ts). Leur place, en cases ; `start` : celle d'Élekable, où débouche le couloir de l'entrée.
 */
export const PLANT = { x: 5, y: 7, w: 12, h: 9, gap: 4, cols: 3, rows: 2, start: 4 } as const;
/** Le coin d'une passerelle. */
export const plantDeck = (i: number) => ({ x: PLANT.x + (i % PLANT.cols) * (PLANT.w + PLANT.gap), y: PLANT.y + Math.floor(i / PLANT.cols) * (PLANT.h + PLANT.gap) });

/** Le paillasson des salles d'intérieur, au bout du couloir (GYM.mat) ; à plat : on marche dessus. */
const DOORMAT: SpriteDef = { rect: [GYM.mat[0][0][0] * TILE, GYM.mat[0][0][1] * TILE, 3 * TILE, 2 * TILE], foot: 0, trunk: 0 };
/**
 * Une salle d'intérieur : son plancher se dessine case par case (`lay`), dans l'ordre où on le pose, et le noir l'entoure.
 * (Sans `carve` : son nettoyage arrondirait les coins.) Sous les tuiles posées, le plancher et le noir : c'est entre eux deux
 * que le dallage trace son joint (Renderer.drawPaving), qui borde la salle.
 */
function indoor(W: number, H: number, open: (x: number, y: number) => boolean) {
  const N = W * H;
  const idx = (x: number, y: number) => y * W + x;
  const floor = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) floor[idx(x, y)] = 1;
  const rock = floor.map((v) => (v ? 0 : 1));
  const blocked = rock.slice();
  const objects: WorldObject[] = [];
  const put = (sprite: SpriteDef, x: number, y: number, block = sprite.trunk > 0) => {
    objects.push({ sprite, x: Math.round(x * TILE), y: Math.round(y * TILE), fades: false });
    if (!block) return;
    const half = Math.max(1, sprite.trunk) / 2;
    const deep = Math.max(1, Math.round((sprite.depth ?? 0) / TILE));
    for (let cx = Math.floor(x - half + 0.25); cx <= Math.floor(x + half - 0.25); cx++) for (let r = 0; r < deep; r++) blocked[idx(cx, Math.floor(y - 0.1) - r)] = 1;
  };
  const layers = new Map<string, { mask: Uint8Array; tile: Tile }>();
  const lay = (x: number, y: number, tile: Tile) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const key = tile.join();
    let p = layers.get(key);
    if (!p) layers.set(key, (p = { mask: new Uint8Array(N), tile }));
    p.mask[idx(x, y)] = 1;
  };
  const paving = (base: Tile): WorldMap['paving'] => [{ mask: floor, tile: base }, { mask: rock, tile: GYM.void }, ...layers.values()];
  return { floor, rock, blocked, objects, put, idx, lay, paving };
}

const PLANT_AMBIANCE: Ambiance = { tint: '#3a5a8a', tintAlpha: 0.12, light: '#ffe89a', lightAlpha: 0.05, desat: 0.05, vignette: 0.4, particles: 'motes', night: 0.25 };

/**
 * On entre par le bas, comme par la porte de l'usine (21 décembre 2026, quatrième retour du joueur : « j'aimerais juste
 * qu'on rentre dans la centrale et qu'il y a un truc avec les téléporteurs »). Tout le sol se peint par `paving`, comme
 * l'arène d'intérieur (world/arena.ts) : les tôles et le mur de l'usine d'Essentials, le noir autour. Sous chaque passerelle,
 * sa façade : on voit qu'elle est en hauteur, donc qu'on n'en descend pas.
 */
export function plantRoom(): WorldMap {
  const { w: DW, h: DH, cols, rows } = PLANT;
  const decks = Array.from({ length: cols * rows }, (_, i) => plantDeck(i));
  const W = PLANT.x * 2 + cols * DW + (cols - 1) * PLANT.gap;
  const H = PLANT.y + rows * DH + (rows - 1) * PLANT.gap + 11;
  const home = decks[PLANT.start];
  /** Le couloir de l'entrée : quatre cases de large, sous la passerelle d'Élekable. */
  const hall = { x: home.x + DW / 2 - 2, y: home.y + DH, w: 4, h: 7 };
  const deckAt = (x: number, y: number) => decks.find((d) => x >= d.x && x < d.x + DW && y >= d.y && y < d.y + DH);
  const inHall = (x: number, y: number) => x >= hall.x && x < hall.x + hall.w && y >= hall.y && y < hall.y + hall.h;
  const r = indoor(W, H, (x, y) => Boolean(deckAt(x, y)) || inHall(x, y));
  const { lay, put } = r;
  for (const d of decks) {
    for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) lay(d.x + x, d.y + y, PLANT_ROOM.plate[y % 3][x % 3]);
    for (let x = 0; x < DW; x++) for (const r of [1, 2]) if (!inHall(d.x + x, d.y + DH + r - 1)) lay(d.x + x, d.y + DH + r - 1, PLANT_ROOM.wall[r][x % 3]);
  }
  for (let y = 0; y < hall.h; y++) for (let x = 0; x < hall.w; x++) lay(hall.x + x, hall.y + y, PLANT_ROOM.plate[1][1]);
  // Le mur du fond, derrière les trois passerelles du haut.
  for (const d of decks.slice(0, cols)) for (let x = 0; x < DW; x++) for (const r of [0, 1, 2]) lay(d.x + x, d.y - 3 + r, PLANT_ROOM.wall[r][x % 3]);
  // Les machines, contre les bords : jamais au milieu (les générateurs) ni aux coins (les téléporteurs).
  for (const i of [0, 2]) put(POWER_PLANT.turbine, decks[i].x + DW / 2, decks[i].y + 1);
  put(POWER_PLANT.reactor, decks[1].x + DW / 2, decks[1].y + 1);
  for (const i of [3, 5]) put(POWER_PLANT.tanks, decks[i].x + DW / 2 + 0.5, decks[i].y + 1);
  const hub = { x: home.x + DW / 2, y: home.y + 3.4 };
  const spawn = { x: home.x + DW / 2, y: hall.y + 2.6 };
  put(DOORMAT, spawn.x, hall.y + hall.h - 2, false);
  return finish(W, H, r, { hub, spawn, ambiance: PLANT_AMBIANCE, name: 'La Centrale', seed: 4206, bare: true, paving: r.paving(PLANT_ROOM.plate[1][1]) });
}

/** La plateforme du ciel : son milieu depuis le coin de la carte, ses demi-axes, et ses six colonnes (cases, depuis le milieu). */
export const SKY_DECK = {
  mid: { x: 24, y: 17 },
  rx: 12,
  ry: 8,
  /** Le bout de la jetée : on y saute pour rentrer. */
  jetty: { x: 24, y: 29.2 },
  columns: [{ x: -7, y: -2.6 }, { x: 0, y: -4.4 }, { x: 7, y: -2.6 }, { x: -7, y: 3.6 }, { x: 0, y: 1.4 }, { x: 7, y: 3.6 }],
} as const;
/**
 * Les îlots de ruine qui flottent autour de la plateforme (22 décembre 2026, retour du joueur : « les colonnes qui flottent, on
 * va rendre ça encore plus intéressant, avec encore d'autres décors qui flottent ») : leur milieu depuis celui de la dalle, leurs
 * demi-axes, et ce qu'ils portent. On ne va pas dessus.
 */
const SKY_ISLES: readonly { x: number; y: number; rx: number; ry: number; has: 'skull' | 'hoard' | 'fangs' | 'statue' | 'eggs' | 'column' }[] = [
  { x: -18, y: -5.5, rx: 3.6, ry: 2.2, has: 'skull' },
  { x: 18, y: -6, rx: 3.4, ry: 2, has: 'hoard' },
  { x: -17.6, y: 6.6, rx: 3, ry: 1.8, has: 'fangs' },
  { x: 17.8, y: 6, rx: 3.6, ry: 2, has: 'statue' },
  { x: -8.6, y: 14.8, rx: 2.8, ry: 1.6, has: 'eggs' },
  { x: 9.4, y: 15.4, rx: 2.6, ry: 1.6, has: 'column' },
];
/** Une case d'îlot (les nuages passent dessous : run/trials/sky.ts). */
export const onIsle = (x: number, y: number): boolean => SKY_ISLES.some((i) => ((x + 0.5 - SKY_DECK.mid.x - i.x) / i.rx) ** 2 + ((y + 0.5 - SKY_DECK.mid.y - i.y) / i.ry) ** 2 < 1);
const SKY_AMBIANCE: Ambiance = { tint: '#ffffff', tintAlpha: 0, light: '#fff6d8', lightAlpha: 0.08, desat: 0, vignette: 0.15, particles: 'motes', night: 0 };
/**
 * Là où Drattak emporte (22 décembre 2026, quatrième retour du joueur : « il t'emporte dans le ciel et t'as un truc genre en
 * hauteur, plein de colonnes qui volent, sur une plateforme avec un peu ruine ») : un parvis de dalles de dragon rongé sur ses
 * bords, dans le ciel, des colonnes brisées qui flottent tout autour. Rien que ses décors à lui (DRAGON_ART).
 */
export function skyRoom(): WorldMap {
  const [W, H] = [48, 40];
  const { mid, rx, ry } = SKY_DECK;
  // (Le bord mord d'une case ici ou là : une ruine, pas une assiette.)
  const bite = (x: number, y: number) => ((x * 7 + y * 13) % 5 === 0 ? 0.13 : 0);
  const pier = (x: number, y: number) => Math.abs(x + 0.5 - mid.x) < 2 && y > mid.y && y < mid.y + ry + 5;
  const r = indoor(W, H, (x, y) => Math.abs((x + 0.5 - mid.x) / rx) ** 3 + Math.abs((y + 0.5 - mid.y) / ry) ** 3 < 1 - bite(x, y) || pier(x, y));
  const slab = (x: number, y: number) => y >= 0 && (r.floor[r.idx(x, y)] === 1 || onIsle(x, y));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (slab(x, y)) r.lay(x, y, VALLEY_ART.paving.dragon[(y % 2) * 2 + (x % 2)]);
      else for (const d of [0, 1]) if (slab(x, y - 1 - d) && (!d || !slab(x, y - 1))) r.lay(x, y, SKY.rim[d][x % 2]);
    }
  // Ce qui flotte alentour, hors d'atteinte.
  const { column, broken, statues, eggs, skull, hoard, fangs } = DRAGON_ART;
  const adrift = [[-14.4, -9.4, 1], [-15.6, 1.4, 0], [-20.6, 1, 1], [-14, 10.6, 1], [14.6, -10, 0], [15.8, 1, 1], [20.4, 0.6, 0], [13.8, 11, 0], [-6, -12, 1], [6.6, -11.6, 0], [-14.6, 19, 0], [15, 19.4, 1]] as const;
  for (const [x, y, kind] of adrift) r.put({ ...(kind ? broken : column), float: 2.4 + ((x + 20) % 3) }, mid.x + x, mid.y + y, false);
  for (const i of SKY_ISLES) {
    const [x, y] = [mid.x + i.x, mid.y + i.y + 0.8];
    if (i.has === 'fangs') for (const s of [0, 1]) r.put(fangs[s], x + (s ? 1.4 : -1.4), y, false);
    else r.put({ skull, hoard, eggs, column, statue: statues[i.x < 0 ? 1 : 0] }[i.has], x, y, false);
  }
  for (const s of [-1, 1]) r.put(statues[s < 0 ? 1 : 0], mid.x + s * 3.5, mid.y + ry + 0.4, false);
  // (Plus d'œufs ni de gemmes sur la dalle : on les prenait pour des bonus, « on sait pas ce qu'elles font ».)
  const world = finish(W, H, r, { hub: { x: mid.x, y: mid.y - 1.4 }, spawn: { x: mid.x, y: mid.y + 4 }, ambiance: SKY_AMBIANCE, name: 'La plateforme du ciel', seed: 4209, bare: true, paving: [{ mask: r.floor, tile: VALLEY_ART.paving.dragon[0] }, { mask: r.rock, tile: SKY.tile }, ...r.paving(SKY.tile).slice(2)] });
  return world;
}

const HUT_AMBIANCE: Ambiance = { tint: '#ffdca0', tintAlpha: 0.1, light: '#fff0c8', lightAlpha: 0.06, desat: 0, vignette: 0.35, particles: 'motes', night: 0 };
/** Une hutte de la forêt, dedans (world/huts.ts) : un plancher, le mur du fond, ses meubles, et le paillasson d'où l'on ressort. */
export function hutRoom(hut: Hut): WorldMap {
  if (hut.round) return roundRoom(hut, hut.round);
  const { w, h } = HUT_FLOOR;
  const [W, H, x0, y0] = [w + 18, h + 16, 9, 8];
  const mid = x0 + w / 2;
  const mat = (x: number, y: number) => y === y0 + h && Math.abs(x + 0.5 - mid) < 1.5;
  const r = indoor(W, H, (x, y) => (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) || mat(x, y));
  for (let x = x0; x < x0 + w; x++) for (const k of [0, 1]) r.lay(x, y0 - 2 + k, HUT_ART.wall[k]);
  for (const [sprite, x, y, flat] of hut.things) r.put(sprite, x0 + x, y0 + y, !flat);
  r.put(DOORMAT, mid, y0 + h - 1, false);
  return finish(W, H, r, { hub: { x: mid, y: y0 + h / 2 }, spawn: { x: mid, y: y0 + h - 1.6 }, ambiance: HUT_AMBIANCE, name: hut.title, seed: 4207, bare: true, paving: r.paving(HUT_ART.floor) });
}

/**
 * Une salle ronde peinte d'un bloc (world/houses.ts) : l'image posée à plat (son coin haut en son y, tout passe devant),
 * un sol ovale de huit cases sur quatre de demi-axes, et la porte au sud. Le milieu du sol est à 121 px sous son haut.
 */
function roundRoom(hut: Hut, art: SpriteDef): WorldMap {
  const [W, H] = [34, 28];
  const mid = { x: 17, y: 13 };
  const oval = (x: number, y: number) => ((x + 0.5 - mid.x) / 8) ** 2 + ((y + 0.5 - mid.y) / 4.1) ** 2 < 1;
  const door = (x: number, y: number) => y >= mid.y + 3 && y <= mid.y + 5 && Math.abs(x + 0.5 - mid.x) < 1;
  const r = indoor(W, H, (x, y) => oval(x, y) || door(x, y));
  r.put(art, mid.x, mid.y - 121 / TILE, false);
  for (const [sprite, x, y, flat] of hut.things) r.put(sprite, mid.x + x, mid.y + y, !flat);
  return finish(W, H, r, { hub: mid, spawn: { x: mid.x, y: mid.y + 3 }, ambiance: HUT_AMBIANCE, name: hut.title, seed: 4207, bare: true, paving: r.paving(GYM.void) });
}

/** Un tipi, dedans (world/huts.ts, TENTS) : un rond de plancher sous la toile, son foyer au milieu, l'entrée au sud. */
export function tentRoom(tent: Tent): WorldMap {
  const [W, H] = [34, 28];
  const mid = { x: 17, y: 13 };
  const round = (x: number, y: number) => Math.abs((x + 0.5 - mid.x) / 6.2) ** 2.3 + Math.abs((y + 0.5 - mid.y) / 4.8) ** 2.3 < 1;
  const foot = mid.y + 5;
  const mat = (x: number, y: number) => y >= mid.y + 3 && y <= foot && Math.abs(x + 0.5 - mid.x) < 1.5;
  const open = (x: number, y: number) => round(x, y) || mat(x, y);
  const r = indoor(W, H, open);
  // La toile monte derrière chaque colonne du rond.
  for (let x = 0; x < W; x++) for (let y = 0; y < mid.y; y++) if (round(x, y) && !round(x, y - 1)) for (const k of [0, 1]) r.lay(x, y - 2 + k, HUT_ART.wall[k]);
  for (const [sprite, x, y, flat] of tent.things) r.put(sprite, mid.x + x, mid.y + y, !flat);
  // Le foyer : un cercle de pierres, et sa flamme.
  for (let a = 0; a < 8; a++) r.put(CAMP_PROPS.hearth[a % 3], mid.x + Math.cos((a / 4) * Math.PI) * 1.05, mid.y + 0.5 + Math.sin((a / 4) * Math.PI) * 0.7, false);
  r.put(CAMP_PROPS.torch, mid.x, mid.y + 0.6);
  r.put(DOORMAT, mid.x, foot - 1, false);
  const world = finish(W, H, r, { hub: mid, spawn: { x: mid.x, y: foot - 1.4 }, ambiance: HUT_AMBIANCE, name: tent.title, seed: 4210, bare: true, paving: r.paving(HUT_ART.floor) });
  const { col, row, size } = CAMP_PROPS.hay;
  for (const [x, y] of tent.mats) for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) world.flat.push({ tile: [col + dx, row + dy], x: mid.x + x + dx, y: mid.y + y + dy });
  return world;
}

/** Un filon de la mine : son mur, et ce qu'on y trouve le plus (ui/mining.ts, `kind`). */
export interface Seam {
  x: number;
  y: number;
  kind: 'fossil' | 'shard' | 'star';
}
const MINE_AMBIANCE: Ambiance = { tint: '#4a5468', tintAlpha: 0.3, light: '#ffd8a0', lightAlpha: 0.06, desat: 0.1, vignette: 0.45, particles: 'motes', night: 0.55 };
/**
 * La Mine de fer, dedans (22 décembre 2026, quatrième retour du joueur : « tu rentres dans la grotte et après t'as plein
 * d'endroits où tu choisis un peu où tu peux du coup faire la fouille ») : une grande salle, cinq galeries autour, un filon au
 * fond de chacune ; les rails partent de l'entrée et y mènent.
 */
export function mineRoom(): { world: WorldMap; seams: Seam[]; exit: { x: number; y: number } } {
  const [W, H] = [58, 44];
  const hub = { x: 29, y: 22 };
  const halls: readonly (readonly [x: number, y: number, rx: number, ry: number, kind: Seam['kind']])[] = [
    [29, 21, 8, 5.5, 'star'], [29, 9, 6, 3.6, 'fossil'], [12.5, 13, 6.4, 4.2, 'shard'], [45.5, 13, 6.4, 4.2, 'shard'], [11.5, 29, 6.4, 4.2, 'fossil'], [46.5, 29, 6.4, 4.2, 'star'],
  ];
  const near = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay));
  };
  const tunnels = halls.slice(1);
  const r = carve(W, H, (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    return halls.some(([cx, cy, rx, ry]) => Math.abs((px - cx) / rx) ** 2.4 + Math.abs((py - cy) / ry) ** 2.4 < 1) || tunnels.some(([cx, cy]) => near(px, py, hub.x, hub.y, cx, cy) < 1.9) || (Math.abs(px - hub.x) < 2 && py > hub.y && py < 38);
  });
  // Chaque filon : au fond de sa salle, contre le mur du nord. Celui de la grande salle, à côté de la galerie qui en part.
  const seams = halls.map(([cx, cy, , , kind], n): Seam => {
    const x = Math.floor(cx) + (n === 0 ? -5 : 0);
    let y = Math.floor(cy);
    while (r.floor[r.idx(x, y - 1)]) y--;
    return { x: x + 0.5, y: y + 0.95, kind };
  });
  for (const s of seams) for (const dx of [-0.5, 0.5]) r.blocked[r.idx(Math.floor(s.x + dx), Math.floor(s.y - 0.1))] = 1;
  for (const [cx, cy, rx] of tunnels) for (const s of [-1, 1]) r.put(CAMP_PROPS.torch, Math.floor(cx + s * (rx - 2.2)) + 0.5, cy - 0.6);
  for (const s of [-1, 1]) r.put(CAMP_PROPS.torch, hub.x + s * 3.5, hub.y + 4.4);
  r.put(TOWN_DECOR.crates, 34.5, 20.6);
  r.put(CAMP_PROPS.barrels[0], 35.7, 21.4);
  r.put(CAMP_PROPS.barrels[1], 22.6, 24);
  r.put(TOWN_DECOR.crates, 8.5, 31.4);
  r.put(CAVE.rocks[1], 50.5, 31.4);
  r.put(CAVE.rocks[1], 7.6, 14.8);
  r.put(CAVE.shards[1], 16.6, 15.2);
  r.put(CAVE.shards[2], 41.6, 15.4);
  r.put(PROPS.mushrooms[0], 49.4, 15);
  const spawn = { x: hub.x, y: 33.6 };
  r.put(DAY, hub.x, 37.9, false);
  const world = finish(W, H, r, { hub, spawn, ambiance: MINE_AMBIANCE, name: 'La Mine de fer', seed: 4208, paving: [] });
  // Les rails, de l'entrée au milieu de la grande salle.
  for (let y = 21; y < 36; y++) for (const dx of [0, 1]) world.decals.push({ tile: VALLEY_ART.rails.v[dx], x: hub.x - 1 + dx, y });
  return { world, seams, exit: { x: hub.x, y: spawn.y + 2.8 } };
}

/**
 * Le terrain d'un jeu d'habitat (21 décembre 2026, retour du joueur : « faudrait que tous les espaces soient plus grands pour
 * jouer », « n'hésite pas à faire des trucs qu'on doit rentrer dans », « passer de l'autre côté ») : on n'y joue plus serré
 * dans son habitat du vallon, on passe chez lui, dans une grande clairière de son biome, la même que les arènes des
 * champions (generate, `arena`), sans ses sorties : on en repart par le référent. `hub` : son milieu, où il se tient.
 */
export const FIELD_BIOME = {
  normal: 'prairie',
  grass: 'prairie',
  water: 'lac',
  bug: 'foret',
  flying: 'rocailleux',
  steel: 'rocailleux',
  electric: 'village',
  poison: 'marais',
  ground: 'plage',
  ice: 'glace',
  dark: 'foret',
  fairy: 'automne',
  dragon: 'volcan',
} as const satisfies Record<string, BiomeId>;
export type FieldGame = keyof typeof FIELD_BIOME;
/** L'autre côté de l'arche de Noctali : la forêt, de nuit (le jeu pose le noir par-dessus, sauf autour de soi). */
// (Pas de nuit du moteur : le noir, c'est le jeu qui le pose autour de la lueur ; dedans, on doit voir la forêt.)
export const DARK_SIDE: Ambiance = { tint: '#3a3070', tintAlpha: 0.3, light: '#9a8aff', lightAlpha: 0.06, desat: 0.2, vignette: 0.3, particles: 'fireflies', night: 0 };
/** Ses demi-axes : au-delà, ce n'est plus le jeu. */
export const FIELD = { rx: 15.2, ry: 11.6 } as const;

export function fieldRoom(type: FieldGame, seed: number, ambiance?: Ambiance): WorldMap {
  const world = generate(BIOMES[FIELD_BIOME[type]], seed, { arena: true });
  const { w: W, h: H, hub } = world;
  // Les trois sorties de l'arène se ferment : tout ce qui sort de l'ovale barre.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (Math.hypot((x + 0.5 - hub.x) / FIELD.rx, (y + 0.5 - hub.y) / FIELD.ry) < 1) continue;
      const i = y * W + x;
      world.blocked[i] = 1;
      world.reachable[i] = 0;
    }
  world.exits = [];
  world.spawn = { x: hub.x, y: hub.y + 5.5 };
  world.entrySide = 'S';
  world.layoutName = `Le jeu ${FIELD_BIOME[type]}`;
  // (Les biomes du jour gardent leur lumière ; on n'y voit ni nuit ni brouillard.)
  world.ambiance = ambiance ?? { ...world.biome.ambiance, night: 0 };
  // L'eau des ballons, la glace de Givrali : un grand bassin au nord, le référent sur la rive.
  if (type === 'water' || type === 'ice') {
    const [cx, cy, rx, ry] = [hub.x, hub.y - 4.2, 12, 5.6];
    const mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + Math.sin(x * 0.9 + y * 0.4) * 0.04 < 1) mask[y * W + x] = 1;
    paint(world, mask, type === 'water' ? BLOB.pond : BLOB.ice, type === 'water');
    world.hub = { x: hub.x, y: cy + ry + 2.2 };
    world.spawn = { x: hub.x, y: world.hub.y + 4 };
  }
  return world;
}

/** Une mare ou un lac gelé posé sur le terrain : ce qui y poussait s'en va. */
function paint(world: WorldMap, mask: Uint8Array, blob: Blob, swim: boolean): void {
  const { w: W, h: H } = world;
  useGrid(W, H);
  cleanThin(mask, () => false);
  world.objects = world.objects.filter((o) => !mask[Math.floor((o.y - 2) / TILE) * W + Math.floor(o.x / TILE)]);
  world.flat = world.flat.filter((f) => !mask[f.y * W + f.x]);
  if (!swim) world.ice ??= new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (!mask[i]) continue;
    const [x, y] = [i % W, Math.floor(i / W)];
    if (blob.fill) world.decals.push({ tile: blob.fill, x, y });
    world.decals.push({ tile: blobTile(mask, x, y, blob), x, y });
    world.tall[i] = world.hide[i] = 0;
    world.blocked[i] = world.solid[i] = 0;
    if (swim) {
      world.pools ??= new Uint8Array(W * H);
      world.water[i] = world.pools[i] = 1;
    } else world.ice![i] = 1;
  }
}
