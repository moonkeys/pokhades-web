import { HUB } from './valley';
import type { WorldMap } from '../world/generate';

// Les circuits de la course de Libégon (22 décembre 2026, demande du joueur : « on va faire en sorte que le départ soit sur du
// désert et fasse le tour vraiment de tout le hub. Il y a plusieurs circuits […] soit que dans les purs habitats, soit dans
// tout le hub avec le nord et tout »). Un circuit n'est qu'une suite d'étapes ; le tracé se calcule sur la carte du moment
// (`trackOf`) : un arbre déplacé, un habitat pas encore bâti, et il passe à côté tout seul. S'il n'y a pas de passage, le
// circuit n'est pas proposé.

export interface Pt {
  x: number;
  y: number;
}
export interface Circuit {
  id: string;
  name: string;
  /** Ce qu'on y traverse, en une ligne. */
  via: string;
  laps: number;
  /** Au bout de ce temps (s), la course est finie. */
  time: number;
  /** Les étapes, en cases depuis le feu ; la première est la ligne, qu'on passe vers le nord. */
  stops: readonly (readonly [number, number])[];
}

/** La ligne : au milieu de l'axe nu, entre les marches et le chemin de glace. */
export const LINE = [4.5, 124] as const;
/** Son milieu, sur la carte : où se dressent le portique et le damier, course ou pas. */
export const START = { x: LINE[0] + HUB.x, y: LINE[1] + 0.75 + HUB.y } as const;
const HOME = [4.5, 130.5] as const;

export const CIRCUITS: readonly Circuit[] = [
  {
    id: 'ouest',
    name: 'La boucle de l’ouest',
    via: 'La forêt, le cimetière, le lagon',
    laps: 2,
    time: 150,
    stops: [LINE, [3, 100], [3, 62], [-11, 60], [-12, 76], [-24, 79], [-22, 94], [-38, 99], [-50, 104], [-50, 121], [-32, 126], [-14, 130], HOME],
  },
  {
    id: 'volcan',
    name: 'La boucle du volcan',
    via: 'La grande allée, les falaises, la plage, les dunes',
    laps: 2,
    time: 200,
    stops: [LINE, [3, 100], [3, 62], [30, 62], [50, 64], [68, 64], [78, 73], [72, 88], [75, 108], [64, 119], [44, 123], [20, 130], HOME],
  },
  {
    id: 'grand',
    name: 'Le grand tour du Repaire',
    via: 'La ferme, le lac, le camp, le Sanctuaire, le volcan',
    laps: 1,
    time: 200,
    stops: [
      LINE, [3, 100], [3, 80], [-12, 79], [-24, 79], [-26, 62], [-30, 47], [-38, 38], [-34, 24], [-14, 2], [-9, -4], [-2, -9], [8, -2], [24, 18], [34, 28], [37, 46], [38, 60],
      [50, 64], [68, 64], [78, 73], [72, 88], [75, 108], [64, 119], [44, 123], [20, 130], HOME,
    ],
  },
];

/** Un tracé : ses points, à une case d'écart à peu près, en cases de la carte ; la place libre autour de chacun (0 à 3 cases). */
export interface Track {
  pts: Pt[];
  room: number[];
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Ce que coûte une case, selon la place autour : on préfère le milieu des chemins au ras des arbres. */
const COST = [2.6, 1.5, 1.1, 1] as const;

class Ground {
  readonly room: Uint8Array;
  constructor(readonly w: WorldMap) {
    this.room = new Uint8Array(w.w * w.h);
    const free = (x: number, y: number) => x >= 0 && y >= 0 && x < w.w && y < w.h && this.free(y * w.w + x);
    for (let y = 0; y < w.h; y++)
      for (let x = 0; x < w.w; x++) {
        if (!free(x, y)) continue;
        let r = 0;
        for (let d = 1; d <= 3 && r === d - 1; d++) {
          let ok = true;
          for (let k = -d; k <= d && ok; k++) ok = free(x + k, y - d) && free(x + k, y + d) && free(x - d, y + k) && free(x + d, y + k);
          if (ok) r = d;
        }
        this.room[y * w.w + x] = r;
      }
  }
  /** On n'y court qu'à pied : ni l'eau, ni la glace qui fait glisser. */
  free(i: number): boolean {
    const { w } = this;
    return w.inside[i] === 1 && !w.blocked[i] && !w.water[i] && !w.ice?.[i];
  }
  /** Un Pokémon y tient de tout son corps (Actor : 0,8 case de large, une demi-case de haut) : au ras d'un escalier, on butait. */
  fits(x: number, y: number): boolean {
    const W = this.w.w;
    for (const cx of [x - 0.45, x + 0.45]) for (const cy of [y - 0.55, y - 0.02]) if (!this.free(Math.floor(cy) * W + Math.floor(cx))) return false;
    return true;
  }
  /** La case libre la plus dégagée près d'une étape ; -1 : rien (un habitat pas bâti). */
  near(x: number, y: number): number {
    const { w } = this;
    let best = -1;
    let score = Infinity;
    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) {
        const [cx, cy] = [Math.floor(x) + dx, Math.floor(y) + dy];
        if (cx < 0 || cy < 0 || cx >= w.w || cy >= w.h || !this.free(cy * w.w + cx)) continue;
        const s = Math.hypot(dx, dy) - this.room[cy * w.w + cx] * 0.8;
        if (s < score) [score, best] = [s, cy * w.w + cx];
      }
    return best;
  }
  /** Le chemin le moins cher (Dijkstra, par seaux d'un demi-pas). */
  leg(a: number, b: number): number[] | null {
    const W = this.w.w;
    const N = W * this.w.h;
    const cost = new Float32Array(N).fill(Infinity);
    const from = new Int32Array(N).fill(-1);
    const buckets: number[][] = [[a]];
    cost[a] = 0;
    for (let k = 0; k < buckets.length; k++)
      for (const c of buckets[k] ?? []) {
        if (Math.floor(cost[c] * 2) < k) continue;
        if (c === b) {
          const out: number[] = [];
          for (let q = b; q >= 0; q = from[q]) out.unshift(q);
          return out;
        }
        for (const [dx, dy] of DIRS) {
          const n = c + dy * W + dx;
          if (n < 0 || n >= N || !this.free(n) || (dx && dy && (!this.free(c + dx) || !this.free(c + dy * W)))) continue;
          const d = cost[c] + Math.hypot(dx, dy) * COST[this.room[n]];
          if (d >= cost[n] - 1e-4) continue;
          cost[n] = d;
          from[n] = c;
          (buckets[Math.floor(d * 2)] ??= []).push(n);
        }
      }
    return null;
  }
}

const grounds = new WeakMap<WorldMap, { ground: Ground; tracks: Map<string, Track | null> }>();

/** Le tracé d'un circuit sur cette carte, une fois pour toutes ; null : on ne peut pas en faire le tour. */
export function trackOf(world: WorldMap, c: Circuit): Track | null {
  let g = grounds.get(world);
  if (!g) grounds.set(world, (g = { ground: new Ground(world), tracks: new Map() }));
  if (!g.tracks.has(c.id)) g.tracks.set(c.id, lay(g.ground, c));
  return g.tracks.get(c.id)!;
}

function lay(ground: Ground, c: Circuit): Track | null {
  const W = ground.w.w;
  // (Une étape dans un habitat pas bâti : on la saute, le tracé prend au plus court.)
  const cells = c.stops.map(([x, y]) => ground.near(x + HUB.x, y + HUB.y)).filter((i) => i >= 0);
  if (cells.length < c.stops.length * 0.7) return null;
  const way: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    const leg = ground.leg(cells[i], cells[(i + 1) % cells.length]);
    if (!leg) {
      // Une étape qu'on n'atteint pas : on l'oublie, sauf la ligne.
      if (i + 1 >= cells.length) return null;
      cells.splice(i + 1, 1);
      if (cells.length < c.stops.length * 0.7) return null;
      i--;
      continue;
    }
    way.push(...leg.slice(0, -1));
  }
  const n = way.length;
  const raw = way.map((i) => ({ x: (i % W) + 0.5, y: Math.floor(i / W) + 0.75 }));
  // Adouci : la moyenne de ses voisins, tant qu'elle tombe sur du sol libre.
  const pts = raw.map((p, i) => {
    for (const r of [3, 1]) {
      let [x, y] = [0, 0];
      for (let k = -r; k <= r; k++) {
        const q = raw[(i + k + n) % n];
        x += q.x / (r * 2 + 1);
        y += q.y / (r * 2 + 1);
      }
      if (ground.fits(x, y)) return { x, y };
    }
    return p;
  });
  return { pts, room: way.map((i) => ground.room[i]) };
}

/** La longueur d'un tour, en cases. */
export const lapOf = (t: Track): number => t.pts.reduce((s, p, i) => s + Math.hypot(p.x - t.pts[(i + 1) % t.pts.length].x, p.y - t.pts[(i + 1) % t.pts.length].y), 0);

/** Le tracé sur un petit plan, une case par `s` px : sur la fiche, et dans le coin de l'écran pendant la course. */
export function drawTrack(g: CanvasRenderingContext2D, t: Track, s: number, color: string): void {
  g.lineJoin = g.lineCap = 'round';
  for (const [w, c] of [[4.5, '#17131f'], [2.4, color]] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    t.pts.forEach((p, i) => (i ? g.lineTo(p.x * s, p.y * s) : g.moveTo(p.x * s, p.y * s)));
    g.closePath();
    g.stroke();
  }
}
