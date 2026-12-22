// Les meubles des maisons : lit les planches sorties de la page Gemini (« @@SHEET@@n|transparence|base64@@END@@ » dans les
// fichiers de résultats passés en arguments), découpe les huit meubles de chacune, les ramène à la taille du jeu et les range
// sur public/game/assets/valley/meubles.png. Écrit aussi src/world/meubles.json (leurs rectangles, par habitat).
// usage : node scripts/gemini/meubles.mjs <résultat.txt>…
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Les planches, dans l'ordre de la conversation (la 17e réponse est le Perchoir) ; le Nid du dragon n'est pas encore généré. */
const HABITATS = ['flying', 'water', 'bug', 'grass', 'steel', 'fighting', 'ice', 'normal', 'poison', 'ground', 'electric', 'fire', 'psychic', 'fairy', 'ghost', 'rock', 'dark'];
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
  rock: 'bed table small tall mid mid mid mid', dark: 'bed table tall mid small rug mid mid',
};

const png = (buf) => {
  const W = buf.readUInt32BE(16), H = buf.readUInt32BE(20), type = buf[25], n = type === 6 ? 4 : 3, idat = [];
  if (buf[24] !== 8 || (type !== 6 && type !== 2)) throw new Error('PNG non prévu');
  for (let p = 8; p < buf.length; p += 12 + buf.readUInt32BE(p)) if (buf.toString('ascii', p + 4, p + 8) === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + buf.readUInt32BE(p)));
  const raw = zlib.inflateSync(Buffer.concat(idat)), line = W * n, px = Buffer.alloc(line * H);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const a = x >= n ? px[y * line + x - n] : 0, b = y ? px[(y - 1) * line + x] : 0, c = y && x >= n ? px[(y - 1) * line + x - n] : 0;
      const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
      const add = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      px[y * line + x] = (raw[y * (line + 1) + 1 + x] + add) & 255;
    }
  }
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { px.copy(out, i * 4, i * n, i * n + 3); out[i * 4 + 3] = n === 4 ? (px[i * 4 + 3] < 128 ? 0 : 255) : 255; }
  return { W, H, px: out };
};

/** Les objets d'une planche : les taches opaques (les miettes voisines rattachées à la plus proche grosse), en 2 lignes de 4. */
function pieces({ W, H, px }) {
  const lab = new Int32Array(W * H), blobs = [];
  for (let s = 0; s < W * H; s++) {
    if (!px[s * 4 + 3] || lab[s]) continue;
    const id = blobs.length + 1, stack = [s], b = { id, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    lab[s] = id;
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p / W) | 0;
      b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const u = x + dx, v = y + dy, q = v * W + u;
        if (u >= 0 && v >= 0 && u < W && v < H && px[q * 4 + 3] && !lab[q]) { lab[q] = id; stack.push(q); }
      }
    }
    blobs.push(b);
  }
  // Huit cases : chaque tache va à la case de son centre.
  const cells = Array.from({ length: 8 }, () => []);
  for (const b of blobs) if (b.n > 12) cells[Math.min(1, (((b.y0 + b.y1) / 2 / H) * 2) | 0) * 4 + Math.min(3, (((b.x0 + b.x1) / 2 / W) * 4) | 0)].push(b);
  return cells.map((list) => {
    if (!list.length) return null;
    const ids = new Set(list.map((b) => b.id));
    const [x0, y0] = [Math.min(...list.map((b) => b.x0)), Math.min(...list.map((b) => b.y0))];
    const [x1, y1] = [Math.max(...list.map((b) => b.x1)), Math.max(...list.map((b) => b.y1))];
    const w = x1 - x0 + 1, h = y1 - y0 + 1, out = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * W + x0 + x; if (ids.has(lab[i])) px.copy(out, (y * w + x) * 4, i * 4, i * 4 + 4); }
    return { W: w, H: h, px: out };
  });
}

/** Réduction à la couleur dominante (comme pack.mjs), les contours sombres comptant un peu plus. */
function shrink({ W: w, H: h, px }, k) {
  const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [ax, bx, ay, by] = [x / k, Math.min(w, (x + 1) / k), y / k, Math.min(h, (y + 1) / k)];
    const seen = new Map();
    let solid = 0, all = 0;
    for (let v = Math.floor(ay); v < by; v++) for (let u = Math.floor(ax); u < bx; u++) {
      const area = (Math.min(u + 1, bx) - Math.max(u, ax)) * (Math.min(v + 1, by) - Math.max(v, ay));
      const i = (v * w + u) * 4;
      all += area;
      if (!px[i + 3]) continue;
      solid += area;
      // (Des couleurs voisines comptées ensemble : l'image d'origine n'est pas à palette.)
      const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
      const e = seen.get(key) ?? [0, 0, 0, 0];
      const weight = area * (px[i] + px[i + 1] + px[i + 2] < 200 ? 1.35 : 1);
      e[0] += weight; e[1] += px[i] * weight; e[2] += px[i + 1] * weight; e[3] += px[i + 2] * weight;
      seen.set(key, e);
    }
    if (solid * 2 < all) continue;
    const [t, r, g, b] = [...seen.values()].sort((p, q) => q[0] - p[0])[0];
    out.set([Math.round(r / t), Math.round(g / t), Math.round(b / t), 255], (y * W + x) * 4);
  }
  return { W, H, px: out };
}

const texts = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8')).join('');
const sheets = new Map([...texts.matchAll(/@@SHEET@@(\d+)\|(\d+)\|([A-Za-z0-9+/=]+)@@END@@/g)].map((m) => [Number(m[1]), m]));
const SHEET_W = 1024, placed = [], rects = {};
let [cx, cy, row] = [0, 0, 0];
HABITATS.forEach((id, n) => {
  const m = sheets.get(17 + n);
  if (!m) return console.log('MANQUE', id);
  const sizes = SIZES[id].split(' ');
  const cut = pieces(png(Buffer.from(m[3], 'base64')));
  rects[id] = cut.map((p, i) => {
    if (!p) { console.log('VIDE', id, i); return null; }
    const [mw, mh] = BOX[sizes[i]];
    const small = shrink(p, Math.min(mw / p.W, mh / p.H));
    if (cx + small.W > SHEET_W) { cx = 0; cy += row + 1; row = 0; }
    placed.push([small, cx, cy]);
    const r = [cx, cy, small.W, small.H];
    cx += small.W + 1; row = Math.max(row, small.H);
    return r;
  });
  console.log(id, 'transparent ' + m[2] + '%', rects[id].map((r) => (r ? r[2] + '×' + r[3] : '-')).join(' '));
});
const SHEET_H = cy + row;
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const save = (file, W, H, px) => {
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};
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
