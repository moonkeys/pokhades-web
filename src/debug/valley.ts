import { HABITATS, type PokeType } from '../meta/habitats';
import type { Save } from '../meta/save';
import type { WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';

// Banc du vallon (13 décembre 2026) : depuis qu'il a des étages et des escaliers (run/valley.ts,
// Valley.relief), un décor mal placé peut barrer un passage sans que rien ne se voie (au Perchoir et au
// Nid du dragon, l'urne était hors d'atteinte). Ce banc parcourt le Repaire à pied depuis le feu et dit
// quelles urnes on n'atteint pas, pour le vallon entier ou à moitié bâti. Rien ne le charge dans le jeu :
// dans la console de `?debug`, sur le serveur de dev,
//   const v = await import('/src/debug/valley.ts');
//   v.unreached(pokhades)          // les urnes hors d'atteinte, ici et maintenant
//   v.map(pokhades, 4, 52)         // la carte des hauteurs, colonnes comptées depuis le feu
//   v.picture(pokhades)           // l'image du Repaire entier (un canvas), à comparer au plan du joueur
//   v.traps(pokhades)             // les cases d'où l'on ne revient pas (sautées d'un dash)
//   v.sweep(pokhades, 40)          // 40 vallons à moitié bâtis, au hasard (la sauvegarde revient après)

interface Host {
  readonly world: WorldMap;
  readonly camp: object;
  readonly renderer: object;
  readonly save: Save;
  enterCamp(): void;
}
type Urn = { x: number; y: number; type: PokeType };
const urnsOf = (P: Host) => (P.camp as unknown as { urns: readonly Urn[] }).urns;

/** Les cases qu'on atteint à pied depuis le feu de camp. */
export function reach(w: WorldMap): Uint8Array {
  const seen = new Uint8Array(w.w * w.h);
  const queue: number[] = [];
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) queue.push((Math.floor(w.hub.y) + dy) * w.w + Math.floor(w.hub.x) + dx);
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    if (k < w.w || k >= w.w * (w.h - 1) || seen[k] || !w.inside[k] || w.blocked[k] || w.water[k]) continue;
    seen[k] = 1;
    queue.push(k + 1, k - 1, k + w.w, k - w.w);
  }
  return seen;
}

/** Les types des habitats dont on n'atteint pas l'urne (aucune case voisine ne s'atteint). */
export function unreached(P: Host): PokeType[] {
  const w = P.world;
  const seen = reach(w);
  const near = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => dy * w.w + dx));
  return urnsOf(P)
    .filter((u) => !near.some((d) => seen[Math.floor(u.y) * w.w + Math.floor(u.x) + d]))
    .map((u) => u.type);
}

/**
 * Le vallon en caractères, de la colonne `x0` à `x1` (depuis le feu) : la hauteur du sol (`.` au sol,
 * 1 à 4), `?` où l'on ne va pas, `a b c d` un obstacle à l'étage 1 à 4 (`x` au sol), `=` une paroi,
 * `S` un escalier.
 */
export function map(P: Host, x0 = -50, x1 = 64, y0 = 4, y1 = 138): string {
  const w = P.world;
  const [hx, hy] = [Math.floor(w.hub.x), Math.floor(w.hub.y)];
  const seen = reach(w);
  const stair = new Set(w.stairs.flatMap((s) => [0, 1].flatMap((a) => Array.from({ length: s.rows }, (_, b) => (s.y + b) * w.w + s.x + a))));
  const face = new Set((w.faces ?? []).map((f) => f.y * w.w + f.x));
  const out: string[] = [];
  for (let y = hy + y0; y < Math.min(w.h, hy + y1); y++) {
    let line = `${y - hy} `;
    for (let x = Math.max(0, hx + x0); x < Math.min(w.w, hx + x1); x++) {
      const i = y * w.w + x;
      const h = (w.cliff?.[i] ?? 0) + (w.cliff2?.[i] ?? 0);
      line += stair.has(i) ? 'S' : !w.inside[i] ? ' ' : face.has(i) ? '=' : w.water[i] ? '~' : w.blocked[i] ? (h ? 'abcd'[h - 1] : 'x') : !seen[i] ? '?' : h || '.';
    }
    out.push(line);
  }
  return out.join('\n');
}

/**
 * Les cases d'où l'on ne revient plus au feu : un dash saute les corniches vers le bas et traverse ce qui n'est
 * pas `solid`, jamais l'inverse. On suit ces pas à sens unique, aller puis retour. Cases comptées depuis le feu.
 */
export function traps(P: Host): [number, number][] {
  const w = P.world;
  const [W, N] = [w.w, w.w * w.h];
  const h = (i: number) => (w.cliff?.[i] ?? 0) + (w.cliff2?.[i] ?? 0);
  const free = (i: number) => w.inside[i] && !w.blocked[i] && !w.water[i];
  const out = (i: number): number[] => {
    const to: number[] = [];
    for (const d of [1, -1, W, -W]) {
      if (free(i + d)) {
        to.push(i + d);
        continue;
      }
      for (let n = 1, j = i + d; n <= 6 && j >= W && j < N - W && !w.water[j]; n++, j += d) {
        if (n > 1 && free(j)) {
          to.push(j);
          break;
        }
        if (w.solid[j] && !(w.ledge?.[j] && h(j) <= h(i))) break;
      }
    }
    return to;
  };
  const back = new Map<number, number[]>();
  for (let i = W; i < N - W; i++) if (free(i)) for (const n of out(i)) back.set(n, [...(back.get(n) ?? []), i]);
  const spread = (next: (i: number) => readonly number[]) => {
    const start = (Math.floor(w.hub.y) + 3) * W + Math.floor(w.hub.x);
    const seen = new Uint8Array(N);
    seen[start] = 1;
    for (const todo = [start]; todo.length; ) for (const n of next(todo.pop()!)) if (!seen[n]) todo.push(n), (seen[n] = 1);
    return seen;
  };
  const [gone, home] = [spread(out), spread((i) => back.get(i) ?? [])];
  const lost: [number, number][] = [];
  for (let i = 0; i < N; i++) if (gone[i] && !home[i]) lost.push([(i % W) - Math.floor(w.hub.x), Math.floor(i / W) - Math.floor(w.hub.y)]);
  return lost;
}

/** `n` vallons à moitié bâtis, tirés au hasard : ceux où une urne est hors d'atteinte. */
export function sweep(P: Host, n = 20): { built: PokeType[]; lost: PokeType[] }[] {
  const was = P.save.habitats;
  const bad: { built: PokeType[]; lost: PokeType[] }[] = [];
  for (let k = 0; k < n; k++) {
    const odds = 0.15 + 0.8 * Math.random();
    P.save.habitats = HABITATS.map((h) => h.type).filter(() => Math.random() < odds);
    if (!P.save.habitats.length) continue;
    P.enterCamp();
    const lost = unreached(P);
    if (lost.length) bad.push({ built: [...P.save.habitats], lost });
  }
  P.save.habitats = was;
  P.enterCamp();
  return bad;
}

/** Le Repaire entier, tel que le jeu le dessine (sol, fleurs, décors, gens), à `k` pixels par pixel. */
export function picture(P: Host, k = 1): HTMLCanvasElement {
  const { world: w } = P;
  const { ground, tileset } = P.renderer as unknown as { ground: HTMLCanvasElement; tileset: CanvasImageSource };
  const c = document.createElement('canvas');
  c.width = w.w * TILE * k;
  c.height = w.h * TILE * k;
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.drawImage(ground, 0, 0);
  for (const f of [...w.flat, ...w.lilies]) g.drawImage(tileset, f.tile[0] * TILE, f.tile[1] * TILE, TILE, TILE, f.x * TILE, f.y * TILE, TILE, TILE);
  for (let i = 0; i < w.tall.length; i++) if (w.tall[i] && w.tallGrass) g.drawImage(tileset, w.tallGrass.base[0] * TILE, w.tallGrass.base[1] * TILE, TILE, TILE, (i % w.w) * TILE, Math.floor(i / w.w) * TILE, TILE, TILE);
  type Draw = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
  const props: Draw[] = w.objects.map((o) => ({
    y: o.y,
    draw: () => {
      const [sx, sy, sw, sh] = o.sprite.rect;
      for (const [x, y] of [[sx, sy], ...(o.sprite.cap ? [o.sprite.cap] : [])]) g.drawImage(tileset, x, y, sw, sh, o.x - sw / 2, o.y - o.sprite.foot, sw, sh);
    },
  }));
  // (Le feu, le temple, les étals : le camp les dessine lui-même.)
  const extras = (P.camp as { extras(time: number): Draw[] }).extras(0.3);
  for (const o of [...props, ...extras].sort((p, q) => p.y - q.y)) o.draw(g, 0, 0, 1);
  return c;
}
