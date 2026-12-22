// Les planches de meubles des maisons, une par habitat. `node scripts/gemini/interieurs.mjs` imprime les demandes en JSON.
const HABITATS = {
  flying: ['Perchoir', 'maison dans les nuages, bois clair et plumes', 'lit-nid de plumes, perchoir en bois, girouette, coffre tressé, tapis bleu ciel rond, étagère à plumes, lanterne suspendue, fauteuil en osier'],
  water: ['Lagon', 'cabane de plage en bambou', 'hamac, aquarium, table en rondins, tabouret en tonneau, étagère de coquillages, tapis bleu à vagues, coffre de pêcheur avec filet, lampe en coquillage'],
  bug: ['Sous-bois', 'maison de mousse dans la forêt', 'lit en feuille géante, table en souche, tabouret champignon, étagère en écorce, hamac de soie, bocal à lucioles, tapis de mousse, pot de miel'],
  grass: ['Jardin', 'maison de jardinier fleurie', 'lit-fleur, table de rempotage, pots de fleurs empilés, arrosoir et outils, bibliothèque de graines, tapis feuille, fauteuil en lierre, grande plante en pot'],
  steel: ['Mine de fer', 'maison de mineur en métal et planches', 'établi avec enclume, poêle en fonte, caisses de minerai, lit à cadre de fer, étagère d’outils, lampe de mineur, table métallique, casier rouillé'],
  fighting: ['Tatami', 'maison de dojo japonaise', 'futon, table basse avec théière, sac de frappe, râtelier de bâtons, paravent, rouleau calligraphié, haltères, coussin de méditation'],
  ice: ['Banquise', 'igloo chaleureux', 'lit en fourrure, poêle à bois allumé, table de glace, tabouret en bloc de glace, coffre givré, tapis de fourrure blanche, étagère de glace avec bocaux, lanterne bleue'],
  normal: ['Pâturage', 'ferme en bois', 'lit à couverture en patchwork, table à nappe à carreaux, chaise paillée, botte de foin, bidon de lait, buffet de cuisine, tapis tressé, horloge comtoise'],
  poison: ['Marais', 'cabane de sorcière sur pilotis', 'chaudron bouillonnant, étagère de fioles violettes, lit en roseaux, table tachée avec alambic, tonneau de vase, champignon-lampe violet, tapis de nénuphar, pot à plante carnivore'],
  ground: ['Dune', 'maison du désert en terre cuite', 'natte et coussins, jarres en argile, table basse en grès, tapis à motifs ocre, lampe à huile, étagère creusée avec poteries, cactus en pot, coffre en bois sec'],
  electric: ['Centrale', 'maison d’électricien', 'générateur, table avec écran, étagère d’ampoules, lit métallique jaune et noir, bobine électrique, lampe néon, ventilateur, tapis en caoutchouc rayé'],
  fire: ['Coulée de lave', 'maison en pierre volcanique', 'cheminée allumée, lit en basalte à couverture rouge, table en obsidienne, braséro, étagère de pierres précieuses rouges, tapis rouge et orange, soufflet de forge, tabouret en roche'],
  psychic: ['Sanctuaire', 'maison de voyant', 'boule de cristal sur guéridon, lit à voile mauve, bibliothèque de grimoires, coussin flottant, miroir ovale doré, chandelier, tapis à étoiles, colonne avec cristal violet'],
  fairy: ['Fontaine', 'maison rose de conte', 'lit à baldaquin rose, coiffeuse avec miroir, table à thé avec gâteaux, fauteuil en cœur, petite fontaine d’intérieur, vase de roses, tapis rond rose, étagère de peluches'],
  ghost: ['Cimetière', 'manoir hanté', 'lit en cercueil ouvert, chandelier à bougies violettes, vieille armoire grinçante, fauteuil déchiré, horloge arrêtée, portrait au mur, table couverte d’un drap, toile d’araignée et bougies'],
  rock: ['Éboulis', 'maison troglodyte', 'lit en pierre avec fourrure, table en dalle de roche, tabouret en rocher, étagère creusée de fossiles, foyer de pierres, stalagmite-lampe, coffre en pierre, collection de cristaux sur socle'],
  dark: ['Falaise', 'repaire sombre de la lune', 'lit noir à liseré rouge, bureau avec bougie, bibliothèque noire, fauteuil à haut dossier, lanterne rouge, tapis croissant de lune, coffre cadenassé, télescope'],
  dragon: ['Nid du dragon', 'salle de dragon en pierre et or', 'grand nid-lit de paille avec œuf, tas de pièces d’or, coffre au trésor, table en pierre sculptée, bannière avec dragon, braséro à flamme bleue, étagère de reliques, trône en pierre'],
};
export const PROMPTS = Object.entries(HABITATS).map(([id, [name, house, items]]) => ({
  id,
  name,
  prompt: `Planche de 8 meubles en pixel art pour l'intérieur d'une ${house}, habitat « ${name} ». Direction artistique Pokémon Essentials, intérieurs de maisons Game Boy Advance : vue de dessus en trois quarts, contour sombre, aplats nets, détail moyen. Les 8 objets, bien séparés, en grille de 4 colonnes sur 2 lignes : ${items}. Aucun sol, aucun mur, aucun texte, aucune ombre portée large, fond transparent.`,
}));
console.log(JSON.stringify(PROMPTS));
