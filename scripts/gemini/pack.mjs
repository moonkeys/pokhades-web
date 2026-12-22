// Range les images de .cache/gemini/raw/ (écrites par planche.mjs) sur la planche du jeu, public/game/assets/valley/gemini.png,
// et imprime le rectangle de chacune (GEMINI_ART, src/world/tiles.ts). Les quatre stèles sont séparées sur leurs colonnes vides.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { flatten } from './image.mjs';

/** La même image, en aplats et contour net (image.mjs). */
const clean = (img, K) => {
  const px = Buffer.alloc(img.W * img.H * 4);
  for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++) img.at(x, y).copy(px, (y * img.W + x) * 4);
  const f = flatten({ W: img.W, H: img.H, px }, K);
  return { W: f.W, H: f.H, at: (x, y) => f.px.subarray((y * f.W + x) * 4, (y * f.W + x) * 4 + 4) };
};

const read = (id) => {
  const b = fs.readFileSync(`.cache/gemini/raw/${id}.png`);
  const W = b.readUInt32BE(16), H = b.readUInt32BE(20), idat = [];
  for (let p = 8; p < b.length; p += 12 + b.readUInt32BE(p)) if (b.toString('ascii', p + 4, p + 8) === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + b.readUInt32BE(p)));
  const raw = zlib.inflateSync(Buffer.concat(idat));
  return { W, H, at: (x, y) => raw.subarray(y * (W * 4 + 1) + 1 + x * 4, y * (W * 4 + 1) + 5 + x * 4) };
};
const ids = ['foin', 'mannequin', 'hutte', 'tronc-creux', 'souche-geante', 'champi-violet', 'wagonnet', 'mine', 'forge', 'arche-fleurie', 'grille', 'grille-ouverte', 'tombes', 'arbre-mort'];
// Le dessin est fait à 1,5 fois la taille en jeu : on le ramène (le portail un peu moins, ses piliers sur la clôture).
function shrink(img, x0, y0, w, h, k) {
  const W = Math.round(w * k), H = Math.round(h * k), px = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [ax, bx, ay, by] = [x / k, Math.min(w, (x + 1) / k), y / k, Math.min(h, (y + 1) / k)];
    const seen = new Map();
    let solid = 0, all = 0;
    for (let v = Math.floor(ay); v < by; v++) for (let u = Math.floor(ax); u < bx; u++) {
      const area = (Math.min(u + 1, bx) - Math.max(u, ax)) * (Math.min(v + 1, by) - Math.max(v, ay));
      const c = img.at(x0 + u, y0 + v);
      all += area;
      if (!c[3]) continue;
      solid += area;
      // (Les contours sombres comptent un peu plus : sinon ils s'effacent.)
      const key = c.readUInt32BE(0);
      seen.set(key, (seen.get(key) ?? 0) + area * (c[0] + c[1] + c[2] < 200 ? 1.35 : 1));
    }
    if (solid * 2 < all) continue;
    px.writeUInt32BE([...seen].sort((p, q) => q[1] - p[1])[0][0], (y * W + x) * 4);
  }
  return { W, H, at: (x, y) => px.subarray((y * W + x) * 4, (y * W + x) * 4 + 4) };
}
const parts = [];
for (const id of ids) {
  const img = read(id);
  let cuts = [[0, img.W]];
  if (id === 'tombes') {
    const used = Array.from({ length: img.W }, (_, x) => Array.from({ length: img.H }, (_, y) => img.at(x, y)[3]).some(Boolean));
    cuts = [];
    for (let x = 0; x < img.W; x++) if (used[x] && !used[x - 1]) { let e = x; while (used[e]) e++; cuts.push([x, e - x]); }
  }
  cuts.forEach(([x0, w], n) => {
    const small = clean(shrink(img, x0, 0, w, img.H, id === 'grille-ouverte' ? 5 / 6 : 2 / 3), 9);
    parts.push({ id: cuts.length > 1 ? `${id}-${n}` : id, img: small, x0: 0, w: small.W, h: small.H });
  });
}
// Les quatre icebergs de la planche (séparés sur la ligne et la colonne vides), quatre images chacun : il s'enfonce de
// 0, 1, 2, 1 pixel, et l'écume tourne à sa ligne de flottaison.
const big = read('icebergs');
const sheet = clean(shrink(big, 0, 0, big.W, big.H, 2 / 3), 8);
const full = (x0, y0, x1, y1) => { let a = x1, b = y1, c = x0, d = y0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (sheet.at(x, y)[3]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c - a + 1, d - b + 1]; };
const emptiest = (n, count, from, to) => { let best = from; for (let i = from; i < to; i++) if (count(i) < count(best)) best = i; return best; };
const midY = emptiest(0, (y) => Array.from({ length: sheet.W }, (_, x) => sheet.at(x, y)[3] ? 1 : 0).reduce((s, v) => s + v, 0), Math.floor(sheet.H * 0.3), Math.floor(sheet.H * 0.7));
const midX = emptiest(0, (x) => Array.from({ length: sheet.H }, (_, y) => sheet.at(x, y)[3] ? 1 : 0).reduce((s, v) => s + v, 0), Math.floor(sheet.W * 0.3), Math.floor(sheet.W * 0.7));
const bergs = [full(0, 0, midX, midY), full(midX, 0, sheet.W, midY), full(0, midY, midX, sheet.H), full(midX, midY, sheet.W, sheet.H)];
const FOAM = [[233, 245, 249, 255], [134, 206, 235, 255]];
const frames = [];
bergs.forEach(([bx, by, bw, bh], n) => {
  [0, 1, 2, 1].forEach((sink, f) => {
    const w = bw + 8, h = bh + 2, px = Buffer.alloc(w * h * 4);
    for (let y = 0; y < bh - sink; y++) for (let x = 0; x < bw; x++) { const c = sheet.at(bx + x, by + y); if (c[3]) c.copy(px, ((y + sink) * w + x + 4) * 4); }
    // La largeur de sa base, d'où l'écume déborde de trois pixels.
    const low = [];
    for (let y = bh - 6; y < bh; y++) for (let x = 0; x < bw; x++) if (sheet.at(bx + x, by + y)[3]) low.push(x);
    const [l, r] = [Math.min(...low) + 1, Math.max(...low) + 7];
    for (let x = l; x <= r; x++) for (const [row, shift] of [[bh - 1, 0], [bh, 3]]) if ((x + f * 2 + shift) % 8 < (row === bh ? 4 : 5)) Buffer.from(FOAM[row === bh ? 1 : 0]).copy(px, (row * w + x) * 4);
    frames.push({ id: 'iceberg-' + n + '-' + f, w, h, at: (x, y) => px.subarray((y * w + x) * 4, (y * w + x) * 4 + 4) });
  });
});
const ICE_Y = 128, ICE_H = Math.max(...frames.map((p) => p.h));
const H = ICE_Y + ICE_H, W = Math.max(parts.reduce((s, p) => s + p.w + 2, 0), frames.reduce((s, p) => s + p.w + 2, 0));
const out = Buffer.alloc((W * 4 + 1) * H);
let ox = 0;
for (const p of parts) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.img.at(p.x0 + x, y).copy(out, y * (W * 4 + 1) + 1 + (ox + x) * 4);
  console.log(p.id, `x=${ox} w=${p.w} h=${p.h}`);
  ox += p.w + 2;
}
let fx = 0;
for (const p of frames) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.at(x, y).copy(out, (ICE_Y + y) * (W * 4 + 1) + 1 + (fx + x) * 4);
  console.log(p.id, 'x=' + fx + ' y=' + ICE_Y + ' w=' + p.w + ' h=' + p.h);
  fx += p.w + 2;
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6;
fs.writeFileSync('public/game/assets/valley/gemini.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(out)), chunk('IEND', Buffer.alloc(0))]));
console.log('planche', W, H);
