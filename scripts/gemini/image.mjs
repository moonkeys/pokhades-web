// Lire, découper, réduire et écrire les PNG des planches Gemini.
import fs from 'node:fs';
import zlib from 'node:zlib';

export const png = (buf) => {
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

/** Les objets d'une planche : les taches opaques, rangées par case d'une grille de `cols` × `rows`. */
export function pieces({ W, H, px }, cols = 4, rows = 2) {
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
  // Chaque tache va à la case de son centre.
  const cells = Array.from({ length: cols * rows }, () => []);
  for (const b of blobs) if (b.n > 12) cells[Math.min(rows - 1, (((b.y0 + b.y1) / 2 / H) * rows) | 0) * cols + Math.min(cols - 1, (((b.x0 + b.x1) / 2 / W) * cols) | 0)].push(b);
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
export function shrink({ W: w, H: h, px }, k) {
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

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
export const save = (file, W, H, px) => {
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

/**
 * La version « aplats et contour net » choisie par le joueur (22 décembre 2026) : médiane de la teinte, `K` couleurs au plus,
 * les points isolés fondus dans leurs voisins, un peu plus de contraste, et (`outline`) un pixel de bord assombri.
 */
export function flatten({ W, H, px }, K = 8, outline = true) {
  const solid = [];
  for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 127) solid.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
  if (!solid.length) return { W, H, px };
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const nearest = (p, cen) => cen.reduce((best, c, n) => (d2(p, c) < d2(p, cen[best]) ? n : best), 0);
  const sample = solid.filter((_, i) => i % Math.ceil(solid.length / 4000) === 0);
  let cen = [sample[0]];
  while (cen.length < K) cen.push(sample.reduce((far, p) => (d2(p, cen[nearest(p, cen)]) > d2(far, cen[nearest(far, cen)]) ? p : far), sample[0]));
  for (let it = 0; it < 8; it++) {
    const s = cen.map(() => [0, 0, 0, 0]);
    for (const p of sample) { const t = s[nearest(p, cen)]; t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; t[3]++; }
    cen = cen.map((c, n) => (s[n][3] ? [0, 1, 2].map((z) => s[n][z] / s[n][3]) : c));
  }
  let idx = Array.from({ length: W * H }, (_, i) => (px[i * 4 + 3] > 127 ? nearest([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], cen) : -1));
  const at = (l, x, y) => (x >= 0 && y >= 0 && x < W && y < H ? l[y * W + x] : -1);
  for (let pass = 0; pass < 2; pass++) {
    const next = idx.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const mine = idx[y * W + x];
      if (mine < 0) continue;
      const n = new Map();
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const k = at(idx, x + u, y + v); if (k >= 0) n.set(k, (n.get(k) ?? 0) + 1); }
      if (n.get(mine) <= 2) next[y * W + x] = [...n].sort((a, b) => b[1] - a[1])[0][0];
    }
    idx = next;
  }
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (idx[y * W + x] < 0) continue;
    let col = cen[idx[y * W + x]].map((v) => Math.max(0, Math.min(255, Math.round((v - 128) * 1.08 + 134))));
    if (outline && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => at(idx, x + u, y + v) < 0)) col = col.map((v, z) => Math.round(v * (z === 2 ? 0.55 : 0.45)));
    out.set([...col, 255], (y * W + x) * 4);
  }
  return { W, H, px: out };
}

/** Ce que l'ombre ajoute autour d'un meuble, de chaque côté et sous son pied (world/houses.ts en tient compte). */
export const SHADE = 4;
/**
 * L'ombre d'un meuble, peinte dans son image (les salles rondes sont un objet : une ombre cuite au sol passerait dessous) :
 * un ovale gris plat sous son pied, un peu décalé à droite, comme celles du tileset.
 */
export function shade({ W, H, px }) {
  let [left, right, foot] = [W, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) {
    foot = Math.max(foot, y);
    if (y >= H * 0.45) [left, right] = [Math.min(left, x), Math.max(right, x)];
  }
  const w = W + SHADE * 2, h = H + SHADE, out = Buffer.alloc(w * h * 4);
  const [cx, rx, ry] = [(left + right) / 2 + SHADE + 2, (right - left) / 2 + 1, Math.max(3, Math.min(7, H * 0.13))];
  const cy = foot - ry * 0.45;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) out.set([14, 24, 26, 92], (y * w + x) * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) px.copy(out, (y * w + x + SHADE) * 4, (y * W + x) * 4, (y * W + x) * 4 + 4);
  return { W: w, H: h, px: out };
}

/**
 * Quatre images pour un meuble qui vit : `feu` (les flammes orange vacillent), `flamme-bleue`, `bulles` (elles montent de
 * son milieu), `eclats` (des étoiles s'allument tour à tour), `lucioles`. Rien ne bouge d'autre.
 */
export function animate(src, kind) {
  // (Les bulles sortent par le haut : de la place au-dessus.)
  const top = kind === 'bulles' ? 8 : 0;
  const W = src.W, H = src.H + top, base = Buffer.alloc(W * H * 4);
  src.px.copy(base, top * W * 4);
  const hot = (i) => base[i + 3] === 255 && (kind === 'flamme-bleue' ? base[i + 2] > 170 && base[i] < 170 && base[i + 1] > 100 : base[i] > 190 && base[i + 1] > 90 && base[i + 2] < 130);
  const tint = kind === 'flamme-bleue' ? [190, 240, 255, 255] : [255, 226, 120, 255];
  return [0, 1, 2, 3].map((f) => {
    const px = Buffer.from(base);
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) px.set(c, (y * W + x) * 4); };
    if (kind === 'feu' || kind === 'flamme-bleue') {
      for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (!hot(i)) continue;
        if ((x * 3 + y + f * 5) % 7 < 2) set(x, y, tint);
        if (!hot(i - W * 4) && (x + f) % 3 === 0) { set(x, y - 1, tint); if ((x + f) % 2) set(x, y - 2, tint); }
      }
    }
    if (kind === 'bulles') for (const [dx, lag, big] of [[-6, 0, 1], [1, 2, 0], [6, 1, 1], [-2, 3, 0]]) {
      const t = (f + lag) % 4, x = (W >> 1) + dx + (t % 2), y = top + 6 - t * 4;
      const c = [214, 246, 236, 255];
      set(x, y, c);
      if (big && t < 3) { set(x + 1, y, c); set(x, y + 1, c); set(x + 1, y + 1, [140, 200, 196, 255]); }
    }
    if (kind === 'eclats') for (const [u, v, lag] of [[0.3, 0.2, 0], [0.68, 0.34, 1], [0.45, 0.55, 2], [0.6, 0.14, 3]]) {
      const t = (f + lag) % 4;
      if (t > 1) continue;
      const x = Math.round(u * W), y = Math.round(v * H), c = [255, 250, 214, 255];
      set(x, y, c);
      if (t === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + a, y + b, c);
    }
    if (kind === 'lucioles') for (const [u, v, lag] of [[0.32, 0.42, 0], [0.62, 0.55, 1], [0.48, 0.3, 2]]) {
      const t = (f + lag) % 4, x = Math.round(u * W) + [0, 1, 1, 0][t], y = Math.round(v * H) + [0, 0, -1, -1][t];
      set(x, y, [250, 255, 150, 255]);
      if (t % 2) set(x + 1, y, [190, 220, 90, 255]);
    }
    return { W, H, px };
  });
}
