import { HABITATS, type PokeType } from '../meta/habitats';
import type { Save } from '../meta/save';
import type { WorldMap } from '../world/generate';

// Banc du vallon (13 décembre 2026) : depuis qu'il a des étages et des escaliers (run/camp.ts,
// valleyFloors), un décor mal placé peut barrer un passage sans que rien ne se voie (au Perchoir et au
// Nid du dragon, l'urne était hors d'atteinte). Ce banc parcourt le Repaire à pied depuis le feu et dit
// quelles urnes on n'atteint pas, pour le vallon entier ou à moitié bâti. Rien ne le charge dans le jeu :
// dans la console de `?debug`, sur le serveur de dev,
//   const v = await import('/src/debug/valley.ts');
//   v.unreached(pokhades)          // les urnes hors d'atteinte, ici et maintenant
//   v.map(pokhades, 4, 52)         // la carte des hauteurs, colonnes comptées depuis le feu
//   v.sweep(pokhades, 40)          // 40 vallons à moitié bâtis, au hasard (la sauvegarde revient après)

interface Host {
  readonly world: WorldMap;
  readonly camp: object;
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
 * 1, 2, 3), `?` où l'on ne va pas, `a b c` un obstacle à l'étage 1, 2, 3 (`x` au sol), `=` une paroi,
 * `S` un escalier.
 */
export function map(P: Host, x0 = -50, x1 = 52): string {
  const w = P.world;
  const [hx, hy] = [Math.floor(w.hub.x), Math.floor(w.hub.y)];
  const seen = reach(w);
  const stair = new Set(w.stairs.flatMap((s) => [0, 1].flatMap((a) => Array.from({ length: s.rows }, (_, b) => (s.y + b) * w.w + s.x + a))));
  const face = new Set((w.faces ?? []).map((f) => f.y * w.w + f.x));
  const out: string[] = [];
  for (let y = hy + 44; y < Math.min(w.h, hy + 86); y++) {
    let line = `${y - hy} `;
    for (let x = Math.max(0, hx + x0); x < Math.min(w.w, hx + x1); x++) {
      const i = y * w.w + x;
      const h = (w.cliff?.[i] ?? 0) + (w.cliff2?.[i] ?? 0);
      line += stair.has(i) ? 'S' : !w.inside[i] ? ' ' : face.has(i) ? '=' : w.water[i] ? '~' : w.blocked[i] ? (h ? 'abc'[h - 1] : 'x') : !seen[i] ? '?' : h || '.';
    }
    out.push(line);
  }
  return out.join('\n');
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
