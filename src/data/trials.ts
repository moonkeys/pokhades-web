import type { PokeType } from '../meta/habitats';

// Les jeux des habitats du vallon (18 décembre 2026, demande du joueur : « le jeu pour les autres types »). Le Volcan, le
// Dojo et le Cimetière ont chacun le leur, écrit à part (run/eruption.ts, dojotrial.ts, ghosttrial.ts) ; les quinze autres
// partagent un même déroulé (run/habitattrial.ts) et rien d'autre : chacun a sa règle (run/trials/). « Un Pokémon référent
// pour chaque habitat, lui il sera tout le temps là, tu lui parles et tu peux lancer une épreuve. » Ici, qui il est, ce
// qu'il dit, ce qu'il donne.

/** Les trois épreuves faites avant, hors de cette table. */
export type OwnTrial = 'fire' | 'fighting' | 'ghost';
export type HabitatGame = Exclude<PokeType, OwnTrial>;

export interface TrialSheet {
  /** Le nom du référent (son espèce : TRIAL_NPCS, species.ts). */
  who: string;
  /** Le nom du jeu : sur la pastille du référent, et sur la bande du haut. */
  title: string;
  hud: string;
  /** Ses mots la première fois (la règle y est), puis quand on revient. */
  intro: string;
  again: string;
  start: string;
  /** La règle en une ligne, au départ. */
  rule: string;
  /** Ce qu'on compte, au singulier et au pluriel. */
  unit: readonly [string, string];
  /** La durée (s), ce qu'il faut pour gagner, et ce qui vaut la meilleure paie. */
  time: number;
  goal: number;
  top: number;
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
    intro: 'Meuh ! Les Moumouton ont encore sauté la barrière. Ils fuient dès qu’on approche : place-toi derrière eux, et pousse-les dans l’enclos. Un dash les affole, garde-le pour les têtus.',
    again: 'Ils sont ressortis. Je crois qu’ils aiment bien que tu leur coures après.',
    start: 'Rentrer le troupeau',
    rule: 'Pousse les Moumouton dans l’enclos',
    unit: ['mouton', 'moutons'],
    time: 75,
    goal: 7,
    top: 16,
    hearts: 0,
    mat: 'white-herb',
    from: 'Elle pousse dans le pré.',
  },
  grass: {
    who: 'Rafflesia',
    title: 'Le potager assoiffé',
    hud: 'LE POTAGER',
    intro: 'Mes pousses meurent de soif ! Remplis ton eau au tonneau, trois gorgées pas plus, et passe sur celles qui pâlissent. Trois arrosages, et elles fleurissent. Une qui sèche, c’est un cœur.',
    again: 'J’ai replanté. Tu reprends l’arrosoir ?',
    start: 'Arroser les pousses',
    rule: 'Puise au tonneau, arrose avant que ça sèche',
    unit: ['fleur', 'fleurs'],
    time: 60,
    goal: 8,
    top: 18,
    hearts: 3,
    mat: 'energy-root',
    from: 'Déterrée entre deux rangs.',
  },
  water: {
    who: 'Tarpaud',
    title: 'La course aux bouées',
    hud: 'LES BOUÉES',
    intro: 'Coâ ! À l’eau ! Je te prête mes pattes. Passe dans les bouées l’une après l’autre : chacune rend un peu de temps, de moins en moins. Et ne frôle pas les Tentacool.',
    again: 'L’eau est bonne, les Tentacool aussi sont de retour. On remet ça ?',
    start: 'Se jeter à l’eau',
    rule: 'Nage de bouée en bouée avant la fin du temps',
    unit: ['bouée', 'bouées'],
    time: 10,
    goal: 12,
    top: 30,
    hearts: 0,
    mat: 'heart-scale',
    from: 'Repêchée au fond du lagon.',
  },
  bug: {
    who: 'Insécateur',
    title: 'Cache-cache au Sous-bois',
    hud: 'CACHE-CACHE',
    intro: 'Chut. Les Chenipan jouent à cache-cache dans les fourrés. Le vent secoue un buisson une fois ; un Chenipan, deux fois de suite. Fouille le bon. Dans les autres dort un Aspicot, et il pique.',
    again: 'Ils ont trouvé de nouvelles cachettes. Ouvre l’œil.',
    start: 'Compter jusqu’à dix',
    rule: 'Un buisson qui tremble deux fois cache un Chenipan',
    unit: ['Chenipan', 'Chenipan'],
    time: 60,
    goal: 8,
    top: 20,
    hearts: 3,
    mat: 'tiny-mushroom',
    from: 'Trouvé sous un fourré.',
  },
  flying: {
    who: 'Roucarnage',
    title: 'La pluie de plumes',
    hud: 'LES PLUMES',
    intro: 'Je mue, et mes plumes s’en vont avec le vent. Guette leur ombre et cueille-les avant qu’elles touchent le sol. Le vent tourne, il te poussera aussi. Les dorées comptent triple.',
    again: 'Encore une mue. J’en ai toujours trop.',
    start: 'Attraper les plumes',
    rule: 'Sois sous la plume quand elle tombe',
    unit: ['plume', 'plumes'],
    time: 45,
    goal: 18,
    top: 42,
    hearts: 0,
    mat: 'pretty-wing',
    from: 'La plus belle du lot.',
  },
  steel: {
    who: 'Magnéton',
    title: 'L’aimant de la mine',
    hud: 'L’AIMANT',
    intro: 'BZZT. JE TE PRÊTE MON CHAMP. UNE TOUCHE : TU ATTIRES. UNE AUTRE : TU REPOUSSES. LE MÉTAL EST BON. LES PIQUANTS SONT MAUVAIS. ILS VIENNENT ENSEMBLE. BZZT.',
    again: 'BZZT. LE MÉTAL FLOTTE ENCORE. TU ES UN BON AIMANT.',
    start: 'Devenir un aimant',
    rule: '[E] attirer ou repousser : le métal, pas les piquants',
    unit: ['lingot', 'lingots'],
    time: 50,
    goal: 15,
    top: 38,
    hearts: 3,
    mat: 'smooth-rock',
    from: 'Remontée de la mine.',
  },
  electric: {
    who: 'Élektek',
    title: 'La Centrale disjoncte',
    hud: 'LA PANNE',
    intro: 'Tout saute ! Cours à la borne qui grésille et relance-la avant qu’elle explose. Entre deux bornes, le courant passe où il veut : quand une ligne s’allume au sol, n’y reste pas.',
    again: 'Devine quoi ? Tout saute.',
    start: 'Relancer les bornes',
    rule: '[E] sur la borne qui grésille, hors des lignes',
    unit: ['borne', 'bornes'],
    time: 55,
    goal: 12,
    top: 24,
    hearts: 3,
    mat: 'power-herb',
    from: 'Elle pousse au pied des pylônes.',
  },
  poison: {
    who: 'Grotadmorv',
    title: 'La potion du Marais',
    hud: 'LA POTION',
    intro: 'Bloub… Je veux des couleurs. Du VIOLET : un rouge, un bleu. De l’ORANGE : un rouge, un jaune. Du VERT : un jaune, un bleu. Marche sur les bons champignons. Les mauvais mélanges… font boum.',
    again: 'Bloub… Déjà tout bu. Encore.',
    start: 'Préparer la potion',
    rule: 'Deux champignons font la couleur demandée',
    unit: ['potion', 'potions'],
    time: 60,
    goal: 9,
    top: 22,
    hearts: 3,
    mat: 'black-sludge',
    from: 'Le fond de sa potion.',
  },
  ground: {
    who: 'Kraknoix',
    title: 'Le trésor de la Dune',
    hud: 'LE TRÉSOR',
    intro: 'J’ai enterré des trésors, et oublié où. Tes pas résonnent : bleu et lent, c’est froid ; rouge et rapide, tu brûles. Creuse quand tu y es. Un trou pour rien, c’est du temps perdu.',
    again: 'J’ai tout réenterré. Et tout réoublié.',
    start: 'Chercher les trésors',
    rule: 'Plus ça bat vite, plus tu chauffes. [E] creuser',
    unit: ['trésor', 'trésors'],
    time: 75,
    goal: 7,
    top: 18,
    hearts: 0,
    mat: 'relic-copper',
    from: 'Sorti du sable.',
  },
  ice: {
    who: 'Obalie',
    title: 'La glace qui craque',
    hud: 'LA GLACE',
    intro: 'Ouaf ! On glisse ? Ramasse les cristaux sur le lac. Mais la glace se fend où tu passes : une fois, ça va ; deux fois, ça craque ; trois fois, plouf ! Laisse-lui le temps de reprendre.',
    again: 'Ouaf ! Elle a bien regelé. On y retourne ?',
    start: 'S’élancer sur le lac',
    rule: 'Cueille les cristaux, évite la glace fendue',
    unit: ['cristal', 'cristaux'],
    time: 60,
    goal: 10,
    top: 28,
    hearts: 3,
    mat: 'never-melt-ice',
    from: 'Taillée dans le lac.',
  },
  dark: {
    who: 'Noctali',
    title: 'Un, deux, trois, Noctali',
    hud: 'UN, DEUX, TROIS…',
    intro: 'Mes gemmes traînent par ici. Prends-les, si tu peux. Tant que je compte, je ne regarde pas. Au dernier mot, je me retourne. Et ce qui bouge, je le vois.',
    again: 'Tu reviens me voler ? Bien. Je compte.',
    start: 'Voler les gemmes',
    rule: 'Vole tant qu’il compte, fige-toi quand il regarde',
    unit: ['gemme', 'gemmes'],
    time: 60,
    goal: 18,
    top: 45,
    hearts: 3,
    mat: 'mental-herb',
    from: 'Cueillie à la nuit.',
  },
  fairy: {
    who: 'Mélofée',
    title: 'Le bal de la Fontaine',
    hud: 'LE BAL',
    intro: 'On danse ? Les cœurs arrivent de partout ! Quand l’un d’eux touche ta ronde, fais un pas vers lui : en haut, en bas, à gauche, à droite. Écoute le rythme, il accélère.',
    again: 'La musique n’a pas cessé. Viens !',
    start: 'Entrer dans la danse',
    rule: 'Un pas vers le cœur quand il touche la ronde',
    unit: ['pas', 'pas'],
    time: 45,
    goal: 30,
    top: 64,
    hearts: 0,
    mat: 'revival-herb',
    from: 'Elle fleurit où l’on danse.',
  },
  dragon: {
    who: 'Drattak',
    title: 'Les œufs du dragon',
    hud: 'LES ŒUFS',
    intro: 'Les œufs ont roulé hors du nid. Rapporte-les, un par un. Moi ? Je souffle sur tout ce qui approche. C’est l’instinct. Un dash, et l’œuf t’échappe.',
    again: 'Ils ont encore roulé. Je souffle toujours.',
    start: 'Rapporter les œufs',
    rule: 'Un œuf à la fois jusqu’au nid, sans dasher',
    unit: ['œuf', 'œufs'],
    time: 60,
    goal: 8,
    top: 18,
    hearts: 3,
    mat: 'pearl',
    from: 'Prise au trésor.',
  },
  psychic: {
    who: 'Mentali',
    title: 'La tombe du Sanctuaire',
    hud: 'LA TOMBE',
    intro: 'Sous ce trou dort une tombe. Ses dalles s’éveillent l’une après l’autre ; marche sur elles dans le même ordre. La mélodie s’allonge à chaque fois. Trois faux pas, et elle te rend au jour.',
    again: 'La tombe s’est rendormie. Elle joue un autre air, maintenant.',
    start: 'Descendre dans le trou',
    rule: 'Regarde les dalles, puis refais leur air',
    unit: ['mélodie', 'mélodies'],
    time: 120,
    goal: 4,
    top: 7,
    hearts: 3,
    mat: 'mental-herb',
    from: 'Elle poussait sur la pierre.',
  },
  rock: {
    who: 'Grolem',
    title: 'La grotte aux rochers',
    hud: 'LES ROCHERS',
    intro: 'Dans ma grotte, chaque rocher a sa dalle. Pousse-les dessus : on pousse, on ne tire pas. Coincé ? Demande, et je remets la salle en place.',
    again: 'J’ai tout remélangé. J’ai que ça à faire.',
    start: 'Entrer dans la grotte',
    rule: 'Pousse chaque rocher sur une dalle',
    unit: ['dalle', 'dalles'],
    time: 120,
    goal: 5,
    top: 14,
    hearts: 0,
    mat: 'smooth-rock',
    from: 'Un éclat de rocher.',
  },
};

export const isHabitatGame = (type: string): type is HabitatGame => type in TRIAL_SHEETS;
