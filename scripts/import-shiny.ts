// Les chromatiques (shiny), ajout du 4 décembre 2026 (« il faut ajouter la gestion des shiny et
// décider comment on pourrait en avoir »). Deux choses, tirées d'Internet une fois :
//
//   1. src/data/shiny.json : pour chaque planche PMD du jeu (public/game/data/pmd/NNNN), la table
//      « couleur normale → couleur chromatique ». SpriteCollab range la version chromatique d'une
//      planche dans `<espèce>/0000/0001/` (ou `<espèce>/<forme>/0001/`) : c'est la même planche,
//      repeinte pixel pour pixel. On compare les deux marches (Walk-Anim.png) de SpriteCollab, et
//      chaque couleur prend la teinte que la majorité de ses pixels a dans la version chromatique.
//      Le jeu repeint ensuite toutes les planches de l'espèce (marche, attaques, poses) avec cette
//      table, au chargement (src/assets/pmd.ts) : une table de quelques couleurs par espèce au
//      lieu de dupliquer 58 Mo de planches.
//   2. public/game/artwork/shiny/<id>.png : l'illustration officielle chromatique (PokéAPI),
//      réduite à 256 px par sips comme les autres (import-assets.ts). Dossier non vidé : seules
//      les absentes sont tirées.
//
//   3. public/game/data/pmd/NNNN/shiny/ (9 décembre 2026) : pour les espèces que la table trahit
//      (zones repeintes à part, planche redessinée), les vraies planches chromatiques, et leur
//      liste dans src/data/shiny-sheets.json (une douzaine d'espèces, 1,6 Mo).
//
//   node scripts/import-shiny.ts          (après import-assets, quand de nouvelles espèces arrivent)
//
// Les PNG sont lus ici sans dépendance (zlib de Node) : SpriteCollab publie des RGBA 8 bits ou
// des PNG indexés, non entrelacés — ce que lit decodePng.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { formById } from '../src/data/forms.ts';
import { COLLAB, cacheDir } from './remote.ts';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PMD = path.join(WEB, 'public/game/data/pmd');
const ART = path.join(WEB, 'public/game/artwork');
const ART_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny';
const CACHE = path.join(cacheDir(WEB), 'shiny');
const pad4 = (id: number) => String(id).padStart(4, '0');

interface Png {
  w: number;
  h: number;
  /** RGBA, 4 octets par pixel. */
  px: Uint8Array;
}

/** Lit un PNG non entrelacé (gris, RVB, indexé, gris+alpha, RVBA ; 8 bits, ou moins pour l'indexé). */
function decodePng(buf: Buffer): Png | null {
  if (buf.subarray(1, 4).toString('latin1') !== 'PNG') return null;
  let w = 0;
  let h = 0;
  let depth = 8;
  let type = 6;
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;
  const idat: Buffer[] = [];
  for (let o = 8; o < buf.length; ) {
    const len = buf.readUInt32BE(o);
    const kind = buf.subarray(o + 4, o + 8).toString('latin1');
    const data = buf.subarray(o + 8, o + 8 + len);
    if (kind === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      depth = data[8];
      type = data[9];
      if (data[12] !== 0) return null; // entrelacé (Adam7) : jamais vu chez SpriteCollab
    } else if (kind === 'PLTE') palette = data;
    else if (kind === 'tRNS') trns = data;
    else if (kind === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type as 0 | 2 | 3 | 4 | 6];
  if (!channels || (depth !== 8 && type !== 3 && type !== 0)) return null;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = Math.max(1, (channels * depth) >> 3);
  const stride = Math.ceil((w * channels * depth) / 8);
  const lines = new Uint8Array(h * stride);
  // Défiltrage ligne par ligne (aucun, gauche, haut, moyenne, Paeth).
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = lines.subarray(y * stride, (y + 1) * stride);
    const prev = y ? lines.subarray((y - 1) * stride, y * stride) : null;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev ? prev[i] : 0;
      const c = prev && i >= bpp ? prev[i - bpp] : 0;
      let v = src[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
  }
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const line = lines.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (type === 6) px.set(line.subarray(x * 4, x * 4 + 4), o);
      else if (type === 2) px.set([line[x * 3], line[x * 3 + 1], line[x * 3 + 2], 255], o);
      else if (type === 4) px.set([line[x * 2], line[x * 2], line[x * 2], line[x * 2 + 1]], o);
      else {
        // Indexé ou gris, éventuellement sur moins de 8 bits.
        const bit = x * depth;
        const v = (line[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
        if (type === 3 && palette) px.set([palette[v * 3], palette[v * 3 + 1], palette[v * 3 + 2], trns && v < trns.length ? trns[v] : 255], o);
        else {
          const g = Math.round((v * 255) / ((1 << depth) - 1));
          px.set([g, g, g, 255], o);
        }
      }
    }
  }
  return { w, h, px };
}

/** Un fichier de SpriteCollab, gardé dans .cache/remote/shiny/ ; null s'il n'existe pas (ou hors ligne). */
async function collab(rel: string): Promise<Buffer | null> {
  const dst = path.join(CACHE, rel);
  if (fs.existsSync(dst)) return fs.readFileSync(dst);
  const res = await fetch(`${COLLAB}/sprite/${rel}`).catch(() => null);
  if (!res?.ok) return null;
  const body = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, body);
  return body;
}

/** La planche de marche (<CopyOf> suivi, comme pmd.ts) d'après notre AnimData.xml. */
function walkFile(dir: string): string {
  const xml = fs.readFileSync(path.join(dir, 'AnimData.xml'), 'utf8');
  let name = 'Walk';
  for (let hop = 0; hop < 4; hop++) {
    const block = xml.match(new RegExp(`<Anim>\\s*<Name>${name}</Name>([\\s\\S]*?)</Anim>`));
    const copy = block?.[1].match(/<CopyOf>(\w+)<\/CopyOf>/);
    if (!copy) break;
    name = copy[1];
  }
  return `${name}-Anim.png`;
}

const hex = (p: Uint8Array, o: number) => ((p[o] << 16) | (p[o + 1] << 8) | p[o + 2]).toString(16).padStart(6, '0');

/**
 * La table d'une espèce : chaque couleur de la marche normale, et la couleur que la majorité de
 * ses pixels prend dans la marche chromatique. Rend aussi :
 *   - `shape` : la part des pixels opaques des deux côtés à la fois (sous 97 %, les deux planches
 *     ne se superposent pas — la chromatique a été redessinée : table écartée) ;
 *   - `agree` : la part des pixels qui suivent leur couleur majoritaire. Elle descend quand
 *     l'artiste a repeint différemment deux parties de même couleur (les oreilles et la queue de
 *     Carabaffe, du même bleu que son corps, deviennent grises) : une table de couleurs ne peut
 *     pas les séparer, ces parties prennent la teinte du reste. C'est le prix d'une table au lieu
 *     des planches entières ; l'ensemble reste nettement chromatique.
 */
function paletteOf(normal: Png, shiny: Png): { map: Map<string, string>; agree: number; shape: number } | null {
  if (normal.w !== shiny.w || normal.h !== shiny.h) return null;
  const votes = new Map<string, Map<string, number>>();
  let opaque = 0;
  let either = 0;
  let both = 0;
  for (let o = 0; o < normal.px.length; o += 4) {
    if (normal.px[o + 3] || shiny.px[o + 3]) either++;
    if (normal.px[o + 3] === 0) continue;
    opaque++;
    if (shiny.px[o + 3] === 0) continue;
    both++;
    const from = hex(normal.px, o);
    const to = hex(shiny.px, o);
    const v = votes.get(from) ?? new Map<string, number>();
    v.set(to, (v.get(to) ?? 0) + 1);
    votes.set(from, v);
  }
  const map = new Map<string, string>();
  let agreeing = 0;
  for (const [from, v] of votes) {
    const [to, n] = [...v].sort((a, b) => b[1] - a[1])[0];
    agreeing += n;
    if (to !== from) map.set(from, to);
  }
  return { map, agree: opaque ? agreeing / opaque : 0, shape: either ? both / either : 0 };
}

const ids = fs
  .readdirSync(PMD)
  .filter((d) => /^\d+$/.test(d))
  .map(Number)
  // 20034 est déjà un chromatique (le Méga-Dracaufeu X de Peter, data/champions.ts).
  .filter((id) => id < 20000)
  .sort((a, b) => a - b);

const out: Record<number, string> = {};
const skipped: string[] = [];
const loose: string[] = [];
/**
 * Les espèces dont la table trahit la chromatique (9 décembre 2026, A-FAIRE : « les zones repeintes
 * à part, Carabaffe, Aquali…, que la table de couleurs ne sépare pas ») : une même couleur normale y
 * prend deux teintes selon la zone (agree < 0,9), ou la planche chromatique est redessinée (shape <
 * 0,97 : la table n'y peut rien). Pour elles seules, on livre les vraies planches chromatiques de
 * SpriteCollab (public/game/data/pmd/NNNN/shiny/), que pmd.ts charge à la place du repeint.
 */
const exact: { id: number; dir: string; shinyDir: string }[] = [];
for (let i = 0; i < ids.length; i += 8) {
  await Promise.all(
    ids.slice(i, i + 8).map(async (id) => {
      const dir = formById(id)?.collab ?? pad4(id);
      // Forme : <espèce>/<forme>/0001 ; espèce : <espèce>/0000/0001.
      const shinyDir = dir.includes('/') ? `${dir}/0001` : `${dir}/0000/0001`;
      const file = walkFile(path.join(PMD, pad4(id)));
      const [a, b] = await Promise.all([collab(`${dir}/${file}`), collab(`${shinyDir}/${file}`)]);
      const normal = a && decodePng(a);
      const shiny = b && decodePng(b);
      const pal = normal && shiny ? paletteOf(normal, shiny) : null;
      if (normal && shiny && pal && pal.shape < 0.97) exact.push({ id, dir, shinyDir });
      if (!pal || pal.shape < 0.97 || !pal.map.size) {
        skipped.push(`${id} (${!b ? 'pas de chromatique' : !pal || pal.shape < 0.97 ? 'redessinée' : 'mêmes couleurs'})`);
        return;
      }
      if (pal.agree < 0.9) {
        loose.push(`${id} (${Math.round(pal.agree * 100)} %)`);
        exact.push({ id, dir, shinyDir });
      }
      // Douze chiffres hexadécimaux par couleur : six pour la normale, six pour la chromatique.
      out[id] = [...pal.map].map(([f, t]) => f + t).join('');
    }),
  );
}
const sorted = Object.fromEntries(Object.entries(out).sort(([x], [y]) => Number(x) - Number(y)));
fs.writeFileSync(path.join(WEB, 'src/data/shiny.json'), `${JSON.stringify(sorted)}\n`);
console.log(`Palettes chromatiques : ${Object.keys(sorted).length}/${ids.length}`);
if (loose.length) console.log(`  parties repeintes à part (pixels fidèles) : ${loose.join(', ')}`);
if (skipped.length) console.log(`  sans palette (le jeu décale la teinte) : ${skipped.join(', ')}`);

// Illustrations chromatiques : toutes celles qui ont une illustration normale (une Méga sans planche
// à elle, dessinée avec celle de son espèce, a la sienne : un chromatique peut méga-évoluer en run).
// Les vraies planches des espèces de `exact` : chacune de nos planches (*-Anim.png), prise dans le
// dossier chromatique de SpriteCollab, gardée seulement si elle a les mêmes dimensions (le découpage
// en images vient de notre AnimData.xml). Une planche absente se repeint par la table, comme avant.
const sheetFiles: Record<number, string[]> = {};
let sheets = 0;
for (const { id, shinyDir } of exact.sort((a, b) => a.id - b.id)) {
  const own = path.join(PMD, pad4(id));
  const out = path.join(own, 'shiny');
  fs.rmSync(out, { recursive: true, force: true });
  const got: string[] = [];
  for (const file of fs.readdirSync(own).filter((f) => f.endsWith('-Anim.png'))) {
    const mine = decodePng(fs.readFileSync(path.join(own, file)));
    const buf = await collab(`${shinyDir}/${file}`);
    const theirs = buf && decodePng(buf);
    if (!mine || !theirs || mine.w !== theirs.w || mine.h !== theirs.h) continue;
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, file), buf!);
    got.push(file.replace(/-Anim\.png$/, ''));
  }
  if (got.length) sheetFiles[id] = got;
  sheets += got.length;
}
// Par espèce, les planches livrées (sans « -Anim.png ») : pmd.ts ne demande que celles-là.
fs.writeFileSync(path.join(WEB, 'src/data/shiny-sheets.json'), `${JSON.stringify(sheetFiles)}
`);
console.log(`Planches chromatiques livrées telles quelles : ${sheets}, pour ${Object.keys(sheetFiles).join(', ') || 'aucune espèce'}`);

const SHINY_ART = path.join(ART, 'shiny');
fs.mkdirSync(SHINY_ART, { recursive: true });
const arts = fs
  .readdirSync(ART)
  .filter((f) => /^\d+\.png$/.test(f))
  .map((f) => Number(f.slice(0, -4)))
  .filter((id) => !fs.existsSync(path.join(SHINY_ART, `${id}.png`)));
let fetched = 0;
const failed: number[] = [];
for (let i = 0; i < arts.length; i += 8) {
  await Promise.all(
    arts.slice(i, i + 8).map(async (id) => {
      const res = await fetch(`${ART_URL}/${id}.png`).catch(() => null);
      if (!res?.ok) return void failed.push(id);
      const dst = path.join(SHINY_ART, `${id}.png`);
      fs.writeFileSync(dst, Buffer.from(await res.arrayBuffer()));
      try {
        execFileSync('sips', ['-Z', '256', dst], { stdio: 'ignore' });
      } catch {
        // Pas de sips (hors macOS) : on garde l'image en 475 px.
      }
      fetched++;
    }),
  );
}
console.log(`Illustrations chromatiques : ${fetched} téléchargées${failed.length ? `, absentes de PokéAPI (le jeu décale la teinte) : ${failed.join(', ')}` : ''}`);
