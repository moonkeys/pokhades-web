import { CHAMPIONS } from '../data/champions';
import { BIOME_IDS, FAUNA, LEGENDARY_SPECIES, STARTER_IDS } from '../data/species';
import { BUILDINGS, BUNKS, CS_LIST, RESOURCE_IDS, UPGRADES } from '../meta/catalog';
import { MATERIALS, NECTARS } from '../meta/crafting';
import { HABITATS } from '../meta/habitats';
import { addMon, isBaseForm, markSeen, ownsSpecies, type Save } from '../meta/save';
import { STATIONS, type Station } from '../run/camp';

// « Tout débloquer » au panneau de test (13 décembre 2026, demande du joueur : « un bouton pour tout
// débloquer, comme ça, dès que je me connecte, j'ai déjà tout débloqué et je me fais pas chier à
// redébloquer tout à chaque fois »). Au panneau de test, section « Repaire (tests) », que le jeu publié
// garde aussi (ui/panel.ts) ; chargé à part (main.ts, import dynamique). Ce que la progression gagne,
// d'un coup :
// - de quoi tout acheter : Baies, ressources, Éclats, matériaux de l'atelier et nectars ;
// - le Repaire entier : tous les aménagements, prêts tout de suite (comme bâtis avant la dernière
//   run, Save.builtAt), tous les lits superposés, les dix-huit habitats du vallon, chaque
//   amélioration au plus haut, toutes les CS ;
// - tous les Pokémon qu'on peut libérer : les formes de base de la faune de chaque biome et les
//   starters, chacun libéré une fois (au Repaire, sans passer par la file d'attente), et vus ;
// - la carte du monde : tous les biomes visités, tous les champions rencontrés et vaincus (la Route
//   Victoire s'ouvre) ;
// - les présentations des gardiens du Repaire, déjà faites.
// Rien n'est retiré : l'équipe, les individus déjà libérés et leurs niveaux restent.

/** Ce qu'on garde au moins après « Tout débloquer ». */
const RICH = { baies: 99_999, resources: 9_999, shards: 999, materials: 20, nectars: 5 };

/** Débloque tout dans `save` ; rend le nombre de Pokémon libérés en plus. */
export function unlockAll(save: Save): number {
  save.started = true;
  save.prologue = 'done';
  save.baies = Math.max(save.baies, RICH.baies);
  for (const r of RESOURCE_IDS) save.resources[r] = Math.max(save.resources[r] ?? 0, RICH.resources);
  save.shards = Math.max(save.shards, RICH.shards);
  for (const id of Object.keys(MATERIALS)) save.materials[id] = Math.max(save.materials[id] ?? 0, RICH.materials);
  for (const id of Object.keys(NECTARS)) save.materials[id] = Math.max(save.materials[id] ?? 0, RICH.nectars);

  for (const b of BUILDINGS) {
    if (!save.built.includes(b.id)) save.built.push(b.id);
    // Prêt tout de suite : un aménagement bâti pendant la run en cours attend la suivante (catalog.ts).
    save.builtAt[b.id] = Math.min(save.builtAt[b.id] ?? -1, save.runs - 1);
  }
  save.bunks = BUNKS.length;
  save.habitats = HABITATS.map((h) => h.type);
  for (const u of UPGRADES) save.upgrades[u.id] = u.max;
  save.cs = CS_LIST.map((c) => c.id);

  // Les Pokémon : chaque forme de base de la faune, libérée dans son biome, et les starters.
  let added = 0;
  const free = (species: number, origin: string) => {
    markSeen(save, species);
    if (ownsSpecies(save, species)) return;
    addMon(save, species, origin);
    added++;
  };
  for (const id of STARTER_IDS) free(id, 'starter');
  for (const biome of BIOME_IDS) for (const id of FAUNA[biome]) if (isBaseForm(id) && !LEGENDARY_SPECIES.includes(id)) free(id, biome);
  // Une équipe, s'il n'y en a pas (une sauvegarde neuve) : le premier starter.
  if (!save.team.length) {
    const first = Object.values(save.mons).find((m) => m.species === STARTER_IDS[0]);
    if (first) save.team = [first.uid];
  }

  for (const b of BIOME_IDS) if (!save.visited.includes(b)) save.visited.push(b);
  for (const c of Object.values(CHAMPIONS)) {
    if (!save.met.includes(c.name)) save.met.push(c.name);
    if (!save.beaten.includes(c.name)) save.beaten.push(c.name);
  }
  for (const s of Object.keys(STATIONS) as Station[]) if (!save.intros.includes(s)) save.intros.push(s);
  return added;
}
