// Les demandes des planches de décor, lues dans ASSETS-GEMINI.md. `node scripts/gemini/planches.mjs` les imprime en JSON.
import { readFileSync } from 'node:fs';

const md = readFileSync(new URL('../../ASSETS-GEMINI.md', import.meta.url), 'utf8').replace(/\r/g, '');
const section = md.split(/^## /m).find((s) => s.startsWith('À générer maintenant'));
const parts = section.split(/^### /m).slice(1);
const quote = (s) => s.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, '')).join(' ').replace(/\*\*/g, '');
const common = quote(parts.find((p) => p.startsWith('La consigne commune')));
export const PROMPTS = parts.flatMap((p) => {
  const id = p.match(/\(`([a-z-]+)\.png`\)/)?.[1];
  return id ? [{ id, prompt: `${common} ${quote(p)}` }] : [];
});
console.log(JSON.stringify(PROMPTS));
