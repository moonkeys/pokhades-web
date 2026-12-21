import type { BiomeId } from '../data/species';
import { BIOMES, GROTTE, type Ambiance } from './biomes';
import { blobTile, cleanThin, generate, useGrid, type WorldMap, type WorldObject } from './generate';
import { ALTAR_PROPS, BLOB, GREAT_NESTS, CAMP_PROPS, CAVE, DARK_ART, GRAVES, PROPS, PSYCHIC_ART, TILE, VALLEY_ART, type Blob, type SpriteDef } from './tiles';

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

function finish(W: number, H: number, r: ReturnType<typeof carve>, o: { hub: { x: number; y: number }; spawn: { x: number; y: number }; ambiance: Ambiance; name: string; paving: WorldMap['paving']; seed: number }): WorldMap {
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
    cliff: r.rock, cliff2: null, stairs: [], face: zero(),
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
  r.put(CAVE.exit, hub.x, mid.y + 11, false);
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
  r.put(CAVE.exit, gx + 9.5, gy + h + 8.9, false);
  // (On arrive en haut du couloir ; la sortie est à son bout, deux pas et demi plus bas : HabitatTrial, EXIT_DROP.)
  return finish(W, H, r, { hub, spawn: { x: gx + 9.5, y: gy + h + 5.6 }, ambiance: ROCK_AMBIANCE, name: 'La grotte aux rochers', seed: 4205, paving: [] });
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
  // Le grand nid de Drattak, juste derrière lui (run/trials/eggs.ts y rapporte les œufs) : celui du vallon, dégagé autour.
  if (type === 'dragon') {
    const [nx, ny] = [hub.x - 0.5, hub.y - 2.2];
    const den = GREAT_NESTS.dragon;
    const top = ny * TILE - den.at[1];
    world.objects = world.objects.filter((o) => Math.hypot(o.x / TILE - nx, o.y / TILE - ny) > 5);
    world.flat = world.flat.filter((f) => Math.hypot(f.x + 0.5 - nx, f.y + 0.5 - ny) > 4);
    for (let y = Math.floor(ny - 4); y <= ny + 4; y++) for (let x = Math.floor(nx - 5); x <= nx + 5; x++) world.tall[y * W + x] = world.hide[y * W + x] = 0;
    const x = nx * TILE + den.base.rect[2] / 2 - den.at[0];
    world.objects.push({ sprite: den.base, x, y: top + den.base.foot, fades: false });
    if (den.rim) world.objects.push({ sprite: den.rim, x, y: top + den.rim.foot, fades: false });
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
