import { Actor, dirFromVector } from '../entities/actor';
import type { PokeType } from '../meta/habitats';
import type { WorldMap } from '../world/generate';
import type { Spot } from './placement';

// Ce que font les habitants du vallon, chacun selon son type (14 décembre 2026, « des habitants actifs » : le
// joueur a dit « on peut faire les trois »). Avant, tous allaient et venaient au hasard dans le même petit
// ovale. Ici, les Feu vont se chauffer au bord de la lave, les Spectre se dissipent et reparaissent
// ailleurs (au Repaire il fait toujours nuit : « ils ne sortent que la nuit » n'aurait rien changé), les Insecte
// se cachent dans l'herbe haute et en jaillissent, les Vol voltigent, les Psy lévitent, les Glace filent sur leur
// lac, les Ténèbres vous suivent à distance. Les autres parcourent toute leur zone. Les chemins suivent
// la grille (gridPath) : plus personne ne pousse contre un arbre.

/** Un endroit où aller ; `look` : ce qu'on y regarde (la lave). */
export interface Haunt extends Spot {
  look?: Spot;
}

export interface Habit {
  type: PokeType;
  haunts: readonly Haunt[];
  state: 'stay' | 'go' | 'fade';
  /** Temps restant sur place (ou de disparition). */
  t: number;
  trip: Trip;
  at: Haunt | null;
}

/** Un trajet en cours : les cases à suivre, et depuis quand on n'avance plus. */
export interface Trip {
  path: Spot[];
  goal: Spot | null;
  stuck: number;
}
export const newTrip = (): Trip => ({ path: [], goal: null, stuck: 0 });

export const newHabit = (type: PokeType, haunts: readonly Haunt[], wait: number): Habit => ({ type, haunts, state: 'stay', t: wait, trip: newTrip(), at: null });

/** L'allure de chacun (la part de la course d'un Pokémon joué). */
const PACE: Partial<Record<PokeType, number>> = { ice: 0.5, flying: 0.36, electric: 0.34, fighting: 0.28, ghost: 0.12, rock: 0.12, steel: 0.14, poison: 0.14 };
/** Combien de temps il reste où il est arrivé (s) : au moins, et en plus au hasard. */
const STAY: Partial<Record<PokeType, readonly [number, number]>> = { fire: [7, 8], bug: [9, 10], psychic: [8, 8], grass: [7, 8], rock: [10, 12], dragon: [6, 8], ice: [3, 5], electric: [1, 2.5], flying: [2.5, 4], ghost: [6, 7] };
/** À cette distance (cases), un Insecte caché est découvert. */
const SPOTTED = 2.1;
const IDLE = { dash: false, move: -1, interact: false, ult: false, swap: false } as const;

/** Un pas vers `goal`, case par case. Rend vrai une fois arrivé, ou si l'on renonce. */
export function walkTo(a: Actor, trip: Trip, goal: Spot, pace: number, dt: number, world: WorldMap, path: (w: WorldMap, from: Spot, to: Spot) => Spot[]): boolean {
  if (trip.goal !== goal) {
    trip.goal = goal;
    trip.path = path(world, a, goal);
    trip.stuck = 0;
  }
  while (trip.path.length && Math.hypot(trip.path[0].x - a.x, trip.path[0].y - a.y) < 0.3) trip.path.shift();
  const next = trip.path[0];
  if (!next) {
    stand(a, dt, world);
    trip.goal = null;
    return true;
  }
  const len = Math.hypot(next.x - a.x, next.y - a.y);
  const [x, y] = [a.x, a.y];
  a.updatePlayer(dt, { mx: ((next.x - a.x) / len) * pace, my: ((next.y - a.y) / len) * pace, ...IDLE }, world);
  trip.stuck = Math.hypot(a.x - x, a.y - y) < 0.002 ? trip.stuck + dt : 0;
  if (trip.stuck < 0.8) return false;
  trip.goal = null;
  trip.path = [];
  return true;
}

/** Sur place. */
export function stand(a: Actor, dt: number, world: WorldMap): void {
  a.updatePlayer(dt, { mx: 0, my: 0, ...IDLE }, world);
}

/**
 * Un instant de la vie d'un habitant. `listener` : celui qu'il écoute (le joueur, ou un voisin avec qui il
 * discute) ; il s'arrête et se tourne vers lui. Rend vrai quand il vient d'être découvert dans l'herbe.
 */
export function live(a: Actor, h: Habit, dt: number, world: WorldMap, player: Actor, listener: Actor | null, path: (w: WorldMap, from: Spot, to: Spot) => Spot[]): boolean {
  const near = Math.hypot(player.x - a.x, player.y - a.y);
  let found = false;
  h.t -= dt;
  // En l'air : il monte quand il part, redescend quand il arrive ; un Psy médite au-dessus du sol.
  const high = h.type === 'flying' ? (h.state === 'go' && !listener ? 13 : 0) : h.type === 'psychic' ? (h.state === 'stay' ? 4 + Math.sin(a.animT * 2.2) * 1.6 : 2) : 0;
  if (h.type === 'flying' || h.type === 'psychic') {
    a.aloft = true;
    a.perch += (high - a.perch) * Math.min(1, dt * 4);
    if (a.perch < 0.3 && !high) a.perch = 0;
  }
  if (a.hidden && (near < SPOTTED || listener)) {
    // Découvert : il bondit hors de l'herbe, et file un peu plus tard se cacher ailleurs.
    a.hidden = false;
    a.dir = dirFromVector(player.x - a.x, player.y - a.y);
    a.playAction(['Hop'], 0);
    h.t = 2.6 + Math.random() * 2;
    found = !listener;
  }
  if (listener) {
    a.dir = dirFromVector(listener.x - a.x, listener.y - a.y);
    a.veil = Math.min(1, a.veil + dt * 2);
    if (h.state === 'fade') h.state = 'stay';
    stand(a, dt, world);
    return found;
  }
  if (h.state === 'fade') {
    // Dissipé : il reparaît ailleurs dans le cimetière.
    stand(a, dt, world);
    if (h.at) {
      a.veil = Math.max(0, a.veil - dt * 1.1);
      if (a.veil > 0 || h.t > 0) return found;
      a.x = a.prevX = h.at.x;
      a.y = a.prevY = h.at.y;
      a.dir = Math.floor(Math.random() * 8);
      h.at = null;
    }
    a.veil = Math.min(1, a.veil + dt * 0.8);
    if (a.veil >= 1) settle(h);
    return found;
  }
  if (h.state === 'go' && h.at) {
    if (!walkTo(a, h.trip, h.at, PACE[h.type] ?? 0.18, dt, world, path) && h.t > 0) return found;
    if (h.at.look) a.dir = dirFromVector(h.at.look.x - a.x, h.at.look.y - a.y);
    // (Caché seulement si l'herbe est bien haute là où il s'est arrêté.)
    if (h.type === 'bug' && near > SPOTTED + 1 && world.tall[Math.floor(a.y - 0.25) * world.w + Math.floor(a.x)]) a.hidden = true;
    settle(h);
    return found;
  }
  // Sur place : il regarde, parfois il sautille ; puis il repart.
  stand(a, dt, world);
  if (!a.hidden && !a.perch && Math.random() < dt * (h.type === 'fairy' || h.type === 'electric' ? 0.4 : 0.07)) a.playAction(['Hop'], 0);
  // Les Ténèbres : dès qu'on passe chez eux, ils se glissent dans notre dos, sans jamais trop approcher.
  const stalks = h.type === 'dark' && near < 9 && near > 3.6;
  if (h.t > 0 && !(stalks && h.t < 3)) return found;
  const to = stalks ? behind(h.haunts, player) : h.haunts[Math.floor(Math.random() * h.haunts.length)];
  if (!to || Math.hypot(to.x - a.x, to.y - a.y) < 0.6) {
    settle(h);
    return found;
  }
  h.at = to;
  a.hidden = false;
  if (h.type === 'ghost' && near > 2.5) {
    h.state = 'fade';
    h.t = 1.6 + Math.random() * 3;
  } else {
    h.state = 'go';
    // (Sur la glace on glisse jusqu'au bord, bien au-delà du but : on ne cherche pas à y revenir sans fin.)
    h.t = h.type === 'ice' ? 1 + Math.random() : 14;
  }
  return found;
}

function settle(h: Habit): void {
  const [least, more] = STAY[h.type] ?? [2, 4];
  h.state = 'stay';
  h.t = least + Math.random() * more;
}

/** Le coin de la zone le plus proche d'un point, trois cases dans le dos du joueur. */
function behind(haunts: readonly Haunt[], player: Actor): Haunt | null {
  const ang = (player.dir * Math.PI) / 4;
  const at = { x: player.x - Math.sin(ang) * 3.2, y: player.y - Math.cos(ang) * 3.2 };
  let best: Haunt | null = null;
  let d = 4;
  for (const s of haunts) {
    const n = Math.hypot(s.x - at.x, s.y - at.y);
    if (n < d && Math.hypot(s.x - player.x, s.y - player.y) > 2.2) [best, d] = [s, n];
  }
  return best;
}
