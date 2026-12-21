// Données pures (sans DOM) : importées par le jeu et par scripts/import-assets.ts.

/**
 * Table d'évolution du jeu, reprise telle quelle de
 * ../pokhades/autoloads/GameManager.gd (EVOLUTIONS) : espèce → [niveau
 * requis, forme suivante]. Le jeu donne un NIVEAU aux évolutions par pierre,
 * échange ou bonheur des jeux officiels (convention rogue-lite : le niveau
 * est la seule monnaie de progression d'un Pokémon).
 */
const EVOLUTIONS: Record<number, readonly [level: number, next: number]> = {
  // ── Starters de la Rébellion ─────────────────────────────────────
  25: [20, 26], // Pikachu → Raichu
  570: [20, 571], // Zorua → Zoroark
  725: [17, 726], // Flamiaou → Matoufeu
  726: [34, 727], // → Félinferno
  656: [16, 657], // Grenousse → Croâporal
  657: [36, 658], // → Amphinobi
  390: [14, 391], // Ouisticram → Chimpenfeu
  391: [36, 392], // → Simiabraz
  674: [32, 675], // Pandespiègle → Pandarbare
  559: [39, 560], // Baggiguane → Baggaïd
  447: [24, 448], // Riolu → Lucario (bonheur → niveau)
  // ── Lignées classiques (Pokédex, roster de test) ─────────────────
  1: [16, 2], // Bulbizarre → Herbizarre
  2: [32, 3], // → Florizarre
  4: [16, 5], // Salamèche → Reptincel
  5: [36, 6], // → Dracaufeu
  7: [16, 8], // Carapuce → Carabaffe
  8: [36, 9], // → Tortank
  32: [16, 33], // Nidoran♂ → Nidorino
  33: [36, 34], // → Nidoking (pierre)
  37: [20, 38], // Goupix → Feunard (pierre)
  63: [16, 64], // Abra → Kadabra
  64: [40, 65], // → Alakazam (échange)
  92: [25, 93], // Fantominus → Spectrum
  93: [40, 94], // → Ectoplasma (échange)
  123: [40, 212], // Insécateur → Cizayox (échange)
  133: [20, 134], // Évoli → Aquali (pierre)
  175: [20, 176], // Togepi → Togetic (bonheur)
  176: [45, 468], // → Togekiss (pierre)
  215: [45, 461], // Farfuret → Dimoret (objet)
  280: [20, 281], // Tarsal → Kirlia
  281: [30, 282], // → Gardevoir
  258: [16, 259], // Gobou → Flobio
  259: [36, 260], // → Laggron
  // ── Rongeurs / insectes / oiseaux (pools de base) ────────────────
  399: [15, 400], // Keunotor → Castorno
  19: [20, 20], // Rattata → Rattatac
  263: [20, 264], // Zigzaton → Linéon
  161: [15, 162], // Fouinette → Fouinar
  819: [24, 820], // Rongourmand → Rongrigou
  10: [7, 11], // Chenipan → Chrysacier
  11: [10, 12], // → Papilusion
  13: [7, 14], // Aspicot → Coconfort
  14: [10, 15], // → Dardargnan
  265: [7, 266], // Chenipotte → Armulys
  266: [10, 267], // → Charmillon
  824: [10, 825], // Larvadar → Coléodôme
  825: [30, 826], // → Astronelle
  850: [28, 851], // Grillepattes → Scolocendre
  16: [18, 17], // Roucool → Roucoups
  17: [36, 18], // → Roucarnage
  396: [14, 397], // Étourmi → Étourvol
  397: [34, 398], // → Étouraptor
  661: [17, 662], // Passerouge → Braisillon
  662: [35, 663], // → Flambusard
  519: [21, 520], // Poichigeon → Colombeau
  520: [32, 521], // → Déflaisan
  403: [15, 404], // Lixy → Luxio
  404: [30, 405], // → Luxray
  261: [18, 262], // Medhyèna → Grahyèna
  191: [25, 192], // Tournegrin → Héliatronc (pierre)
  43: [21, 44], // Mystherbe → Ortide
  44: [36, 45], // → Rafflesia (pierre)
  // ── Faunes de biome ──────────────────────────────────────────────
  46: [24, 47], // Paras → Parasect
  69: [21, 70], // Chétiflor → Boustiflor
  70: [40, 71], // → Empiflor (pierre)
  273: [14, 274], // Grainipiot → Pifeuil
  274: [36, 275], // → Tengalice (pierre)
  285: [23, 286], // Balignon → Chapignon
  204: [31, 205], // Pomdepik → Foretress
  540: [20, 541], // Larveyette → Couverdure
  541: [30, 542], // → Manternel
  194: [20, 195], // Axoloto → Maraiste
  88: [38, 89], // Tadmorv → Grotadmorv
  23: [22, 24], // Abo → Arbok
  41: [22, 42], // Nosferapti → Nosferalto
  42: [40, 169], // → Nostenfer (bonheur)
  270: [14, 271], // Nénupiot → Lombre
  271: [36, 272], // → Ludicolo (pierre)
  283: [22, 284], // Arakdo → Maskadra
  187: [18, 188], // Granivol → Floravol
  188: [27, 189], // → Cotovol
  415: [21, 416], // Apitrini → Apireine
  669: [19, 670], // Flabébé → Floette
  670: [38, 671], // → Florges (pierre)
  179: [15, 180], // Wattouat → Lainergie
  180: [30, 181], // → Pharamp
  659: [20, 660], // Sapereau → Excavarenne
  74: [25, 75], // Racaillou → Gravalanch
  75: [40, 76], // → Grolem (échange)
  66: [28, 67], // Machoc → Machopeur
  67: [44, 68], // → Mackogneur (échange)
  296: [24, 297], // Makuhita → Hariyama
  304: [32, 305], // Galekid → Galegon
  305: [42, 306], // → Galeking
  524: [25, 525], // Nodulithe → Géolithe
  525: [40, 526], // → Gigalithe (échange)
  744: [25, 745], // Rocabot → Lougaroc
  585: [34, 586], // Vivaldaim → Haydaim
  216: [30, 217], // Teddiursa → Ursaring
  163: [20, 164], // Hoothoot → Noarfang
  118: [33, 119], // Poissirène → Poissoroy
  129: [20, 130], // Magicarpe → Léviator
  54: [33, 55], // Psykokwak → Akwakwak
  60: [25, 61], // Ptitard → Têtarte
  61: [40, 62], // → Tartard (pierre)
  79: [37, 80], // Ramoloss → Flagadoss
  // ── Recrues de grotte (pseudo-légendaires & lignées rares) ───────
  147: [30, 148], // Minidraco → Draco
  148: [55, 149], // → Dracolosse
  246: [30, 247], // Embrylex → Ymphect
  247: [55, 248], // → Tyranocif
  371: [30, 372], // Draby → Drackhaus
  372: [50, 373], // → Drattak
  443: [24, 444], // Griknot → Carmache
  444: [48, 445], // → Carchacrok
  610: [38, 611], // Coupenotte → Incisache
  611: [48, 612], // → Tranchodon
  633: [50, 634], // Solochi → Diamat
  634: [64, 635], // → Trioxhydre
  704: [40, 705], // Mucuscule → Colimucus
  705: [50, 706], // → Muplodocus
  374: [20, 375], // Terhal → Métang
  375: [45, 376], // → Métalosse
  328: [35, 329], // Kraknoix → Vibraninf
  329: [45, 330], // → Libégon
  782: [35, 783], // Bébécaille → Écaïd
  783: [45, 784], // → Ékaïser
  885: [50, 886], // Fantyrm → Dispareptil
  886: [60, 887], // → Lanssorien
  996: [35, 997], // Frigodo → Cryodo
  997: [54, 998], // → Glaivodo
  // ── Lignées des CHAMPIONS D'ACTE (cf. PokePools.CHAMPION_TEAMS) —
  // manquaient pour que chaque vague de boss ait une paire évolué/sbire
  // de base cohérente (cf. CombatArena._spawn_room_enemies).
  95: [30, 208], // Onix → Steelix
  111: [42, 112], // Rhinocorne → Rhinoféros
  100: [30, 101], // Voltorbe → Électrode
  81: [30, 82], // Magnéti → Magnéton
  120: [20, 121], // Stari → Staross (pierre)
  116: [32, 117], // Hypotrempe → Tacle
  102: [20, 103], // Noeunoeuf → Noadkoko (pierre)
  109: [35, 110], // Smogo → Smogogo
  48: [31, 49], // Mimitoss → Aéromite
  96: [26, 97], // Soporifik → Hypnomade
  77: [40, 78], // Ponyta → Galopa
  58: [20, 59], // Caninos → Arcanin (pierre)
  50: [26, 51], // Taupiqueur → Triopikeur
  29: [16, 30], // Nidoran♀ → Nidorina
  30: [36, 31], // → Nidoqueen (pierre)
  104: [28, 105], // Osselait → Ossatueur
  // ── Élargissement des viviers de biome (cf. PokePools.BIOME) ─────
  // Indispensable : à partir de l'acte 2, _pool_for_room remplace chaque
  // espèce par sa forme finale (final_evolution_of). Une espèce absente
  // d'ici reste à sa forme de base et sort largement sous-dimensionnée en
  // fin de run. Les espèces sans lignée (Tauros, Lokhlass, Séviper,
  // Scarabrute, Écrémeuh, Insolourdo, Bargantua, Limonde, Qwilfish,
  // Boumata) sont volontairement absentes : elles n'évoluent pas.
  203: [32, 981], // Girafarig → Farigiraf
  664: [9, 665], // Lépidonille → Papilonette
  665: [12, 666], // → Prismillon
  590: [39, 591], // Trompignon → Gaulet
  742: [21, 743], // Bombydou → Rubombelle
  114: [30, 465], // Saquedeneu → Vortente
  21: [20, 22], // Piafabec → Rapasdepic
  546: [28, 547], // Doudouvet → Farfaduvet (pierre)
  710: [33, 711], // Pitrouille → Banshitrouye
  708: [33, 709], // Brocélôme → Desséliande
  183: [18, 184], // Marill → Azumarill
  98: [28, 99], // Krabby → Krabboss
  72: [30, 73], // Tentacool → Tentacruel
  592: [40, 593], // Viskuse → Moyade
  339: [30, 340], // Barloche → Barbicha
  434: [34, 435], // Moufouette → Moufflair
  568: [36, 569], // Miamiasme → Miasmax
  438: [24, 185], // Manzaï → Simularbre
  557: [34, 558], // Crabicoque → Crabaraque
  837: [18, 838], // Charbi → Wagomine
  838: [34, 839], // → Monthracite
  622: [43, 623], // Gringolem → Golemastoc
  236: [20, 237], // Debugant → Kapoera
  155: [14, 156], // Héricendre → Feurisson
  156: [36, 157], // → Typhlosion
  // ── Nouvelles lignées de la faune (26 novembre 2026) ─────────────
  // Retour de test : « le seul contenu qu'on peut se permettre d'ajouter, ce sont de nouveaux
  // Pokémon qui ont toutes leurs évolutions ». Lignées complètes chez SpriteCollab (marche,
  // attaques, poses), niveaux des jeux. Les autres lignées du lot avaient déjà leur entrée.
  152: [16, 153], // Germignon → Macronium
  153: [32, 154], // → Méganium
  158: [18, 159], // Kaiminus → Crocrodil
  159: [30, 160], // → Aligatueur
  252: [16, 253], // Arcko → Massko
  253: [36, 254], // → Jungko
  393: [16, 394], // Tiplouf → Prinplouf
  394: [36, 395], // → Pingoléon
  498: [17, 499], // Gruikui → Grotichon
  499: [36, 500], // → Roitiflam
  501: [17, 502], // Moustillon → Mateloutre
  502: [36, 503], // → Clamiral
  387: [18, 388], // Tortipouss → Boskara
  388: [32, 389], // → Torterra
  408: [30, 409], // Kranidos → Charkos
  // Les fossiles de la Mine de fer (21 décembre 2026, data/mining.ts) : ce qu'ils deviennent.
  138: [40, 139], // Amonita → Amonistar
  140: [40, 141], // Kabuto → Kabutops
  345: [40, 346], // Lilia → Vacilys
  347: [40, 348], // Anorith → Armaldo
  410: [30, 411], // Dinoclier → Bastiodon
  // Deuxième lot (9 décembre 2026, les candidates notées dans A-FAIRE, complètes chez SpriteCollab).
  495: [17, 496], // Vipelierre → Lianaja
  496: [36, 497], // → Majaspic
  333: [35, 334], // Tylton → Altaria
  // ── Formes régionales (data/forms.ts) ────────────────────────────
  // Mêmes seuils que la forme ordinaire quand le jeu en a un ; sinon ceux des
  // jeux. Les évolutions de Galar et de Hisui sans équivalent ordinaire
  // (Perrserker, Corayeur, Tutankafer, Ixon, Farfurex, Terraiste) en sont
  // les formes finales. Canarticho de Galar n'évolue pas : Palarticho n'a
  // pas de planche.
  10091: [20, 10092], // Rattata d'Alola → Rattatac d'Alola
  10101: [22, 10102], // Sabelette d'Alola → Sablaireau d'Alola
  10103: [20, 10104], // Goupix d'Alola → Feunard d'Alola
  10105: [26, 10106], // Taupiqueur d'Alola → Triopikeur d'Alola
  10107: [28, 10108], // Miaouss d'Alola → Persian d'Alola
  10109: [25, 10110], // Racaillou d'Alola → Gravalanch d'Alola
  10110: [40, 10111], // → Grolem d'Alola
  10112: [38, 10113], // Tadmorv d'Alola → Grotadmorv d'Alola
  10161: [28, 863], // Miaouss de Galar → Berserkatt
  10162: [40, 10163], // Ponyta de Galar → Galopa de Galar
  10164: [37, 10165], // Ramoloss de Galar → Flagadoss de Galar
  10173: [38, 864], // Corayon de Galar → Corayôme
  10174: [20, 10175], // Zigzaton de Galar → Linéon de Galar
  10175: [35, 862], // → Ixon
  10179: [34, 867], // Tutafeh de Galar → Tutétékri
  10229: [20, 10230], // Caninos de Hisui → Arcanin de Hisui
  10231: [30, 10232], // Voltorbe de Hisui → Électrode de Hisui
  10234: [35, 904], // Qwilfish de Hisui → Qwilpik
  10235: [40, 903], // Farfuret de Hisui → Farfurex
  10238: [20, 10239], // Zorua de Hisui → Zoroark de Hisui
  10241: [50, 10242], // Colimucus de Hisui → Muplodocus de Hisui
  10253: [20, 980], // Axoloto de Paldéa → Terraiste
};

/**
 * Évolutions régionales selon le biome (ajout, retour de test du 11 novembre
 * 2026) : une évolution ordinaire faite en run dans ce biome donne la forme
 * régionale à la place (forme suivante → biome → forme régionale). Pikachu
 * qui évolue à la Plage devient Raichu d'Alola ; Feurisson en Automne,
 * Typhlosion de Hisui. Hors run (Super Bonbon au Repaire) : la forme ordinaire.
 */
export const REGIONAL_EVOLUTIONS: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  26: { plage: 10100 }, // Raichu d'Alola
  103: { plage: 10114 }, // Noadkoko d'Alola
  105: { volcan: 10115 }, // Ossatueur d'Alola
  110: { village: 10167 }, // Smogogo de Galar
  157: { automne: 10233 }, // Typhlosion de Hisui
  705: { glace: 10241 }, // Colimucus de Hisui
};

/** La forme que prend une évolution vers `next` faite dans `biome` (la régionale s'il y en a une). */
export const regionalEvolution = (next: number, biome: string | null): number => (biome && REGIONAL_EVOLUTIONS[next]?.[biome]) || next;

/**
 * Formes sans planche PMD, ni dans le dépôt Godot ni sur SpriteCollab : la
 * lignée les saute (Poichigeon reste lui-même jusqu'au seuil de Colombeau,
 * puis devient directement Déflaisan). Écart voulu : le jeu Godot les montre.
 * Une forme finale sans planche coupe la lignée là : Crabicoque, Ferrimodo et
 * Charbi n'évoluent pas.
 */
const SKIPPED_FORMS = new Set<number>([520, 558, 591, 838, 839]);

/** Forme suivante si `level` atteint le seuil (une seule marche), sinon null. */
export function evolutionOf(id: number, level: number): number | null {
  const evo = EVOLUTIONS[id];
  if (!evo || level < evo[0]) return null;
  return SKIPPED_FORMS.has(evo[1]) ? evolutionOf(evo[1], level) : evo[1];
}

/**
 * Forme atteinte en partant directement à `level` (Super Bonbon) : on suit
 * la lignée tant que le niveau dépasse chaque seuil (Bulbizarre au niveau 33
 * part en Florizarre).
 */
export function evolvedStart(id: number, level: number): number {
  for (let next = evolutionOf(id, level); next !== null && next !== id; next = evolutionOf(id, level)) id = next;
  return id;
}

/** Toutes les formes que `id` peut encore prendre, dans l'ordre (pour importer leurs planches). */
export function laterForms(id: number): number[] {
  const out: number[] = [...(BRANCHES[id] ?? [])];
  for (let evo = EVOLUTIONS[id]; evo && !out.includes(evo[1]); evo = EVOLUTIONS[evo[1]]) if (!SKIPPED_FORMS.has(evo[1])) out.push(evo[1]);
  // Les formes régionales qu'une évolution peut prendre selon le biome, et leurs suites.
  for (const f of [...out]) for (const form of Object.values(REGIONAL_EVOLUTIONS[f] ?? {})) if (!out.includes(form)) out.push(form, ...laterForms(form).filter((x) => !out.includes(x)));
  return out;
}

/**
 * Évolutions à choix (retour de test : « Évoli et toutes ses évolutions, au choix du joueur ») : l'espèce → les
 * formes proposées au niveau de son évolution (EVOLUTIONS donne ce niveau et la forme par défaut) : Évoli et ses
 * huit évolutions.
 */
export const BRANCHES: Record<number, readonly number[]> = {
  // Aquali, Voltali, Pyroli, Mentali, Noctali, Phyllali, Givrali, Nymphali.
  133: [134, 135, 136, 196, 197, 470, 471, 700],
};

/** Les formes entre lesquelles le joueur choisit pour `id` à ce niveau (vide : pas de choix, ou pas encore l'heure). */
export function evolutionChoices(id: number, level: number): number[] {
  const evo = EVOLUTIONS[id];
  const forms = BRANCHES[id];
  return forms && evo && level >= evo[0] ? [...forms] : [];
}

/** La forme dont `to` est l'évolution, dans EVOLUTIONS (pour les évolutions régionales). */
const PREV_OF = (to: number): number => Number(Object.entries(EVOLUTIONS).find(([from, [, t]]) => t === to && Number(from) !== to)?.[0] ?? to);

/** Forme précédente de chaque évolution (table inverse ; Rattata → Rattatac compte une fois). */
const PREVIOUS = new Map<number, number>([
  ...Object.entries(EVOLUTIONS).flatMap(([from, [, to]]) => (to === Number(from) ? [] : [[to, Number(from)] as const])),
  ...Object.entries(BRANCHES).flatMap(([from, forms]) => forms.map((to) => [to, Number(from)] as const)),
  // Raichu d'Alola vient de Pikachu, comme Raichu.
  ...Object.entries(REGIONAL_EVOLUTIONS).flatMap(([to, byBiome]) => Object.values(byBiome).map((form) => [form, PREV_OF(Number(to))] as const)),
]);

/**
 * Formes précédentes que le joueur ne vit pas, pour les seules escortes de champion : des
 * espèces de la faune de la Ligue évoluées dans les jeux, mais dont la lignée n'est pas
 * jouable (pas dans EVOLUTIONS, donc rien ne les fait évoluer en run). Pas dans PREVIOUS :
 * isBaseForm et le poids d'une recrue (meta/save.ts, meta/weight.ts) la feraient partir
 * d'une forme qui n'évoluerait jamais. Seules les formes de base dont la fiche PokéAPI et
 * les planches PMD sont embarquées (ni Pichu, ni Mélo, ni Okéoké, ni Azurill).
 * Run d'équilibrage du 20 novembre 2026 : Colossinge, Cochignon ou Momartik, renforts de
 * champion, passaient pour des formes de base et s'escortaient d'eux-mêmes.
 */
const LEAGUE_PREVIOUS: Readonly<Record<number, number>> = {
  57: 56, // Colossinge ← Férosinge
  87: 86, // Lamantine ← Otaria
  106: 236, // Kicklee ← Debugant
  107: 236, // Tygnon ← Debugant
  124: 238, // Lippoutou ← Lippouti
  126: 240, // Magmar ← Magby
  221: 220, // Cochignon ← Marcacrin
  226: 458, // Démanta ← Babimanta
  279: 278, // Bekipan ← Goélise
  362: 361, // Oniglali ← Stalgamin
  364: 363, // Phogleur ← Obalie
  460: 459, // Blizzaroi ← Blizzi
  478: 361, // Momartik ← Stalgamin
  583: 582, // Sorboul ← Sorbébé
  614: 613, // Polagriffe ← Polarhume
  628: 627, // Gueriaigle ← Furaiglon
  713: 712, // Séracrawl ← Grelaçon
  750: 749, // Bourrinos ← Tiboudet
  770: 769, // Trépassable ← Bacabouh
  873: 872, // Beldeneige ← Frissonille
  958: 957, // Forgella ← Forgerette
  959: 958, // Forgelina ← Forgella
};

/** Forme précédente de `id` pour une escorte de champion : celle du joueur, sinon LEAGUE_PREVIOUS. */
export const escortPreviousOf = (id: number): number | null => PREVIOUS.get(id) ?? LEAGUE_PREVIOUS[id] ?? null;

/**
 * Formes évoluées dans les jeux dont la forme précédente n'est pas jouable ici (LEAGUE_PREVIOUS,
 * et Tarpaud, qui vient de Têtarte par échange) : elles n'ont pas de pré-évolution dans PREVIOUS,
 * mais ce ne sont pas des formes de base. Retour du 27 novembre 2026 : « dans le Pokédex, je peux
 * déjà avoir du Blizzaroi, du Tarpaud ; on ne prend que les formes de base ». Les bébés absents du
 * jeu (Pichu, Toudoudou, Azurill) ne comptent pas : Pikachu, Rondoudou et Marill restent des
 * formes de base, Pikachu est même un partenaire de départ.
 */
export const evolvedInGames = (id: number): boolean => id in LEAGUE_PREVIOUS || id === 186;

/** Forme précédente de `id`, ou null pour une forme de base (ou absente de la table). */
export const preEvolutionOf = (id: number): number | null => PREVIOUS.get(id) ?? null;

/**
 * Les évolutions directes de `id`, telles que le joueur les vivra : la forme
 * suivante et le niveau où elle arrive (pour la lignée de la fiche du
 * Pokédex). Une forme sautée (SKIPPED_FORMS) s'efface : sa suivante prend sa
 * place, au seuil le plus haut des deux (Poichigeon → Déflaisan au niveau 32,
 * comme evolutionOf) ; une forme finale sautée coupe la lignée. Une liste
 * plutôt qu'une valeur : la table n'a qu'une branche par espèce (Évoli ne
 * donne qu'Aquali), mais l'écran sait déjà montrer des embranchements le jour
 * où elle en aura.
 */
export function evolutionsOf(id: number): { level: number; next: number }[] {
  const evo = EVOLUTIONS[id];
  // Une évolution à choix : toutes ses formes, au même niveau.
  const forms = BRANCHES[id];
  if (forms && evo) return forms.map((next) => ({ level: evo[0], next }));
  // Garde-fou : une entrée qui pointerait sur elle-même n'est pas une évolution.
  if (!evo || evo[1] === id) return [];
  let [level, next] = evo;
  while (SKIPPED_FORMS.has(next)) {
    const skip = EVOLUTIONS[next];
    if (!skip) return [];
    level = Math.max(level, skip[0]);
    next = skip[1];
  }
  return [{ level, next }];
}
