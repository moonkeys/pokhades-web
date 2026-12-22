import type { PokeType } from '../meta/habitats';
import { HABITATS } from '../meta/habitats';
import type { Hut } from './huts';
import ART from './maisons.json' with { type: 'json' };
import RECTS from './meubles.json' with { type: 'json' };
import { PLATES, type SpriteDef } from './tiles';

// La maison de chaque habitat (22 décembre 2026) : une salle ronde peinte à son image, ses meubles (peints sur Gemini,
// scripts/gemini/), et un Pokémon qui y vit. Retour du joueur : « je veux pas de référence à des animaux qui existent dans la
// vraie vie, que des références à des Pokémon » : les meubles à bête ou à plante sont retirés, un Pokémon du jeu (son sprite,
// animé) prend leur place. Aucun en bocal ni en aquarium. Chacune a aussi sa façade (HOUSE_FRONTS, posée par run/valley.ts).

type Rect = [x: number, y: number, w: number, h: number];
/** Un meuble de meubles.json : son image, combien il en a (côte à côte) et la lueur qu'il jette. */
type Piece = [x: number, y: number, w: number, h: number, frames: number, glow?: string];
type Kind = 'bed' | 'rug' | 'table' | 'other';

/** Le rôle de chaque meuble, dans l'ordre des demandes (scripts/gemini/interieurs.mjs) : lit, tapis, table ou le reste. */
const KINDS: Partial<Record<PokeType, string>> = {
  flying: 'b....r..', water: '.tt..r..', bug: 'bt....r.', grass: 'bt...r..', steel: 't..b..t.', fighting: 'bt......',
  ice: 'b.t..r..', normal: 'bt....r.', poison: '.r.bt.r.', ground: 'r.tr....', electric: '.t.b...r', fire: '.bt..r..',
  psychic: '.b....r.', fairy: 'b.t...r.', ghost: 'b.....t.', rock: 'bt......', dark: 'bt...r..', dragon: 'b..t....',
};
const kindOf = (c: string): Kind => (c === 'b' ? 'bed' : c === 'r' ? 'rug' : c === 't' ? 'table' : 'other');

const meuble = ([x, y, w, h, frames, glow]: Piece, kind: Kind): SpriteDef => {
  const rect: Rect = [PLATES[9].x + x, PLATES[9].y + y, w, h];
  // (Un tapis se pose à plat, le coin haut en son y : on marche dessus.)
  if (kind === 'rug') return { rect, foot: 0, trunk: 0 };
  // (L'image porte son ombre : 4 px de plus de chaque côté et sous le pied, scripts/gemini/image.mjs, SHADE.)
  const live: Partial<SpriteDef> = frames > 1 ? { anim: { steps: Array.from({ length: frames }, (_, i): [number, number] => [rect[0] + i * (w + 1), rect[1]]), fps: 6 } } : {};
  return { rect, foot: h - 6, trunk: Math.max(1, Math.round((w - 8) / 16)), depth: 12, ...live, ...(glow && { glow, glowAt: [w / 2, h / 2, 22] }) };
};

/** Les places (en cases, comme world/huts.ts) : le lit à gauche, la table au milieu, le reste le long des murs. */
const WALL = [[4.6, 1.3], [7.6, 1.3], [10.8, 1.3], [11.2, 4.8], [1.6, 7.2], [11.2, 8], [3.6, 8.4], [9, 8.4]] as const;

/** Une image de maisons.png. */
const art = ([x, y, w, h]: Rect): Rect => [PLATES[10].x + x, PLATES[10].y + y, w, h];

/** La salle ronde peinte de chaque habitat. */
const SALLES = ART.salles as unknown as Partial<Record<PokeType, Rect>>;

/** La façade de chaque habitat, au gabarit de la hutte (GEMINI_ART.hut). */
export const HOUSE_FRONTS: Partial<Record<PokeType, SpriteDef>> = Object.fromEntries(
  Object.entries(ART.fronts as unknown as Record<string, Rect>).map(([type, r]) => [type, { rect: art(r), foot: r[3] - 4, trunk: 4, depth: 28, cast: 13 }]),
);

/**
 * Les places dans une salle ronde, en cases depuis le milieu du sol : le lit à gauche, la table au milieu sur le tapis, le
 * reste le long du mur. Le Jardin, l'essai, garde les siennes.
 */
const BED = [-5.8, 0.8] as const;
const TABLE = [0, 1.7] as const;
const RUGS = [[0, -0.8], [-3.8, 0.4]] as const;
const AROUND = [[-3.4, -2.6], [0, -3.1], [3.4, -2.6], [5.8, 0.2], [4.5, 2.6], [-4.5, 2.6], [-5.6, -0.8], [2.4, 0.2]] as const;
const FIXED: Partial<Record<PokeType, readonly (readonly [number, number])[]>> = {
  grass: [[-5.8, 0.8], [0, 1.7], [-3.4, -2.6], [5.8, 0.2], [0, -3.1], [0, -0.8], [4.5, 2.6], [3.4, -2.6]],
};

/** Les meubles retirés (leur rang dans la planche) : girouette au coq, aquarium, bocal d'insectes, plantes, fourrure, peluches, bannière. */
const DROP: Partial<Record<PokeType, number>> = { flying: 2, water: 1, bug: 5, grass: 7, poison: 7, ground: 6, ice: 5, fairy: 7, dragon: 4 };

/** Qui vit dans chaque maison, à la place libre : son numéro, son nom, ce qu'il dit ; en cases depuis le milieu du sol. */
const HOSTS: Record<PokeType, readonly [id: number, name: string, says: string, x: number, y: number]> = {
  flying: [16, 'Roucool', 'D’ici on sent le vent. Je ne dors jamais fenêtre fermée.', 3.4, -2.4],
  water: [54, 'Psykokwak', 'Le sable est tiède… J’avais quelque chose à faire. Quoi, déjà ?', 0, -2.6],
  bug: [10, 'Chenipan', 'La mousse, c’est mieux que n’importe quel lit. Ne le dis pas au lit.', 4.2, -1.6],
  grass: [69, 'Chétiflor', 'J’ai mis mes racines au soleil. Reviens dans une heure, j’aurai grandi.', 3.4, -2.4],
  steel: [304, 'Galekid', 'J’ai goûté l’enclume. Trop cuite.', 2.6, 2.6],
  fighting: [66, 'Machoc', 'Encore cent pompes et je range. Promis.', 2.6, 2.4],
  ice: [220, 'Marcacrin', 'Le poêle reste loin de moi, et tout va bien.', 2.6, 2.4],
  normal: [133, 'Évoli', 'Je n’ai pas encore choisi en quoi évoluer. Ici, j’ai le temps.', 2.6, 2.4],
  poison: [70, 'Boustiflor', 'Ça mijote. Ne me demande pas quoi.', 3.4, -2.2],
  ground: [27, 'Sabelette', 'Du sable à creuser, et personne pour me dire d’arrêter.', 3.4, -2.2],
  electric: [100, 'Voltorbe', 'Ne me secoue pas. Vraiment pas.', 2.6, 2.4],
  fire: [4, 'Salamèche', 'Ma queue chauffe la soupe. C’est pratique.', 2.6, 2.4],
  psychic: [63, 'Abra', 'Je médite. Très profondément. Surtout les yeux fermés.', 2.6, 2.4],
  fairy: [35, 'Mélofée', 'La nuit, la fontaine brille, et je danse autour.', 3.4, -2.2],
  ghost: [92, 'Fantominus', 'Tu peux entrer. Ici, personne ne traverse les murs sauf moi.', 2.6, 2.4],
  rock: [74, 'Racaillou', 'Le meilleur fauteuil, c’est un rocher. Je sais de quoi je parle.', 2.6, 2.4],
  dark: [261, 'Medhyèna', 'Je garde le coffre. Ce qu’il y a dedans, je l’ai oublié.', 2.6, 2.4],
  dragon: [147, 'Minidraco', 'L’œuf bouge parfois. J’attends avec lui.', 3.4, -2.2],
};
const hosts = (type: PokeType): Hut['folk'] => {
  const [id, name, says, x, y] = HOSTS[type];
  return [{ id, name, says, x, y }];
};

function roundHouse(type: PokeType, name: string, room: Rect): Hut {
  let [next, beds, tables, rugs] = [0, 0, 0, 0];
  const things = (RECTS as unknown as Record<string, Piece[]>)[type].map((r, i): Hut['things'][number] => {
    const kind = kindOf(KINDS[type]![i]);
    const at = FIXED[type]?.[i] ?? (kind === 'rug' ? RUGS[rugs++] : kind === 'bed' && !beds++ ? BED : kind === 'table' && !tables++ ? TABLE : AROUND[next++]);
    return [meuble(r, kind), at[0], at[1], kind === 'rug'];
  }).filter((_, i) => i !== DROP[type]);
  return { title: `La maison : ${name}`, things: [...things.filter((t) => t[3]), ...things.filter((t) => !t[3])], folk: hosts(type), round: { rect: art(room), foot: 0, trunk: 0 } };
}

function house(type: PokeType, name: string): Hut {
  const rects = (RECTS as unknown as Record<string, Piece[]>)[type];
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

export const HOUSES: Partial<Record<PokeType, Hut>> = Object.fromEntries(HABITATS.filter((h) => h.type in KINDS).map((h) => [h.type, SALLES[h.type] ? roundHouse(h.type, h.name, SALLES[h.type]!) : house(h.type, h.name)]));
