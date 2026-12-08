// Recalcule src/data/types.json : les types de chaque espèce et forme dont le projet a la fiche
// PokéAPI (public/game/data/pokeapi/pokemon/<id>.json), dans l'ordre de la fiche. Les habitats du
// vallon (src/meta/habitats.ts) les lisent sans attendre le chargement de la fiche : le niveau de
// départ d'un Pokémon (meta/save.ts, startLevel) en dépend, et il se calcule partout, d'un coup.
//
//   npx tsx scripts/build-types.ts      (après import-assets, quand de nouvelles espèces arrivent)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(WEB, 'public/game/data/pokeapi/pokemon');
const out: Record<number, string[]> = {};
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const types = (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { types?: string[] }).types;
  if (types?.length) out[Number(f.slice(0, -5))] = types;
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => Number(a) - Number(b)));
fs.writeFileSync(path.join(WEB, 'src/data/types.json'), JSON.stringify(sorted));
console.log(`${Object.keys(sorted).length} espèces`);
