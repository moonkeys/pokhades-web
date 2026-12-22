// Reconstruit un PNG (fond transparent) depuis la grille compacte lue dans la page Gemini.
// usage : node scripts/gemini/grid2png.mjs <sortie.png> <zoom> < grille.json   ({pal:"rrggbb ...", rows:"..."})
import fs from 'node:fs';
import zlib from 'node:zlib';
const [out, zoomArg] = process.argv.slice(2);
const zoom = Number(zoomArg ?? 1);
// Deux entrées : un JSON sur stdin, ou --log <journal.jsonl> <id> (dernière grille « @@GRID@@id|palette|l1/l2@@END@@ » de la session).
const li = process.argv.indexOf('--log');
let pal, rows;
if (li > 0) {
  const [log, id] = process.argv.slice(li + 1);
  const re = new RegExp('@@GRID@@' + id + '\\|([0-9a-f ]+)\\|([.0-9a-v/]+)@@END@@', 'g');
  const m = [...fs.readFileSync(log, 'utf8').matchAll(re)].pop();
  if (!m) throw new Error('grille introuvable : ' + id);
  pal = m[1]; rows = m[2].replaceAll('/', '\n');
} else ({ pal, rows } = JSON.parse(fs.readFileSync(0, 'utf8')));
const colors = pal.split(' ').map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
const ch = '0123456789abcdefghijklmnopqrstuv';
const lines = rows.split('\n');
const W = lines[0].length * zoom, H = lines.length * zoom;
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  for (let x = 0; x < W; x++) {
    const c = lines[Math.floor(y / zoom)][Math.floor(x / zoom)];
    const o = y * (W * 4 + 1) + 1 + x * 4;
    if (c === '.') continue;
    const col = colors[ch.indexOf(c)];
    raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]; raw[o + 3] = 255;
  }
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('écrit', out, W + '×' + H);
