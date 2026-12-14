// Ce que disent les Pokémon de la boutique. Chacun reçoit un caractère, et
// ses répliques en découlent ; {champion}, {zone} et {lead} (le Pokémon que
// l'on joue) sont remplacés à l'affichage. Tout tourne autour de la même
// histoire : des Pokémon sauvages qui refusent les Poké Balls, une Ligue qui
// veut les y remettre, et une rébellion dont on commence à parler.

import type { PokeType } from '../meta/habitats';

export interface Persona {
  name: string;
  lines: readonly string[];
}

export const PERSONAS: readonly Persona[] = [
  {
    name: 'commère',
    lines: [
      'Tu as entendu ? {champion} ne dort plus depuis qu’on parle de toi.',
      'Il paraît qu’un Roucool a vu un Dresseur relâcher son Pokémon. Relâcher ! De lui-même !',
      'Ne le répète pas, mais le marchand fait crédit aux rebelles. Enfin… presque.',
      'Ici, tout le monde sait tout. Sauf la Ligue, et c’est très bien comme ça.',
    ],
  },
  {
    name: 'ronchon',
    lines: [
      'Encore un héros. On en a eu trois cette saison, ils ont tous fini en Poké Ball.',
      'Tu bloques le passage. Les révolutions, ça se fait sans marcher sur les pieds des gens.',
      'Hmpf. Prouve-moi que {champion} peut tomber, et on en reparlera.',
      'Les prix ont encore augmenté. Ça, c’est une injustice qui mérite une rébellion.',
    ],
  },
  {
    name: 'militant',
    lines: [
      'Pas de maître, pas de Ball ! Répète après moi : pas de maître, pas de Ball !',
      'Chaque champion qui tombe, c’est une région qui respire. Va, {lead} !',
      'J’ai peint « LIBÉREZ-LES » sur le mur de l’arène. Deux fois. Ils l’ont effacé trois fois.',
      'Quand tout ça sera fini, on fera une fête ici même. Tu seras l’invité d’honneur.',
    ],
  },
  {
    name: 'froussard',
    lines: [
      'Tu… tu vas vraiment affronter {champion} ? Moi je reste ici. Très loin. Derrière ce tonneau.',
      'Si quelqu’un demande, je ne t’ai jamais vu. C’est pour ton bien. Et surtout pour le mien.',
      'J’ai vu une Poké Ball rouler toute seule hier. J’en tremble encore.',
      'Bon courage… et si tu croises un Dresseur, ne lui dis pas où je me cache.',
    ],
  },
  {
    name: 'gourmand',
    lines: [
      'La meilleure baie de {zone} pousse juste derrière la place. Chut, c’est un secret.',
      'On se bat mieux le ventre plein. C’est scientifique.',
      'Le jour où les Pokémon seront libres, je mangerai des Baies Oran à tous les repas.',
      'Tu as faim ? Moi j’ai toujours faim. C’est mon combat à moi.',
    ],
  },
  {
    name: 'rêveur',
    lines: [
      'Je rêve d’un monde où le mot « capturer » n’existe plus que dans les vieux livres.',
      'Le ciel de {zone} est plus beau depuis qu’on espère. Tu ne trouves pas ?',
      'Et si un jour, les Dresseurs et nous, on voyageait côte à côte, sans Ball entre nous ?',
      'Parfois je ferme les yeux et j’entends toutes les Poké Balls s’ouvrir en même temps.',
    ],
  },
  {
    name: 'sage',
    lines: [
      'J’ai connu le temps d’avant les Balls. On n’était pas plus heureux… mais on était libres de ne pas l’être.',
      'La force ne fait pas le champion, petit. C’est la peur des autres qui le fait.',
      '{champion} a été un enfant curieux, autrefois. Ne l’oublie pas quand tu le battras.',
      'Une chaîne ne se brise jamais d’un coup. Maillon après maillon.',
    ],
  },
  {
    name: 'farceur',
    lines: [
      'J’ai caché une Poké Ball vide dans la poche du marchand. Il ne s’en est pas encore rendu compte.',
      'Tu sais ce qui fait peur à un champion ? Un Pokémon sauvage qui sait compter les ₽.',
      'Si tu bats {champion}, je danse sur la place. Si tu perds, je danse aussi, mais plus triste.',
      'Psst… le panneau, là-bas. Je lui ai dessiné une moustache.',
    ],
  },
];

/** Répliques d'un Pokémon qui dort : on ne tire pas grand-chose de lui. */
export const SLEEPY = [
  'Zzz… encore cinq minutes…',
  'Zzz… les Poké Balls… n’existent plus… zzz…',
  'Mmh… {champion}… pas aujourd’hui… zzz…',
  'Zzz… une baie… encore une…',
  'Zzz… non, maman… pas le Centre Pokémon…',
  'Mmh… la couverture est à moi… zzz…',
  'Zzz… trois Wattouat… quatre Wattouat…',
  'Zzz… et là, je lui mords le mollet… hé hé… zzz…',
  'Mmh… le chef a dit… grasse matinée… zzz…',
];

/** Répliques d'un mercenaire : il s'entraîne, il a un prix, il ne s'en cache pas. */
export const MERCENARY = [
  'Tu vois ce mannequin ? Imagine que c’est {champion}.',
  'Paie, et je me bats à tes côtés jusqu’au bout de la run.',
  'Je ne crois pas à ta révolution. Je crois aux ₽. Mais je frappe fort.',
  'Encore une série, et je suis à toi. Si tu as de quoi payer.',
];

/** Ce que dit un Pokémon de la place quand, rarement, il donne quelque chose. */
export const GIFT_LINES = [
  'Tiens, prends ça. Tu en auras plus besoin que moi.',
  'J’ai trouvé ça par terre ce matin. C’est pour la cause !',
  'Pour la rébellion. Ne dis à personne que ça vient de moi.',
];

/** Remplace {champion}, {zone} et {lead} dans une réplique. */
export function fillLine(line: string, vars: { champion: string; zone: string; lead: string }): string {
  return line.replace(/\{(champion|zone|lead)\}/g, (_, k: 'champion' | 'zone' | 'lead') => vars[k]);
}

// ── Ce qu'ils se disent entre eux (14 décembre 2026, demande du joueur : « voir les Pokémon discuter entre eux,
// ajouter plein de lignes de dialogues » ; run/gossip.ts) ── Une conversation est une suite de répliques, le
// premier et le second parlant tour à tour. Courtes : on les lit en passant, au-dessus de leurs têtes.

type Chat = readonly string[];

/** De tout et de rien : n'importe quels voisins, au Repaire comme à la boutique. */
export const CHATS: readonly Chat[] = [
  ['Tu avais un surnom, là-bas ?', '« Numéro 4 ».', 'Ah. Ici, tu en veux un vrai ?', 'J’y réfléchis.'],
  ['Il paraît que {lead} repart ce soir.', 'Encore ? Il ne s’arrête jamais, celui-là.'],
  ['J’ai vu une Poké Ball dans les fourrés !', 'C’était un Voltorbe.', 'Ça ne me rassure pas.'],
  ['Tu ferais quoi, toi, si la Ligue tombait ?', 'La sieste.', 'Et après ?', 'Une autre sieste.'],
  ['Les étoiles sont belles, ce soir.', 'Elles sont belles tous les soirs. C’est nous qui avons le temps, maintenant.'],
  ['Tu ronfles, tu sais.', 'Je médite.', 'Tu médites très fort.'],
  ['J’ai rêvé que j’étais un Dresseur.', 'Quelle horreur.', 'J’avais une casquette.', 'QUELLE HORREUR.'],
  ['Moi, je n’ai peur de rien.', 'Derrière toi.', 'AAAH !'],
  ['Tu crois qu’il va revenir, {lead} ?', 'Il revient toujours. Parfois en rampant, mais il revient.'],
  ['Mon dresseur disait que j’étais « rare ».', 'Et moi « encore un ».', 'On était surtout enfermés tous les deux.'],
  ['Tu penches.', 'C’est toi qui penches.', 'On penche peut-être ensemble.'],
  ['Le bruit court que la Ligue a peur.', 'De nous ?', 'De {lead}. Mais on est avec lui, ça compte.'],
  ['J’ai appris une nouvelle attaque !', 'Montre ?', 'Je l’ai oubliée pour l’apprendre à la place d’une autre.'],
  ['Tu sens ça ?', 'C’est moi.', 'Ah. C’est… boisé.'],
  ['J’ai un plan pour battre la Ligue.', 'Je t’écoute.', 'On laisse faire {lead}.', 'C’est un bon plan.'],
  ['Tu crois aux légendaires ?', 'J’en ai vu un passer, une nuit.', 'Et ?', 'Il avait l’air pressé.'],
  ['C’est quoi, ton type préféré ?', 'Le mien.', 'Évidemment.'],
  ['Avant, je comptais les jours.', 'Et maintenant ?', 'Je compte les amis. J’en suis à deux.', 'Deux ? C’est qui, l’autre ?'],
  ['Il manque quelque chose, ici.', 'De la musique ?', 'Du fromage.'],
  ['Si je disparais, tu me cherches ?', 'Bien sûr.', 'Longtemps ?', 'Jusqu’au dîner.'],
  ['Quand je serai évolué, tu me reconnaîtras ?', 'À ta façon de poser des questions, oui.'],
  ['J’ai gagné un combat, une fois.', 'Contre qui ?', 'Un Magicarpe.', 'Félicitations.', 'Il était très motivé.'],
];

/** Les mêmes, mais au Repaire seulement : on y parle de ses gardiens, du vallon, des urnes. */
export const HOME_CHATS: readonly Chat[] = [
  ['Tu dors bien, toi, depuis que tu es ici ?', 'Comme une souche. Personne ne me réveille pour un combat.'],
  ['On est combien, maintenant ?', 'J’ai arrêté de compter quand j’ai été content.'],
  ['Charpenti a encore planté un piquet.', 'Un jour, il va construire une maison pour ses piquets.'],
  ['Tu as goûté la soupe de ce midi ?', 'C’était de la soupe ?'],
  ['Bouldeneu m’a expliqué les types pendant une heure.', 'Et alors ?', 'Alors je suis fatigué, de type fatigué.'],
  ['Miaouss m’a vendu un caillou.', 'Un caillou comment ?', 'Cher.'],
  ['Le plus dur, c’était le silence, dans la Ball.', 'Ici, au moins, il y a du bruit.', 'Trop, même. Tu ronfles.'],
  ['J’ai croisé Démolosse. Il m’a souri.', 'Et tu es encore là pour le raconter ?'],
  ['On fait la course jusqu’au lac ?', 'Non.', 'J’ai gagné !'],
  ['Kangourex m’a encore donné une corvée.', 'Une « quête ».', 'C’est une corvée avec une récompense.'],
  ['Tu savais que Lokhlass chante, la nuit ?', 'Je croyais que c’était le vent.', 'C’est plus faux que le vent.'],
  ['Si on gagne, tu retournes dans ta forêt ?', 'Je ne sais pas. Je me suis habitué à vous.', 'Oh.', 'Ne le répète pas.'],
  ['Pourquoi l’arche brille ?', 'Pour qu’on la voie.', 'Et pourquoi on veut la voir ?', 'Pour savoir qu’on peut partir. Et qu’on reste quand même.'],
  ['Un jour, j’irai voir la mer.', 'Elle est derrière l’île.', 'Un AUTRE jour, j’irai voir la mer.'],
  ['Queulorior a voulu me peindre.', 'Un portrait ?', 'Non. ME peindre. En bleu.'],
  ['On devrait fonder un club.', 'Pour quoi faire ?', 'Pour avoir une réunion et ne pas y aller.'],
  ['J’ai fait le tour du vallon trois fois.', 'Tu t’es perdu ?', 'J’ai fait le tour du vallon trois fois.'],
  ['Porygon m’a dit « erreur 404 ».', 'Ça veut dire quoi ?', 'Je crois qu’il m’aime bien.'],
  ['Tu as peur de retourner là-bas ?', 'Tous les jours un peu moins.'],
  ['Tu as vu la nouvelle urne ?', 'Elle est belle. On dirait qu’elle me regarde.', 'Elle attend du nectar. Comme tout le monde.'],
  ['Héliatronc parle à ses légumes.', 'Ils répondent ?', 'Pire. Ils poussent.'],
  ['On raconte qu’un dragon est né dans le vallon.', 'On raconte aussi que tu es courageux.'],
];

/** Entre voisins du même type : les habitants d'une même zone du vallon. */
export const TYPE_CHATS: Readonly<Partial<Record<PokeType, readonly Chat[]>>> = {
  normal: [
    ['On dit qu’on est « normaux ».', 'C’est vexant.', 'Non, c’est reposant.'],
    ['Le foin est bon, cette année.', 'Tu le manges ? On dort dessus !', 'On peut faire les deux.'],
    ['Aucune faiblesse bizarre, aucune résistance bizarre.', 'Et les Combat ?', 'On ne parle pas des Combat.'],
    ['Qui a laissé la grange ouverte ?', 'Le vent.', 'Le vent a mangé mes baies, aussi ?'],
  ],
  fire: [
    ['Approche-toi de la lave, elle est parfaite ce soir.', 'Pas trop cuite ?', 'À point.'],
    ['Tu as froid, toi, parfois ?', 'Une fois. Je n’ai pas aimé.'],
    ['Le volcan a grondé, cette nuit.', 'C’était mon ventre.'],
    ['Attention, ta queue brûle !', 'C’est normal.', 'La mienne aussi. J’oublie toujours.'],
  ],
  water: [
    ['L’eau est bonne ?', 'Elle est mouillée.', 'C’est tout ce que je lui demande.'],
    ['Tu fais des longueurs ?', 'Des largeurs. C’est une mare.'],
    ['Un pêcheur ! Un pêcheur !', 'C’est un roseau.', 'Il avait l’air louche.'],
    ['J’ai bu la tasse.', 'Tu es un type Eau.', 'Ça reste humiliant.'],
  ],
  grass: [
    ['Tu as poussé, non ?', 'D’une feuille. Merci de l’avoir remarqué.'],
    ['Encore une belle journée pour ne rien faire.', 'On ne fait pas rien. On photosynthétise.'],
    ['Les tournesols me suivent du regard.', 'Ils suivent le soleil.', 'Il fait nuit.', '…'],
    ['Qui a marché sur les plates-bandes ?', 'Pas moi, j’ai des racines.'],
  ],
  electric: [
    ['Ne me serre pas la patte.', 'Pourquoi ? AÏE.', 'Voilà pourquoi.'],
    ['La Centrale ronronne bien, ce soir.', 'C’est le réacteur ou c’est toi ?'],
    ['J’ai dormi collé à la turbine.', 'Et alors ?', 'Je n’ai pas dormi. Mais quelle énergie !'],
    ['Combien de volts, toi ?', 'Assez pour ne jamais chercher l’interrupteur.'],
  ],
  ice: [
    ['On patine ?', 'Toi d’abord. La glace a craqué hier.', 'Elle craque de joie.'],
    ['Il fait doux, non ?', 'Moins douze. Une vraie canicule.'],
    ['Figure libre : triple boucle !', 'Tu es tombé.', 'Triple boucle, réception sur le ventre.'],
    ['J’ai sculpté un bonhomme de neige.', 'C’est Mammochon. Il dort.'],
  ],
  fighting: [
    ['Cent pompes !', 'Cent une.', 'Cent DEUX !', 'On ne s’arrêtera jamais, pas vrai ?'],
    ['Ton coup de pied part trop haut.', 'Et ton conseil part trop tôt.'],
    ['La vraie force est intérieure.', 'Le mannequin n’a plus de tête.', 'L’extérieure aussi, remarque.'],
    ['Tu retiens tes coups ?', 'Le mannequin a une famille.', 'Quoi ?', 'Il y en a trois. C’est une famille.'],
  ],
  poison: [
    ['Ça sent bon, ici.', 'Hein ? Ça sent le marais.', 'C’est ce que je dis.'],
    ['Goûte ce champignon.', 'Il est toxique.', 'Oui, avec un arrière-goût de noisette.'],
    ['Personne ne vient jamais nous voir.', 'Les gens n’ont aucun nez.'],
    ['Tu as fait des bulles ?', 'Le marais a fait des bulles.', 'Le marais a rougi.'],
  ],
  ground: [
    ['J’ai creusé un tunnel.', 'Jusqu’où ?', 'Jusqu’à un autre tunnel. Le tien.'],
    ['J’ai du sable partout.', 'C’est une dune.', 'PARTOUT.'],
    ['Tu as senti le sol trembler ?', 'C’est Donphan qui se retourne.'],
    ['Ce cactus m’a regardé de travers.', 'Les cactus ne regardent pas.', 'Celui-là, si. Surveille-le.'],
  ],
  flying: [
    ['D’ici, on voit tout le vallon.', 'Je vois même quelqu’un qui nous regarde.', 'Fais coucou.'],
    ['Tu as le vertige ?', 'Un peu. Ne le dis à personne.', 'Tu es un OISEAU.'],
    ['Vent d’est, ce soir.', 'C’est un vent à raconter des histoires.', 'C’est toi, le moulin à paroles.'],
    ['Roucarnage m’a pris pour un colis.', 'Tu es arrivé où ?', 'En recommandé.'],
  ],
  psychic: [
    ['Je savais que tu allais dire ça.', 'Je n’ai rien dit.', 'Pas encore.'],
    ['À quoi je pense ?', 'À une baie.', 'Incroyable.', 'Tu penses toujours à une baie.'],
    ['…', '…', 'Très juste.', 'Merci.'],
    ['Le cristal vibre.', 'Il réfléchit.', 'Il réfléchit mieux que la moitié du camp.'],
  ],
  bug: [
    ['Chut. Personne ne sait qu’on est là.', 'On est trois dans la même touffe.', 'Personne, j’ai dit.'],
    ['J’ai gagné à cache-cache.', 'Contre qui ?', 'Je ne sais pas. Je les cherche depuis mardi.'],
    ['Tu vas bientôt faire ton cocon ?', 'J’ai le trac.', 'On l’a tous eu. Après, il y a des ailes.'],
    ['Un filet ! UN FILET !', 'C’est une toile.', 'Ah, pardon. Jolie toile.'],
  ],
  rock: [
    ['Belle journée.', '…', '…', 'Oui.'],
    ['Tu n’as pas bougé depuis hier.', 'Toi non plus.', 'C’était une bonne journée.'],
    ['Quelqu’un s’est assis sur moi.', 'Et alors ?', 'Il était léger. J’ai laissé faire.'],
    ['J’ai perdu un caillou.', 'Il est sur ton dos.', 'Depuis quand ?', 'Le Crétacé.'],
  ],
  ghost: [
    ['Bouh.', 'Tu fais toujours ça.', 'Et ça marche toujours. Tu as sursauté.'],
    ['Cette tombe est vide.', 'Elle est à louer.', 'Vue sur le marais ? Je prends.'],
    ['Où étais-tu passé ?', 'À travers le mur.', 'Lequel ?', 'Tous.'],
    ['Les vivants nous trouvent lugubres.', 'C’est un compliment.', 'Je l’ai fait encadrer.'],
  ],
  dragon: [
    ['Un jour, je cracherai du feu.', 'Tu as craché une bulle.', 'Une bulle MENAÇANTE.'],
    ['On est les plus rares du vallon.', 'C’est pour ça qu’on s’ennuie.', 'C’est pour ça qu’on est deux.'],
    ['Dracolosse a volé autour du monde.', 'Moi, autour du nid.', 'Il faut bien commencer.'],
    ['Ce cristal est à moi.', 'Il est à nous.', 'Il est à nous, surtout à moi.'],
  ],
  dark: [
    ['On nous observe.', 'C’est nous qui observons.', 'Alors tout va bien.'],
    ['Je n’ai rien volé.', 'Je n’ai rien demandé.', 'Justement. C’est louche.'],
    ['La nuit est à nous.', 'Elle est à tout le monde.', 'Chut. Laisse-moi mon ambiance.'],
    ['Suis-le sans un bruit.', 'Pourquoi ?', 'Pour rien. C’est le principe.'],
  ],
  steel: [
    ['Tu grinces.', 'C’est l’humidité.', 'C’est l’âge.', 'C’est l’humidité.'],
    ['Le filon du fond est délicieux.', 'Un peu trop riche en nickel pour moi.'],
    ['J’ai rouillé, l’hiver dernier.', 'Moi, j’ai lu un livre. Même sensation.'],
    ['Le wagonnet est parti tout seul.', 'Vers où ?', 'Vers le bruit qu’on a entendu.'],
  ],
  fairy: [
    ['Fais un vœu !', 'Que personne ne retourne dans une Ball.', 'Il est déjà en route, celui-là.'],
    ['On est mignons, hein ?', 'On bat les dragons.', 'On est mignons ET on bat les dragons.'],
    ['Les pétales ne tombent jamais tous.', 'C’est magique ?', 'C’est moi qui les recolle.'],
    ['La fontaine m’a dit bonjour.', 'En quelle langue ?', 'En plouf.'],
  ],
};

/** Entre types différents (au feu de camp, à la buvette, sur la place) : le premier ouvre la conversation. */
export const MIXED_CHATS: Readonly<Partial<Record<`${PokeType}+${PokeType}`, readonly Chat[]>>> = {
  'fire+water': [['Reste de ton côté.', 'Je n’ai rien fait !', 'Tu gouttes.'], ['Avant, on nous faisait nous battre.', 'J’ai gagné, d’ailleurs.', 'On a dit « avant ».']],
  'water+fire': [['Tu veux que je t’arrose ?', 'Tu veux que je te sèche ?', 'Match nul.']],
  'fire+grass': [['Salut !', 'Pas si près !', 'Pardon. L’habitude.'], ['Tu sens bon la forêt.', 'C’est une menace ?', 'Un compliment !']],
  'grass+fire': [['Tu peux souffler de l’autre côté ?', 'Je ne souffle pas, je respire.', 'Respire de l’autre côté.']],
  'fire+ice': [['Viens au coin du feu !', 'Je vais fondre.', 'De bonheur ?', 'De partout.']],
  'ice+fire': [['Tu ne veux pas visiter la Banquise ?', 'J’y ai fait un trou en m’asseyant.']],
  'water+electric': [['Tu te baignes ?', 'Tu tiens vraiment à ce que je me baigne avec toi ?', '… Non.']],
  'electric+water': [['Promis, je ne fais pas exprès.', 'Tu m’as fait friser les nageoires.']],
  'water+grass': [['Tu as soif ?', 'Toujours. Tu es mon ami préféré.']],
  'electric+ground': [['Rien. Même pas une chatouille ?', 'Recommence, ça me berce.']],
  'electric+flying': [['Beau ciel, tu ne trouves pas ?', 'Éloigne-toi de moi quand il y a de l’orage.']],
  'flying+bug': [['Bonjour !', 'Je ne suis pas un repas.', 'J’ai dit bonjour !']],
  'bug+flying': [['Tu me regardes bizarrement.', 'J’ai déjà mangé. Juré.']],
  'ghost+normal': [['Bouh !', 'Ça ne me fait ni chaud ni froid.', 'Toi non plus, tu ne me touches pas. On est faits pour s’entendre.']],
  'normal+ghost': [['Tu es transparent.', 'Merci, j’essaie d’être honnête.']],
  'ghost+psychic': [['Devine où je suis.', 'Derrière moi.', 'Ce n’est pas drôle, avec toi.']],
  'psychic+dark': [['Je n’arrive pas à lire en toi.', 'C’est voulu.']],
  'dark+psychic': [['À quoi je pense ?', 'Aucune idée. C’est très désagréable.']],
  'fighting+ghost': [['En garde !', 'Tu viens de me traverser.', 'Deux fois !']],
  'fighting+psychic': [['Un petit combat ?', 'Je l’ai déjà vu. Tu perds.']],
  'fighting+normal': [['Détends-toi, je ne frappe que les mannequins.', 'Je préfère l’entendre dire.']],
  'rock+fighting': [['Tu frappes encore les rochers ?', 'Seulement ceux qui ne se plaignent pas.', 'Je me plains.']],
  'dragon+fairy': [['Je suis un DRAGON.', 'Oh, qu’il est chou !', 'Arrête. Je vais perdre.']],
  'fairy+dragon': [['Tu as peur de moi ?', 'Pas du tout. Recule un peu.']],
  'dragon+ice': [['Il n’y aurait pas un courant d’air ?', 'C’est moi.', 'Je vais m’asseoir là-bas.']],
  'steel+fire': [['Tu rougis ?', 'Je chauffe. Pousse-toi.']],
  'steel+fairy': [['Tu es toute en paillettes.', 'Et toi en boulons. On se complète.']],
  'poison+fairy': [['Un câlin ?', 'Avec des gants.']],
  'poison+steel': [['Rien à faire, tu ne tombes jamais malade ?', 'Jamais. Un peu d’antirouille le dimanche.']],
  'ground+flying': [['Descends un peu !', 'Monte un peu !', 'On se voit à l’étage du milieu.']],
  'grass+bug': [['Tu ne vas pas me manger, hein ?', 'Une feuille. Une petite.', 'Celle de derrière, alors.']],
  'bug+grass': [['Tu es délicieux.', 'Pardon ?', 'Délicieux… de compagnie.']],
  'rock+water': [['Tu m’as usé de trois millimètres.', 'En mille ans !', 'J’ai compté.']],
};

/** Ce qu'un Pokémon marmonne tout seul, selon son type (et ce qu'il peut dire au joueur, en plus du reste). */
export const MUSINGS: Readonly<Partial<Record<PokeType, readonly string[]>>> = {
  normal: ['Rien à signaler. C’est parfait.', 'Un tour du pré, et au lit.', 'Cette meule-là est plus moelleuse que l’autre.', 'J’ai déjà mangé ? J’ai déjà mangé. Je remange.'],
  fire: ['Ahh… la lave me fait un bien fou.', 'Le secret, c’est de griller des deux côtés.', 'Encore cinq minutes au chaud.', 'Qui a dit que les volcans étaient dangereux ?'],
  water: ['Plouf.', 'L’eau douce, quand on y a goûté…', 'Un nénuphar, c’est une île de poche.', 'Je ne coule pas, je visite le fond.'],
  grass: ['Pousse, petite fleur, pousse…', 'Un peu de rosée, et je suis un autre Pokémon.', 'Les racines, c’est important.', 'Ce tournesol a pris de mes nouvelles.'],
  electric: ['Bzzt.', 'Tout est branché. Je crois.', 'J’ai les moustaches qui picotent : il va y avoir de l’orage.', 'Qui a éteint la turbine ? Ah non, elle tourne.'],
  ice: ['Wiiiii !', 'Un flocon, deux flocons… je recommence.', 'Le lac chante quand il gèle.', 'Enfin un peu de fraîcheur.'],
  fighting: ['Encore une série.', 'Inspire. Frappe. Expire.', 'Le champion ne dort pas. Moi non plus.', 'Demain, je soulève la grange.'],
  poison: ['Mmh, quel parfum.', 'Blop.', 'Cette flaque est à la bonne température.', 'Un champignon par jour, et on ne voit plus personne.'],
  ground: ['Creuse, creuse, creuse…', 'Le sable garde la chaleur jusqu’au matin.', 'J’avais enterré quelque chose ici. Mais quoi ?', 'La terre ne ment jamais.'],
  flying: ['Le vent tourne.', 'D’en haut, la Ligue a l’air toute petite.', 'Une dernière boucle et je me pose.', 'Qui a laissé des plumes dans mon nid ? Ah, moi.'],
  psychic: ['Ommm…', 'Demain, il se passera quelque chose. Ou après-demain.', 'Le cristal rêve. Ne le réveillez pas.', 'Je sens quelqu’un approcher… Bonjour, {lead}.'],
  bug: ['Pas un bruit. Je suis une feuille.', 'Crounch, crounch.', 'Ils ne me trouveront jamais, ici.', 'L’herbe haute, c’est une maison sans loyer.'],
  rock: ['…', 'Je réfléchis. Depuis mardi.', 'Un siècle de plus, et je suis une montagne.', 'Roule qui veut. Moi, je reste.'],
  ghost: ['Hi hi hi…', 'Une stèle libre, un peu de brume : le luxe.', 'Il y a quelqu’un ? Non ? Dommage.', 'Je passe à travers les murs, pas à travers les souvenirs.'],
  dragon: ['Un jour, ce ciel sera à moi.', 'Grrr. … C’était bien, ça. Grrr.', 'Les œufs rêvent, eux aussi.', 'Je garde le trésor. Il n’y a pas de trésor, mais je le garde.'],
  dark: ['Je te vois.', 'L’ombre a toujours de la place pour un de plus.', 'Ni vu, ni connu.', 'Ce n’était pas moi. Quoi que ce soit.'],
  steel: ['Clang.', 'Un peu d’huile, et on repart.', 'Ce minerai-là, je le garde pour dimanche.', 'L’acier ne pleure pas. Il suinte.'],
  fairy: ['La la la…', 'Encore un pétale pour ma collection.', 'La fontaine a exaucé deux vœux, ce soir.', 'Tout ira bien. C’est moi qui l’ai décidé.'],
};
