// Les salles rondes des maisons, une image par habitat (sol et mur, sans meubles). `node scripts/gemini/salles.mjs` imprime les
// demandes en JSON. L'essai d'abord : le Jardin ; les autres habitats quand il sera validé.
const SALLES = {
  grass: ['Jardin', 'sol de terre battue claire avec de grandes dalles de pierre rondes, mousse et petites fleurs au pied du mur', 'mur de rondins clairs couverts de lierre, deux petites fenêtres rondes à volets verts'],
};
export const PROMPTS = Object.entries(SALLES).map(([id, [name, floor, wall]]) => ({
  id,
  prompt: `Intérieur vide d'une hutte ronde en pixel art pour un RPG, habitat « ${name} ». Direction artistique Pokémon Essentials, intérieurs de maisons Game Boy Advance : vue de dessus en trois quarts, aplats nets, peu de détails, 2 à 3 tons par matière, contour sombre, aucun dégradé, aucun flou. La salle est un grand cercle légèrement ovale, entier et centré : ${wall}, visible sur la moitié haute du cercle, et réduit à un simple rebord bas sur la moitié basse, avec une ouverture de porte et un paillasson tout en bas au milieu. Sol : ${floor}, motif calme et régulier qui laisse les meubles bien lisibles. Aucun meuble, aucun objet, aucun personnage, aucun texte. Fond transparent autour du cercle.`,
}));
console.log(JSON.stringify(PROMPTS));
