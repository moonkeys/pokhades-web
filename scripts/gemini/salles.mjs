// Les salles rondes des maisons, une image par habitat (sol et mur, sans meubles). `node scripts/gemini/salles.mjs` imprime les
// demandes en JSON. Le Jardin a servi d'essai ; les dix-sept autres sont demandées sur son modèle.
const SALLES = {
  grass: ['Jardin', 'sol de terre battue claire avec de grandes dalles de pierre rondes, mousse et petites fleurs au pied du mur', 'mur de rondins clairs couverts de lierre, deux petites fenêtres rondes à volets verts'],
  flying: ['Perchoir', 'plancher de bois pâle avec quelques plumes', 'paroi de branches tressées comme un nid, deux ouvertures sur le ciel bleu'],
  water: ['Lagon', 'sable clair avec des coquillages et une petite flaque d’eau turquoise au bord', 'paroi de coquillage nacré rose pâle, deux hublots sur la mer'],
  bug: ['Sous-bois', 'tapis de mousse verte avec des feuilles tombées', 'paroi de bois moussu et de grandes feuilles'],
  steel: ['Mine de fer', 'plaques de métal rivetées gris bleu', 'mur de pierre renforcé de poutres d’acier, deux lampes de mineur'],
  fighting: ['Tatami', 'tatamis de paille à bordure sombre', 'mur de dojo, panneaux de papier blanc et poutres de bois rouge'],
  ice: ['Banquise', 'neige tassée et plaques de glace bleu pâle', 'mur en blocs de neige d’igloo'],
  normal: ['Pâturage', 'plancher de ferme en larges planches brunes avec un peu de paille', 'mur de grange en bois, deux fenêtres à carreaux'],
  poison: ['Marais', 'sol de tourbe sombre avec de petites flaques violettes', 'intérieur d’un champignon géant violet, parois à lamelles'],
  ground: ['Dune', 'sable ocre lissé avec des motifs ratissés', 'paroi de toile de tente ocre tendue sur des piquets de bois'],
  electric: ['Centrale', 'dalles de métal gris avec une bande jaune et noire tout autour', 'paroi de tôle jaune, câbles et deux voyants'],
  fire: ['Coulée de lave', 'basalte noir avec de fines fissures orange lumineuses', 'mur de roche volcanique sombre'],
  psychic: ['Sanctuaire', 'sol violet sombre avec un grand cercle d’étoiles', 'tentures violettes étoilées de yourte'],
  fairy: ['Fontaine', 'sol rose pâle semé de pétales', 'paroi faite de grands pétales roses'],
  ghost: ['Cimetière', 'dalles de pierre grise fendues', 'mur de mausolée en pierre grise, deux niches à bougies'],
  rock: ['Éboulis', 'sol de roche brune irrégulière avec des cailloux au bord', 'paroi de gros blocs de roche'],
  dark: ['Falaise', 'dalles de pierre noire avec un croissant de lune au centre', 'mur de pierre noire, deux lanternes rouges'],
  dragon: ['Nid du dragon', 'dalles de pierre bleu nuit avec un grand cercle doré au centre', 'mur de pierre à piliers et ornements d’or'],
};
export const PROMPTS = Object.entries(SALLES).map(([id, [name, floor, wall]]) => ({
  id,
  prompt: `Intérieur vide d'une hutte ronde en pixel art pour un RPG, habitat « ${name} ». Exactement la même forme, le même cadrage, la même taille et la même porte que la salle ronde du Jardin précédente ; seuls les matériaux changent. Direction artistique Pokémon Essentials, intérieurs de maisons Game Boy Advance : grands aplats nets, très peu de détails, 2 à 3 tons par matière, gros motifs simples, contour sombre, aucun dégradé, aucun flou. Le mur : ${wall}, visible sur la moitié haute du cercle, et réduit à un simple rebord bas sur la moitié basse, avec une ouverture de porte et un paillasson tout en bas au milieu. Le sol : ${floor}, motif calme et régulier qui laisse les meubles bien lisibles. Aucun meuble, aucun objet, aucun animal, aucune créature, aucun personnage, aucun texte. Fond transparent autour du cercle.`,
}));
console.log(JSON.stringify(PROMPTS.filter((p) => p.id !== 'grass')));
