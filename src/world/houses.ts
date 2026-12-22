import type { PokeType } from '../meta/habitats';
import { HABITATS } from '../meta/habitats';
import type { Hut } from './huts';
import RECTS from './meubles.json' with { type: 'json' };
import { PLATES, type SpriteDef } from './tiles';

// La maison de chaque habitat (22 décembre 2026) : les meubles peints sur Gemini (scripts/gemini/meubles.mjs), huit par
// habitat, rangés d'office dans la salle d'une hutte. Un premier essai, pour juger le niveau de détail en jeu.
// (Le Nid du dragon n'a pas encore sa planche.)

type Rect = [x: number, y: number, w: number, h: number];
type Kind = 'bed' | 'rug' | 'table' | 'other';

/** Le rôle de chaque meuble, dans l'ordre des demandes (scripts/gemini/interieurs.mjs) : lit, tapis, table ou le reste. */
const KINDS: Partial<Record<PokeType, string>> = {
  flying: 'b....r..', water: '.tt..r..', bug: 'bt....r.', grass: 'bt...r..', steel: 't..b..t.', fighting: 'bt......',
  ice: 'b.t..r..', normal: 'bt....r.', poison: '.r.bt.r.', ground: 'r.tr....', electric: '.t.b...r', fire: '.bt..r..',
  psychic: '.b....r.', fairy: 'b.t...r.', ghost: 'b.....t.', rock: 'bt......', dark: 'bt...r..',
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

export const HOUSES: Partial<Record<PokeType, Hut>> = Object.fromEntries(HABITATS.filter((h) => h.type in KINDS).map((h) => [h.type, house(h.type, h.name)]));
