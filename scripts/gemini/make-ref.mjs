// Planche de référence DA : le début du tileset Essentials « Outside » (bande de 256 px de large),
// replié en 4 colonnes de 1024 px de haut pour que Gemini ne le réduise pas en un trait illisible.
import fs from 'node:fs';
import zlib from 'node:zlib';

const buf = fs.readFileSync('public/game/assets/essentials/tilesets/Outside.png');
let p = 8, ihdr, plte, trns; const idat = [];
while (p < buf.length) {
  const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
  if (type === 'IHDR') ihdr = data; else if (type === 'PLTE') plte = data; else if (type === 'tRNS') trns = data; else if (type === 'IDAT') idat.push(data);
  p += 12 + len;
}
const W = ihdr.readUInt32BE(0), H = ihdr.readUInt32BE(4), depth = ihdr[8], ct = ihdr[9];
const ch = { 2: 3, 3: 1, 6: 4 }[ct];
if (!ch || ihdr[12] || (depth !== 8 && !(ct === 3 && depth === 4))) throw new Error('PNG non géré ' + ct + '/' + depth);
const stride = Math.ceil(W * ch * depth / 8), bpp = Math.max(1, ch * depth / 8);
const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(stride * H);
for (let y = 0; y < H; y++) {
  const f = raw[y * (stride + 1)];
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = y && x >= bpp ? px[(y - 1) * stride + x - bpp] : 0;
    const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
    const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    px[y * stride + x] = raw[y * (stride + 1) + 1 + x] + pred;
  }
}
const rgba = (x, y) => {
  if (ct === 3) {
    const i = depth === 8 ? px[y * stride + x] : (px[y * stride + (x >> 1)] >> (x % 2 ? 0 : 4)) & 15;
    return [plte[i * 3], plte[i * 3 + 1], plte[i * 3 + 2], trns && i < trns.length ? trns[i] : 255];
  }
  const o = y * stride + x * ch;
  return [px[o], px[o + 1], px[o + 2], ch === 4 ? px[o + 3] : 255];
};
const COL = 1024, OW = W * 4, out = Buffer.alloc((OW * 4 + 1) * COL);
for (let y = 0; y < COL; y++) for (let x = 0; x < OW; x++) {
  const sy = Math.floor(x / W) * COL + y;
  if (sy >= H) continue;
  out.set(rgba(x % W, sy), y * (OW * 4 + 1) + 1 + x * 4);
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const h = Buffer.alloc(13); h.writeUInt32BE(OW, 0); h.writeUInt32BE(COL, 4); h[8] = 8; h[9] = 6;
fs.mkdirSync('.cache/gemini/ref', { recursive: true });
fs.writeFileSync('.cache/gemini/ref/essentials.png', Buffer.concat([buf.subarray(0, 8), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(out)), chunk('IEND', Buffer.alloc(0))]));
console.log('ok', W, H, ct, depth);
