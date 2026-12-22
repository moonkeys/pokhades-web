// Les leçons de Bouldeneu, le savant du Repaire (run/camp.ts, poste
// « Leçons » ; écran : ui/campscreen.ts, renderLore). Toutes les mécaniques
// du jeu, par chapitre, une fiche par notion. Ajout : le jeu Godot n'a pas
// d'encyclopédie.
//
// Les chiffres sont ceux du code au moment de l'écriture (fichier cité en
// commentaire) : qui change une règle doit changer sa fiche. Les types, eux,
// se lisent dans TYPE_CHART (combat/damage.ts) au moment d'ouvrir l'écran.

export interface LoreCard {
  title: string;
  text: string;
  /** Pastille de type à côté du titre. */
  type?: string;
  /** Liseré de la fiche (sinon la couleur du poste). */
  color?: string;
}

export interface LoreChapter {
  id: string;
  title: string;
  /** La phrase du savant en tête du chapitre. */
  intro: string;
  cards: LoreCard[];
}

/** Chapitre des types : ses fiches se construisent à partir de TYPE_CHART (campscreen.ts, typeCards). */
export const TYPES_CHAPTER: LoreChapter = {
  id: 'types',
  title: 'Types',
  intro: 'Le feu brûle la plante, l’eau noie le feu : tout le monde sait ça. Mais sais-tu ce que le Spectre fait au Normal ? Rien du tout. Pas de bonus de même type ici (pas de STAB) : seule compte la cible.',
  cards: [],
};

export const LORE: LoreChapter[] = [
  {
    id: 'combat',
    title: 'Combat',
    intro: 'Un combat se gagne avec les pieds autant qu’avec les crocs. Bouge, frappe, esquive : dans cet ordre, et sans t’arrêter.',
    cards: [
      // input/input.ts, ui/settingsmenu.ts
      { title: 'Les commandes', text: 'Flèches : bouger. Espace : dash. 1 à 4 : attaques, R : ultime, F : Méga-évolution. E : parler, ouvrir, prendre une porte. Tab : changer de Pokémon. C : la fiche de l’équipe. Échap : les réglages, où l’on change les touches.' },
      // combat/attackstate.ts, combat.ts:31
      { title: 'Quatre attaques, quatre recharges', text: 'Chaque emplacement a sa propre recharge, et toutes tournent en même temps : enchaîne-les plutôt que d’en marteler une. Un court verrou (0,34 s) sépare deux attaques. Plus ton Pokémon est rapide, plus ses recharges raccourcissent.' },
      // combat.ts:33-43
      { title: 'Le combo', text: 'Trois coups enchaînés en moins de 1,5 s : le 2ᵉ frappe à ×1,18, le 3ᵉ, le coup final, à ×1,55 et fait vaciller la cible. Pendant un combo, les recharges fondent (×0,42) ; le coup final, lui, recharge un peu plus lentement.' },
      // moves.ts:111-128, combat.ts:736-888
      { title: 'Physique ou spécial', text: 'Physique : tout autour de toi, de près (3 à 5 cases). Spécial : de loin (7 à 11 cases), sur l’ennemi visible le plus proche ; les murs l’arrêtent. Plus c’est puissant, plus ça porte et recharge lentement.' },
      // combat.ts aimPlan, aimedShot (la visée, Combat.aimed)
      { title: 'Viser, dans la tour', text: 'Dans la tour du temple, tes coups s’accrochent à l’ennemi le plus proche à portée (un anneau doré à ses pieds) et le gardent, même si tu t’éloignes : tu peux fuir en tirant. Marche vers un autre ennemi pour changer de cible ; à la manette, le stick droit vise librement. Physique : un arc devant toi, Séisme tout autour. Spécial : un tir s’arrête au premier touché, un rayon traverse, un souffle couvre un cône, une pluie tombe au sol un instant après.' },
      // actor.ts:15-18, combat.ts:69, combat.ts perfectDodge
      { title: 'Le dash', text: 'Un bond où rien ne te touche : on traverse coups et ennemis, en mouvement seulement. Une charge au départ (1,6 s, quatre fois moins au Repaire) ; Alakazam en vend d’autres, certains dons y ajoutent des effets. Attends le dernier moment : partir juste avant qu’un coup frappe (0,3 s), ou le traverser, c’est l’esquive parfaite. Le temps ralentit, la charge revient, et ton prochain coup est critique : l’anneau doré à tes pieds dit combien de temps il te reste pour le placer.' },
      // combat.ts:56-59
      { title: 'Lire les coups ennemis', text: 'Un sauvage prépare son coup une demi-seconde avant de frapper, sur une petite zone : sors-en à pied ou d’un dash. Les champions préparent plus longtemps, mais frappent plus large.' },
      // damage.ts:71-85, pokemon.ts:175-199
      { title: 'Les dégâts', text: 'Niveau, puissance, Attaque contre Défense (ou leurs versions Spé.), puis type, météo et un peu de hasard. Critique : ×1,5 (60 % de chances au plus). L’Esquive fait rater un coup sur deux, au mieux.' },
      // pokemon.ts:8-11, 115-117
      { title: 'Les niveaux', text: 'Un niveau donne des PV et frappe plus fort. Attaque, Défense et Vitesse viennent de l’espèce : objets, dons et capacités de statut les font monter. L’XP va à chaque membre qui a frappé.' },
      // main.ts:405-436, companion.ts
      { title: 'L’équipe et les compagnons', text: 'Tab passe au membre suivant. Ceux que tu ne joues pas se battent seuls à tes côtés : ils te protègent, visent les ennemis affaiblis et esquivent les attaques annoncées au sol. Ils frappent bien moins fort que celui que tu mènes (moitié moins) : c’est lui qui fait le travail, choisis bien qui ouvre la marche.' },
      // main.ts (megaEvolve), data/megas.ts, catalog.ts (mega)
      { title: 'La Méga-évolution', color: '#e85aa8', text: 'Avec le Méga-Anneau (6 Éclats de Champion, chez Alakazam), F fait méga-évoluer le Pokémon que tu joues, s’il a une forme Méga : une fois par salle, jusqu’à la fin de la salle. Il prend les stats et les types de sa forme Méga, grandit et s’entoure d’une aura. Dracaufeu, Mewtwo et quelques autres choisissent entre X et Y. Au Pokédex, le filtre Méga liste les lignées qui en ont une, et leur fiche la nomme.' },
      // main.ts:80-86, 1138-1183
      { title: 'K.O. et relève', text: 'Ton Pokémon tombe : le suivant prend la relève. Un Rappel le relève à moitié de ses PV. Toute l’équipe K.O. : la run s’arrête. Entre deux salles, on ne se soigne pas tout seul.' },
    ],
  },
  {
    id: 'etats',
    title: 'États',
    intro: 'Un coup bien placé fait mal une fois. Un état bien placé fait mal pendant des secondes. Pas de hasard : les coups d’un même type s’accumulent, et au dernier de la série (en moins de 4 s), l’état prend, annoncé en gros. Note bien : un Pokémon déjà atteint ne change pas d’état tant que le premier n’est pas passé.',
    cards: [
      // pokemon.ts:13-24, combat.ts STATUS_BUILD
      { title: 'Brûlure', type: 'fire', text: '7 s. Fait perdre 4,5 % des PV max toutes les 0,9 s. Trois attaques Feu de suite brûlent ; Feu Follet brûle à coup sûr.' },
      { title: 'Poison', type: 'poison', text: '8 s. Fait perdre 6 % des PV max toutes les 0,9 s : le plus cruel. Trois attaques Poison de suite empoisonnent, ou cinq attaques Plante ; Toxik, Poudre Toxik et Vampigraine à coup sûr.' },
      { title: 'Paralysie', type: 'electric', text: '5 s. Divise la vitesse par deux : la cible se traîne. Trois attaques Électrik de suite paralysent ; Cage-Éclair à coup sûr.' },
      { title: 'Gel', type: 'ice', text: '3 s. La cible ne bouge plus et n’attaque plus. Quatre attaques Glace de suite gèlent.' },
      { title: 'Sommeil', type: 'psychic', text: '3 s. Comme le gel : plus un geste. Cinq attaques Psy ou Spectre de suite endorment ; Poudre Dodo, Berceuse et Bâillement une fois sur deux. Un Pokémon de champion dort moitié moins longtemps.' },
      { title: 'Ça marche dans les deux sens', text: 'Les sauvages t’infligent les mêmes états, au même rythme : compte leurs coups, et sors de la série d’un dash. Aucun type n’y est immunisé. Seule Régénération (refresh) les soigne.' },
      // world/weather.ts, combat.ts:465-478
      { title: 'Pluie et soleil', color: '#5aa0e8', text: 'Sous la pluie, l’Eau frappe à ×1,5 et le Feu à ×0,5 ; sous le soleil, c’est l’inverse. Choisis tes attaques selon le ciel.' },
      { title: 'Sable et grêle', color: '#c8a060', text: 'Toutes les 3 s, 3 % des PV max pour tout le monde, sans jamais descendre sous 1 PV. Le sable épargne Roche, Sol et Acier ; la grêle épargne la Glace. Le brouillard, lui, ne fait que gêner la vue. Pas de météo au Repaire, en boutique ni en grotte.' },
    ],
  },
  {
    id: 'capacites',
    title: 'Capacités',
    intro: 'Une attaque sans puissance n’est pas une attaque inutile. Un bon Danse-Lames vaut trois Charge.',
    cards: [
      // moves.ts:25-75, pokemon.ts:60-67, 207-218
      { title: 'Renforcements', text: '8 s sur toi, sans cumul : Danse-Lames et Machination (Attaque ×1,5), Cognobidon (×2), Repli (Défense ×1,5), Mur de Fer (×2), Amnésie (Déf. Spé. ×1,6), Hâte (Vitesse ×1,5), Reflet (Esquive)…' },
      { title: 'Affaiblissements', text: 'Sur les ennemis à portée, pendant 8 s : Rugissement et Charme baissent leur Attaque, Mimi-Queue, Groz’Yeux et Grincement leur Défense, Grimace leur Vitesse, Jet de Sable et Brouillard leur précision (ils ratent plus souvent).' },
      { title: 'Soins et protection', text: 'Soin et Synthèse rendent la moitié des PV, Repos tout, Avale un quart. Abri rend intouchable pendant 1,5 s.' },
      { title: 'États garantis', text: 'Cage-Éclair, Toxik, Feu Follet, Poudre Dodo et leurs cousines frappent l’ennemi le plus proche d’un état à coup sûr (voir le chapitre États).' },
      // run/rewards.ts
      { title: 'Apprendre en run', text: 'Une porte « attaque » propose trois grandes attaques que ton Pokémon peut apprendre (Lance-Flammes, Tonnerre, Surf, Séisme, Psyko…), ou d’améliorer une attaque équipée : +25 % de puissance, quatre fois au plus.' },
      // run/rewards.ts (MOVE_EVOLUTIONS, EVOLVE_AT)
      { title: 'Les attaques qui évoluent', text: 'Renforcée deux fois, une attaque peut évoluer en sa grande sœur, du même type : Pistolet à O devient Hydrocanon, Flammèche Lance-Flammes, Éclair Tonnerre… La carte de renforcement l’annonce.' },
      // combat/combat.ts (weatherMove)
      { title: 'Les attaques de météo', text: 'Danse Pluie, Zénith, Tempête de Sable et Grêle changent le temps de la salle jusqu’à son éclaircie (voir le chapitre États). Danse Pluie et Zénith se vendent chez M. Mime.' },
      // data/abilities.ts
      { title: 'Les talents météo', text: 'Certains Pokémon changent le temps en arrivant : Tarpaud et Kyogre la pluie, Chartor et Groudon le soleil, Tyranocif le sable, Blizzaroi la grêle. Le dernier arrivé l’emporte. La fiche (C) dit qui.' },
      { title: 'Lévitation et contact', text: 'Lévitation (Fantominus, Smogo…) : les attaques Sol ne touchent pas. Frapper au contact un Pokémon à Statik, Corps Ardent ou Point Poison peut paralyser, brûler ou empoisonner. La fiche (C) dit qui.' },
      { title: 'Absorber et se surpasser', text: 'Absorb Eau et Absorb Volt soignent au lieu de blesser ; Torche avale le Feu et renforce ses propres flammes. Les starters (Engrais, Brasier, Torrent) frappent plus fort quand ils sont à bout de forces.' },
      { title: 'Le temps qui porte', text: 'Chlorophylle au soleil, Glissade sous la pluie, Baigne Sable dans la tempête, Chasse-Neige sous la grêle : leur Pokémon attaque et court plus vite. Isograisse amortit Feu et Glace ; Cran fait d’un statut une rage. La fiche (C) dit qui.' },
      { title: 'Les talents d’adresse', text: 'Technicien rend redoutables les petites attaques (puissance 60 au plus). Sniper place des coups critiques plus souvent, et plus durs. Médic Nature se remet deux fois plus vite d’un statut.' },
      { title: 'Intimidation', text: 'Arcanin, Léviator, Luxray, Crocorible, et même Baggiguane font peur : tout adversaire qui s’en approche perd un quart de son Attaque pendant dix secondes, une fois par salle. Méfie-toi des Grahyèna : ça marche aussi contre toi.' },
      // catalog.ts:111-135, meta/weight.ts
      { title: 'CT du tuteur', text: 'M. Mime vend des CT au Repaire, une fois pour toutes : l’attaque s’équipe ensuite à la hutte de Porygon. Gare au poids : une attaque de plus de 40 de puissance pèse dans l’équipe.' },
      // boons.ts:345-348, boonhooks.ts:501-576
      { title: 'L’ultime', text: 'Offerte par un légendaire (dès l’acte 2, 3ᵉ carte de ses dons). La jauge monte quand tu frappes, quatre fois plus vite quand on te frappe. Pleine : R. Foudre, déflagration, blizzard, trou noir…' },
    ],
  },
  {
    id: 'dons',
    title: 'Dons',
    intro: 'Les légendaires ne se montrent pas, mais ils regardent. Ceux qui leur plaisent repartent avec un peu de leur pouvoir… pour une run seulement.',
    cards: [
      // boons.ts:294-313
      { title: 'Choisir un don', text: 'Une porte « don » mène à un légendaire : il propose trois dons, tu en gardes un jusqu’à la fin de la run. Chaque légendaire a son style : foudre, feu, glace, ombre, chance…' },
      // boons.ts:163-174
      { title: 'Dons de stats et d’effets', text: 'Certains montent une stat (PV, Attaque, Vitesse, critiques, portée, cadence), d’autant plus que le don est rare. D’autres changent ta façon de te battre : tirs qui rebondissent (Surtension) ou se dédoublent (Écho), dash qui laisse une traînée, armure de givre, retour en arrière… Un don sans valeur chiffrée ne se reprend pas : il fait déjà tout.' },
      // boonhooks.ts (Guard, syncStats), main.ts (skillTakers)
      { title: 'Toute l’équipe en profite', text: 'Un don vaut pour chaque Pokémon de l’équipe : tes compagnons et tes amis en ligne gèlent, brûlent et se soignent avec leurs propres coups, et un don de stat les monte tous. Phénix, Souhait ou l’Armure de Givre protègent chacun une fois. En ligne, chaque joueur prend aussi sa propre nouvelle attaque.' },
      // boons.ts, TEAM_BOONS
      { title: 'Dons d’équipe', text: 'Avec au moins un compagnon, Mew et Ho-Oh offrent des dons pour lui : Empathie le rend plus fort, Lien Psychique recharge les capacités des autres à chaque finisher, Conscience Collective lance tes compagnons sur l’ennemi que tu viens de toucher (et ils le frappent plus fort), Résurrection le relève avec des PV en fin de salle. Invocation, elle, fait sortir un allié de plus, pour toute la run : plus la carte est rare, plus il est fort.' },
      { title: 'Souvenirs', text: 'Une page de légendaire réclamée chez Xatu débloque son souvenir. Choisis-en un au carnet de Xatu avant de partir : son légendaire ouvre la run (ses portes de don passent avant les autres) et ses premières cartes sont au moins Rares, jusqu’à ce que tu prennes un de ses dons.' },
      // boons.ts:177-179, 256-285
      { title: 'Raretés', text: 'Commun, Rare (×1,4), Épique (×1,85), Prismatique (×2,4). Au début, presque tout est Commun ; Rares et Épiques gagnent du terrain salle après salle. Une salle sans coup reçu monte parfois une carte. Le Prismatique, lui, se gagne en reprenant un don déjà pris : chaque reprise le monte d’un cran.' },
      // boons.ts, pickDonor (MAX_DONORS, MET_WEIGHT)
      { title: 'Fidélité des légendaires', text: 'Un légendaire qui t’a déjà donné un don revient bien plus souvent. Une run n’en réunit pas plus de quatre : après, ce sont toujours les mêmes, de quoi monter leurs dons et décrocher leurs duos.' },
      // meta/feats.ts, groupe « dons » (Save.boonsGot)
      { title: 'Le carnet des dons', text: 'Xatu tient une page par légendaire : chaque don obtenu une fois, à n’importe quelle rareté, s’y coche, avec l’ultime. Une page pleine se réclame au Repaire contre des Éclats et un Super Bonbon. Le carnet dit ce qui manque : vise-le à la prochaine porte.' },
      { title: 'Dons duo', text: 'Garde un don de deux légendaires différents : leurs dons croisés, les duos, peuvent apparaître en première carte. Les plus puissants du jeu.' },
    ],
  },
  {
    id: 'run',
    title: 'La run',
    intro: 'Quatre actes, quatre champions, et des sauvages entre eux. Personne n’a dit que la route serait courte.',
    cards: [
      // run/run.ts:18-20, 36-47
      { title: 'Actes et salles', text: 'Un acte : sept salles de combat ou spéciales, une boutique, puis le champion. On part de la Prairie, au sud de la carte du monde, et chaque champion battu ouvre les biomes voisins. Chaque porte de route dit qui garde le biome, et son type : choisis selon ton équipe.' },
      // world/worldmap.ts, meta/feats.ts
      { title: 'La Route Victoire', text: 'Bats les onze champions une fois : la Route Victoire s’ouvre au bout de la carte, un cinquième acte plus dur. Le Conseil la garde, un membre par run ; ensuite, le Maître t’y attend.' },
      { title: 'Le carnet', text: 'Xatu, près de l’arche, tient la liste des exploits : champions, biomes, victoires, taille de la rébellion. Un exploit fait se réclame dans le carnet, contre des Baies et des Éclats.' },
      // run.ts:52-68, 251-256
      { title: 'Les portes', text: 'Une salle vidée ouvre jusqu’à trois portes ; chacune annonce sa récompense : un don, une attaque, ou un butin de ₽. La récompense laissée au centre est perdue si on part sans la prendre.' },
      // run.ts:333-360, room.ts
      { title: 'Les vagues', text: 'Les sauvages arrivent par vagues, annoncées par un anneau magenta au sol : ne reste pas dessus. Plus tu avances et plus ton équipe est grande, plus ils sont nombreux, et plus ils ont de vie à chaque acte. Dès le deuxième acte, un chef mène la dernière vague : deux barres, ses attaques les plus fortes, il ne recule pas.' },
      // run.ts:242-244
      { title: 'Les ₽', text: 'Chaque salle vidée rapporte des ₽ (de plus en plus), à dépenser en boutique. Ils ne servent que pendant la run : au Repaire, on compte en Baies.' },
      // run/shop.ts
      { title: 'La boutique', text: 'Avant chaque champion : des potions, une CT, un lot de Baies, un lot de ressources pour le Repaire et des mercenaires. Un mercenaire réclame sa solde à la boutique suivante.' },
      // run/berries.ts, run/chests.ts
      { title: 'Baies et coffres', text: 'Frappe deux fois un arbre à baies pour en faire tomber. Beaucoup de salles cachent un coffre (E) : Baies, Bois, Pierre, Nourriture. Les plus riches demandent une CS : Coupe, Éclate-Roc ou Force.' },
      { title: 'Les routes gardées', text: 'Certaines routes de la carte du monde demandent une CS : Surf vers l’Océan, Coupe vers l’Automne, Éclate-Roc du Marais au Volcan, Force vers la Montagne glacée. Le plan, près de l’arche, dit laquelle ; à la sortie du champion, la porte est barrée par ce que la CS lève : des arbustes, des rochers, de l’eau. Une autre route reste toujours ouverte. Chaque champion battu fait baisser le prix des CS chez Alakazam, jusqu’à moitié prix.' },
      // data/forms.ts, data/evolutions.ts (REGIONAL_EVOLUTIONS)
      { title: 'Les formes régionales', text: 'Des sauvages d’autres régions : Rattata d’Alola, Miaouss de Galar, Caninos de Hisui… Et certains évoluent selon le biome : Pikachu en Raichu d’Alola à la Plage, Osselait en Ossatueur d’Alola au Volcan.' },
      // main.ts (nuzlockeToll), ui/options.ts
      { title: 'Le mode Nuzlocke', text: 'À cocher dans Échap → Réglages, pour la run suivante : en fin de run, un Pokémon encore K.O. ou resté capturé est relâché pour de bon. Un Rappel ou la Source le sauvent ; le dernier de l’équipe n’est jamais relâché. Pas en ligne.' },
      // enemy.ts:84-86, 218-220
      { title: 'Herbe haute', color: '#5cae4e', text: 'En Prairie, Forêt, au Lac et à la Plage, les sauvages s’y cachent : invisibles au-delà de 3,6 cases, ils ne se montrent qu’en approchant ou en attaquant. On les devine à l’herbe qui bouge.' },
      // entities/actor.ts (onIce, glissade)
      { title: 'La glace', color: '#8fd0f0', text: 'Sur la Montagne glacée, les plaques de glace ne pardonnent pas : un pas dessus, et l’on file tout droit jusqu’au premier obstacle ou au bout de la plaque, sans pouvoir tourner. Le gravier du sentier donne prise ; un dash, lui, permet de s’en échapper en plein combat.' },
      // main.ts (victoire, défaite)
      { title: 'Fin de run', text: 'Gagnée ou perdue, une run rapporte des Baies : un peu par salle franchie, beaucoup par champion battu, et une belle somme pour une victoire. Les Éclats de Champion, eux, ne tombent que des champions.' },
    ],
  },
  {
    id: 'salles',
    title: 'Salles',
    intro: 'Toutes les clairières ne se ressemblent pas. Certaines cachent un piège, d’autres un trésor, et quelques-unes les deux.',
    cards: [
      // world/layouts.ts
      { title: 'Formes des salles', text: 'Clairières, arènes, couloirs, goulets, carrefours, boucles, lacets, l’île du Lac et ses gués, les terrasses des Rocailleux : chaque biome a ses formes préférées, en plusieurs tailles.' },
      // layouts.ts (front), room.ts (announce)
      { title: 'Ligne de front', color: '#f259bf', text: 'Un long couloir : chaque vague surgit au bout le plus éloigné de toi et charge en masse. Le sol gronde et une flèche magenta montre d’où elle vient un peu avant. Moins de vagues, mais plus fournies. En Forêt, c’est un sentier étroit entre les arbres ; en Prairie, un chemin au milieu des champs d’herbe haute.' },
      // run.ts:79-87, 291-298, room.ts
      { title: 'Le Défi', text: 'Bats tous les sauvages avant la fin du chrono : il annonce combien, et compte les vaincus. Réussi, le gain est triplé et un don t’attend ; trop lent, ils s’enfuient avec la récompense.' },
      { title: 'Le Piège', text: 'Aucune porte ne l’annonce. Une récompense trop belle au milieu d’une salle vide… Approche, et l’embuscade se referme : trois vagues, plus nombreuses et plus fortes. Survis, et le gain est doublé.' },
      // run/spring.ts
      { title: 'La Source', color: '#6fd3e0', text: 'Pas d’ennemis : Leveinard veille sur un étang magique, au crépuscule, avec des fées. Parle-lui (E) pour boire. Bois-y une fois (E) : chaque membre regagne 60 % de ses PV, perd son statut, et les K.O. se relèvent.' },
      // run/altar.ts, run/run.ts (CURSES)
      { title: 'L’Autel maudit', color: '#b48ce8', text: 'De nuit, Feuforêve garde un cercle magique entre deux torches. Signe le pacte (E) : un don plus rare, contre une malédiction jusqu’à la fin de l’acte, lisible avant de signer.' },
      // run/residents.ts, meta/errands.ts
      { title: 'Les habitants', text: 'Des Pokémon vivent dans les salles calmes : parle-leur (E). Certains demandent un service ; fais-le, puis retrouve-les dans une salle du même genre pour être payé. En cours : fiche (C).' },
      // run/dojo.ts
      { title: 'Le Dojo', color: '#e08a4c', text: 'Machopeur tient un dojo au toit rouge. Monte sur son tatami (E) : une leçon gratuite, apprendre une attaque forte ou en renforcer une, pour le Pokémon de ton choix. Deux leçons par dojo ; refermer le parchemin sans rien prendre ne compte pas.' },
      // run/pension.ts
      { title: 'Le Duel', color: '#e8584c', text: 'Red, Leaf ou Brice te défient avec quatre de leurs Pokémon, un à la fois, forts comme ceux d’un champion. Gagne, et un don t’attend. Pas avant le troisième acte.' },
      { title: 'La Horde', color: '#9ad46a', text: 'Toute une colonie d’une même espèce, plus faible mais deux fois plus nombreuse. La porte dit laquelle : viens-y remplir la jauge d’une recrue que tu veux.' },
      { title: 'La Pension', color: '#e8a8c8', text: 'Écrémeuh garde un grand enclos. Parle-lui (E) : elle entraîne l’équipe (des niveaux que tu répartis comme tu veux, plus nombreux à chaque acte, et d’autres contre des ₽) ou échange un membre contre un Pokémon du Repaire, chacun une fois.' },
      // run/room.ts (ENGAGE_RANGE, updateHeld), main.ts (WILD_HP_PER_MEMBER, ENEMY_HP_BY_ACT)
      { title: 'Les dresseurs', text: 'À son tour, un dresseur marche vers toi et lance ses Poké Balls quand tu arrives à sa hauteur : ses Pokémon sortent près de lui. Plus ton équipe est grande, plus les sauvages et les champions sont coriaces.' },
      // entities/actor.ts (terrainMult), run/hazards.ts, run/room.ts (Village), world/generate.ts (hide)
      { title: 'Le terrain', text: 'Chaque biome a son piège : hautes herbes qui cachent les sauvages, boue qui ralentit, lave qui brûle, tourbillons de sable, glace qui fait glisser, dresseurs qui lancent des Poké Balls au Village.' },
      // run/cave.ts
      { title: 'Les grottes', text: 'Une bouche de grotte s’ouvre parfois une fois la salle vidée, surtout en montagne et au volcan. Dedans, un sbire et son escorte : bats-les, puis libère le prisonnier au fond.' },
      // run/capture.ts
      { title: 'Les Poké Balls du sbire', text: 'Le sbire lance des Balls : un anneau rouge marque la chute, sors-en. Touché, alterne ← et → pour te débattre. Capturé, ton Pokémon quitte l’équipe : bats le sbire pour le récupérer.' },
    ],
  },
  {
    id: 'ennemis',
    title: 'Ennemis',
    intro: 'Un sauvage n’est pas un idiot. Il sait ce qui te fait mal, et il ira le chercher.',
    cards: [
      // enemy.ts:27, 89-93, 30-49
      { title: 'Les comportements', text: 'Poursuivants : au contact. Tireurs : à distance. Chargeurs : une ruée en ligne droite, écarte-toi. Escarmoucheurs : frappent et reculent. Soutiens : renforcent leurs alliés, abats-les d’abord.' },
      // enemy.ts:318-343
      { title: 'Ils visent ta faiblesse', text: 'Un sauvage choisit sa cible selon l’efficacité de son type : un Pokémon Feu dans une équipe attirera tous les sauvages Eau de la salle.' },
      // enemy.ts:56-81, main.ts
      { title: 'Les phases du champion', text: 'Chaque barre brisée, une phase : sbires, Méga, puis rage à la dernière (lueur rouge). Il prend le centre et frappe autour, ou bondit sur toi. À la fin, sa plus forte attaque couvre l’arène : file dans un cercle vert.' },
      { title: 'Les champions', text: 'Plusieurs barres et de grandes attaques annoncées au sol. Son équipe grandit avec l’acte et avec la tienne : jusqu’à six Pokémon, complétée par d’autres de son type. Dès le deuxième acte, il garde aussi un Pokémon d’un autre type, de quoi frapper ceux qui battent son arène : le bon type ne suffit plus à tout. Battu, il te cède un Pokémon, du plus faible à son as. Ses Éclats de Champion t’attendent au centre : [E], avant de passer la porte.' },
      { title: 'L’as', text: 'Le dernier Pokémon du champion : cinq barres, sept attaques, des zones plus fréquentes. Celui du premier champion retient ses coups (moins de vie, moins de force, ses attaques les plus douces). Aux deux dernières barres, il méga-évolue s’il le peut, et son champion sort sa surprise : jumeau, temps, renforts…' },
      // combat/signatures.ts
      { title: 'Les signatures', text: 'Chaque champion ouvre le bal avec son attaque fétiche : cage de rochers de Pierre, vagues d’Ondine, croix électrique de Major Bob, flaques de Koga, anneau de feu d’Auguste… Apprends-les.' },
    ],
  },
  {
    id: 'repaire',
    title: 'Le Repaire',
    intro: 'Ce camp, c’est ce qui reste quand une run tourne mal. Fais-le grandir, et la prochaine tournera mieux.',
    cards: [
      // meta/save.ts, catalog.ts
      { title: 'Baies, ressources, Éclats', text: 'Les Baies paient presque tout au Repaire. Bois, Pierre et Nourriture paient les chantiers de Charpenti. Les Éclats de Champion paient le Bracelet de charge.' },
      { title: 'Les postes', text: 'Dracolosse : le départ. Porygon : l’équipe et le Pokédex. Charpenti : les chantiers. Les autres gardiens arrivent avec leurs bâtiments : missions, quêtes, CT, objets, améliorations, potager, atelier.' },
      // meta/temple.ts, run/room.ts (special temple)
      { title: 'La tour du temple', text: 'Sur l’île du lac (avec Surf), Roigada garde la tour : cinq étages de dix vagues, tirés au sort à chaque essai (seul le sommet reste le dernier, et son maître ne se montre qu’à la fin), chacun sur un terrain qu’on ne découvre qu’en y montant. On y entre seul, avec son meneur, par [E] devant la porte en haut de l’escalier du temple (ou par Roigada). À la cinquième vague, un mini-boss évolué ; à la dixième, le gardien de l’étage, un légendaire : bats-le, il te rejoint. Pendant les vagues, un éboulis bouche l’escalier. L’étage vaincu, Roigada surgit au centre avec six objets qui flottent : prends-en trois (pour toute l’équipe, jusqu’au sommet), choisis qui, parmi trois de ton équipe sortis de leur Poké Ball, monte avec toi ; il dégage l’escalier, et tu montes à pied. 12 Baies par vague, un Éclat à chaque palier de cinq vagues battu.' },
      // combat/combat.ts (closeArena, tryClash), main.ts (towerEvolve)
      { title: 'Le gardien de la tour', text: 'Quand le gardien d’un étage paraît, une arène se ferme autour du hall, bordée de son élément : champ électrique, lac de lave, glace hérissée de cristaux, Courant-Delta, eaux en furie et leurs typhons. Le toucher fait mal et te rejette vers le centre ; on ne passe pas, même en dash. 15 s plus tard, elle se resserre, puis ne bouge plus. Si son rayon te vise pendant que tu tires vers lui, les deux jets se heurtent : c’est le choc. Le plus fort et le mieux adapté au type de l’autre pousse ; le perdant prend les deux coups. Peu de PV, des poussées plus souvent critiques.' },
      // combat/fury.ts
      { title: 'La fureur du gardien', text: 'Dans son arène, le gardien n’est pas seul à frapper : des rochers tombent et volent, le sol cède en trous où l’on tombe (un dash passe par-dessus), des stalagmites jaillissent du sol, de roche ou de glace selon l’étage (deux coups les brisent), des typhons te chassent, et chacun a sa signature : grêle, foudre qui te suit, pluie de feu, Draco-Météore, déluge (cours sur un îlot). Tout se marque au sol avant de frapper. Sous la moitié de ses PV, il entre en fureur : les dangers se suivent et parfois se doublent.' },
      { title: 'Évoluer dans la tour', text: 'Dans la tour, frapper, encaisser et durer remplissent la jauge d’évolution (à la place de Méga). Pleine, F fait évoluer ton Pokémon, même sous son niveau, et le soigne un peu ; un compagnon évolue seul. Évoli choisit sa forme. Elle tient jusqu’au sommet, puis il redevient lui-même.' },
      // meta/temple.ts (TOWER_RULES), main.ts (applyTowerRule, announceRule)
      { title: 'La règle du gardien', text: 'Chaque gardien de la tour a sa règle, tirée à chaque essai et dite en arrivant à son étage, puis par Roigada au palier d’en dessous. GÉANT : plus de PV, plus grand, plus lent. FURIE : l’arène attaque dès le début. RAPIDE : il court et frappe bien plus vite. FER : il encaisse un tiers de dégâts en moins. ESCORTE : un mini-boss de plus. Choisis tes objets en conséquence.' },
      // meta/temple.ts (TOWER_ITEMS, TOWER_POTIONS_*), main.ts (drinkPotion)
      { title: 'Objets et potions de la tour', text: 'Certains objets de Roigada frappent fort mais coûtent quelque chose, écrit en rouge : Bandeau, Lunettes et Mouchoir Choix, Orbe Vie (moins de PV max), Vive Griffe, Œuf Chance. Ceux-là ne se prennent qu’une fois par essai. Plus haut, à partir du deuxième palier, des objets rares, une fois chacun : Restes (des PV peu à peu), Grelot Coque (une part des dégâts rendue), Baie Sitrus (35 % des PV d’un coup, sous un tiers, une fois par étage). Dans la tour, tu as aussi des potions de combat : une au départ, une par étage vaincu, deux avec l’objet Potions, trois au plus. X (SOIN sur mobile) rend 40 % des PV du Pokémon joué, puis il faut attendre 5 s. À la manette : gâchette gauche pour la potion, clic du stick gauche pour évoluer ou méga-évoluer.' },
      // meta/catalog.ts (orchard, lakeside)
      { title: 'Le Verger et le Hameau du lac', text: 'Une fois le bourg et l’atelier bâtis, Charpenti défriche encore : le Verger au sud-ouest (des Baies en plus à chaque salle), le Hameau du lac au sud-est (dix places de plus au Repaire).' },
      // main.ts, net/net.ts
      { title: 'Jouer à plusieurs', text: 'Chez Roucarnage, ouvre une partie et donne son code. En run, chacun mène son Pokémon : l’invité prend ses dons au centre, achète à la boutique avec la bourse commune, boit à la Source, signe à l’Autel et lance l’ultime (R). Une coupure ? Il revient seul, ou avec le code, et retrouve sa place.' },
      // net/cloud.ts : la fiche n'a de sens que si le jeu publié a son projet Supabase (README).
      { title: 'Ta partie partout', text: 'Ta progression vit dans ce navigateur. Pour la retrouver sur un autre appareil, ouvre Compte au menu principal : ton e-mail, le code reçu, et elle s’envoie toute seule. Si tu as joué des deux côtés, tu choisis la partie à garder ; l’autre reste de côté.' },
      // meta/weight.ts
      { title: 'Le poids d’équipe', text: 'Plafond : 24 au départ, le Bracelet de charge le monte. Un Pokémon pèse 3, 5 ou 8 selon son stade et sa force (Ronflex 8 ; légendaire 10), un objet tenu 1 à 3 selon sa puissance, une attaque 0 à 3.' },
      // catalog.ts:21-102
      { title: 'Améliorations', text: 'Chez Alakazam : places dans l’équipe (jusqu’à six), Partage d’XP, bourse de départ, charges de dash, Rappels, Vitalité, Aimant à Baies, Méga-Anneau, Charme Chroma, et les CS (Surf, Coupe, Éclate-Roc, Force).' },
      // catalog.ts:151-164
      { title: 'Objets tenus', text: 'Chez Miaouss, donnés à la hutte de Porygon, gardés d’une run à l’autre. Chacun multiplie une stat (ceux de l’atelier, souvent deux) : Bandeau Muscle l’Attaque, Peau Métal la Défense, Restes les PV…' },
      // catalog.ts:172-177, data/evolutions.ts
      { title: 'Évolution et Super Bonbon', text: 'On évolue en pleine run, au bon niveau, avec tous ses PV rendus. Un Super Bonbon donne +5 niveaux de départ (20 au plus) : assez haut, le Pokémon part déjà évolué.' },
      // meta/save.ts:166-194
      { title: 'Recruter des Pokémon', text: 'Bats dix fois une espèce : l’un d’eux t’attendra près du feu, parle-lui. Les suivants en demandent plus. Le Repaire a des places limitées : bâtis pour en loger davantage. Les starters d’autres régions vivent aussi dans la Ligue : Arcko en Forêt, Kaiminus au Lac, Gruikui au Volcan…' },
      // meta/quests.ts (contrats)
      { title: 'Quêtes et contrats', text: 'Kangourex propose des quêtes au long cours, chacune promettant un Pokémon introuvable ailleurs, et trois contrats de run renouvelés, payés en Baies, ressources ou Éclat, parfois un objet en prime.' },
      // catalog.ts:216-228, meta/missions.ts
      { title: 'Les recrues', text: 'Un Pokémon battu assez souvent, ou un Pokémon de champion, veut te rejoindre : Dracolosse en tient la liste, un « ! » au-dessus de lui quand un nouveau arrive. Lis sa fiche, puis recrute-le ou renvoie-le.' },
      // meta/shiny.ts, catalog.ts (charm), main.ts (spawnEnemy, combat.defeated)
      { title: 'Les chromatiques', color: '#e8a020', text: 'Un sauvage sur 1024 apparaît chromatique : des couleurs rares, une gerbe d’étoiles et un tintement à son arrivée. Une run complète en croise sept ou huit cents : une chance sur deux d’en voir un. Bats-le, il t’attend au Repaire sous sa forme de base, sans jauge à remplir ; en ligne, chacun reçoit le sien. En Horde, c’est un sur 128 ; au sommet de la tour, le légendaire d’un étage déjà vaincu, un sur 16. Le Charme Chroma d’Alakazam multiplie ces chances (×1,5, ×2, ×3). Aussi fort qu’un autre : c’est l’éclat qui compte, et il le garde en évoluant.' },
      { title: 'Aménagements et missions', text: 'Charpenti bâtit au fil des runs : bâtiments, dortoir, terrain, champ, maisons, carrière… Chaque chantier fait de la place aux libérés. Démolosse les envoie en mission chercher des ressources ; la carrière bâtie, en Fouilles, d’où ils rapportent des matériaux de biome pour l’atelier.' },
      // meta/habitats.ts (HABITAT_LEVELS, habitatCost), meta/save.ts (startLevel)
      { title: 'Les habitats du vallon', text: 'Au sud du lac, deux sentiers descendent au vallon. Charpenti y bâtit un habitat par type (le Lagon de l’Eau, la Coulée de lave du Feu, le Tatami du Combat…), en bois, pierre et vivres, un peu plus cher à chaque fois. Chacun donne +2 niveaux de départ aux Pokémon de son type ; un Pokémon à deux types gagne +4 si ses deux habitats sont bâtis. À l’ouest, le pâturage, le jardin, le dojo, le sanctuaire des Ténèbres et le cimetière à ses pieds ; au milieu, le sous-bois et le marais ; une route pavée descend du lac, longe la fontaine et la centrale, et mène au pont du volcan. À l’est, la montagne se monte par ses escaliers, de la mine au perchoir, dans les nuages. Tout au sud, le lagon sous le cimetière, puis un désert qui finit en plage. De là, un chemin de glace traverse l’océan : élance-toi, tu glisses d’une traite jusqu’à la banquise, au pied des montagnes de neige. Les libérés vivent dans l’habitat de leur premier type. On nage dans ses bassins, son lagon et la mer ; un nid vide t’accueille si tu veux t’y nicher (E). Au pied du volcan, Chartor lance l’Éruption : l’île s’agrandit, et il faut tenir une minute avec trois cœurs, ramasser les braises d’or et fuir les noires ; il paie une fois par run. Au Tatami, Mackogneur ouvre son dojo : douze mannequins, deux vagues d’élèves, puis lui ; on n’y frappe qu’au contact, et plus tu es rapide, mieux il paie. Au Cimetière, Ectoplasma cherche ses cinq feux follets : rends-les-lui, et son portail s’ouvre sur l’Envers, où l’on ramasse des âmes sans jamais tourner le dos aux spectres : celui qui te touche te ligote, et il faut marteler les touches pour s’en défaire. Les autres habitats ont chacun leur référent près de l’urne, et leur jeu : le troupeau d’Écrémeuh, les voleurs du potager de Rafflesia, les ballons de Tarpaud, les Chenipan de Papilusion, l’aimant de Magnézone, les téléporteurs d’Élekable, la glace de Givrali, le bal de Mélodelfe, le duel de Drattak, la course de Libégon… Près du Sanctuaire, un trou mène à la tombe de Mentali, qui joue un air à refaire du pied ; au pied de la montagne, Grolem fait pousser des rochers dans sa grotte. Chacun paie une fois par run. Un dash traverse clôtures et haies, et saute les corniches vers le bas ; le nectar de leur type, posé dans l’urne, en attire d’autres. Les dragons sont rares : cherche-les au Lac, au Rocailleux, au Volcan et au Marais, à partir du deuxième acte.' },
      // run/habitattrial.ts, run/trials/, ui/trialcard.ts, world/trialrooms.ts
      { title: 'Les jeux du vallon', text: 'Chaque habitat a son référent, qui t’attend à son poste. Parle-lui : sa fiche dit l’objectif, comment s’y prendre, le temps et ce que ça rapporte. Accepte, et le jeu se joue là, dans son habitat, au grand jour. L’objectif atteint, c’est gagné ; ton meilleur temps devient ton record. Pour arrêter, sors de l’habitat.' },
      { title: 'Les entrées', text: 'Cinq jeux se jouent ailleurs. Drattak t’emporte lui-même dans le ciel ; les quatre autres ont une vraie entrée : Mentali ouvre l’escalier de la tombe, Noctali son arche, Grolem la bouche de sa grotte, Élekable la porte de la Centrale. Ectoplasma, lui, garde le portail du Cimetière. Personne ne t’y jette : on y entre à pied, et l’on en remonte en revenant à l’entrée.' },
      // run/trials/sky.ts (Ciel), run/trials/gusts.ts (Envol)
      { title: 'La course de Libégon', text: 'Dans le désert, au bout de la grande allée, Libégon tient la ligne de départ. Trois circuits : l’ouest, le volcan, et le grand tour du Repaire, camp du nord compris. Place-toi sur la ligne et appuie sur E. Attaque juste au signal pour bondir, suis les chevrons, enchaîne les flèches dorées (l’élan s’ajoute), ramasse les Poké Balls (E pour te servir de l’objet) et les Baies. Un raccourci ne compte pas : reprends la piste là où tu l’as quittée. Chaque rival a sa couleur, sur la piste comme au classement ; dans son sillage, tu vas plus vite. Un coup ou un dash le ralentit ; un « ! » rouge, et c’est lui qui va frapper. Libégon paie les trois premiers, une fois par run et par circuit ; ta première victoire sur chacun rapporte des Éclats de Champion.' },
      { title: 'Le ciel de la montagne', text: 'Drattak te pose sur une ruine en plein ciel, et fonce sur toi : cache-toi derrière une colonne, il s’assomme dessus, frappe-le. Six coups, un par losange rouge. La colonne brisée laisse une écaille : un cœur, ou cinq secondes. Blessé, il appelle des comètes, puis laisse du feu derrière lui. Plus haut, au Perchoir, les tourbillons te jettent en l’air : plane par-dessus les falaises et ramène les petits de Roucarnage. Repasser sur un tourbillon prolonge ton vol ; Rapasdepic te fait tomber.' },
      // valley.ts (normal, berryPatch), run/trials/meadows.ts (Troupeau)
      { title: 'La ferme', text: 'Écrémeuh tient la ferme, à l’ouest du vallon : la grange et sa cour, le potager d’arbres à baies, la bergerie et le grand pré. Ses Moumouton se sauvent : assomme-les, porte-les à la bergerie avant qu’ils se débattent. Moumouflon les défend en chargeant, et Mastouffe, le chien de berger, mord qui porte un mouton.' },
      // run/trials/plant.ts (Relais), world/trialrooms.ts (plantRoom)
      { title: 'Les téléporteurs de la Centrale', text: 'La Centrale est en panne, et ses passerelles ne se touchent plus. Deux téléporteurs de la même couleur vont ensemble : marche sur l’un, tu sors sur l’autre. Rallume les cinq générateurs, sans toucher les Voltorbe. Le branchement change à chaque visite.' },
      // ui/mining.ts, data/mining.ts
      { title: 'Le wagonnet', text: 'Un wagonnet descend le minerai de la Mine de fer au dépôt de Magnézone, et remonte à vide. Quand il attend au bout de la voie, monte dedans (E) ; un dash, et tu sautes en marche. Au dépôt, le tapis roulant emporte tout un bric-à-brac, et toi avec si tu marches dessus : frappe ce qui passe, ça vole en éclats.' },
      { title: 'La Mine de fer', text: 'Au pied de la montagne, Galeking garde la mine. On y entre à pied : six filons au fond des galeries, et au-dessus de chacun, ce qu’il donne le plus (fossiles, tessons ou pierres rares). La pioche creuse une case et effleure ses voisines ; le marteau tape plus large, mais fissure la paroi deux fois plus. Au bout de quarante-neuf coups, elle s’effondre : on garde ce qui est dégagé en entier. Le premier fossile de chaque sorte réveille son Pokémon au Repaire ; les pierres, les éclats et les écailles se revendent. Trois filons par run.' },
      // run/valley.ts (VILLAGE), world/huts.ts, run/visit.ts
      { title: 'Les huttes des habitats', text: 'Le référent de chaque habitat vend deux huttes, contre des Baies, du bois et de la pierre ; le prix monte avec chaque hutte bâtie. Chacune ajoute trois places au Repaire, loge trois Pokémon de plus dans l’habitat, et l’on peut y entrer. Les tipis de la Banquise et du camp s’ouvrent aussi.' },
      { title: 'Les entrées payantes', text: 'La descente dans la Mine de fer coûte 10 Baies, une fois pour toute la run. La tombe, la grotte de Grolem, l’arche de Noctali, la Centrale et l’Envers coûtent 10 Baies à chaque entrée, mais seulement après ta première victoire. Une paroi de la mine refermée t’attend : reprends-la quand tu veux.' },
      { title: 'Le village de la forêt', text: 'Cinq huttes autour d’une place, dans la forêt des Insecte. Marche vers une porte pour entrer : le dortoir des Chenipan, la cuisine d’Ortide, la bibliothèque de Noarfang, la maison de Migalos et la serre de Parasect. Une bulle flotte au-dessus de ceux qui ont quelque chose à dire ; les autres dorment, ne les réveille pas.' },
      // meta/crafting.ts
      { title: 'Potager et matériaux', text: 'Chaque coffre rapporte le matériau de son biome. Au Potager, Héliatronc plante ce que tu veux : ça pousse à chaque salle franchie, et se récolte en herbes et en racines.' },
      { title: 'L’atelier et les nectars', text: 'Queulorior façonne des objets tenus introuvables ailleurs (souvent deux stats), des CT que le tuteur n’a pas (une par biome, à faire une fois) et des nectars. Posé sur la coupelle, un nectar attire en 5 salles un Pokémon pas encore libéré : parle-lui, il reste. Chaque habitat du vallon a aussi son urne, au cœur de sa zone : E y pose le nectar de son type, et elle s’illumine. Quand une colonne de lumière s’en élève, le visiteur, de ce type, t’y attend. Bats-le en duel, dans l’arène qui se ferme sur vous, et il rejoint la rébellion.' },
    ],
  },
];
