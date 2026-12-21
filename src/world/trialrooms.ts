import { GROTTE, type Ambiance } from './biomes';
import { cleanThin, useGrid, type WorldMap, type WorldObject } from './generate';
import { ALTAR_PROPS, CAMP_PROPS, CAVE, DARK_ART, GRAVES, PROPS, PSYCHIC_ART, TILE, VALLEY_ART, type SpriteDef } from './tiles';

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
  return finish(W, H, r, { hub, spawn: { x: gx + 9, y: gy + h + 1.5 }, ambiance: ROCK_AMBIANCE, name: 'La grotte aux rochers', seed: 4205, paving: [] });
}
