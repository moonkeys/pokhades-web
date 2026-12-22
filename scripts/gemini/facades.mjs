// Les façades des maisons, une par habitat, en deux planches de neuf. `node scripts/gemini/facades.mjs` imprime les demandes.
// Elles iront dans HOUSE_FRONTS (src/world/houses.ts), au gabarit de GEMINI_ART.hut (64 × 57 px).
const FACADES = [
  [['flying', 'un grand nid couvert de branches et de plumes'], ['water', 'une maison en coquillage géant'], ['bug', 'une cabane ronde sous une grosse feuille, murs de mousse'],
    ['grass', 'une hutte ronde fleurie au toit de lierre'], ['steel', 'une cabane de pierre et de tôle rivetée'], ['fighting', 'un petit dojo au toit de tuiles'],
    ['ice', 'un igloo'], ['normal', 'une grange basse en bois à toit rouge'], ['poison', 'un champignon violet creux']],
  [['ground', 'une tente de toile ocre'], ['electric', 'un abri de métal jaune à antenne'], ['fire', 'une hutte de basalte fissuré aux fentes orange'],
    ['psychic', 'une yourte violette étoilée'], ['fairy', 'une maison faite de grands pétales roses'], ['ghost', 'un petit mausolée gris'],
    ['rock', 'un abri de gros blocs de roche'], ['dark', 'une cabane de pierre noire à lanterne rouge'], ['dragon', 'un antre de pierre à cornes et ornements d’or']],
];
export const PROMPTS = FACADES.map((list, n) => ({
  id: `facades-${n + 1}`,
  types: list.map(([t]) => t),
  prompt: `Planche de 9 petites maisons en pixel art pour un RPG vu de trois quarts haut, sur 3 colonnes et 3 rangées, bien séparées par un large vide. Strictement la direction artistique du tileset Pokémon Essentials : contour sombre coloré, aplats nets, 2 à 3 tons par matière, peu de détails, aucun dégradé, aucun flou. Chaque maison est vue de face, silhouette ronde et basse, un peu plus large que haute, avec sa porte au milieu en bas, toutes à la même échelle et de la même taille. Dans l'ordre, de gauche à droite puis de haut en bas : ${list.map(([, d], i) => `${i + 1}. ${d}`).join(' ; ')}. Sans sol, sans ombre, sans personnage, sans texte. Fond transparent.`,
}));
console.log(JSON.stringify(PROMPTS));
