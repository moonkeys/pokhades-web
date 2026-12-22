// Reconstruit tous les PNG du manifeste depuis le journal de session (taille réelle, dans .cache/gemini/raw/)
// et assemble une planche de contrôle ×4 (.cache/gemini/planche.png).
// usage : node scripts/gemini/planche.mjs <journal.jsonl>
import fs from 'node:fs';
import zlib from 'node:zlib';

const log = fs.readFileSync(process.argv[2], 'utf8');
const ids = JSON.parse(fs.readFileSync('scripts/gemini/assets.json', 'utf8')).assets.filter((a) => a.kind === 'sprite').map((a) => a.id);
const ch = '0123456789abcdefghijklmnopqrstuv';
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const png = (file, W, H, rgba) => {
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) rgba.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};

const sprites = [];
for (const id of ids) {
  let m = [...log.matchAll(new RegExp('@@GRID@@' + id + '\\|([0-9a-f ]+)\\|([.0-9a-v/]+)@@END@@', 'g'))].pop();
  let pal = m?.[1], rows = m?.[2].split('/');
  if (!m && id === 'foin') { const j = JSON.parse(fs.readFileSync('.cache/gemini/raw/foin-v3.json', 'utf8')); pal = j.pal; rows = j.rows.split('\n'); }
  if (!pal) { console.log('MANQUE', id); continue; }
  const colors = pal.split(' ').map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const W = Math.max(...rows.map((r) => r.length)), H = rows.length, data = Buffer.alloc(W * H * 4);
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') data.set([...colors[ch.indexOf(c)], 255], (y * W + x) * 4); }));
  png(`.cache/gemini/raw/${id}.png`, W, H, data);
  const uneven = rows.filter((r) => r.length !== W).length;
  console.log(id, W + '×' + H, uneven ? `(${uneven} lignes incomplètes)` : '');
  sprites.push({ W, H, data });
}
const Z = 4, COLS = 5, CELL = 100 * Z, ROWS = Math.ceil(sprites.length / COLS);
const H = 128 * Z, SW = CELL * COLS, SH = H * ROWS, sheet = Buffer.alloc(SW * SH * 4);
for (let i = 0; i < SW * SH; i++) sheet.set([112, 176, 112, 255], i * 4);
sprites.forEach((s, n) => {
  const ox = (n % COLS) * CELL + Math.floor((CELL - s.W * Z) / 2), oy = Math.floor(n / COLS) * H + Math.floor((H - s.H * Z) / 2);
  for (let y = 0; y < s.H * Z; y++) for (let x = 0; x < s.W * Z; x++) {
    const o = (Math.floor(y / Z) * s.W + Math.floor(x / Z)) * 4;
    if (s.data[o + 3]) s.data.copy(sheet, ((oy + y) * SW + ox + x) * 4, o, o + 4);
  }
});
png('.cache/gemini/planche.png', SW, SH, sheet);
