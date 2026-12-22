// Les maisons : lit les images sorties de la page Gemini (« @@PLANCHE@@nom|transparence|base64@@END@@ » dans le fichier de
// résultat passé en argument), les range en PNG dans .cache/gemini/planches/, puis monte public/game/assets/valley/maisons.png
// (les 18 façades et les 18 salles rondes) et écrit leurs rectangles dans src/world/maisons.json.
// usage : node scripts/gemini/maisons.mjs <résultat.txt>
import fs from 'node:fs';
import { png, pieces, shrink, save, flatten } from './image.mjs';
import { PROMPTS } from './facades.mjs';

fs.mkdirSync('.cache/gemini/planches', { recursive: true });
const images = new Map([...process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8')).join('').matchAll(/@@PLANCHE@@([a-z0-9:-]+)\|\d+\|([A-Za-z0-9+/=]+)@@END@@/g)].map((m) => [m[1], Buffer.from(m[2], 'base64')]));
for (const [id, buf] of images) fs.writeFileSync(`.cache/gemini/planches/${id.replace(':', '-')}.png`, buf);
console.log([...images.keys()].join(' '));

const W = 1740, placed = [], rects = { fronts: {} };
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
  cut.forEach((p, i) => { rects.fronts[types[i]] = place(flatten(shrink(p, Math.min(66 / p.W, 62 / p.H)), 9)); });
}
// Les salles rondes : celle du Jardin (l'essai), puis les dix-sept autres, à la même largeur.
rects.salles = {};
for (const [id, buf] of images) {
  const type = id === 'salle-grass' ? 'grass' : id.startsWith('salle:') ? id.slice(6) : null;
  if (!type) continue;
  const room = pieces(png(buf), 1, 1)[0];
  rects.salles[type] = place(flatten(shrink(room, 288 / room.W), 14, false));
}
const H = y + row, sheet = Buffer.alloc(W * H * 4);
for (const [p, px, py] of placed) for (let v = 0; v < p.H; v++) p.px.copy(sheet, ((py + v) * W + px) * 4, v * p.W * 4, (v + 1) * p.W * 4);
save('public/game/assets/valley/maisons.png', W, H, sheet);
fs.writeFileSync('src/world/maisons.json', JSON.stringify(rects) + '\n');
console.log('planche', W, H, 'salles', Object.entries(rects.salles).map(([t, r]) => t + ' ' + r[2] + '×' + r[3]).join(', '), Object.entries(rects.fronts).map(([t, r]) => t + ' ' + r[2] + '×' + r[3]).join(', '));
