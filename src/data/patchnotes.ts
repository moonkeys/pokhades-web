// Notes de version, montrées dans le menu (onglet « Nouveautés » des réglages,
// et « Nouveautés » au menu principal, marqué « Nouveau ! » tant que la
// dernière n'a pas été lue). La plus récente d'abord ; on en ajoute une en
// tête à chaque mise en ligne.

/**
 * Une image d'une note (demande du 26 novembre 2026 : « montrer des screenshots du jeu pour mieux
 * visualiser les nouveautés, mettre aussi les sprites de nouveaux objets »). Les captures sont
 * dans public/game/patchnotes/ et se refont avec `node scripts/shoot.mjs` ; les vignettes
 * reprennent les images du jeu (illustrations de public/game/artwork, icônes d'objets).
 */
export interface PatchImage {
  /** Chemin servi, en « /game/… » (vite.config.ts y ajoute la base de GitHub Pages). */
  src: string;
  /** Légende, aussi texte de remplacement. */
  caption: string;
  /** « shot » : capture d'écran, sur toute la largeur ; « icon » : vignette, en rangée sous la section. */
  kind: 'shot' | 'icon';
  /** Pixel art (sprite, icône d'objet) : agrandi sans flou. */
  pixel?: boolean;
}

export interface PatchSection {
  title: string;
  items: string[];
  /** Captures et vignettes, sous les lignes de la section. */
  images?: PatchImage[];
}

/** Les illustrations officielles d'une liste d'espèces, en vignettes (« Florizarre », 3…). */
export const artIcons = (mons: [string, number][]): PatchImage[] => mons.map(([caption, id]) => ({ src: `/game/artwork/${id}.png`, caption, kind: 'icon' }));

export interface PatchNote {
  /** Identifiant unique (sert à savoir si le joueur l'a lue). */
  id: string;
  date: string;
  title: string;
  sections: PatchSection[];
}

export const PATCH_NOTES: readonly PatchNote[] = [
  {
    id: '2026-12-22-type',
    date: '22 décembre 2026',
    title: 'Chacun son style',
    sections: [
      {
        title: 'En combat',
        items: [
          'L’attaque de base est du type de ton Pokémon dès qu’il en a une : Pikachu frappe à l’Éclair.',
          'Sous tes attaques, on lit quoi faire : « Frappe 2 fois », puis « Coup final ! ».',
          'Quand le coup final est prêt, la meilleure attaque contre l’ennemi le plus proche vibre.',
          'Le dash soulève un peu de fumée derrière les pattes.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-touches',
    date: '22 décembre 2026',
    title: 'Une touche pour attaquer',
    sections: [
      {
        title: 'Les commandes',
        items: [
          'Ton attaque de base est toujours sur la première touche (1 ou Q), ou sur X à la manette. Les trois autres servent à finir.',
          'Avec une manette, ses boutons s’affichent sur tes attaques.',
        ],
      },
      {
        title: 'En combat',
        items: [
          'Au contact, un croissant montre exactement ce que ton coup touche. Ces attaques portent un peu moins loin.',
          'Les Pokémon sauvages frappent moins fort.',
          'Les grands titres reprennent les couleurs du reste du jeu.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-lisible',
    date: '22 décembre 2026',
    title: 'On y voit plus clair',
    sections: [
      {
        title: 'En combat',
        items: [
          'Beaucoup moins d’effets à l’écran : les grandes animations sont pour ton coup final, et les attaques de tes compagnons restent en retrait.',
          'L’attaque de base suit la spécialité du Pokémon : un tir pour un attaquant spécial, un coup au contact pour un physique.',
          'Le second coup de base frappe un peu plus fort, et c’est le coup final qui brûle, empoisonne ou paralyse.',
          'Les dresseurs te regardent toujours et ne reculent plus : ils gardent leur place et te suivent si tu t’éloignes.',
        ],
      },
      {
        title: 'L’argent',
        items: ['Un Butin rapporte toujours 100 ₽.', 'Recharger l’étal d’une boutique rend ses objets un peu plus chers.'],
      },
    ],
  },
  {
    id: '2026-12-22-coup-final',
    date: '22 décembre 2026',
    title: 'Paf, paf… et coup final',
    sections: [
      {
        title: 'Le coup final',
        items: [
          'Ton attaque la moins puissante devient ton attaque de base : elle recharge très vite.',
          'Touche deux fois avec elle, et les autres s’allument en jaune : la suivante est un coup final, bien plus fort. Lancée sans préparation, elle est plus faible.',
          'Une esquive parfaite prépare le coup final d’un coup et recharge toutes tes attaques. Un coup encaissé te fait perdre une touche.',
        ],
      },
      {
        title: 'L’argent',
        items: [
          'Les prix montent à chaque acte : en fin de run, les meilleurs articles dépassent 1000 ₽. Chaque soin acheté rend les suivants plus chers.',
          'La Bourse de départ donne 50 ₽ par palier.',
        ],
      },
      {
        title: 'La difficulté',
        items: [
          'Elle suit mieux la taille de ton équipe : plus douce avec un seul Pokémon, elle monte à chaque membre.',
          'Les Pokémon adverses n’arrivent plus en tas : ils sortent espacés, l’un après l’autre.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-fluide',
    date: '22 décembre 2026',
    title: 'Plus fluide',
    sections: [
      {
        title: 'En combat',
        items: [
          'Les salles pleines d’herbes hautes ne ralentissent plus le jeu.',
          'Le dash est plus discret : une seule image pâle derrière ton Pokémon.',
          'Les Pokémon d’une salle se chargent dès que tu y entres.',
        ],
      },
      {
        title: 'Au Repaire',
        items: [
          'Un double-clic ne met plus deux fois le même Pokémon dans l’équipe. Si c’était arrivé à la tienne, elle est réparée.',
          'Dans l’équipe et au Pokédex, la fiche du Pokémon choisi reste à l’écran quand tu fais défiler la liste.',
          'Une petite Poké Ball tourne en bas à droite quand quelque chose charge.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-vrais-combats',
    date: '22 décembre 2026',
    title: 'Ils ne se laissent plus faire',
    sections: [
      {
        title: 'Les ennemis',
        items: [
          'Les Pokémon adverses esquivent : un pas de côté quand ton coup part. Frappe-les pendant qu’ils préparent le leur.',
          'Passé la première salle, les sauvages lancent de vraies attaques, avec leur zone marquée en rouge au sol.',
          'On ne peut plus les interrompre en boucle, même à plusieurs.',
          'Plus de sauvages dès la deuxième salle, et des ennemis plus coriaces dès que tu es deux.',
          'C’est le dresseur devant toi qui lance ses Pokémon.',
        ],
      },
      {
        title: 'Le reste',
        items: [
          'Une esquive parfaite repousse les sauvages tout proches et casse leur attaque.',
          'Le dash laisse une traînée derrière toi.',
          'Les ₽ se font plus rares : 100 au plus par gain.',
          'Plus de barre de vie au-dessus d’un boss, celle du haut suffit. Les titres prennent les couleurs du logo Pokémon.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-nerveux',
    date: '22 décembre 2026',
    title: 'Ça répond, ça enchaîne',
    sections: [
      {
        title: 'Les commandes',
        items: [
          'Garde une attaque enfoncée : elle repart toute seule dès qu’elle est prête.',
          'Une attaque ou un dash pressé un poil trop tôt n’est plus perdu : il part dès qu’il peut.',
          'En run, le dash marche aussi à l’arrêt, droit devant toi.',
        ],
      },
      {
        title: 'Les salles',
        items: [
          'Quand il ne reste qu’un sauvage debout, la vague suivante arrive. Les dresseurs te rejoignent sans attendre leur tour.',
          'Le compteur de combo ne s’affiche plus. Trois coups enchaînés frappent toujours plus fort.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-piste',
    date: '22 décembre 2026',
    title: 'La piste est à vous, et Drattak se fâche',
    sections: [
      {
        title: 'La course',
        items: [
          'Pendant une course, les habitants quittent la piste : il ne reste que tes cinq rivaux. Chacun a sa couleur, au sol, au-dessus de la tête, sur le plan et au classement, affiché en direct. Hors de l’écran, son portrait te dit où il est.',
          'Les boosts sont de grands panneaux à flèches. Pars pile au signal, ou cours dans le sillage d’un rival, et tu gagnes encore de la vitesse.',
          'Quatre objets de plus : la boule de fer qui roule sur la piste, le ballon qui te porte, la tempête de sable qui ralentit tous ceux de devant, et le carton rouge qui échange ta place.',
        ],
        images: [
          { src: '/game/patchnotes/piste-rivaux.webp', caption: 'Chaque rival a sa couleur', kind: 'shot' },
          { src: '/game/assets/essentials/items/IRONBALL.png', caption: 'Boule de fer', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/AIRBALLOON.png', caption: 'Ballon', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/SMOOTHROCK.png', caption: 'Tempête', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/REDCARD.png', caption: 'Échange', kind: 'icon', pixel: true },
        ],
      },
      {
        title: 'Le duel de Drattak',
        items: [
          'On voit enfin Drattak te poser là-haut. Ses losanges rouges disent combien de coups il lui reste, et une flèche montre la colonne où te cacher.',
          'Le duel a trois temps : il fonce ; blessé, il appelle des comètes ; furieux, il laisse du feu derrière lui. Une colonne brisée laisse une écaille : un cœur, ou cinq secondes.',
          'Des ruines flottent tout autour : crâne, trésor, statue, œufs.',
        ],
        images: [{ src: '/game/patchnotes/piste-duel.webp', caption: 'Sors des cercles !', kind: 'shot' }],
      },
      {
        title: 'La Centrale et l’Acier',
        items: [
          'La Centrale est posée sur la barrière du nord, et sa cour s’agrandit : un terrain d’arène électrique, des machines, des câbles d’un pylône à l’autre.',
          'Un wagonnet roule entre la Mine de fer et le dépôt : monte dedans. Au dépôt, le tapis roulant t’emporte avec les caisses.',
          'Les nids ne passent plus sous les machines ni sous les arbres. Et dans la Centrale, des Voltorbe bien visibles remplacent les Magnéti, qu’on ne voyait pas.',
        ],
        images: [
          { src: '/game/patchnotes/piste-centrale.webp', caption: 'La Centrale, contre la barrière', kind: 'shot' },
          { src: '/game/patchnotes/piste-depot.webp', caption: 'Le dépôt et son tapis roulant', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-22-course',
    date: '22 décembre 2026',
    title: 'La course de Libégon',
    sections: [
      {
        title: 'Trois circuits, cinq rivaux',
        items: [
          'Libégon a rangé sa pelle : la fouille du désert laisse la place à une course. Le départ est dans le sable, au bout de la grande allée.',
          'Trois circuits de deux tours : la boucle de l’ouest (la forêt, le cimetière, le lagon), la boucle du volcan (les falaises, la plage de l’est), et le grand tour du Repaire, qui passe par le lac, le camp du nord et le Sanctuaire.',
          'Galopa, Arcanin, Élecsprint, Tauros et Rhinocorne courent contre toi. Finis dans les trois premiers pour être payé, premier pour l’être bien. Chaque circuit garde ta meilleure place et ton meilleur temps.',
        ],
        images: [
          { src: '/game/patchnotes/course-depart.webp', caption: 'Sur la ligne, dans le désert', kind: 'shot' },
          { src: '/game/patchnotes/course-camp.webp', caption: 'Le grand tour passe par le camp', kind: 'shot' },
          { src: '/game/patchnotes/course-volcan.webp', caption: 'La plage, derrière le volcan', kind: 'shot' },
          ...artIcons([
            ['Galopa', 78],
            ['Arcanin', 59],
            ['Élecsprint', 310],
            ['Tauros', 128],
            ['Rhinocorne', 111],
          ]),
        ],
      },
      {
        title: 'Tous les coups sont permis',
        items: [
          'Frappe un rival, ou dashe à travers lui : il s’arrête, puis se traîne un moment. Eux aussi frappent ; un « ! » rouge les annonce.',
          'Les plaques dorées te lancent. Les Poké Balls donnent un turbo, un bouclier, un piège à laisser derrière toi, une onde qui file sur celui de devant, ou une étoile qui renverse tout. Les derniers tombent sur les meilleurs.',
          'On court : pas question de nager, ni de couper. Loin de la piste, une flèche te ramène là où tu l’as quittée.',
        ],
      },
    ],
  },
  {
    id: '2026-12-22-volee',
    date: '22 décembre 2026',
    title: 'Drattak t’emporte, et l’on entre partout',
    sections: [
      {
        title: 'La montagne',
        items: [
          'Le duel du ciel remplace les œufs : Drattak te prend dans ses griffes et te pose sur une ruine en plein ciel. Fais-le charger dans une colonne, puis frappe-le tant qu’il est sonné.',
          'La grande volée remplace la pluie de plumes : un tourbillon te jette en l’air, tu planes par-dessus les falaises, et tu ramènes les petits de Roucarnage. Gare à Rapasdepic.',
          'La terrasse des dragons gagne quatre rangées, des nids et des colonnes. Chez les Vol : un grand nid sur la crête, des statues ailées, des fleurs, et des volées de Piafabec qui passent.',
        ],
        images: [
          { src: '/game/patchnotes/volee-duel.webp', caption: 'Drattak va s’assommer sur la colonne', kind: 'shot' },
          { src: '/game/patchnotes/volee-petits.webp', caption: 'Les petits de Roucarnage suivent en file', kind: 'shot' },
          ...artIcons([
            ['Drattak', 373],
            ['Roucarnage', 18],
            ['Roucool', 16],
            ['Rapasdepic', 22],
          ]),
        ],
      },
      {
        title: 'On entre dans la mine, la Centrale et les huttes',
        items: [
          'La Mine de fer est une vraie grotte : six filons au fond des galeries, et au-dessus de chacun ce qu’il donne le plus. Trois fouilles par run.',
          'La Centrale remonte tout au nord, contre la barrière. On passe sa porte, et l’on relance cinq générateurs de téléporteur en téléporteur.',
          'L’Acier prend toute la plaine sous la Centrale : les rails de la mine y descendent. Le volcan recule vers la mer.',
          'La forêt a son village : cinq huttes où l’on entre, avec leurs lits, leurs dormeurs et leurs bavards.',
          'La tombe de Mentali s’ouvre sur un escalier, et une flèche montre chaque entrée et chaque sortie.',
        ],
        images: [
          { src: '/game/patchnotes/volee-mine.webp', caption: 'Un filon de fossiles, dans la mine', kind: 'shot' },
          { src: '/game/patchnotes/volee-centrale.webp', caption: 'Les téléporteurs de la Centrale', kind: 'shot' },
          { src: '/game/patchnotes/volee-dortoir.webp', caption: 'Le dortoir des Chenipan', kind: 'shot' },
        ],
      },
      {
        title: 'Les autres jeux',
        items: [
          'Les ballons : le cerceau ne bouge plus tant que tu ne l’as pas passé, la visée t’aide, et entrer dans le cerceau ballon en main compte aussi. Mais les Tentacool plongent et remontent, et Tentacruel barre la route.',
          'Les Farfuret se laissent attraper, les dashs se rechargent plus vite, et un dash ne traverse plus les falaises.',
        ],
        images: artIcons([
          ['Tentacool', 72],
          ['Tentacruel', 73],
        ]),
      },
    ],
  },
  {
    id: '2026-12-21-surplace',
    date: '21 décembre 2026',
    title: 'On joue sur place, et une ferme deux fois plus grande',
    sections: [
      {
        title: 'Plus de passage au sol',
        items: [
          'Les jeux se jouent là où se tient le référent, dans son habitat : plus de tourbillon, plus de téléportation. Le jour se lève sur l’habitat le temps du jeu.',
          'Pour arrêter, sors de l’habitat : un avertissement, puis tu t’arrêtes là.',
          'Seuls ceux qui ont une vraie entrée gardent leur lieu : la tombe sous le trou de Mentali, l’arche de Noctali, et la grotte de Grolem, où l’on entre par sa bouche. On en remonte en revenant à l’entrée.',
          'Des formes finales pour les référents : Magnézone, Élekable, Libégon et Mélodelfe.',
        ],
      },
      {
        title: 'La ferme',
        items: [
          'Elle prend tout l’ouest du vallon, du lac au sanctuaire de Noctali : un potager de vrais arbres à baies, une bergerie close, le grand pré et la maison du fermier. Le puits et la hutte ronde sont partis.',
          'Le troupeau se joue dans la ferme même : on ramène les Moumouton à la bergerie. Ils bêlent, se débattent sur ton dos, et se réveillent plus vite au fil du jeu.',
          'Au 2ᵉ rentré, Moumouflon défend le troupeau : il vise, puis charge. Esquive, et assomme-le pendant qu’il est étourdi. Au 4ᵉ, Mastouffe, le chien de berger, court après qui porte un mouton et réveille les assommés.',
        ],
        images: [
          { src: '/game/patchnotes/surplace-troupeau.webp', caption: 'Le troupeau, dans la ferme', kind: 'shot' },
          { src: '/game/patchnotes/surplace-belier.webp', caption: 'Moumouflon vise', kind: 'shot' },
          { src: '/game/patchnotes/surplace-potager.webp', caption: 'Le potager de baies', kind: 'shot' },
          ...artIcons([
            ['Moumouflon', 832],
            ['Mastouffe', 508],
          ]),
        ],
      },
      {
        title: 'La Centrale et la mine',
        items: [
          'La Centrale devient un casse-tête : deux interrupteurs cachés dans quinze bornes. Le premier trouvé, le second est juste à côté ; le mauvais, et tout se referme ailleurs. Trois lampes à allumer.',
          'Galeking tient la Mine de fer, un « ! » au-dessus tant qu’il reste une paroi : parle-lui, ou entre dans la mine. La fouille est celle des souterrains de Sinnoh : tu casses la paroi, et les fossiles apparaissent.',
        ],
        images: [
          { src: '/game/patchnotes/surplace-verrous.webp', caption: 'Les verrous de la Centrale', kind: 'shot' },
          { src: '/game/patchnotes/surplace-galeking.jpg', caption: 'La fiche de Galeking', kind: 'shot' },
          { src: '/game/patchnotes/surplace-fouille.webp', caption: 'Un fossile sous la roche', kind: 'shot', pixel: true },
          ...artIcons([
            ['Galeking', 306],
            ['Libégon', 330],
            ['Magnézone', 462],
            ['Élekable', 466],
            ['Mélodelfe', 36],
          ]),
        ],
      },
    ],
  },
  {
    id: '2026-12-21-portes',
    date: '21 décembre 2026',
    title: 'On entre à pied, et la Mine de fer',
    sections: [
      {
        title: 'Le passage s’ouvre devant toi',
        items: [
          'Plus de téléportation : le référent te donne sa fiche, ouvre un passage à côté de lui, et tu y entres à pied. Noctali ouvre son arche, Mentali sa tombe, Ectoplasma son portail : même chose.',
          'Plus de cercle qui se referme : un fondu au noir, bref, et l’on se retrouve sur le terrain.',
          'Pour rentrer quand tu veux, un passage t’attend là où tu es arrivé : reste dessus un instant, et tu es au vallon.',
          'Les référents ne flânent plus : ils t’attendent à leur poste, un « ! » au-dessus tant que leur jeu n’a pas payé cette run.',
          'La fiche est refaite : le référent dans son cadre à gauche, la mission dans un autre, et le temps et les récompenses en gros.',
        ],
        images: [{ src: '/game/patchnotes/portes-passage.webp', caption: 'Le passage ouvert près de Rafflesia', kind: 'shot' }],
      },
      {
        title: 'Trois jeux refaits, encore',
        items: [
          'Le troupeau : frappe un Moumouton, il tombe K.O. ; ramasse-le, porte-le sur ton dos et dépose-le dans l’enclos. Il se réveille au bout de quelques secondes.',
          'Les ballons : prends un ballon en le touchant, vise, et lance-le en cloche dans le cerceau. Les Tentacool piquent et te le font lâcher.',
          'Le potager devient « Les voleurs du potager » : des Mystherbe sortent de terre pour manger les pousses de Rafflesia. Arrache-les avant que leur cercle se referme.',
          'Papilusion remplace Insécateur au Sous-bois, et la ferme s’étend vers l’ouest : un pré clos, deux carrés de cultures, un puits, du foin. La forêt grandit vers le sud.',
        ],
        images: [
          { src: '/game/patchnotes/portes-troupeau.webp', caption: 'Un Moumouton K.O. sur le dos', kind: 'shot' },
          { src: '/game/patchnotes/portes-ballons.webp', caption: 'Un ballon en main, le cerceau en vue', kind: 'shot' },
          { src: '/game/patchnotes/portes-potager.webp', caption: 'Les voleurs du potager', kind: 'shot' },
          { src: '/game/patchnotes/portes-ferme.webp', caption: 'La ferme agrandie', kind: 'shot' },
        ],
      },
      {
        title: 'La Mine de fer',
        items: [
          'Entre dans la bouche de la mine, au pied de la montagne : une paroi à fouiller, à la pioche ou au marteau, avant qu’elle s’effondre.',
          'On y trouve des fossiles : le premier de chaque sorte réveille son Pokémon au Repaire (Kabuto, Amonita, Ptéra, Lilia, Anorith, Kranidos, Dinoclier). Et des pierres, des éclats, des Écailles Cœur, revendus en Baies.',
          'Deux parois par run.',
        ],
        images: [
          { src: '/game/patchnotes/portes-fouille.webp', caption: 'La paroi de la Mine de fer', kind: 'shot', pixel: true },
          { src: '/game/assets/essentials/items/HELIXFOSSIL.png', caption: 'Nautile', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/OLDAMBER.png', caption: 'Vieil Ambre', kind: 'icon', pixel: true },
          ...artIcons([
            ['Kabuto', 140],
            ['Ptéra', 142],
            ['Lilia', 345],
            ['Dinoclier', 410],
            ['Papilusion', 12],
          ]),
        ],
      },
    ],
  },
  {
    id: '2026-12-21-jeux',
    date: '21 décembre 2026',
    title: 'Les jeux passent de l’autre côté',
    sections: [
      {
        title: 'Un vrai terrain pour chaque jeu',
        items: [
          'Chaque jeu du vallon se joue maintenant de l’autre côté : un grand terrain rien qu’à lui, dans le décor de son type. On y entre dans un cercle aux couleurs du type.',
          'Un objectif net : atteint, c’est gagné, et c’est fini. Le temps qui reste fait la paie et le record.',
          'Avant de partir, une fiche : l’objectif en gros, comment s’y prendre, le temps, les cœurs, ton meilleur temps et ce que tu gagnes.',
          'Les référents flânent autour de leur poste, et pendant le jeu aussi.',
        ],
        images: [{ src: '/game/patchnotes/jeux-fiche.jpg', caption: 'La fiche de Givrali', kind: 'shot' }],
      },
      {
        title: 'Trois jeux refaits',
        items: [
          'Le troupeau : six Moumouton se baladent dans un grand pré. Passe derrière eux pour les pousser par la porte de l’enclos.',
          'Les ballons : dans le bassin de Tarpaud, nage jusqu’aux ballons et pousse-les dans le cerceau. Il change de place, puis se met à dériver.',
          'Les voleurs : des Farfuret ont pris les gemmes de Noctali. Dans le noir, on ne voit que leurs yeux ; ils esquivent le dash et les Grahyèna font leur ronde.',
        ],
        images: [
          { src: '/game/patchnotes/jeux-troupeau.webp', caption: 'Le grand pré du troupeau', kind: 'shot' },
          { src: '/game/patchnotes/jeux-ballons.webp', caption: 'Les ballons du bassin', kind: 'shot' },
          { src: '/game/patchnotes/jeux-voleurs.webp', caption: 'Les voleurs dans le noir', kind: 'shot' },
        ],
      },
      {
        title: 'L’arche de Noctali',
        items: [
          'Noctali a perdu son Morceau d’Étoile quelque part dans le vallon. Rapporte-le-lui : son arche s’ouvre, et l’on passe dessous pour jouer.',
          'Plus dur partout : il faut plus de fleurs, de trésors, de pas de danse ; au bal, un cœur manqué coûte un cœur.',
        ],
        images: [
          { src: '/game/patchnotes/jeux-arche.webp', caption: 'L’arche ouverte', kind: 'shot' },
          ...artIcons([
            ['Givrali', 471],
            ['Noctali', 197],
            ['Farfuret', 215],
            ['Tarpaud', 186],
          ]),
        ],
      },
    ],
  },
  {
    id: '2026-12-21-habitats',
    date: '21 décembre 2026',
    title: 'Un jeu par habitat',
    sections: [
      {
        title: 'Quinze référents',
        items: [
          'Chaque habitat du vallon a son référent, près de son urne. Parle-lui : il a un jeu à te proposer, chacun sa règle.',
          'Pousse les Moumouton dans l’enclos, arrose le potager, nage de bouée en bouée, fouille le buisson qui tremble deux fois, attrape les plumes avant qu’elles tombent.',
          'Trie le métal des piquants avec l’aimant de Magnéton, relance les bornes de la Centrale, mélange les couleurs au Marais, cherche le trésor de la Dune à l’oreille.',
          'Glisse sur le lac sans repasser trois fois au même endroit, vole les gemmes de Noctali quand il ne regarde pas, danse au bal de la Fontaine, rapporte les œufs de Drattak.',
          'Le jour se lève le temps du jeu : on y voit enfin clair.',
        ],
        images: [
          { src: '/game/patchnotes/habitats-troupeau.webp', caption: 'L’enclos du troupeau', kind: 'shot' },
          { src: '/game/patchnotes/habitats-glace.webp', caption: 'La glace qui craque', kind: 'shot' },
          { src: '/game/patchnotes/habitats-bal.webp', caption: 'Le bal de la Fontaine', kind: 'shot' },
        ],
      },
      {
        title: 'Sous terre',
        items: [
          'Près du Sanctuaire, un trou. Saute : une tombe dort dessous, et ses dalles jouent un air qu’il faut refaire du pied.',
          'Au pied de la montagne, Grolem ouvre sa grotte : pousse chaque rocher sur sa dalle. On pousse, on ne tire pas.',
        ],
        images: [
          { src: '/game/patchnotes/habitats-tombe.webp', caption: 'La tombe du Sanctuaire', kind: 'shot' },
          { src: '/game/patchnotes/habitats-rochers.webp', caption: 'La grotte aux rochers', kind: 'shot' },
        ],
      },
      {
        title: 'Ce que ça rapporte',
        items: ['Des Baies et un matériau de l’habitat, une fois par run ; plus tu dépasses la cible, plus il y en a. Le nectar du type à la première victoire.'],
        images: artIcons([
          ['Écrémeuh', 241],
          ['Obalie', 363],
          ['Mentali', 196],
          ['Grolem', 76],
          ['Drattak', 373],
        ]),
      },
    ],
  },
  {
    id: '2026-12-18-spectres',
    date: '18 décembre 2026',
    title: 'Les spectres t’attrapent',
    sections: [
      {
        title: 'L’Envers',
        items: [
          'Un spectre qui te touche te ligote. Martèle les touches pour te libérer ; trop lent, tu perds un cœur. Chaque prise serre plus fort que la précédente.',
          'Tout près, dans ton dos, ils se jettent sur toi.',
          'Les feux follets filent en crochet, puis s’essoufflent. On les attrape dans une gerbe de feu bleu, ou d’un dash, en plein vol. La mission ne se fait qu’une fois.',
        ],
        images: [{ src: '/game/patchnotes/portail-ligote.webp', caption: 'Ligoté dans le noir', kind: 'shot' }],
      },
      {
        title: 'Le vallon',
        items: [
          'Les deux arches remontent : celle des Ténèbres au fond de son plateau, celle du Cimetière contre sa grille.',
          'Le passage entre la Falaise et le Cimetière s’élargit, jusqu’au sentier de l’est.',
          'La lave coule droit sous le pont du volcan.',
          'Les Pokémon Eau ont trouvé leur lagon : certains flânaient encore là où était la Mare.',
        ],
      },
    ],
  },
  {
    id: '2026-12-18-desert',
    date: '18 décembre 2026',
    title: 'Le désert, la mer, la Banquise',
    sections: [
      {
        title: 'Le sud du vallon',
        items: [
          'Tout le sud de l’île est un désert : cactus, oasis et plateau de la Dune, puis une plage bordée de palmiers.',
          'La Banquise a pris le large. Un chemin de glace part de la plage et traverse l’océan : élance-toi, tu glisses d’une traite jusqu’à l’autre rive.',
          'Au bout, trois lacs gelés, des tipis, et une chaîne de montagnes de neige que personne ne passe.',
          'La Falaise des Ténèbres gagne l’est, à la place de la forêt : son autel a son cercle de runes, entre deux brasiers.',
        ],
        images: [
          { src: '/game/patchnotes/vallon-traversee.webp', caption: 'Le chemin de glace', kind: 'shot' },
          { src: '/game/patchnotes/vallon-sommets.webp', caption: 'La Banquise, au pied des sommets', kind: 'shot' },
          { src: '/game/patchnotes/vallon-falaise-est.webp', caption: 'L’autel des Ténèbres', kind: 'shot' },
          { src: '/game/patchnotes/vallon-carte-sud.webp', caption: 'Tout le sud, vu d’en haut', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-18-portail',
    date: '18 décembre 2026',
    title: 'Le portail du Cimetière',
    sections: [
      {
        title: 'De l’autre côté',
        items: [
          'Au Cimetière, Ectoplasma a laissé filer cinq feux follets entre les tombes. Rattrape-les : la lune de l’arche se remplit, et le portail s’ouvre pour de bon.',
          'Derrière, c’est l’Envers : le noir, une petite lueur autour de toi, et des âmes à ramasser.',
          'Les spectres avancent quand tu leur tournes le dos. Regarde-les, ils se figent ; fonce dessus, ils s’évaporent.',
          'Repasse la porte quand tu veux, à partir de cinq âmes. Plus tu attends, plus ils sont nombreux, et à terre tu perds tout.',
          'Ectoplasma paie en Baies et en Herbes Rappel, une fois par run, et d’un Nectar Étrange au premier retour.',
        ],
        images: [
          { src: '/game/patchnotes/portail-ouvert.webp', caption: 'Le portail, la lune pleine', kind: 'shot' },
          { src: '/game/patchnotes/portail-envers.webp', caption: 'Une âme, et quelqu’un derrière', kind: 'shot' },
        ],
      },
      {
        title: 'Le volcan voit plus grand',
        items: [
          'Quand Chartor réveille le volcan, l’île s’agrandit : la roche gagne sur la lave, et l’on tourne autour du cône.',
          'Le volcan crache de l’or et du violet : les braises se ramassent, les braises noires sont des pièges qui sautent.',
          'Au vallon, la lave entoure le pied du volcan et toutes ses coulées s’y jettent.',
          'Plus de flambeaux au pont, et de la place à l’arrivée pour remonter droit vers le nord de l’île.',
        ],
        images: [{ src: '/game/patchnotes/volcan-eruption.webp', caption: 'L’or à prendre, le violet à fuir', kind: 'shot' }],
      },
      {
        title: 'Au dojo, au corps à corps',
        items: ['Plus de cercle de portée : toi, les élèves et Mackogneur ne frappez qu’au contact.'],
      },
    ],
  },
  {
    id: '2026-12-18-dojo',
    date: '18 décembre 2026',
    title: 'Le dojo ouvre ses portes',
    sections: [
      {
        title: 'La deuxième épreuve du vallon',
        items: [
          'Au Tatami, Mackogneur garde la salle au toit rouge : parle-lui, et la porte s’ouvre. On y entre pour de vrai.',
          'Trois épreuves à la suite : douze mannequins à casser avant la fin du compte, deux vagues d’élèves, puis le maître.',
          'On est soigné entre deux épreuves, et perdre ne coûte rien. Le paillasson ramène dehors.',
          'Plus tu es rapide, plus Mackogneur te donne de Baies et d’Herbes Pouvoir, une fois par run. Ton meilleur temps est gardé.',
          'Un Nectar Ardent t’attend à la première victoire.',
        ],
        images: [
          { src: '/game/patchnotes/dojo-frappe.webp', caption: 'Les mannequins, sous l’œil du maître', kind: 'shot' },
          { src: '/game/patchnotes/dojo-maitre.webp', caption: 'Face à Mackogneur', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-18-eruption',
    date: '18 décembre 2026',
    title: 'Le volcan entre en éruption',
    sections: [
      {
        title: 'Une première épreuve au vallon',
        items: [
          'Au pied du volcan, Chartor t’attend : parle-lui, et le volcan se réveille.',
          'Une minute à tenir avec trois cœurs : les bombes sortent du cratère, des failles courent au sol, puis viennent les salves.',
          'Ramasse les braises : plus tu en as, plus Chartor te donne de Baies et de Charbon, une fois par run.',
          'Un Nectar Ardent t’attend à la première victoire.',
        ],
        images: [
          { src: '/game/patchnotes/eruption-bombes.webp', caption: 'Les bombes du volcan', kind: 'shot' },
          { src: '/game/patchnotes/eruption-salve.webp', caption: 'La salve finale', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-18-vallon-lagon',
    date: '18 décembre 2026',
    title: 'Le Perchoir, le lagon et le pont',
    sections: [
      {
        title: 'Le vallon redessiné',
        items: [
          'L’Eau a sa plage au sud-ouest, sous le Cimetière : un lagon, des nénuphars, un ponton jusqu’à l’urne.',
          'Le Perchoir s’étend jusqu’au coin nord-est, sans neige, dans les nuages ; la montagne finit sur ses falaises.',
          'Les colonnes brisées des dragons flottent, la Dune s’élargit, et des rochers ferment la mer.',
        ],
        images: [
          { src: '/game/patchnotes/vallon-lagon.webp', caption: 'Le lagon de l’Eau', kind: 'shot' },
          { src: '/game/patchnotes/vallon-perchoir.webp', caption: 'Les crêtes du Perchoir', kind: 'shot' },
        ],
      },
      {
        title: 'Le pont du volcan',
        items: [
          'On marche sur le tablier sans grimper sur le garde-corps, et l’on passe derrière celui du bas.',
          'Le volcan remonte encore au nord.',
        ],
        images: [{ src: '/game/patchnotes/vallon-pont.webp', caption: 'Le pont et l’île du volcan', kind: 'shot' }],
      },
    ],
  },
  {
    id: '2026-12-15-volcan-ile',
    date: '15 décembre 2026',
    title: 'L’île du volcan retouchée',
    sections: [
      {
        title: 'Le volcan',
        items: [
          'Le volcan monte un peu sur son île, et ses coulées finissent dans un lac de lave à son pied.',
          'Les falaises de l’île prennent la couleur de sa roche : on ne voit plus de raccord.',
          'La lave traverse la plage sur sa roche et s’arrête au bord de l’eau, dans un nuage de vapeur.',
        ],
        images: [
          { src: '/game/patchnotes/volcan-ile.webp', caption: 'Le volcan dans son lac de lave', kind: 'shot' },
          { src: '/game/patchnotes/volcan-embouchure.webp', caption: 'Là où la lave rejoint la mer', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-15-lave-roche',
    date: '15 décembre 2026',
    title: 'La lave et la roche du volcan',
    sections: [
      {
        title: 'Un volcan repeint',
        items: [
          'La lave a de nouveaux bords, de roche brune liserée de jaune, et une surface aux veines dorées qui ondule lentement.',
          'La Coulée de lave est pavée de roche volcanique, et des rochers émergent du flot.',
          'Les salles Volcan ont la même lave, avec ses rochers au milieu des lacs.',
        ],
        images: [
          { src: '/game/patchnotes/vallon-roche.webp', caption: 'La Coulée de lave et le volcan', kind: 'shot' },
          { src: '/game/patchnotes/volcan-lave.webp', caption: 'Un lac de lave, en run', kind: 'shot' },
        ],
      },
      {
        title: 'Au Repaire',
        items: ['Le dash revient quatre fois plus vite : on peut traverser le vallon d’un bond à l’autre.'],
      },
    ],
  },
  {
    id: '2026-12-14-vallon-ocean',
    date: '14 décembre 2026',
    title: 'Le vallon descend jusqu’à l’océan',
    sections: [
      {
        title: 'Un vallon plus grand',
        items: [
          'La Banquise s’ouvre sur un vrai océan : on y nage entre les blocs de glace, jusqu’aux rochers du large.',
          'Le sanctuaire des Ténèbres s’étend, et son allée descend droit dans le Cimetière.',
          'Les dragons ont tout un plateau, entouré de colonnes, pour leur nid et leur trésor.',
        ],
        images: [
          { src: '/game/patchnotes/vallon-ocean.webp', caption: 'L’océan, au sud de la Banquise', kind: 'shot' },
          { src: '/game/patchnotes/vallon-dragon.webp', caption: 'Le plateau des dragons', kind: 'shot' },
        ],
      },
      {
        title: 'Un volcan qui se réveille',
        items: [
          'Bâtis la Coulée de lave : le volcan s’éveille et crache sa lave. Sans elle, il dort en fumant.',
          'La lave est entièrement redessinée, se jette dans la mer, et un pont de pierre l’enjambe.',
          'Nouveaux décors : la grange du Pâturage, les tours de la Centrale, la grande fontaine, la statue du Perchoir et le portail du Tatami.',
        ],
        images: [{ src: '/game/patchnotes/vallon-volcan.webp', caption: 'Le volcan et son pont', kind: 'shot' }],
      },
      {
        title: 'Au creux du nid',
        items: [
          'Un nid est vide ? Approche-toi et appuie sur E pour t’y nicher. Bouge pour te lever.',
          'Les Pokémon dorment enfin dans leur nid, plus sur le rebord : les trop grands vont flâner.',
          'Le cristal psychique flotte pour de vrai, et les petits Psy, comme Abra, dorment sur les coussins.',
        ],
        images: [{ src: '/game/patchnotes/vallon-nid.webp', caption: 'Pikachu niché à la Centrale', kind: 'shot' }],
      },
    ],
  },
  {
    id: '2026-12-14-vallon-arpente',
    date: '14 décembre 2026',
    title: 'Le vallon se visite enfin partout',
    sections: [
      {
        title: 'Se promener',
        items: [
          'On nage dans les bassins de la Fontaine, les mares du Marais et la nouvelle oasis de la Dune, comme dans le lac.',
          'La Dune et le volcan communiquent dans les deux sens, par trois escaliers.',
          'Plus de mur invisible à droite du lac, moins de rochers sur les chemins de la montagne, et le temple a retrouvé son île.',
        ],
      },
      {
        title: 'Trois sanctuaires et dix-huit nids',
        items: [
          'La Falaise des Ténèbres devient un sanctuaire : une arche en croissant de lune, deux Absol d’obsidienne, des brasiers mauves.',
          'Deux Dracolosse d’or gardent le Nid du dragon : un nid géant, ses œufs, un crâne et un trésor.',
          'Au Sanctuaire psychique, un cristal lévite au-dessus de son anneau, entre une sphère dorée et un bassin violet.',
          'Chaque type a son nid : braises, algues, câbles, plumes, pétales, pièces d’or… Dix-huit en tout, à la place des tapis.',
        ],
        images: [
          { src: '/game/patchnotes/vallon-falaise.webp', caption: 'Le sanctuaire des Ténèbres', kind: 'shot' },
          { src: '/game/patchnotes/vallon-dragon.webp', caption: 'Le Nid du dragon', kind: 'shot' },
          { src: '/game/patchnotes/vallon-psy.webp', caption: 'Le Sanctuaire psychique', kind: 'shot' },
        ],
      },
      {
        title: 'Les urnes et les habitants',
        items: [
          'Les urnes, repeintes et plus petites, sont au cœur de chaque zone. Elles te disent toujours ce qui manque, ou s’il ne reste personne à attirer.',
          'Les Vol se partagent toute la montagne, la lave s’est calmée, et un seul Lokhlass garde le lac : le passeur.',
        ],
      },
    ],
  },
  {
    id: '2026-12-14-vallon-habite',
    date: '14 décembre 2026',
    title: 'Le vallon a des choses à dire',
    sections: [
      {
        title: 'Les habitants',
        items: [
          'Les Pokémon discutent entre eux, au Repaire comme à la boutique : des centaines de répliques, selon leur type et leur voisin. Approche-toi pour les écouter.',
          'Chacun vit à sa façon : les Feu se chauffent près de la lave, les Insecte se cachent dans l’herbe haute, les Spectre disparaissent, les Glace patinent…',
        ],
      },
      {
        title: 'Les urnes',
        items: [
          'Chaque habitat a son urne, à l’image de son type.',
          'Pose un nectar : elle s’emplit et s’illumine. Une colonne de lumière t’annonce que ton visiteur est arrivé.',
        ],
        images: [{ src: '/game/patchnotes/vallon-urnes.webp', caption: 'Un visiteur attend au Nid du dragon', kind: 'shot' }],
      },
      {
        title: 'Le vallon',
        items: [
          'La Centrale et le volcan fument, la brume descend sur le Cimetière et le Marais, du duvet tombe au Perchoir.',
          'On passe entre les arbres d’une zone à l’autre : les murs invisibles ont disparu.',
        ],
        images: [{ src: '/game/patchnotes/vallon-centrale.webp', caption: 'La Centrale tourne à plein régime', kind: 'shot' }],
      },
      {
        title: 'Quatre dragons à libérer',
        items: ['Rares, et à partir du deuxième acte : Minidraco au Lac, Draby au Rocailleux, Griknot au Volcan, Mucuscule au Marais.'],
        images: artIcons([['Minidraco', 147], ['Draby', 371], ['Griknot', 443], ['Mucuscule', 704]]),
      },
    ],
  },
  {
    id: '2026-12-14-vallon-vivant',
    date: '14 décembre 2026',
    title: 'Le vallon prend vie',
    sections: [
      {
        title: 'Au vallon',
        items: [
          'La lave bout, fait des bulles et éclaire la nuit ; ses cascades coulent du cratère à la rivière.',
          'Chaque Pokémon vit chez son premier type. Le second ne compte que si l’habitat du premier n’est pas bâti, ou si l’autre est vide.',
          'Chaque type a sa propre couche : duvet au Perchoir, pierre chaude à la Coulée de lave, mousse au Sous-bois…',
          'Le Nid du dragon est plus grand, et les sols se fondent mieux les uns dans les autres.',
        ],
      },
      {
        title: 'Pour circuler',
        items: ['Un dash traverse les clôtures et les haies, et saute les corniches vers le bas.', 'La caméra prend du recul quand tu arrives au vallon.'],
      },
    ],
  },
  {
    id: '2026-12-14-vallon',
    date: '14 décembre 2026',
    title: 'Un tout nouveau vallon',
    sections: [
      {
        title: 'Au sud du lac',
        items: [
          'Le vallon est redessiné de fond en comble, sur une carte une fois et demie plus grande. Une route pavée le traverse, du lac jusqu’à la neige.',
          'À l’est, une seule grande montagne, à monter par ses escaliers : la Mine de fer au pied, l’Éboulis, le Nid du dragon, et tout en haut le Perchoir enneigé.',
          'Le volcan a son île, cernée de lave : on y passe par un pont de pierre.',
          'La Fontaine devient un square fleuri, la Centrale une vraie usine, le Tatami une cour de dojo, le Marais se traverse sur ses passerelles.',
          'La Banquise s’étend sur tout le sud, avec son lac gelé et ses sapins.',
        ],
        images: [{ src: '/game/patchnotes/vallon-plan.webp', caption: 'Le Repaire et son vallon, tous les habitats bâtis', kind: 'shot' }],
      },
      {
        title: 'À savoir',
        items: ['Tes habitats bâtis sont toujours là, à leur nouvelle place. Le plan de Charpenti est à jour.', 'Montagne, volcan, dune et neige se visitent dès ton premier habitat, même sans les bâtir.'],
      },
    ],
  },
  {
    id: '2026-12-13-esquive',
    date: '13 décembre 2026',
    title: 'L’esquive parfaite',
    sections: [
      {
        title: 'Au combat',
        items: [
          'Sors d’une attaque d’un dash, juste avant qu’elle frappe : esquive parfaite ! Zones, tirs et coups au corps à corps, tous comptent.',
          'Le temps ralentit, ton dash revient, et ton prochain coup est critique. L’anneau doré à tes pieds dit combien de temps il te reste pour le placer.',
        ],
      },
    ],
  },
  {
    id: '2026-12-13-montagnes',
    date: '13 décembre 2026',
    title: 'Les deux montagnes du vallon',
    sections: [
      {
        title: 'Le vallon prend de la hauteur',
        items: [
          'L’est du vallon est une montagne à trois étages : du Pâturage, monte au désert, puis à la Centrale, jusqu’au sommet.',
          'Au sommet, un grand lac de lave et son île : traverse la passerelle pour atteindre l’urne.',
          'À l’ouest, la montagne de glace : le Perchoir, puis la Banquise et son lac gelé. On y glisse tout droit, jusqu’à l’urne si l’on vise bien.',
          'La Forge devient une mine de fer. Le Pâturage a son enclos, le Cimetière prend toute sa place.',
          'La Banquise déborde : la neige gagne la forêt alentour, et ses arbres gèlent.',
        ],
      },
      {
        title: 'Au Repaire',
        items: [
          'Chaque Pokémon libéré vit dans l’habitat de son type, et nulle part ailleurs. Certains passent la soirée au feu de camp.',
          'On marche sur les couches, et les habitants ne te barrent plus le passage.',
          'Les urnes du Perchoir et du Nid du dragon, hors d’atteinte, sont réparées.',
        ],
      },
    ],
  },
  {
    id: '2026-12-13-vallon-libre',
    date: '13 décembre 2026',
    title: 'Un vallon aux zones libres',
    sections: [
      {
        title: 'Le vallon des habitats',
        items: [
          'Fini la grille de rectangles : chaque habitat a sa forme et sa taille, et les zones s’emboîtent avec des lisières naturelles.',
          'La Coulée de lave devient un volcan : son cratère au sommet, deux coulées à son pied, et l’urne en haut de son escalier.',
          'Le Nid du dragon se dresse sur un piton : le grand nid de paille est au sommet.',
        ],
      },
    ],
  },
  {
    id: '2026-12-13-urnes-duel',
    date: '13 décembre 2026',
    title: 'Les urnes du vallon et leurs duels',
    sections: [
      {
        title: 'Le vallon des habitats',
        items: [
          'Seuls tes Pokémon libérés vivent dans les habitats, chacun dans celui de son type.',
          'Chaque habitat a son urne : poses-y le nectar de Queulorior qui attire son type, et un Pokémon de ce type t’y attendra cinq salles plus tard. Bats-le en duel, dans une arène qui se resserre, et il rejoint la rébellion.',
          'Sur les falaises (Perchoir, Falaise, Nid du dragon), l’urne t’attend en haut d’un escalier. Les falaises ont été refaites, et le dessus se parcourt.',
          'Sur le dos de Lokhlass, ton Pokémon tangue pendant la traversée.',
          'Les zones sont rangées plus logiquement : du froid à l’ouest à la lave à l’est, des eaux près du lac à la roche au sud.',
          'La Centrale a ses machines et ses pylônes. Le grand tatami se traverse. Les zones sont moins carrées, avec moins de particules.',
        ],
        images: artIcons([['Queulorior', 235]]),
      },
    ],
  },
  {
    id: '2026-12-12-combats-vallon',
    date: '12 décembre 2026',
    title: 'Des combats plus durs, un vallon d’un seul tenant',
    sections: [
      {
        title: 'Des combats plus durs',
        items: [
          'Les sauvages ont bien plus de vie : ×1,6 au premier acte, jusqu’à ×2 au troisième. Les champions un peu plus aussi.',
          'Mais ils sont 30 % moins nombreux dans chaque salle : moins de foule, des combats plus longs.',
          'Dès le deuxième acte, un chef mène la dernière vague : deux barres, ses attaques les plus fortes, il ne recule pas.',
          'Dès deux Pokémon dans l’équipe, les sauvages se renforcent, et les compagnons frappent moitié moins fort : c’est celui que tu mènes qui fait le travail.',
        ],
      },
      {
        title: 'Le Repaire',
        items: [
          'Fini les départs par accident : sous l’arche ou devant la porte de la tour, appuie sur E pour partir.',
          'Lokhlass ne te fait plus traverser dans le noir : grimpe sur son dos, il file sur le lac jusqu’à l’autre rive.',
        ],
        images: artIcons([['Lokhlass', 131]]),
      },
      {
        title: 'Le vallon des habitats',
        items: [
          'Deux habitats bâtis côte à côte se touchent maintenant : leurs sols se rejoignent par une lisière naturelle, sans chemin de terre entre eux.',
          'La Coulée de lave a un vrai lac de lave, deux fois plus grand.',
          'Chaque habitat a ses couches : une serviette de plage à la Mare, des tipis sur la Banquise, un tronc couché au Sous-bois, un champignon géant au Marais, un arbre creux au Cimetière, des tapis ailleurs…',
          'Plus aucun habitant ne se cache derrière un arbre.',
        ],
      },
    ],
  },
  {
    id: '2026-12-09-souvenirs-tour',
    date: '9 décembre 2026',
    title: 'Souvenirs, tour et plan du Repaire',
    sections: [
      {
        title: 'Les souvenirs des légendaires',
        items: [
          'Une page de légendaire réclamée chez Xatu débloque son souvenir. Choisis-en un au carnet : son légendaire ouvre ta prochaine run, et ses premières cartes sont au moins Rares.',
          'Invocation (Mew) arrive enfin : un allié sort de sa Poké Ball et se bat avec toi toute la run. Un Éclaireur au Commun, un Champion Sauvage à l’Épique.',
          'Conscience Collective (Mew) aussi, repensée pour l’équipe : tes compagnons s’en prennent à l’ennemi que tu viens de toucher, et le frappent plus fort.',
          'Nerf à Vif, Traînée et Verglas laissent maintenant un vrai sillage derrière ton dash (paralysie, flammes, verglas), plus long à chaque rareté. Dette aussi monte avec la rareté : ×2 au Commun, ×1,4 au Prismatique.',
          'La carte de l’Orage disait un délai plus long à chaque rareté : c’était l’inverse. Elle dit maintenant « toutes les 8 s », « toutes les 5,7 s »…',
        ],
        images: artIcons([['Mew', 151]]),
      },
      {
        title: 'La tour',
        items: [
          'À partir du deuxième palier, Roigada sort des objets rares : Restes, Grelot Coque, Baie Sitrus.',
          'Un objet à double tranchant (Bandeau Choix, Orbe Vie…) ou rare ne se prend plus qu’une fois par essai : il ne revient plus aux paliers suivants.',
          'Plus personne de ton équipe à recruter ? D’autres Pokémon de la rébellion se portent volontaires.',
          'À la manette : gâchette gauche pour la potion, clic du stick gauche pour évoluer ou méga-évoluer.',
        ],
        images: artIcons([['Roigada', 199]]),
      },
      {
        title: 'Le Repaire et les routes',
        items: [
          'Le panneau du plan, près de l’arche, a un second onglet (Tab) : le plan du Repaire, avec ses gardiens, le passeur, les habitats bâtis du vallon et toi.',
          'Une route gardée par Surf est barrée d’une vraie mare, en tuiles du jeu, au lieu d’une bande d’eau dessinée.',
        ],
      },
      {
        title: 'Deux nouvelles lignées',
        items: [
          'Vipélierre, Lianaja et Majaspic poussent dans l’Automne ; Tylton et Altaria planent sur la Montagne glacée. Chromatiques compris.',
          'Les rochers de l’Éboulement d’un gardien laissent leurs éboulis au sol quelques secondes.',
          'Treize chromatiques (Carabaffe, Aquali, Félinferno…) ont enfin leurs vraies couleurs, zone par zone.',
        ],
        images: artIcons([['Vipélierre', 495], ['Tylton', 333]]),
      },
    ],
  },
  {
    id: '2026-12-09-vallon-passeur',
    date: '9 décembre 2026',
    title: 'Le passeur du vallon',
    sections: [
      {
        title: 'Un raccourci',
        items: [
          'Un Lokhlass attend au bord du lac (au bout du ponton, s’il est bâti) : parle-lui et il te fait traverser jusqu’au vallon, sans faire le tour par les sentiers. Un autre te ramène depuis la rive sud, d’où un sentier descend tout droit à la promenade.',
          'Chez Charpenti, l’onglet des habitats montre le plan du vallon : où est chaque habitat, et ceux qui sont déjà bâtis.',
        ],
        images: artIcons([['Lokhlass', 131]]),
      },
      {
        title: 'Un vallon plus vivant',
        items: [
          'Entre deux habitats voisins, certains visiteurs font la navette : on les croise sur la promenade, d’une parcelle à l’autre.',
          'Le Cimetière a de vraies tombes, sur un sol de cendre ; la Coulée de lave aussi a son sol de cendre.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-habitats-vallon',
    date: '8 décembre 2026',
    title: 'Le vallon, en grand',
    sections: [
      {
        title: 'Du froid au feu',
        items: [
          'Le vallon s’élargit : dix-huit grandes clairières sur trois rangées, reliées par deux promenades. À l’ouest le froid, à l’est la lave ; au milieu, on traverse la Banquise, la prairie aux hautes herbes, le marais boueux, le désert et les champs électriques.',
          'Chaque habitat a son sol et son ambiance : la neige tombe au Perchoir, les étincelles crépitent à la Centrale, des bulles crèvent au Marais, des feux follets errent au Cimetière, des pétales volent autour de la Fontaine.',
          'L’habitat Ténèbres n’est plus une grotte où l’on ne peut pas entrer : c’est la Falaise, une haute paroi de roche, des arbres sombres à son sommet.',
        ],
      },
      {
        title: 'Des habitants',
        items: [
          'Chaque habitat a ses paillasses de foin, et deux ou trois Pokémon y traînent : les libérés du type d’abord, sinon des Pokémon sauvages de passage. Certains dorment, d’autres flânent, barbotent dans la Mare ou frappent les mannequins du Tatami.',
        ],
        images: artIcons([['Wattouat', 179], ['Grotadmorv', 89], ['Kraknoix', 328], ['Fantominus', 92], ['Noctali', 197], ['Tarsal', 280]]),
      },
    ],
  },
  {
    id: '2026-12-08-habitats',
    date: '8 décembre 2026',
    title: 'Un habitat pour chaque type',
    sections: [
      {
        title: 'Le vallon',
        items: [
          'Au sud du lac, deux sentiers descendent vers un vallon. Charpenti y bâtit, en bois, pierre et vivres, un habitat par type : la Mare, la Coulée de lave, le Tatami, la Banquise, la Grotte… dix-huit en tout, un peu plus chers à chaque fois.',
          'Chaque habitat bâti donne 2 niveaux de départ aux Pokémon de son type. Un Pokémon à deux types qui a ses deux habitats part 4 niveaux plus haut.',
          'Deux libérés du type s’installent dans chaque habitat : les Pokémon Eau nagent dans la mare, les Pokémon Combat frappent les mannequins.',
        ],
        images: artIcons([['Ptitard', 60], ['Magmar', 126], ['Mackogneur', 68], ['Lokhlass', 131], ['Élektek', 125], ['Noctali', 197]]),
      },
    ],
  },
  {
    id: '2026-12-08-tour-stalagmites',
    date: '8 décembre 2026',
    title: 'Des pics qui sortent de terre',
    sections: [
      {
        title: 'Les pièges à pics',
        items: [
          'Les pics de l’arène du gardien sont maintenant des stalagmites qui jaillissent du sol : de glace à l’étage de la Montagne glacée, de roche ailleurs. Leurs pointes affleurent quand elles sont rentrées, et elles tremblent juste avant de sortir.',
          'Au premier coup, l’une d’elles tombe en éboulis ; au second, tout s’effondre.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-terrain',
    date: '8 décembre 2026',
    title: 'Une arène au milieu de la lave',
    sections: [
      {
        title: 'Le mur de l’arène',
        items: [
          'Autour de l’arène du gardien, la vraie lave du Volcan, la vraie eau des mares, la glace hérissée de cristaux ou un massif de rochers : l’arène devient une île, avec sa berge.',
          'Les typhons des eaux en furie sont plus gros.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-boss',
    date: '8 décembre 2026',
    title: 'Des gardiens plus redoutables',
    sections: [
      {
        title: 'Le mur de l’arène',
        items: [
          'L’arène du gardien est bordée de son élément : champ électrique d’Électhor, lave de Sulfura et d’Ho-Oh, glace d’Artikodin, Courant-Delta, eaux en furie…',
          'Le toucher blesse et te rejette vers le centre, même en dash. L’arène se resserre, puis ne bouge plus.',
        ],
      },
      {
        title: 'Trous et pics',
        items: [
          'Les trous ne te repoussent plus : tu tombes dedans, et tu remontes au bord avec des PV en moins.',
          'Des pics jaillissent du sol à intervalles réguliers (la plaque clignote en rouge juste avant). Deux coups les brisent : sans ennemi à portée, ton coup vise le plus proche.',
        ],
      },
      {
        title: 'Un nouveau maître au sommet',
        items: [
          'Le dernier gardien de la tour a changé. Il ne s’annonce plus : le ciel s’assombrit, une ombre passe au-dessus de toi… et il descend.',
          'Si tu avais déjà battu Lugia, il reste dans ton équipe.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-economie',
    date: '8 décembre 2026',
    title: 'Chaque choix compte dans la tour',
    sections: [
      {
        title: 'La règle du gardien',
        items: [
          'Chaque gardien a sa règle, tirée à chaque essai : GÉANT (plus de PV, plus grand, plus lent), FURIE (l’arène attaque dès le début), RAPIDE, FER (un tiers de dégâts en moins) ou ESCORTE (un mini-boss de plus).',
          'Elle est annoncée en arrivant à l’étage, et Roigada te la dit dès le palier d’en dessous : choisis tes objets en conséquence.',
        ],
      },
      {
        title: 'Des objets à double tranchant',
        items: [
          'Nouveaux au palier : Bandeau Choix, Lunettes Choix, Mouchoir Choix, Orbe Vie, Vive Griffe et Œuf Chance. Bien plus forts que les autres, mais leur contrepartie est écrite en rouge.',
        ],
      },
      {
        title: 'Des potions en plein combat',
        items: [
          'Dans la tour, X (ou le bouton SOIN sur mobile) rend 40 % des PV de ton Pokémon. Une potion au départ, une par étage vaincu, deux avec l’objet Potions, trois au plus, et 5 s entre deux.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-accroche',
    date: '8 décembre 2026',
    title: 'Viser sans courir après',
    sections: [
      {
        title: 'Tes coups s’accrochent à leur cible',
        items: [
          'Dans la tour, plus besoin de marcher vers un ennemi pour le viser : ton coup s’accroche au plus proche à portée (anneau doré) et le garde, même dans ton dos. Tu peux fuir en tirant.',
          'Pour changer de cible, marche vers un autre ennemi. À la manette, le stick droit vise toujours librement.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-fureur',
    date: '8 décembre 2026',
    title: 'La fureur du gardien',
    sections: [
      {
        title: 'L’arène attaque',
        items: [
          'Face au gardien d’un étage, des rochers tombent du ciel sur toi, d’autres se soulèvent et filent à travers l’arène.',
          'Le sol se fissure puis s’effondre : un trou t’avale et te recrache, mais un dash passe par-dessus.',
          'Des typhons naissent au bord et te chassent : tornade de feu, blizzard, typhon d’orage ou trombe selon le gardien.',
        ],
      },
      {
        title: 'Chaque gardien a sa signature',
        items: [
          'Artikodin fait tomber la grêle, Électhor lâche des éclairs qui te suivent, Sulfura et Ho-Oh une pluie de feu qui laisse le sol en flammes.',
          'Lugia appelle le déluge : la pluie tombe, l’eau monte sur toute l’arène… sauf sur trois îlots. Cours-y.',
          'Sous la moitié de ses PV, le gardien entre en fureur : les dangers se suivent plus vite, et parfois deux à la fois.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-gardien',
    date: '8 décembre 2026',
    title: 'Le gardien de la tour se mérite',
    sections: [
      {
        title: 'Une arène qui se resserre',
        items: [
          'Quand le gardien d’un étage paraît, une arène se ferme autour du hall. Au bout de 15 s, elle rétrécit : reste dedans, dehors on brûle.',
        ],
      },
      {
        title: 'Le choc des rayons',
        items: [
          'Tire vers le gardien pendant que son rayon te vise : les deux jets se heurtent. Le plus puissant et le mieux adapté au type de l’autre gagne, et le perdant prend le coup en plein.',
          'Avec peu de PV, tes poussées sont plus souvent critiques : on peut renverser un choc mal parti.',
        ],
      },
      {
        title: 'Évoluer en plein combat',
        items: [
          'Dans la tour, frapper, encaisser et durer remplissent une jauge d’évolution. Pleine, appuie sur F : ton Pokémon évolue sur-le-champ, même sous son niveau, et reprend 30 % de ses PV.',
          'Tes compagnons évoluent seuls. Évoli choisit sa forme. L’évolution tient jusqu’au sommet de la tour, pas au-delà.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-tour-visee',
    date: '8 décembre 2026',
    title: 'Dans la tour, on vise',
    sections: [
      {
        title: 'Tes coups partent où tu regardes',
        items: [
          'Dans la tour du temple, tu vises dans le sens où tu marches (stick droit à la manette). Un ennemi proche de l’axe attire le coup vers lui.',
          'La forme du coup est dessinée au sol : dorée quand il est prêt, avec un anneau sous la cible.',
        ],
      },
      {
        title: 'Chaque attaque a sa forme',
        items: [
          'Au contact : un arc devant toi. Séisme et Explosion frappent toujours tout autour.',
          'Un tir s’arrête au premier ennemi, un rayon traverse toute sa ligne, un souffle ou une onde couvre un cône.',
          'Tonnerre, Psyko et leurs cousines tombent au sol un instant après : la zone s’allume, et ce qui y reste est touché.',
        ],
      },
    ],
  },
  {
    id: '2026-12-08-combat-nerveux',
    date: '8 décembre 2026',
    title: 'Un combat plus nerveux',
    sections: [
      {
        title: 'L’esquive parfaite',
        items: [
          'Évite un coup en plein dash : le temps ralentit, ta charge de dash revient et tes coups sont critiques pendant 1,5 s. « PARFAIT ! » en or, et le compte monte si tu enchaînes sans être touché.',
        ],
      },
      {
        title: 'Des états qu’on voit venir',
        items: [
          'Plus de hasard : trois attaques Feu de suite brûlent, trois Électrik paralysent, trois Poison empoisonnent ; quatre Glace gèlent ; cinq Psy, Spectre ou Plante endorment ou empoisonnent. L’état s’annonce en gros.',
          'Pareil pour les sauvages : compte leurs coups, et sors de la série d’un dash.',
        ],
      },
      {
        title: 'Des coups qui pèsent',
        items: [
          'Le petit arrêt à l’impact dépend du coup : une égratignure passe vite, un gros coup fige l’écran un instant.',
          'Les sauvages courent plus vite et frappent plus souvent. Leur coup s’annonce toujours autant à l’avance.',
          'Dans la tour, une recrue arrive au niveau de ton meneur.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-tour-porte',
    date: '7 décembre 2026',
    title: 'On entre dans la tour par la porte',
    sections: [
      {
        title: 'Plus besoin de parler à Roigada',
        items: [
          'Sur l’île, monte l’escalier du temple et passe la porte : la tour commence tout de suite.',
          'Roigada reste au pied des marches : parle-lui pour revoir les règles et ce qu’on combat là-haut.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-tour-recrues',
    date: '7 décembre 2026',
    title: 'La tour en solo, avec des recrues',
    sections: [
      {
        title: 'Seul au départ',
        items: [
          'Tu entres dans la tour avec ton seul meneur. Les vagues du premier étage sont à ta mesure ; elles grossissent avec l’équipe.',
          'À chaque palier, en plus des objets, trois Pokémon de ton équipe du Repaire sortent de leur Poké Ball derrière Roigada. Approche-toi pour voir leur fiche, et choisis avec E celui qui monte avec toi : il arrive PV pleins, avec les objets déjà pris.',
          'L’escalier ne s’ouvre qu’une fois les trois objets pris et la recrue choisie.',
        ],
        images: [{ src: '/game/patchnotes/tour-recrues.webp', caption: 'Au palier : trois de l’équipe attendent derrière Roigada, un seul montera', kind: 'shot' }],
      },
      {
        title: 'Des étages tirés au sort',
        items: [
          'À chaque essai, les quatre terrains de la tour et leurs gardiens tombent dans un ordre nouveau. Seul le hall de Lugia reste au sommet.',
          'Chez Roigada, « Ce qu’on y combat » ne numérote plus les étages : chaque terrain se dévoile une fois atteint, son gardien une fois affronté.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-tour-escalier',
    date: '7 décembre 2026',
    title: 'Un vrai escalier dans la tour',
    sections: [
      {
        title: 'On monte vers le nord',
        items: [
          'Au nord de chaque étage, un escalier droit sort de la salle et monte dans le noir vers l’étage suivant. Plus d’escalier qu’on traversait avant de disparaître.',
          'Pendant les vagues, l’éboulis le bouche ; une fois que Roigada l’a dégagé, gravis-le marche après marche jusqu’en haut.',
        ],
        images: [{ src: '/game/patchnotes/tour-escalier-nord.webp', caption: 'L’escalier dégagé : on le gravit vers l’étage suivant', kind: 'shot' }],
      },
    ],
  },
  {
    id: '2026-12-07-tour-palier',
    date: '7 décembre 2026',
    title: 'Le palier de Roigada',
    sections: [
      {
        title: 'Entre deux étages',
        items: [
          'Pendant les vagues, un éboulis bouche l’escalier : on ne monte qu’une fois l’étage vaincu.',
          'L’étage vaincu, Roigada surgit dans un nuage de fumée au centre de l’étage, sur la Poké Ball, avec six objets qui flottent devant lui. Approche-toi : il te parle.',
          'Prends-en trois avec E : Attaque +, Défense +, Vitesse +, Muscle +, Poudre Claire, PV Plus, Élixir, Potion Max, Pièce Rune… Ils valent pour toute l’équipe jusqu’à la sortie de la tour, et se cumulent d’un palier à l’autre. Plus de don entre deux étages.',
          'Le troisième pris, Roigada soulève l’éboulis par la pensée et l’escalier s’allume : gravis-le, marche après marche. Le terrain d’au-dessus, tu ne le découvres qu’en haut.',
          'Chaque étage a maintenant son emblème Poké Ball au sol, au centre, comme les arènes.',
        ],
        images: [
          { src: '/game/patchnotes/tour-palier.webp', caption: 'Roigada et ses six objets, au centre de l’étage', kind: 'shot' },
          { src: '/game/patchnotes/tour-escalier.webp', caption: 'Trois objets pris : l’escalier est libre, on le gravit', kind: 'shot' },
          { src: '/game/assets/essentials/items/XATTACK.png', caption: 'Attaque +', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/XSPEED.png', caption: 'Vitesse +', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/DIREHIT.png', caption: 'Muscle +', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/BRIGHTPOWDER.png', caption: 'Poudre Claire', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/ELIXIR.png', caption: 'Élixir', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/AMULETCOIN.png', caption: 'Pièce Rune', kind: 'icon', pixel: true },
        ],
      },
      {
        title: 'Chez Roigada',
        items: [
          'Son écran va à l’essentiel : la tour en trois lignes et l’entrée, puis un onglet « Ce qu’on y combat ».',
          'Les étages qu’on n’a pas encore atteints restent des points d’interrogation : à toi la surprise.',
        ],
      },
    ],
  },
  {
    id: '2026-12-07-tour-etages',
    date: '7 décembre 2026',
    title: 'La tour, étage par étage',
    sections: [
      {
        title: 'On reste dans la tour',
        items: [
          'Les étages de la tour du temple ne s’ouvrent plus sur le plein air : chacun est une salle de la tour, entre ses colonnades et ses torches, avec au fond l’escalier vers l’étage suivant.',
          'Chaque salle prend les couleurs de son terrain : congères, nappes de glace et cristaux chez Artikodin ; massifs ronds de tournesols et d’hortensias chez Électhor, l’herbe mordant sur les dalles ; coulées de lave chez Sulfura ; une allée d’arbres roux chez Ho-Oh. Le hall de Lugia ne change pas.',
          'À chaque étage sa lumière, et ce qui flotte dans l’air : neige, pollen, braises ou feuilles. Plus de météo sous le toit de la tour.',
        ],
        images: [
          { src: '/game/patchnotes/tour-glace.webp', caption: 'Étage 1 : la salle gelée d’Artikodin', kind: 'shot' },
          { src: '/game/patchnotes/tour-prairie.webp', caption: 'Étage 2 : la serre d’Électhor', kind: 'shot' },
          { src: '/game/patchnotes/tour-volcan.webp', caption: 'Étage 3 : la forge de Sulfura', kind: 'shot' },
          { src: '/game/patchnotes/tour-automne.webp', caption: 'Étage 4 : le jardin d’automne de Ho-Oh', kind: 'shot' },
        ],
      },
    ],
  },
  {
    id: '2026-12-04-chromatiques',
    date: '4 décembre 2026',
    title: 'Les chromatiques',
    sections: [
      {
        title: 'Des Pokémon aux couleurs rares',
        items: [
          'En run, un sauvage sur 1024 apparaît chromatique : une gerbe d’étoiles et le tintement des jeux à son arrivée, puis il scintille tant qu’il est debout. Une run complète en croise sept ou huit cents : une chance sur deux d’en voir un.',
          'Bats-le : il t’attend aussitôt au Repaire, chromatique, sans jauge à remplir. Un Rattatac chromatique fait venir un Rattata chromatique.',
          'En ligne, chacun le sien : l’hôte comme ses invités retrouvent le chromatique vaincu dans leur propre Repaire.',
          'Un chromatique le reste partout : en run, en évoluant ou en méga-évoluant, au Repaire, dans l’équipe, au Pokédex et en ligne. L’étoile rouge le signale sur chaque fiche.',
        ],
        images: [
          { src: '/game/artwork/shiny/19.png', caption: 'Rattata chromatique', kind: 'icon' },
          { src: '/game/artwork/shiny/133.png', caption: 'Évoli chromatique', kind: 'icon' },
          { src: '/game/artwork/shiny/25.png', caption: 'Pikachu chromatique', kind: 'icon' },
          { src: '/game/artwork/shiny/249.png', caption: 'Lugia chromatique', kind: 'icon' },
        ],
      },
      {
        title: 'La chasse',
        items: [
          'En Horde, toute la salle est de la même espèce, et chacun est chromatique une fois sur 128 : le meilleur endroit pour chasser l’espèce qu’on veut (une grande Horde en cache un une fois sur quatre).',
          'À la tour du temple, le légendaire d’un étage déjà vaincu revient parfois chromatique (1 sur 16). Bats-le : il rejoint la rébellion en second exemplaire.',
          'Chez Alakazam, le Charme Chroma multiplie toutes ces chances : ×1,5, ×2, puis ×3.',
          'Au Pokédex, le filtre Chromatiques liste ta collection, et chaque fiche dit tes chances.',
        ],
        images: [{ src: '/game/assets/essentials/items/SHINYCHARM.png', caption: 'Charme Chroma', kind: 'icon', pixel: true }],
      },
    ],
  },
  {
    id: '2026-11-28-tour',
    date: '28 novembre 2026',
    title: 'La tour du temple',
    sections: [
      {
        title: 'Cinq étages, cinq légendaires',
        items: [
          'Roigada garde désormais le temple de l’île. Lugia, lui, attend au sommet.',
          'Le temple devient une tour : cinq étages de dix vagues, chacun sur son terrain (Montagne glacée, Prairie, Volcan, Automne, puis le hall du temple).',
          'À la cinquième vague de chaque étage, un mini-boss évolué ; à la dixième, le gardien de l’étage : Artikodin, Électhor, Sulfura, Ho-Oh, puis Lugia. Bats-le une première fois, il rejoint la rébellion.',
          'Entre deux étages : la moitié de tes PV, tes K.O. qui se relèvent, et un don à choisir avant de monter l’escalier.',
        ],
        images: artIcons([['Artikodin', 144], ['Électhor', 145], ['Sulfura', 146], ['Ho-Oh', 250], ['Lugia', 249]]),
      },
      {
        title: 'Le Repaire',
        items: ['Le Hameau du lac a de vrais tipis.'],
      },
    ],
  },
  {
    id: '2026-11-27-repaire',
    date: '27 novembre 2026',
    title: 'Le temple de Lugia',
    sections: [
      {
        title: 'Le temple de Lugia',
        items: [
          'Sur l’île du lac, Lugia est désormais seul, et il garde le temple : parle-lui pour y entrer.',
          'L’épreuve : des vagues de plus en plus fortes, tirées de tous les biomes, avec un champion toutes les cinq. On n’en sort qu’en tombant.',
          'On y entre dans un hall de pierre, entre deux colonnades de statues et de torches, face à l’autel.',
          '12 Baies par vague vaincue, un Éclat de Champion à chaque palier de cinq vagues battu, et à la 15ᵉ vague, Lugia te confie Drattak.',
        ],
        images: artIcons([['Lugia', 249], ['Drattak', 373]]),
      },
      {
        title: 'Le Repaire s’agrandit',
        items: [
          'Deux nouveaux chantiers chez Charpenti, une fois tout le reste bâti : le Verger, au sud-ouest, qui rapporte des Baies à chaque salle, et le Hameau du lac, au sud-est, dix places de plus.',
        ],
      },
      {
        title: 'Pokédex et recrues',
        items: [
          'Seules les formes de base rejoignent la rébellion : Blizzaroi, Tarpaud, Forgella ou Momartik restent au Pokédex mais ne font plus venir de recrue.',
          'Le Pokédex montre cinq espèces par ligne au lieu de deux.',
        ],
      },
      {
        title: 'Interface',
        items: [
          'Les petites icônes (poids, nature, talent) sont plus discrètes et ne débordent plus des cartes ; celle des contrats de Kangourex tient dans sa case.',
        ],
      },
      {
        title: 'Le Repaire',
        items: [
          'Le chemin de terre rejoint les allées pavées sans bande d’herbe entre les deux.',
          'Le bac fleuri des jardins n’est plus posé sur le chemin.',
        ],
      },
    ],
  },
  {
    id: '2026-11-27-recrues',
    date: '27 novembre 2026',
    title: 'Une grande équipe, de vrais combats',
    sections: [
      {
        title: 'Difficulté',
        items: [
          'Avec plus de trois Pokémon, les champions frappent bien plus fort : à six, ils ne se laissent plus rouler dessus.',
          'Les sauvages suivent aussi la taille de ton équipe, dès le troisième Pokémon.',
        ],
      },
      {
        title: 'Combats',
        items: [
          'Les dresseurs marchent vers toi et lancent leurs Poké Balls quand tu arrives à leur hauteur : plus besoin de chercher leurs Pokémon dans les grandes salles.',
          'Poudre Dodo, Berceuse et Bâillement n’endorment plus qu’une fois sur deux. Cauchemar endort moins souvent, et les endormis encaissent +50 % au lieu du double.',
        ],
      },
      {
        title: 'Routes gardées',
        items: [
          'À la sortie d’un champion, une route qui demande une CS est barrée par ce que la CS lève : des arbustes pour Coupe, des rochers pour Éclate-Roc et Force, de l’eau pour Surf.',
        ],
      },
      {
        title: 'Interface',
        items: [
          'Les recrues en attente tiennent sur un seul écran : cinq cartes par ligne au lieu d’une seule.',
          'La fiche de la recrue choisie reste à l’écran pendant que tu fais défiler les cartes.',
          'Moins de notifications : plus de carte pour chaque niveau gagné ni pour un don ou une attaque que tu viens de choisir, trois cartes à la fois au plus.',
          'Les Pokémon dont un accessoire pend sous les pieds (le marteau de Ferdeter, une queue) ne flottent plus au-dessus de leur ombre.',
        ],
      },
    ],
  },
  {
    id: '2026-11-27',
    date: '27 novembre 2026',
    title: 'Des dons qui se méritent',
    sections: [
      {
        title: 'Raretés',
        items: [
          'Au début d’une run, les dons sont presque tous Communs ; Rares et Épiques deviennent plus fréquents au fil des salles.',
          'Une salle passée sans être touché ne fait plus monter toutes les cartes : seulement parfois, et jamais jusqu’au Prismatique.',
          'Le Prismatique se gagne en reprenant un don que tu as déjà : chaque reprise le monte d’un cran.',
        ],
      },
      {
        title: 'Légendaires',
        items: [
          'Un légendaire qui t’a déjà donné un don revient bien plus souvent, comme les dieux de Hades.',
          'Une run réunit au plus quatre légendaires : ensuite, ce sont toujours eux, de quoi monter leurs dons et décrocher leurs duos.',
        ],
      },
      {
        title: 'Le carnet de Xatu',
        items: [
          'Une page par légendaire : obtiens chacun de ses dons et son ultime, à n’importe quelle rareté, au fil de tes runs. La page apparaît dès son premier don.',
          'Le carnet dit ce qui manque à chaque page. Une page remplie rapporte 60 Baies, 2 Éclats et un Super Bonbon.',
          'Et deux pages de plus : les alliances (tous les dons duo) et le Panthéon (les dix légendaires).',
        ],
      },
      {
        title: 'Tous les dons revus',
        items: [
          'Chaque don a été essayé en combat. Souffle Gelé gèle bien plus souvent ; Braises ou une brûlure déjà posée ne l’empêchent plus de geler.',
          'Les dons de statistique montent avec la rareté : +20 % au Commun, jusqu’à +48 % au Prismatique.',
          'Sept dons qui n’étaient jamais proposés arrivent : Empathie, Lien Psychique, Résurrection, Ascension, Pluie d’Étoiles, et les duos Sacrifice et Phénix Doré.',
          'Fortune, de Jirachi, remplit maintenant ta jauge d’ultime au lieu de soigner comme Plumage.',
          'Rembobinage ne te ramène en arrière que si tu avais plus de PV, une fois toutes les 8 secondes : ton dash avance de nouveau.',
          'Les soins des dons sont moins forts, Continent et Vide un peu moins aussi, et Ascendant plafonne à +60 % de vitesse.',
          'Un don qui n’a pas de valeur chiffrée n’est plus proposé une deuxième fois.',
        ],
      },
      {
        title: 'Des dons pour toute l’équipe',
        items: [
          'Chaque don vaut maintenant pour tous les Pokémon de l’équipe : tes compagnons et tes amis en ligne déclenchent eux aussi gel, brûlures, finishers et soins avec leurs propres coups.',
          'Un don de statistique monte la stat de toute l’équipe, même d’un Pokémon qui la rejoint plus tard.',
          'Phénix, Souhait, l’Armure de Givre et les autres protègent chaque Pokémon une fois chacun : celui de ton ami ne te prive plus du tien.',
          'En ligne, chaque joueur prend sa propre nouvelle attaque pour son Pokémon. Seul, c’est toujours une attaque, pour le membre de ton choix.',
        ],
      },
      {
        title: 'Rebonds et tirs multiples',
        items: [
          'Surtension, d’Électhor, fait vraiment rebondir tes tirs d’ennemi en ennemi : une Flammèche rebondit en Flammèche. Un rebond au Commun, quatre au Prismatique.',
          'Nouveau don de Mew, Écho : tes tirs se dédoublent vers d’autres ennemis, d’un à quatre tirs en plus selon la rareté.',
        ],
      },
    ],
  },
  {
    id: '2026-11-26-compte',
    date: '26 novembre 2026',
    title: 'Ta partie sur tous tes appareils',
    sections: [
      {
        title: 'Compte',
        items: [
          'Menu principal → Compte : ton e-mail, puis le code ou le lien reçu par e-mail. Pas de mot de passe.',
          'Ta progression part en ligne toute seule pendant que tu joues, et tu la retrouves sur ton téléphone, ta tablette ou un autre ordinateur en te connectant avec la même adresse.',
          'Si tu as joué des deux côtés sans connexion, le jeu te montre les deux parties et tu choisis laquelle garder ; l’autre reste de côté sur l’appareil.',
          'Le compte est facultatif. On ne garde que ton e-mail et ta sauvegarde, et tu peux tout effacer depuis le même écran.',
        ],
        images: [{ src: '/game/patchnotes/compte-ecran.webp', caption: 'Menu principal → Compte : ton e-mail, et c’est parti.', kind: 'shot' }],
      },
      {
        title: 'Notes de version',
        items: ['Les nouveautés s’illustrent : captures du jeu et vignettes des nouveaux Pokémon et objets, ici même.'],
      },
      {
        title: 'Interface',
        items: [
          'Les petits symboles deviennent des sprites du jeu, en pixel art : le symbole Méga (Pokédex, fiches, Méga prête en run), le Poids Pouvoir pour le poids de l’équipe, la Comète pour les Éclats de Champion.',
          'Et tous les autres : le VS des Duels, l’Eau Fraîche de la Source, la Rune Sort de l’Autel, la Ceinture Noire du Dojo, l’Œuf Chance de la Pension, le rocher des grottes, le ruban de l’as et du MVP, un chrono pour le Défi, une horde de silhouettes, des pictogrammes de météo, et l’icône de chaque légendaire sur ses dons.',
        ],
        images: [
          { src: '/game/assets/essentials/ui/icon_mega.png', caption: 'Méga', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/POWERWEIGHT.png', caption: 'Poids', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/COMETSHARD.png', caption: 'Éclats', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/FRESHWATER.png', caption: 'Source', kind: 'icon', pixel: true },
          { src: '/game/assets/essentials/items/SPELLTAG.png', caption: 'Autel', kind: 'icon', pixel: true },
          { src: '/game/assets/pixel/horde.png', caption: 'Horde', kind: 'icon', pixel: true },
          { src: '/game/assets/pixel/vs.png', caption: 'Duel', kind: 'icon', pixel: true },
          { src: '/game/assets/pixel/rocher.png', caption: 'Grotte', kind: 'icon', pixel: true },
          { src: '/game/assets/pixel/chrono.png', caption: 'Défi', kind: 'icon', pixel: true },
          { src: '/game/assets/pixel/meteo-pluie.png', caption: 'Pluie', kind: 'icon', pixel: true },
        ],
      },
    ],
  },
  {
    id: '2026-11-26',
    date: '26 novembre 2026',
    title: 'Dix-sept nouvelles lignées',
    sections: [
      {
        title: 'Nouveaux Pokémon',
        items: [
          'Dix-sept lignées complètes rejoignent la faune, chacune avec toutes ses évolutions : à battre dix fois pour les recruter, comme les autres. On les croise dès le deuxième acte, à partir de la troisième salle.',
          'Forêt : Bulbizarre, Arcko, Tortipouss, Étourmi. Automne : Germignon, Fantominus. Lac : Carapuce, Kaiminus, Moustillon.',
          'Marais : Gobou. Volcan : Gruikui. Rocailleux : Kranidos. Village : Abra, Tarsal, Lixy, Wattouat. Plage et Montagne glacée : Tiplouf.',
          'Alakazam et Ectoplasma ont une Méga-évolution : cherche-les au Pokédex, filtre Méga ◈.',
        ],
        // Une capture en run et les formes finales des dix-sept lignées (illustrations ajoutées après
        // coup, texte inchangé).
        images: [
          { src: '/game/patchnotes/faune-village.webp', caption: 'Abra, Tarsal, Lixy et Wattouat sur la place du Village.', kind: 'shot' },
          ...artIcons([
          ['Florizarre', 3],
          ['Tortank', 9],
          ['Méganium', 154],
          ['Aligatueur', 160],
          ['Jungko', 254],
          ['Torterra', 389],
          ['Pingoléon', 395],
          ['Roitiflam', 500],
          ['Clamiral', 503],
          ['Étouraptor', 398],
          ['Charkos', 409],
          ['Laggron', 260],
          ['Alakazam', 65],
          ['Ectoplasma', 94],
          ['Gardevoir', 282],
          ['Luxray', 405],
          ['Pharamp', 181],
          ]),
        ],
      },
    ],
  },
  {
    id: '2026-11-25',
    date: '25 novembre 2026',
    title: 'Jeu en ligne complet, badges et Méga au Pokédex',
    sections: [
      {
        title: 'Équilibre',
        items: [
          'Chaque champion battu fait baisser le prix des CS chez Alakazam : 10 % par badge, jusqu’à moitié prix. Les routes de Pierre, Auguste et Olga s’ouvrent plus tôt.',
          'Dès le deuxième acte, un champion garde un Pokémon d’un autre type, qui frappe ceux qui battent son arène (un Blizzi face à Auguste ou à Pierre…) : le bon type aide toujours, il ne suffit plus.',
          'Les compagnons frappent à 80 % : celui que tu mènes compte davantage.',
        ],
      },
      {
        title: 'Jeu en ligne',
        items: [
          'Un invité qui prend la récompense choisit lui-même son don, ou sa nouvelle attaque, sur son écran.',
          'Il achète à la boutique avec la bourse commune (CT, potions, Baies et ressources pour son Repaire), boit à la Source, prend ses leçons au Dojo, signe à l’Autel, et lance l’ultime avec R.',
          'Il voit les coffres ouverts, les obstacles levés et les torches éteintes comme l’hôte, et les invites [E] de ce qui est devant lui.',
          'Une coupure en pleine run : il se reconnecte tout seul, ou revient avec le code s’il a fermé la page, et retrouve son Pokémon.',
        ],
      },
      {
        title: 'Pokédex',
        items: ['Filtre Méga ◈ : les lignées qui ont une Méga-évolution. La fiche du Pokédex et celle de l’équipe la nomment, et disent à quel niveau elle devient possible.'],
        images: [{ src: '/game/patchnotes/pokedex-mega.webp', caption: 'Chez Porygon, Pokédex → Méga ◈ : la fiche dit quelle Méga attend la lignée.', kind: 'shot' }],
      },
    ],
  },
  {
    id: '2026-11-23',
    date: '23 novembre 2026',
    title: 'Talents, Horde et CT de l’atelier',
    sections: [
      {
        title: 'Talents',
        items: [
          'Chlorophylle, Glissade, Baigne Sable et Chasse-Neige : sous leur temps, le Pokémon attaque et court plus vite (Chétiflor au soleil, Hypotrempe sous la pluie…).',
          'Isograisse : Ronflex, Écrémeuh, Otaria ou Marill ne prennent que la moitié des coups Feu et Glace.',
          'Cran : brûlé, empoisonné ou paralysé, Machoc, Scarhino ou Charpenti frappent moitié plus fort.',
          'Technicien (Miaouss, Insécateur, Cizayox…) renforce les petites attaques ; Sniper (Piafabec, Rapasdepic, Dardargnan) place des critiques plus fréquents et plus durs ; Médic Nature (Leveinard, Staross…) se remet deux fois plus vite d’un statut.',
        ],
      },
      {
        title: 'Nouvelles salles',
        items: [
          'La Horde ❖ : une colonie d’une seule espèce, que la porte annonce. Deux fois plus de sauvages, un peu plus faibles : de quoi remplir d’un coup la jauge d’une recrue.',
          'Le Duel ⚔ : Red, Leaf ou Brice t’attendent avec quatre de leurs Pokémon, aussi forts que ceux d’un champion. Un don à la clé, à partir du troisième acte.',
        ],
      },
      {
        title: 'Carte du monde',
        items: ['Coupe ouvre la route de l’Automne, Éclate-Roc celle du Volcan depuis le Marais, Force celle de la Montagne glacée. Le plan du Repaire écrit la CS qui manque sur la route qu’elle garde.'],
      },
      {
        title: 'Repaire',
        items: [
          'Nouvelle mission chez Démolosse, une fois la Carrière bâtie : les Fouilles rapportent trois matériaux des biomes déjà parcourus.',
          'Kangourex propose parfois un contrat de Horde.',
        ],
      },
      {
        title: 'Route Victoire',
        items: ['Ses portes proposent enfin des salles spéciales : Défi, Piège et Horde, rien de plus doux sur l’acte le plus dur.'],
      },
      {
        title: 'Atelier',
        items: ['Queulorior façonne onze CT que le tuteur n’a pas : Éco-Sphère, Bombe Beurk, Luminocanon, Vibrobscur, Lame de Roc… Chacune demande le matériau d’un biome et une herbe du potager. Le tuteur les montre aussi, avec qui peut les apprendre.'],
      },
    ],
  },
  {
    id: '2026-11-20-equipes',
    date: '20 novembre 2026',
    title: 'Des champions au complet',
    sections: [
      {
        title: 'Équilibre',
        items: [
          'Les champions alignent enfin l’équipe prévue : Olga, la dernière championne, n’avait que deux Pokémon au quatrième acte, Erika et Pierre trois, et le Conseil quatre sur la Route Victoire, qui tombait plus vite que le champion d’avant.',
          'Faute de formes évoluées de son type, un champion complète son équipe avec les autres Pokémon de ce type, escortés d’eux-mêmes en moins grand nombre.',
          'Les escortes prennent la vraie forme de base : Férosinge autour de Colossinge, Debugant autour de Kicklee et Tygnon, Stalgamin autour de Momartik.',
          'Peter aligne six Pokémon : Drattak et Carchacrok rejoignent ses dragons.',
        ],
      },
      {
        title: 'Carte du monde',
        items: ['Après un champion, chaque porte de route annonce qui garde le biome et son type : choisis ta route selon ton équipe.'],
      },
    ],
  },
  {
    id: '2026-11-20',
    date: '20 novembre 2026',
    title: 'Un premier champion plus juste',
    sections: [
      {
        title: 'Équilibre',
        items: [
          'L’as du premier champion retient ses coups : moitié moins de vie par barre, un peu moins de force, et ses attaques les plus douces (plus de Damoclès ni de Séisme pour l’Écrémeuh de Blanche).',
          'Au deuxième acte, l’as laisse encore de côté ses attaques les plus puissantes.',
        ],
      },
    ],
  },
  {
    id: '2026-11-17',
    date: '17 novembre 2026',
    title: 'Champions plus épiques et nouveaux talents',
    sections: [
      {
        title: 'Champions',
        items: [
          'L’as change de phase à chaque barre : son dresseur l’encourage, il appelle des sbires de son type, méga-évolue, puis enrage à la dernière barre.',
          'Plus ton équipe est grande, plus il est coriace (PV, attaque, et une barre de plus à ses Pokémon dès quatre membres).',
          'Le champion se tient sur un rocher au bord de son arène ; vaincu, il lâche une phrase et disparaît. Sa réplique d’entrée ne se coupe plus.',
          'L’as prend parfois le centre de l’arène et frappe tout autour, selon son type : ondes de choc, croix de rayons, cônes, anneaux de feu, pluie d’éclairs…',
          'Chaque as a quatre attaques choisies pour son champion (Séisme et Lame de Roc pour l’Onix de Pierre, Surf et Psyko pour le Staross d’Ondine…). Ses figures les reprennent, nom et type compris, plus larges si elles sont puissantes. Il bondit aussi sur le Pokémon le plus éloigné, et à sa dernière barre lance sa plus forte attaque sur toute l’arène, sauf trois zones sûres cerclées de vert.',
          'Les Pokémon d’un champion ne nagent plus : au Lac, ils ne partent plus au large.',
          'Ils ne reculent plus pour tirer et attaquent plus souvent.',
          'Le champion te suit du regard sur son rocher et bondit quand il envoie un Pokémon ; chaque Pokémon ennemi arrive avec l’animation de son type.',
          'Une Poké Ball gravée dans le sol de l’arène marque son centre : ses Pokémon y sortent. À la victoire, plus de don : les Éclats de Champion t’y attendent, à prendre avec [E].',
          'L’as riposte quand on le frappe pendant ses figures ; elles sont plus nombreuses, plus écartées et plus rapprochées dans le temps.',
          'Les Pokémon des champions frappent avec leurs meilleures attaques (Léviator ne reste plus à ne rien faire).',
          'Seules les Méga dont on a les sprites restent : Ondine, Peter et Régis changent d’as (Flagadoss, Dracaufeu, Alakazam).',
          'Les Pokémon des champions ont plus d’attaques et en changent à chaque coup.',
          'Un seul champion par biome : Ondine ne garde plus que la Plage, Morgane le Lac, Pierre l’Automne. Nouvelle championne à l’Océan : Flora, la dresseuse de Hoenn, et son Lokhlass.',
          'Le Conseil garde maintenant la Route Victoire, un membre à chaque run, avant le Maître.',
          'Sur le plan du Repaire, les routes que tu as déjà prises s’affichent en pointillés.',
          'Le plan et le carnet ne nomment le champion d’une zone qu’une fois que tu l’as rencontré.',
          'Chaque champion a sa surprise quand son as faiblit : le brouillard de Koga, le Reflet spectral d’Agatha, le Lait à Boire de Blanche, la Gonflette d’Aldo, les renforts de Morgane et Giovanni, la rage de Régis…',
          'Nouveaux sbires dans les grottes : Motards, Loubards, Parieurs, Scientifiques, Nageurs… et des Archéologues avec leurs Pokémon Sol.',
          'Poids d’équipe : un Pokémon pèse selon sa force (Ronflex ne pèse plus comme un Pichu), un objet tenu selon sa puissance (de 1 à 3).',
          'Les leçons de Bouldeneu sont plus courtes.',
          'Les Pokémon qui veulent te rejoindre n’encombrent plus le Repaire : Dracolosse en tient la liste, avec un « ! » quand un nouveau arrive. Recrute-les ou renvoie-les d’un clic.',
          'Chez Dracolosse, chaque recrue a sa fiche : stats, attaques, talent et poids, avant de l’accueillir. Xatu et Dracolosse ont leur portrait sur le côté, comme les autres gardiens.',
          'Les écrans du Repaire s’adaptent aux petits écrans : le gardien en bandeau, tout sur une colonne.',
          'Le carnet de Xatu range ses exploits en cases, la carte du monde en grand, avec un gros bouton « Tout réclamer ». Une barre jaune montre quand un écran du Repaire a une suite plus bas.',
          'Surprises : à sa Méga, le Dracaufeu de Peter appelle son jumeau chromatique, qui partage sa barre de vie ; Ondine, Pierre, Giovanni, Olga, Auguste et Erika font changer le temps.',
          'L’arène de la Prairie n’a plus d’eau : un enclos de bois, de la paille, des petits champs, des tournesols. Celle du Lac a ses nénuphars et ses roseaux.',
        ],
      },
      {
        title: 'Combat',
        items: [
          'Talent Lévitation (Fantominus, Smogo, Séléroc, Motisma…) : les attaques Sol ne le touchent pas.',
          'Talents de contact : frapper au corps à corps un Pokémon à Statik, Corps Ardent ou Point Poison risque la paralysie, la brûlure ou le poison (3 fois sur 10). Dans les deux camps.',
          'Absorb Eau et Absorb Volt soignent au lieu de blesser ; Torche avale le Feu et renforce les attaques Feu.',
          'Engrais, Brasier, Torrent : les starters frappent 50 % plus fort de leur type sous un tiers de leurs PV.',
        ],
      },
    ],
  },
  {
    id: '2026-11-16-b',
    date: '16 novembre 2026',
    title: 'Retours de test : biomes plus longs, salles calmes refaites, échanges',
    sections: [
      {
        title: 'Run',
        items: [
          'Chaque biome compte 9 salles (7 combats ou salles spéciales, la boutique, le champion), et jusqu’à 3 salles spéciales.',
          'Un champion vaincu cède d’abord son Pokémon le plus faible ; plus tu le bats, plus tu te rapproches de son as.',
          'Pension : parle à Écrémeuh pour échanger un membre de l’équipe contre un Pokémon du Repaire.',
          'Source, Autel, Dojo, Pension : une petite salle ronde à elles, chacune son ambiance (nuit, crépuscule, couchant, matin), sans météo ; de grands décors du tileset et d’Essentials (étang, autel aux gargouilles, dojo au toit rouge, grand enclos où l’on entre).',
          'Leurs gardiens et les Pokémon de la boutique bougent et se tournent vers toi.',
          'Des habitants s’y promènent (fées, apprentis, spectres, pensionnaires) : parle-leur ; certains te confient un service, à rendre puis à faire payer en les retrouvant.',
          'Les services montrent leurs récompenses (icônes, effet des objets) ; ceux en cours sont dans la fiche de l’équipe (C).',
          'Pension : Écrémeuh propose son menu (entraîner ou échanger), et tu répartis toi-même les niveaux, plus nombreux à chaque acte ; d’autres s’achètent en ₽.',
          'Source : parle à Leveinard pour boire ; une Rosée Âme flotte au-dessus de l’étang.',
          'Défi : l’objectif s’annonce (« 12 sauvages en 70 s ») et le chrono compte les vaincus.',
          'Boutique : un lot de Bois, de Pierre ou de Nourriture à la place de l’objet tenu.',
        ],
      },
      {
        title: 'Combat',
        items: ['Intimidation se voit : le Pokémon fait son geste, avec l’animation de Rugissement.', 'Le talent d’un Pokémon est écrit sur sa fiche (C), à l’équipe et au Pokédex.', 'Les attaques Combat (Balayage…) n’affichent plus de boules de feu à l’impact.'],
      },
      {
        title: 'Confort',
        items: ['Le ruban des notifications ne cache plus leur titre.', 'Les leçons de Bouldeneu sont plus courtes.', 'Repaire : les tipis du Dortoir ne cachent plus le plan du monde.'],
      },
    ],
  },
  {
    id: '2026-11-16',
    date: '16 novembre 2026',
    title: 'Intimidation',
    sections: [
      {
        title: 'Combat',
        items: ['Talent Intimidation (Arcanin, Léviator, Luxray, Baggiguane…) : les adversaires qui s’approchent perdent un quart de leur Attaque pendant 10 s. Ça marche dans les deux sens.'],
      },
    ],
  },
  {
    id: '2026-11-15',
    date: '15 novembre 2026',
    title: 'La Carrière et les talents météo',
    sections: [
      {
        title: 'Combat',
        items: ['Talents météo : Tarpaud, Chartor, Tyranocif, Blizzaroi… changent le temps de la salle en y entrant (Crachin, Sécheresse, Sable Volant, Alerte Neige), dans ton équipe comme en face.'],
      },
      {
        title: 'Repaire',
        items: ['Nouvel aménagement, après le terrain d’entraînement : la Carrière, au nord-est. Deux libérés y taillent la pierre : +1 Pierre par salle nettoyée.'],
      },
    ],
  },
  {
    id: '2026-11-14',
    date: '14 novembre 2026',
    title: 'La Pension, la vie au bourg et des sbires plus mobiles',
    sections: [
      {
        title: 'Run',
        items: [
          'Nouvelle salle : la Pension ❀, où Écrémeuh entraîne l’équipe : un niveau chacun, deux pour le plus faible.',
          'Les sbires des grottes changent souvent de place après un lancer de Poké Ball : on ne les coince plus.',
        ],
      },
      {
        title: 'Repaire',
        items: ['Au bourg, des libérés portent l’eau du puits à leur maison, et une lavandière frotte le linge sous sa corde à linge.'],
      },
    ],
  },
  {
    id: '2026-11-13-b',
    date: '13 novembre 2026',
    title: 'Des sbires mauvais perdants',
    sections: [
      {
        title: 'Run',
        items: ['Les sbires des grottes lâchent une réplique en s’enfuyant, vaincus (une autre s’ils rendent tes Pokémon).'],
      },
    ],
  },
  {
    id: '2026-11-13',
    date: '13 novembre 2026',
    title: 'Recrues de champion et contrats mieux payés',
    sections: [
      {
        title: 'Run',
        items: [
          'Un champion vaincu cède un Pokémon de son équipe (son as d’abord, sous sa forme de base) : il rejoint le Repaire, ou attend s’il est plein.',
          'Nouvelles formes de salle : au Lac, une île reliée à la rive par deux gués ; au Rocailleux, des terrasses qu’on gravit par des escaliers.',
          'Nouvelle salle : le Dojo ✊, où Machopeur t’apprend ou te renforce deux attaques, gratuitement.',
          'Boutique : un objet tenu par visite (Bandeau Muscle, Vive Griffe…), payé en ₽ et rangé dans la réserve du Repaire.',
        ],
      },
      {
        title: 'Repaire',
        items: ['Certains contrats de Kangourex paient aussi un Super Bonbon ou un objet tenu.', 'Les leçons de Bouldeneu racontent tout ce qui est nouveau : Méga-évolution, formes régionales, Source, Autel maudit, Nuzlocke…'],
      },
    ],
  },
  {
    id: '2026-11-12',
    date: '12 novembre 2026',
    title: 'Méga-évolutions, formes régionales et salles maudites',
    sections: [
      {
        title: 'Combat',
        items: [
          'Chaque attaque a son animation : rayons, sphères, salves, morsures, griffes, séismes…, et le son de sa famille.',
          'Les attaques évoluent : renforcée deux fois, Pistolet à O devient Hydrocanon (67 évolutions).',
          'Méga-évolutions : achète le Méga-Anneau chez Alakazam, puis F (ou MÉGA) une fois par salle. Choix X / Y pour Dracaufeu, Mewtwo…',
          'Les champions méga-évoluent leur as quand il perd une barre de PV.',
          'Danse Pluie, Zénith, Tempête de Sable et Grêle changent la météo de la salle.',
          'Les compagnons esquivent les attaques annoncées, restent près de toi et choisissent l’attaque la plus efficace.',
          'Les attaques spéciales peuvent secouer les arbres à baies.',
          'Dons rééquilibrés : les raretés pèsent moins, les dons faibles sont relevés.',
        ],
      },
      {
        title: 'Run',
        items: [
          'Formes régionales d’Alola, Galar, Hisui et Paldéa dans la nature, et leurs évolutions (Raichu d’Alola à la plage…).',
          'Nouvelle salle : la Source ✚, où Leveinard soigne toute l’équipe et relève les K.O.',
          'Nouvelle salle : l’Autel maudit ☠, un don plus rare contre une malédiction jusqu’à la fin de l’acte.',
          'Les champions alignent autant de Pokémon que ton équipe (moins un, plus l’acte).',
          'Le nombre de sauvages suit la taille de la salle.',
          'CS Force : pousse les gros rochers qui gardent des coffres.',
          'Boutique : un lot de Baies par étal, pour convertir tes ₽ ; les mercenaires réclament leur solde à la boutique suivante.',
          'Mode Nuzlocke (Réglages) : un Pokémon encore K.O. en fin de run est relâché pour de bon.',
          'Records de la sauvegarde au bilan de fin de run.',
        ],
      },
      {
        title: 'Repaire',
        items: [
          '8 places au départ, des Lits superposés à acheter au bâtisseur, des chantiers moins chers.',
          'Chaque salle libérée rapporte du Bois et de la Pierre, un champion bien plus.',
          'Contrats renouvelables chez Kangourex : trois tâches à la fois, payées en Baies, et remplacées une fois réclamées.',
        ],
      },
      {
        title: 'Confort',
        items: [
          'Touches réassignables : Échap → Commandes.',
          'Notifications refaites, les doublons s’empilent en « ×n ».',
          'Récompenses de Xatu : un petit tintement au lieu de la fanfare à chaque fois.',
          'Écran de nouvelle attaque : clique sur un Pokémon pour changer de destinataire.',
          'Jeu en ligne : les invités voient les effets d’attaque.',
          'Cette page de nouveautés.',
        ],
      },
    ],
  },
];

const SEEN = 'pokhades-patch-seen';

/** La dernière note n'a pas encore été ouverte dans ce navigateur. */
export function hasUnseenNotes(): boolean {
  try {
    return localStorage.getItem(SEEN) !== PATCH_NOTES[0]?.id;
  } catch {
    return false;
  }
}

export function markNotesSeen(): void {
  try {
    localStorage.setItem(SEEN, PATCH_NOTES[0]?.id ?? '');
  } catch {
    // Sans conséquence.
  }
}
