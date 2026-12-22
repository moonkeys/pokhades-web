import type { PokeType } from '../meta/habitats';

// Les jeux des habitats du vallon (18 décembre 2026, demande du joueur : « le jeu pour les autres types »). Le Volcan, le
// Dojo et le Cimetière ont chacun le leur, écrit à part (run/eruption.ts, dojotrial.ts, ghosttrial.ts) ; les quinze autres
// partagent un même déroulé (run/habitattrial.ts) et rien d'autre : chacun a sa règle (run/trials/). « Un Pokémon référent
// pour chaque habitat, lui il sera tout le temps là, tu lui parles et tu peux lancer une épreuve. » Ici, qui il est, ce
// qu'il dit, ce qu'il donne.
//
// Refait le 21 décembre 2026 (retour du joueur : « c'est pas très clair les jeux », « ça finit pas », « un peu plus de
// difficulté ») : un objectif net, qu'on lit sur la fiche avant de partir (ui/trialcard.ts) ; atteint, c'est fini et gagné.

/** Les trois épreuves faites avant, hors de cette table. */
export type OwnTrial = 'fire' | 'fighting' | 'ghost';
export type HabitatGame = Exclude<PokeType, OwnTrial>;

export interface TrialSheet {
  /** Le nom du référent (son espèce : TRIAL_NPCS, species.ts). */
  who: string;
  /** Le nom du jeu : sur sa fiche, et sur la bande du haut. */
  title: string;
  hud: string;
  /** Ses mots la première fois, puis quand on revient. */
  intro: string;
  again: string;
  /** Le bouton qui lance. */
  start: string;
  /** L'objectif, en une phrase : il dit quand c'est gagné. */
  goalText: string;
  /** Comment on s'y prend : deux ou trois lignes, les touches dedans. */
  steps: readonly string[];
  /** La règle en une ligne, au départ. */
  rule: string;
  /** Ce qu'on compte, au singulier et au pluriel. */
  unit: readonly [string, string];
  /** Le temps (s) et le compte qui gagne. */
  time: number;
  goal: number;
  /** Les cœurs ; 0 : on n'y perd que du temps. */
  hearts: number;
  /** La réserve qu'il paie, et ce qu'on en dit. */
  mat: string;
  from: string;
}

export const TRIAL_SHEETS: Record<HabitatGame, TrialSheet> = {
  normal: {
    who: 'Écrémeuh',
    title: 'Le troupeau du Pâturage',
    hud: 'LE TROUPEAU',
    intro: 'Meuh ! Mes Moumouton se sont sauvés dans la ferme. Rentre-les tous à la bergerie, je t’en prie. Attention : Moumouflon et Mastouffe n’aiment pas qu’on touche au troupeau.',
    again: 'Ils sont ressortis. Je crois qu’ils aiment bien que tu leur coures après.',
    start: 'Rentrer le troupeau',
    goalText: 'Rentre les 6 Moumouton à la bergerie.',
    steps: ['Une attaque ou un dash dans un Moumouton : il tombe K.O. ; [E] pour le charger sur ton dos.', 'Ramène-le par la porte de la bergerie, à l’est, avant qu’il se débatte et saute à terre.', 'Au 2ᵉ rentré, Moumouflon charge : esquive, puis assomme-le. Au 4ᵉ, Mastouffe court après toi et réveille les moutons.'],
    rule: 'Assomme un Moumouton, porte-le à la bergerie',
    unit: ['mouton', 'moutons'],
    time: 110,
    goal: 6,
    hearts: 3,
    mat: 'white-herb',
    from: 'Elle pousse dans le pré.',
  },
  // (Refait le 21 décembre 2026 au soir : « le potager, c'est pas top du tout, je comprends pas le jeu ».)
  grass: {
    who: 'Rafflesia',
    title: 'Les voleurs du potager',
    hud: 'LE POTAGER',
    intro: 'Les Mystherbe sortent de terre pour manger mes fleurs ! Arrache-les avant qu’ils aient fini.',
    again: 'Ils sont revenus, et ils ont faim.',
    start: 'Aller au potager',
    goalText: 'Arrache 25 Mystherbe.',
    steps: ['Un Mystherbe sort de terre près d’une fleur et commence à la manger.', 'Cours-y : une attaque, [E] ou un dash dessus, et il est arraché.', 'S’il finit sa fleur (le cercle rouge), tu perds un cœur. Ils sortent de plus en plus vite.'],
    rule: 'Arrache les Mystherbe avant qu’ils mangent les fleurs',
    unit: ['Mystherbe', 'Mystherbe'],
    time: 60,
    goal: 25,
    hearts: 3,
    mat: 'energy-root',
    from: 'Déterrée entre deux rangs.',
  },
  water: {
    who: 'Tarpaud',
    title: 'Les ballons du bassin',
    hud: 'LES BALLONS',
    intro: 'Coâ ! Viens jouer dans mon bassin ! Des ballons, des cerceaux, et pas de pitié.',
    again: 'Coâ ! J’ai regonflé les ballons.',
    start: 'Lancer les ballons',
    goalText: 'Fais passer 8 ballons dans le cerceau.',
    steps: ['Nage jusqu’à un ballon : tu le prends en le touchant.', 'Nage vers le cerceau pour viser (les points montrent où il retombe), puis [E], une attaque ou un dash : tu le lances.', 'Les Tentacool plongent et remontent où il y a des bulles ; Tentacruel barre la route. Piqué, tu lâches le ballon : 3 s.'],
    rule: 'Prends un ballon, vise, lance-le dans le cerceau',
    unit: ['ballon', 'ballons'],
    time: 80,
    goal: 8,
    hearts: 0,
    mat: 'heart-scale',
    from: 'Repêchée au fond du bassin.',
  },
  // (Papilusion, depuis le 21 décembre 2026, deuxième retour : « je voudrais bien un autre Pokémon qu'un Insécateur ». Une
  // mère qui cherche ses petits : on comprend tout de suite à qui parler, et pourquoi.)
  bug: {
    who: 'Papilusion',
    title: 'Cache-cache au Sous-bois',
    hud: 'CACHE-CACHE',
    intro: 'Mes petits Chenipan jouent à cache-cache dans les fourrés, et l’heure du goûter est passée. Tu me les retrouves ?',
    again: 'Ils ont changé de cachette. Ils sont meilleurs qu’avant.',
    start: 'Compter jusqu’à dix',
    goalText: 'Trouve 8 Chenipan.',
    steps: ['Le vent secoue un buisson une fois ; un Chenipan le secoue deux fois de suite.', '[E] près d’un buisson pour le fouiller.', 'Dans les autres dort un Aspicot : il pique, un cœur.'],
    rule: 'Un buisson qui tremble deux fois cache un Chenipan',
    unit: ['Chenipan', 'Chenipan'],
    time: 60,
    goal: 8,
    hearts: 3,
    mat: 'tiny-mushroom',
    from: 'Trouvé sous un fourré.',
  },
  flying: {
    who: 'Roucarnage',
    title: 'La grande volée',
    hud: 'LA GRANDE VOLÉE',
    intro: 'Mes petits ont pris leur envol… et n’osent plus redescendre. Va les chercher là-haut !',
    again: 'Ils sont repartis dans les airs. Ça grandit si vite.',
    start: 'S’envoler',
    goalText: 'Ramène 20 Roucool en plein vol.',
    steps: ['Marche dans un tourbillon : il te jette en l’air. Dirige-toi, les falaises ne t’arrêtent plus.', 'Touche les Roucool en vol. Dès le troisième du même vol : +1 s chacun. Repasser sur un tourbillon relance ton vol.', 'Évite Rapasdepic : il te fait tomber, et coûte 3 s.'],
    rule: 'Envole-toi d’un tourbillon, attrape les Roucool en l’air',
    unit: ['Roucool', 'Roucool'],
    time: 60,
    goal: 20,
    hearts: 0,
    mat: 'pretty-wing',
    from: 'La plus belle du lot.',
  },
  steel: {
    who: 'Magnézone',
    title: 'L’aimant de la mine',
    hud: 'L’AIMANT',
    intro: 'BZZT. JE TE PRÊTE MON CHAMP. LE MÉTAL EST BON. LES PIQUANTS SONT MAUVAIS. BZZT.',
    again: 'BZZT. LA MINE A DÉBORDÉ. ENCORE.',
    start: 'Devenir un aimant',
    goalText: 'Ramasse 20 lingots.',
    steps: ['[E] : tu attires tout autour de toi ; encore [E] : tu repousses.', 'Les lingots viennent avec des piquants : repousse avant qu’ils te touchent.', 'Un piquant, un cœur.'],
    rule: '[E] attirer ou repousser : le métal, pas les piquants',
    unit: ['lingot', 'lingots'],
    time: 55,
    goal: 20,
    hearts: 3,
    mat: 'smooth-rock',
    from: 'Remontée de la mine.',
  },
  electric: {
    who: 'Élekable',
    title: 'Les téléporteurs de la Centrale',
    hud: 'LA CENTRALE',
    intro: 'Bzzt ! Panne générale. Cinq générateurs éteints, chacun sur sa passerelle. Heureusement, les téléporteurs marchent encore.',
    again: 'Bzzt ! J’ai rebranché les téléporteurs. Ils ne mènent plus au même endroit.',
    start: 'Ouvrir la Centrale',
    goalText: 'Rallume les 5 générateurs.',
    steps: ['Marche sur un téléporteur : il t’envoie sur celui de la même couleur.', 'Touche un générateur éteint pour le rallumer.', 'Les Voltorbe piquent : ne les touche pas.'],
    rule: 'Deux téléporteurs de la même couleur vont ensemble',
    unit: ['générateur', 'générateurs'],
    time: 90,
    goal: 5,
    hearts: 3,
    mat: 'power-herb',
    from: 'Elle pousse au pied des pylônes.',
  },
  poison: {
    who: 'Grotadmorv',
    title: 'La potion du Marais',
    hud: 'LA POTION',
    intro: 'Bloub… Je veux des couleurs. Mélange-les-moi.',
    again: 'Bloub. Encore. Plus vite.',
    start: 'Préparer la potion',
    goalText: 'Prépare 10 potions.',
    steps: ['Violet : un rouge, un bleu. Orange : un rouge, un jaune. Vert : un jaune, un bleu.', 'Marche sur deux champignons, dans n’importe quel ordre.', 'Un mauvais mélange fait boum : un cœur.'],
    rule: 'Deux champignons font la couleur demandée',
    unit: ['potion', 'potions'],
    time: 60,
    goal: 10,
    hearts: 3,
    mat: 'black-sludge',
    from: 'Le fond de sa potion.',
  },
  // (La course, 22 décembre 2026, run/trials/race.ts : elle remplace la fouille, « là je suis pas fan ». Le temps dépend du circuit.)
  ground: {
    who: 'Libégon',
    title: 'La course de Libégon',
    hud: 'LA COURSE',
    intro: 'Cinq coureurs, une ligne dans le sable, et tout le Repaire à contourner. Il manque quelqu’un à la sixième place.',
    again: 'Les autres s’échauffent déjà. Quel circuit, aujourd’hui ?',
    start: 'Prendre le départ',
    goalText: 'Finis dans les trois premiers.',
    steps: [
      'Attaque juste au signal : départ lancé. Enchaîne les flèches dorées, l’élan s’ajoute.',
      'Une Poké Ball donne un objet, [E] pour t’en servir. Attaque ou dash : un rival touché ralentit.',
      'Pas de raccourci, pas de nage : quitte la piste, et il faut la reprendre au même endroit.',
    ],
    rule: 'Finis dans les trois premiers',
    unit: ['course', 'courses'],
    time: 200,
    goal: 1,
    hearts: 0,
    mat: 'relic-copper',
    from: 'Sorti du sable, au départ.',
  },
  ice: {
    who: 'Givrali',
    title: 'La glace qui craque',
    hud: 'LA GLACE',
    intro: 'On glisse ? Mon lac est plein de cristaux. Certains sont pris dans la glace : il faudra viser juste.',
    again: 'Le lac a regelé. Les cristaux sont revenus.',
    start: 'S’élancer sur le lac',
    goalText: 'Cueille les 8 cristaux du lac.',
    steps: ['Tu glisses tout droit jusqu’au premier obstacle : un bloc de glace t’arrête où il faut.', 'Quatre cristaux sont pris dans une gangue. Contre un bloc, [E] ou attaque : il file tout droit, et la brise.', 'Un bloc mal parti revient à sa place. La glace se fend sous tes pas : la troisième fois, plouf, un cœur.'],
    rule: 'Pousse les blocs sur les cristaux gelés, cueille les autres',
    unit: ['cristal', 'cristaux'],
    time: 120,
    goal: 8,
    hearts: 3,
    mat: 'never-melt-ice',
    from: 'Taillée dans le lac.',
  },
  dark: {
    who: 'Noctali',
    title: 'Les voleurs de la nuit',
    hud: 'LES VOLEURS',
    intro: 'Des Farfuret m’ont volé mes gemmes. Ils sont de l’autre côté de l’arche, dans le noir.',
    again: 'Ils sont revenus. Avec d’autres gemmes. Les miennes.',
    start: 'Passer l’arche',
    goalText: 'Attrape les 6 Farfuret.',
    steps: ['Dans le noir, on ne voit que leurs yeux.', 'Qui entre dans ta lueur fuit, puis s’efface ailleurs : coince-le, ou rattrape-le d’un dash.', 'Les Grahyèna font leur ronde : trop près, ils chargent. Un cœur.'],
    rule: 'Attrape les Farfuret, évite les Grahyèna',
    unit: ['Farfuret', 'Farfuret'],
    time: 80,
    goal: 6,
    hearts: 3,
    mat: 'mental-herb',
    from: 'Cueillie à la nuit.',
  },
  fairy: {
    who: 'Mélodelfe',
    title: 'Le bal de la Fontaine',
    hud: 'LE BAL',
    intro: 'On danse ? Les cœurs arrivent de partout, suis le rythme !',
    again: 'La musique reprend. Plus vite, cette fois.',
    start: 'Entrer dans la danse',
    goalText: 'Danse 40 pas sans en rater trois.',
    steps: ['Quand un cœur touche ta ronde, fais un pas vers lui : haut, bas, gauche ou droite.', 'Le rythme accélère.', 'Un pas raté, ou un cœur manqué : un cœur.'],
    rule: 'Un pas vers le cœur quand il touche la ronde',
    unit: ['pas', 'pas'],
    time: 50,
    goal: 40,
    hearts: 3,
    mat: 'revival-herb',
    from: 'Elle fleurit où l’on danse.',
  },
  dragon: {
    who: 'Drattak',
    title: 'Le duel du ciel',
    hud: 'LE DUEL DU CIEL',
    intro: 'Ici, on ne se bat pas au sol. Accroche-toi : je t’emmène là-haut, sur les ruines.',
    again: 'Tu en redemandes ? Le vent est bon. Accroche-toi.',
    start: 'S’envoler',
    goalText: 'Touche Drattak 6 fois : ses losanges rouges.',
    steps: ['La bande rouge montre où il va foncer : cache-toi derrière une colonne.', 'Il s’assomme dessus : cours le frapper avant qu’il se relève.', 'La colonne brisée laisse une écaille : un cœur, ou cinq secondes.', 'Plus il est blessé, plus il s’énerve : des comètes, puis du feu.'],
    rule: 'Fais-le foncer dans une colonne, puis frappe-le',
    unit: ['touche', 'touches'],
    time: 110,
    goal: 6,
    hearts: 3,
    mat: 'pearl',
    from: 'Prise au trésor.',
  },
  psychic: {
    who: 'Mentali',
    title: 'La tombe du Sanctuaire',
    hud: 'LA TOMBE',
    intro: 'Sous ce trou dort une tombe. Elle joue un air ; rejoue-le, et elle te laissera repartir.',
    again: 'La tombe s’est rendormie. Elle joue un autre air, maintenant.',
    start: 'Sauter dans le trou',
    goalText: 'Rejoue 5 airs de la tombe.',
    steps: ['Regarde les dalles s’allumer, puis marche dessus dans le même ordre.', 'L’air s’allonge d’une note à chaque fois.', 'Un faux pas : un cœur, et l’air recommence.'],
    rule: 'Regarde les dalles, puis refais leur air',
    unit: ['air', 'airs'],
    time: 120,
    goal: 5,
    hearts: 3,
    mat: 'mental-herb',
    from: 'Elle poussait sur la pierre.',
  },
  rock: {
    who: 'Grolem',
    title: 'La grotte aux rochers',
    hud: 'LES ROCHERS',
    intro: 'Dans ma grotte, chaque rocher a sa dalle. Moi, je ne fais que les déranger.',
    again: 'J’ai tout remélangé. J’ai que ça à faire.',
    start: 'Entrer dans la grotte',
    goalText: 'Range les rochers de 4 salles.',
    steps: ['Pousse chaque rocher sur une dalle : on pousse, on ne tire pas.', 'Toutes les dalles prises, la salle suivante s’ouvre.', 'Coincé ? [E] près de Grolem remet la salle en place.'],
    rule: 'Pousse chaque rocher sur une dalle',
    unit: ['salle', 'salles'],
    time: 150,
    goal: 4,
    hearts: 0,
    mat: 'smooth-rock',
    from: 'Un éclat de rocher.',
  },
};

export const isHabitatGame = (type: string): type is HabitatGame => type in TRIAL_SHEETS;
