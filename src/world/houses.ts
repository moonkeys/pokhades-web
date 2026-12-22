import type { PokeType } from '../meta/habitats';
import { HABITATS } from '../meta/habitats';
import type { Hut } from './huts';
import ART from './maisons.json' with { type: 'json' };
import RECTS from './meubles.json' with { type: 'json' };
import { PLATES, type SpriteDef } from './tiles';

// La maison de chaque habitat (22 décembre 2026) : les meubles peints sur Gemini (scripts/gemini/meubles.mjs), huit par
// habitat, rangés d'office dans la salle d'une hutte. Un premier essai, pour juger le niveau de détail en jeu.
// Chacune a aussi sa façade (HOUSE_FRONTS, posée par run/valley.ts). Le Jardin essaie la salle ronde à son image ; les autres
// gardent le plancher des huttes tant qu'il n'est pas validé.

type Rect = [x: number, y: number, w: number, h: number];
type Kind = 'bed' | 'rug' | 'table' | 'other';

/** Le rôle de chaque meuble, dans l'ordre des demandes (scripts/gemini/interieurs.mjs) : lit, tapis, table ou le reste. */
const KINDS: Partial<Record<PokeType, string>> = {
  flying: 'b....r..', water: '.tt..r..', bug: 'bt....r.', grass: 'bt...r..', steel: 't..b..t.', fighting: 'bt......',
  ice: 'b.t..r..', normal: 'bt....r.', poison: '.r.bt.r.', ground: 'r.tr....', electric: '.t.b...r', fire: '.bt..r..',
  psychic: '.b....r.', fairy: 'b.t...r.', ghost: 'b.....t.', rock: 'bt......', dark: 'bt...r..', dragon: 'b..t....',
};
const kindOf = (c: string): Kind => (c === 'b' ? 'bed' : c === 'r' ? 'rug' : c === 't' ? 'table' : 'other');

const meuble = ([x, y, w, h]: Rect, kind: Kind): SpriteDef => {
  const rect: Rect = [PLATES[9].x + x, PLATES[9].y + y, w, h];
  // (Un tapis se pose à plat, le coin haut en son y : on marche dessus.)
  if (kind === 'rug') return { rect, foot: 0, trunk: 0 };
  return { rect, foot: h - 2, trunk: Math.max(1, Math.round(w / 16)), depth: 12 };
};

/** Les places (en cases, comme world/huts.ts) : le lit à gauche, la table au milieu, le reste le long des murs. */
const WALL = [[4.6, 1.3], [7.6, 1.3], [10.8, 1.3], [11.2, 4.8], [1.6, 7.2], [11.2, 8], [3.6, 8.4], [9, 8.4]] as const;

/** Une image de maisons.png. */
const art = ([x, y, w, h]: Rect): Rect => [PLATES[10].x + x, PLATES[10].y + y, w, h];

/** La façade de chaque habitat, au gabarit de la hutte (GEMINI_ART.hut). */
export const HOUSE_FRONTS: Partial<Record<PokeType, SpriteDef>> = Object.fromEntries(
  Object.entries(ART.fronts as unknown as Record<string, Rect>).map(([type, r]) => [type, { rect: art(r), foot: r[3] - 4, trunk: 4, depth: 28, cast: 13 }]),
);

/**
 * La salle ronde du Jardin : où va chaque meuble, dans l'ordre de sa planche (lit, table de rempotage, pots, arrosoir,
 * étagère, tapis, fauteuil, plante), en cases depuis le milieu du sol. Le long du mur, le milieu dégagé autour de la table.
 */
const ROUND = {
  grass: { art: ART.grass as unknown as Rect, at: [[-5.8, 0.8], [0, 1.7], [-3.4, -2.6], [5.8, 0.2], [0, -3.1], [0, -0.8], [4.5, 2.6], [3.4, -2.6]] },
} as const;

function roundHouse(type: keyof typeof ROUND, name: string): Hut {
  const { art: room, at } = ROUND[type];
  const things = (RECTS as unknown as Record<string, Rect[]>)[type].map((r, i): Hut['things'][number] => {
    const kind = kindOf(KINDS[type]![i]);
    return [meuble(r, kind), at[i][0], at[i][1], kind === 'rug'];
  });
  return { title: `La maison : ${name}`, things: [...things.filter((t) => t[3]), ...things.filter((t) => !t[3])], folk: [], round: { rect: art(room), foot: 0, trunk: 0 } };
}

function house(type: PokeType, name: string): Hut {
  const rects = (RECTS as unknown as Record<string, Rect[]>)[type];
  const items = rects.map((r, i) => ({ r, kind: kindOf(KINDS[type]![i]) }));
  let wall = 0;
  let [beds, tables, rugs] = [0, 0, 0];
  const things = items.map(({ r, kind }): Hut['things'][number] => {
    const sprite = meuble(r, kind);
    if (kind === 'rug') {
      return [sprite, rugs++ ? 3.6 : 6.5, 3, true];
    }
    if (kind === 'bed' && !beds++) return [sprite, 1.8, 4];
    if (kind === 'table' && !tables++) return [sprite, 6.5, 6];
    const [x, y] = WALL[wall++];
    return [sprite, x, y];
  });
  // (Les tapis d'abord : le reste passe par-dessus.)
  return { title: `La maison : ${name}`, things: [...things.filter((t) => t[3]), ...things.filter((t) => !t[3])], folk: [] };
}

export const HOUSES: Partial<Record<PokeType, Hut>> = Object.fromEntries(HABITATS.filter((h) => h.type in KINDS).map((h) => [h.type, h.type in ROUND ? roundHouse(h.type as keyof typeof ROUND, h.name) : house(h.type, h.name)]));
