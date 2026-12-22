// Les maisons : lit les images sorties de la page Gemini (« @@PLANCHE@@nom|transparence|base64@@END@@ » dans le fichier de
// résultat passé en argument), les range en PNG dans .cache/gemini/planches/, puis monte public/game/assets/valley/maisons.png
// (les 18 façades et la salle ronde du Jardin) et écrit leurs rectangles dans src/world/maisons.json.
// usage : node scripts/gemini/maisons.mjs <résultat.txt>
import fs from 'node:fs';
import { png, pieces, shrink, save } from './image.mjs';
import { PROMPTS } from './facades.mjs';

fs.mkdirSync('.cache/gemini/planches', { recursive: true });
const images = new Map([...fs.readFileSync(process.argv[2], 'utf8').matchAll(/@@PLANCHE@@([a-z0-9-]+)\|\d+\|([A-Za-z0-9+/=]+)@@END@@/g)].map((m) => [m[1], Buffer.from(m[2], 'base64')]));
for (const [id, buf] of images) fs.writeFileSync(`.cache/gemini/planches/${id}.png`, buf);
console.log([...images.keys()].join(' '));

const W = 1024, placed = [], rects = { fronts: {} };
let [x, y, row] = [0, 0, 0];
const place = (img) => {
  if (x + img.W > W) { x = 0; y += row + 1; row = 0; }
  const r = [x, y, img.W, img.H];
  placed.push([img, x, y]);
  x += img.W + 1; row = Math.max(row, img.H);
  return r;
};
for (const { id, types } of PROMPTS) {
  const cut = pieces(png(images.get(id)), 3, 3);
  cut.forEach((p, i) => { rects.fronts[types[i]] = place(shrink(p, Math.min(66 / p.W, 62 / p.H))); });
}
const room = pieces(png(images.get('salle-grass')), 1, 1)[0];
rects.grass = place(shrink(room, 288 / room.W));
const H = y + row, sheet = Buffer.alloc(W * H * 4);
for (const [p, px, py] of placed) for (let v = 0; v < p.H; v++) p.px.copy(sheet, ((py + v) * W + px) * 4, v * p.W * 4, (v + 1) * p.W * 4);
save('public/game/assets/valley/maisons.png', W, H, sheet);
fs.writeFileSync('src/world/maisons.json', JSON.stringify(rects) + '\n');
console.log('planche', W, H, 'salle', rects.grass.slice(2).join('×'), Object.entries(rects.fronts).map(([t, r]) => t + ' ' + r[2] + '×' + r[3]).join(', '));
