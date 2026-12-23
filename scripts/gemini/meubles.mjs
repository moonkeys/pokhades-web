// Les meubles des maisons : lit les planches sorties de la page Gemini (« @@SHEET@@n|transparence|base64@@END@@ » dans les
// fichiers de résultats passés en arguments), découpe les huit meubles de chacune, les ramène à la taille du jeu et les range
// sur public/game/assets/valley/meubles.png. Écrit aussi src/world/meubles.json (leurs rectangles, par habitat).
// usage : node scripts/gemini/meubles.mjs <résultat.txt>…
import fs from 'node:fs';
import { png, pieces, shrink, save, flatten, shade, animate } from './image.mjs';

/** Les meubles animés : [habitat, rang dans sa planche] → ce qui bouge, et la lueur qu'il jette. */
const LIVE = {
  poison: { 0: ['bulles', '150,230,140'] }, fire: { 0: ['feu', '255,150,60'], 3: ['feu', '255,150,60'] }, ice: { 1: ['feu', '255,160,70'] },
  steel: { 1: ['feu', '255,160,70'] }, rock: { 4: ['feu', '255,150,60'] }, dragon: { 5: ['flamme-bleue', '110,190,255'] }, ghost: { 1: ['eclats', '190,140,255'] },
  dark: { 4: ['eclats', '255,90,80'] }, psychic: { 0: ['eclats', '190,150,255'], 7: ['eclats', '190,150,255'] }, electric: { 2: ['eclats', '255,230,120'] },
};

/** Les planches, dans l'ordre de la conversation (la 17e réponse est le Perchoir) ; le Nid du dragon est à part (« @@PLANCHE@@dragon »). */
const HABITATS = ['flying', 'water', 'bug', 'grass', 'steel', 'fighting', 'ice', 'normal', 'poison', 'ground', 'electric', 'fire', 'psychic', 'fairy', 'ghost', 'rock', 'dark', 'dragon'];
/** La hauteur en jeu (px) de chaque meuble, dans l'ordre des demandes (interieurs.mjs) : [largeur au plus, hauteur au plus]. */
const BOX = {
  bed: [48, 60], tall: [44, 56], table: [58, 42], small: [28, 32], rug: [80, 56], mid: [40, 46],
};
const SIZES = {
  flying: 'bed mid tall mid rug tall mid mid', water: 'bed table table small tall rug mid small', bug: 'bed table small tall bed small rug small',
  grass: 'bed table mid mid tall rug mid mid', steel: 'table mid mid bed tall small table tall', fighting: 'bed table mid tall tall small mid small',
  ice: 'bed mid table small mid rug tall small', normal: 'bed table mid mid small tall rug tall', poison: 'mid tall bed table small mid rug mid',
  ground: 'rug mid table rug small tall mid mid', electric: 'mid table tall bed mid mid mid rug', fire: 'mid bed table small mid rug mid small',
  psychic: 'mid bed tall mid tall tall rug tall', fairy: 'bed tall table mid mid mid rug tall', ghost: 'bed mid tall mid tall mid table mid',
  rock: 'bed table small tall mid mid mid mid', dark: 'bed table tall mid small rug mid mid', dragon: 'bed small mid table tall mid mid tall',
};

const texts = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8')).join('');
const sheets = new Map([...texts.matchAll(/@@SHEET@@(\d+)\|(\d+)\|([A-Za-z0-9+/=]+)@@END@@/g)].map((m) => [Number(m[1]), m]));
const extra = texts.match(/@@PLANCHE@@dragon\|(\d+)\|([A-Za-z0-9+/=]+)@@END@@/);
if (extra) sheets.set(34, [extra[0], null, extra[1], extra[2]]);
/** Les trois lits redessinés (la fourrure retirée, le lit-fleur plus lisible) : leur planche à part, et leur rang dessus. */
const LITS = pieces(png(fs.readFileSync('.cache/gemini/planches/lits.png')), 3, 1);
const BEDS = { ice: 0, rock: 1, grass: 2 };
const SHEET_W = 1024, placed = [], rects = {};
let [cx, cy, row] = [0, 0, 0];
HABITATS.forEach((id, n) => {
  const m = sheets.get(17 + n);
  if (!m) return console.log('MANQUE', id);
  const sizes = SIZES[id].split(' ');
  const cut = pieces(png(Buffer.from(m[3], 'base64')));
  rects[id] = cut.map((own, i) => {
    const p = i === 0 && id in BEDS ? LITS[BEDS[id]] : own;
    if (!p) { console.log('VIDE', id, i); return null; }
    const [mw, mh] = BOX[sizes[i]];
    let small = flatten(shrink(p, Math.min(mw / p.W, mh / p.H)));
    // (Un tapis est à plat : pas d'ombre.)
    if (sizes[i] !== 'rug') small = shade(small);
    const [kind, glow] = LIVE[id]?.[i] ?? [];
    const frames = kind ? animate(small, kind) : [small];
    const { W, H } = frames[0];
    // (Ses images côte à côte, sur la même rangée, à W + 1 l'une de l'autre.)
    if (cx + frames.length * (W + 1) > SHEET_W) { cx = 0; cy += row + 1; row = 0; }
    const r = [cx, cy, W, H, frames.length, ...(glow ? [glow] : [])];
    for (const frame of frames) { placed.push([frame, cx, cy]); cx += W + 1; }
    row = Math.max(row, H);
    return r;
  });
  console.log(id, 'transparent ' + m[2] + '%', rects[id].map((r) => (r ? r[2] + '×' + r[3] : '-')).join(' '));
});
const SHEET_H = cy + row;
const sheet = Buffer.alloc(SHEET_W * SHEET_H * 4);
for (const [p, x, y] of placed) for (let v = 0; v < p.H; v++) p.px.copy(sheet, ((y + v) * SHEET_W + x) * 4, v * p.W * 4, (v + 1) * p.W * 4);
save('public/game/assets/valley/meubles.png', SHEET_W, SHEET_H, sheet);
fs.writeFileSync('src/world/meubles.json', JSON.stringify(rects) + '\n');
console.log('planche', SHEET_W, SHEET_H);
// Une vue de contrôle ×3 sur vert.
const Z = 3, view = Buffer.alloc(SHEET_W * Z * SHEET_H * Z * 4);
for (let y = 0; y < SHEET_H * Z; y++) for (let x = 0; x < SHEET_W * Z; x++) {
  const i = (((y / Z) | 0) * SHEET_W + ((x / Z) | 0)) * 4, o = (y * SHEET_W * Z + x) * 4;
  if (sheet[i + 3]) sheet.copy(view, o, i, i + 4); else view.set([112, 176, 112, 255], o);
}
save('.cache/gemini/meubles.png', SHEET_W * Z, SHEET_H * Z, view);
