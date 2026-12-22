# Pokhades — prototype web 2D

Prototype de direction artistique 2D (Vite + TypeScript, Canvas 2D, sans
moteur) pour le portage web de Pokhades.

Le projet est autonome : `public/game/` contient les **seuls** assets du jeu
Godot qu'il utilise (tileset, monture Surf, effet de pas, planches de marche
PMD et fiches PokéAPI des espèces jouées ou rencontrées, pavés extraits
d'Essentials). Pour les resynchroniser avec la base Godot (dossier frère
`../pokhades`, ou le chemin donné dans `POKHADES_GODOT`) :

```bash
npm install
npm run import-assets   # recopie depuis le dépôt Godot, complète depuis SpriteCollab et PokéAPI
npm run dev             # http://localhost:5173 (?debug pour l'objet de debug)
npm run build           # dist/
```

Banc d'équilibrage (`src/debug/balance.ts`, chargé seulement par `npm run dev`
avec `?debug`) : un pilote automatique joue un combat de champion avec une
équipe donnée, au niveau donné et avec ses meilleures attaques, en pas à pas
(il tourne aussi panneau du navigateur masqué), et rend la durée des vagues,
l'issue et les dégâts du Pokémon joué et des compagnons. Dans la console :

```js
await pokhades.balance.fight({ room: 35, team: [3, 6, 9, 65, 68], level: 54 })
await pokhades.balance.series({ room: 44, team: [6, 9], level: 70, league: true, champion: 'Peter' }, 4)
```

Il joue moins bien qu'un joueur (ni changement de Pokémon, ni visée, ni dons) :
ses séries se comparent entre elles, avant et après un changement.

Bestiaire (`config.html`, servi par `npm run dev` seulement, sur
http://localhost:5173/config.html) : la page de config des espèces. À gauche,
toutes les espèces du Pokédex national, celles que le jeu embarque et celles
qu'on peut ajouter ; au
centre, les biomes, où l'on glisse les espèces (l'ordre compte : les 9
premières peuplent le début de chaque acte). Un clic ouvre la fiche : biomes,
stats et rôles, attaques (jeu de départ, ou 4 imposées parmi celles qu'elle
peut apprendre), caractère et répliques avec aperçu, histoire, et toutes les
animations PMD et les portraits (celles que le jeu n'a pas sont lues en ligne
sur SpriteCollab). « Enregistrer » (⌘S) écrit `src/data/bestiary.json`, que
le jeu lit (faune des biomes, attaques imposées, répliques à la boutique et
au Repaire) ; le jeu ouvert se recharge. « Importer les assets » lance
`import-assets` pour copier ce qu'il manque aux espèces ajoutées.

**Nouvelles lignées** (26 novembre 2026, retour de test : « le seul contenu qu'on
peut se permettre d'ajouter, ce sont de nouveaux Pokémon qui ont toutes leurs
évolutions ») : 17 lignées complètes rejoignent la faune, leur forme de base dans
un biome, leurs évolutions dans `data/evolutions.ts` (niveaux des jeux) :
Bulbizarre, Arcko, Tortipouss et Étourmi (Forêt), Germignon
et Fantominus (Automne), Carapuce, Kaiminus et Moustillon (Lac), Gobou (Marais),
Gruikui (Volcan), Kranidos (Rocailleux), Abra, Tarsal, Lixy et Wattouat (Village),
Tiplouf (Plage et Montagne glacée). Ajoutées après les espèces déjà là (les 9
premières de chaque biome peuplent le début des actes : on n'y touche pas) et avant
les formes régionales ; on les croise donc à partir de la troisième salle d'un acte.
Aucune dans la Prairie : on n'y passe qu'au premier acte, qui ne tire que ses 5
premières espèces (`Run.fauna`). Choisies parce que SpriteCollab a toutes leurs planches (marche,
attente, attaques, tir, charge, coup, sommeil, bond), à chaque stade. Les
pseudo-légendaires (Minidraco, Terhal, Griknot…) restent des gardiens de grotte,
rares à dessein. Leurs talents étaient déjà dans `data/abilities.ts` (Engrais,
Brasier, Torrent, Lévitation, Statik, Intimidation).

`import-assets` prend d'abord dans le dépôt Godot ; ce qu'il n'y trouve pas
(espèce ajoutée depuis la page, action PMD que le dépôt n'a pas copiée, fiche
d'attaque) est tiré des planches PMD de SpriteCollab et des fiches de PokéAPI,
construites comme `PokemonAPI.gd`, et gardé dans `.cache/remote/`
(`scripts/remote.ts`). Supprimer `.cache/remote/index.json` rafraîchit la liste
des espèces de la page.

Commandes en jeu :

- flèches pour se déplacer, Maj ou Espace pour le dash (une charge ; à l'arrêt, dans le sens du regard) :
  comme dans Hades, il traverse les arbres, les rochers, les décors et les ennemis,
  mais pas les bords de la zone, les parois de falaise ni les constructions
  (maisons, huttes, ruines) ; l'eau arrête qui ne sait pas nager. Stoppé net par
  l'un d'eux, le Pokémon encaisse le choc et rebondit d'une demi-case (poussière,
  écran qui tressaille, sans perte de PV) ; en biais, il glisse le long. S'il
  finit dans un obstacle, il file jusqu'à la première place libre, sinon on recule ;
- 1 à 4, ou Q Z S D (position AZERTY), pour les quatre capacités ;
- E (A à la manette) pour ramasser la récompense d'une salle, parler, acheter ;
- R, ou W en AZERTY (gâchette droite à la manette), pour l'ultime ;
- Tab (clic du stick droit à la manette) pour passer au Pokémon suivant de
  l'équipe, ou un clic sur un membre de la liste en haut à gauche ;
- C pour la fiche des statistiques de l'équipe (stats, objet tenu, attaques,
  et en run les dons reçus), en run comme au Repaire ;
- Échap pour fermer un écran du Repaire ;
- Page↑ / Page↓ pour forcer le biome de la run, N pour une nouvelle run, H pour
  masquer le panneau de réglages (ces deux raccourcis de test sont coupés dans le
  jeu publié).

Le Pokémon monte sur la monture Surf dès qu'il entre dans l'eau — en run comme au
Repaire, seulement avec la CS Surf (retour de test : on nageait partout en run).
Sans elle, la récompense d'une salle se pose là où l'on va à pied, jamais sur
l'îlot du Lac (`landReachable`, `src/world/generate.ts`) ; une salle dont une
porte ne s'atteint pas à pied (rare, une Plage sur vingt-cinq) laisse nager.

Panneau de test (H) : dans le jeu publié (GitHub Pages, build de production), il
ne garde que « Repaire (tests) » — retour au camp, +1000 Baies, tout débloquer, tout
remettre à zéro — et les réglages de test gardés dans le navigateur (biome forcé, forme des
salles, météo) reviennent à ceux du jeu. Le serveur de dev garde tout.

Run (portée de `RunManager.gd` et `CombatArena.gd`) : 4 actes de 9 salles
(7 combats, une boutique, un boss ; écart voulu, le jeu en avait 7 dont 5
combats, retour de test : « entre 8 et 10 salles par biome »). La run part toujours de la Prairie, et
chaque boss vaincu ouvre une porte par biome voisin sur la **carte du monde**
(ajout, `src/world/worldmap.ts`, retour de test : « on passe du lac à la
montagne en deux secondes, ce n'est pas logique ») : une carte fixe, quatre
étages qui montent du sud au nord et du clair au sombre. Prairie → Plage
(ouest), Village (nord) ou Forêt (est) ; puis Océan, Marais, Lac ou Automne ;
enfin Volcan, Rocailleux ou Montagne glacée. Les routes suivent le paysage :
la Forêt jaunit en Automne qui monte en Montagne, la Plage longe la mer
(Océan, avec Surf) ou s'enlise au Marais, le Lac s'adosse aux Rocailleux,
l'Océan finit sur une île volcanique. Chaque porte de route est percée sur le
bord de la salle qui regarde son biome (`Run.pickExits`) et annonce son biome
en grand, puis le champion qui le garde et la pastille de son type
(`Run.championAhead` : un seul champion par biome ; rien quand il faudrait le
tirer au sort, le sien déjà battu dans la run ; le membre du Conseil devant la
Route Victoire), au-dessus de la récompense de la salle d'après. Run
d'équilibrage du 20 novembre 2026 : un combat de champion se gagne d'abord aux
types, et l'affiche de la boutique arrive quand l'équipe ne peut plus changer ;
la route, elle, se choisit encore. La Plage mène à
l'Océan seulement si l'on est parti avec la CS Surf : sans elle, la porte
reste visible mais fermée (« CS Surf requise »), et le Marais reste ouvert.
Trois routes de plus sont gardées (23 novembre 2026, `WORLD_LINKS`) : Forêt →
Automne par **Coupe**, Marais → Volcan par **Éclate-Roc**, Automne → Montagne
glacée par **Force** ; chaque biome garde une autre route ouverte. Sans CS, 7
champions sur 11 restent à portée (Pierre demande Coupe, Auguste Surf ou
Éclate-Roc, Olga Coupe puis Force) : la Route Victoire passe par les CS
achetées chez Alakazam. Le plan du monde écrit la CS manquante au milieu de la
route qu'elle garde (`journal.ts`). Vérifié sur 400 graines : jamais de run
bloquée sans CS, les dix biomes atteints avec toutes.
Chaque champion de biome battu baisse le prix des CS de 10 %, jusqu'à moitié
prix (`csPrice`, 25 novembre 2026) : après cinq badges, Coupe, Éclate-Roc et
Force coûtent 300 Baies à elles trois au lieu de 600.

Sens des salles (ajout, retour de test : « je sors par la droite et j'arrive
par le haut ») : on entre dans une salle par le bord d'en face de la porte
prise (`Run.entrySide`) — sorti à l'est, on arrive à l'ouest. Les formes à
chemins pivotent d'un quart de tour pour mettre leur entrée de ce côté
(`orientShape`, `src/world/layouts.ts`, la carte échange largeur et hauteur ;
rien de dessiné ne tourne, les tuiles se choisissent après) ; la clairière,
la Plage (la mer se met en face) et l'Océan placent leur entrée eux-mêmes.
Restent entrés par le bas : le Village (ses rues), la boutique, et le Lac
quand on arrive du nord (le lac occuperait l'entrée). Une porte unique (vers
la boutique ou le boss) est celle d'en face, tout droit.

**Route Victoire** (ajout, la zone ultime) : une fois les onze champions des
biomes vaincus au moins une fois, la run compte un cinquième acte : la sortie
du quatrième étage mène à la Route Victoire (décor des Rocailleux, faune des
quatre biomes du dernier étage, +6 niveaux). Au bout, le Conseil la garde, un
membre par run dans l'ordre (Aldo, Agatha, Peter) tant qu'il n'est pas tombé
en entier ; ensuite, Régis, le Maître de la Ligue, et ses six Pokémon. Le
Conseil ne remplace plus le champion d'un biome. **Un seul champion par
biome**, et un seul biome par champion (`BIOME_CHAMPIONS`, retour de test :
Ondine était partout) : Blanche à la Prairie, Ondine à la Plage, Major Bob
au Village, Erika à la Forêt, Morgane au Lac, Koga au Marais, Pierre à
l'Automne, **Flora** à l'Océan (ajout : la dresseuse de Hoenn d'Essentials,
Bekipan, Ludicolo et Lokhlass), Auguste au Volcan, Giovanni aux Rocailleux,
Olga en Montagne glacée. Une sauvegarde qui était déjà montée sur la Route
avant Flora la garde ouverte. Chaque
salle lance ses vagues (plus ou moins fournies selon sa surface libre :
×0,75 pour une petite Arène, jusqu'à ×1,3 pour une grande Clairière,
`crowdOf` dans room.ts), se libère (+₽), pose une récompense au centre et
ouvre ses portes : chacune annonce la récompense de la salle suivante. Une
barrière ferme les sorties tant que la salle n'est pas libérée. Le Pokémon
joué tombe : le suivant encore debout prend le relais ; toute l'équipe K.O.,
la run est perdue et l'on rentre au Repaire.

Formes des salles (écart voulu, `src/world/layouts.ts`) : le jeu Godot
ouvrait toujours la même grande clairière ; ici chaque salle de combat tire
une forme et une taille dans la liste de son biome. Il y a huit formes :
- **Clairière** : la clairière d'origine, en 46 × 30, 52 × 34 ou 58 × 38
  (plus petite que celle du jeu, 64 × 40, que seul le Village garde) ;
- **Arène** : une place ronde et serrée ;
- **Couloir** : un long passage sinueux, renflé de petites clairières, de
  gauche à droite ou de bas en haut ;
- **Ligne de front** : un couloir droit et large, une place à chaque bout.
  On entre par un bout ; chaque vague surgit à l'autre bout, celui qui est
  le plus loin du joueur, et charge en masse. Les vagues sont une de moins,
  plus fournies (deux au moins, même nombre d'ennemis au total). Avant
  chaque vague, le sol gronde et tremble, et une flèche magenta montre le
  bout d'où elle vient (au bord de l'écran s'il est hors champ) ; les
  anneaux d'apparition suivent 1,3 s plus tard. Si le joueur a traversé,
  la vague le prend à revers, côté entrée. Elle prend l'allure de son
  biome :
  - en Forêt (une salle sur quatre), un sentier étroit qui serpente entre
    deux murs d'arbres ;
  - en Prairie (une sur quatre), un chemin de terre au milieu des champs :
    l'herbe haute couvre tout sauf le chemin et la place d'entrée, et les
    sauvages s'y cachent en chargeant ;
  - au Volcan et au Rocailleux, plus rarement en Automne et au Marais, le
    couloir large et nu ;
- **Deux clairières** : deux clairières reliées par un goulet ;
- **Carrefour** : une place et quatre bras vers les bords ;
- **Boucle** : un anneau autour d'un cœur infranchissable ;
- **Lacets** : un sentier en U ;
- **Île** (Lac seulement) : une rive qui fait le tour d'un grand lac, une
  île au milieu reliée à la rive par deux gués étroits (au sud vers
  l'entrée, au nord vers la sortie). On traverse par l'île ou l'on fait le
  tour par la rive. La terre de l'île et des gués (`Shape.land`) est comptée
  après le cœur, avec 3 cases de marge sur la lisière (`LAND_MARGIN`) : sans
  elle, un gué praticable aurait dû être aussi large que l'île.
- **Terrasses** (Rocailleux seulement) : trois étages en bandes à travers
  la carte, qui montent vers le nord ; le chemin les gravit en zigzag, par un
  escalier à chaque marche (simple, puis double). Les bandes (`Shape.terraces`,
  étape 3b de `generate`) remplacent les plateaux semés au hasard ; elles
  débordent de la zone jouable, sinon chaque bande se ferait une paroi contre
  la lisière et boucherait les portes. Les escaliers sur le chemin passent
  d'abord. Les escaliers ne vont que dans une paroi sud : la forme ne tourne
  pas, une entrée à l'est ou à l'ouest arrive par le côté, dans la bande du
  bas, et les marches s'écartent des portes de côté.

Le cœur de la Boucle dépend du biome : un lac avec son îlot à coffre au Lac,
de la lave au Volcan, un marécage au Marais, la montagne au Rocailleux, un
bosquet ailleurs. Chaque biome a ses préférences : la Forêt prend surtout
les clairières reliées et les lacets, le Rocailleux ses canyons, le Volcan
ses arènes, le Lac sa clairière, sa boucle ou son île, le Rocailleux ses terrasses. Le Village garde ses rues. La
Plage et l'Océan gardent leur littoral, mais pas sa taille (une anse courte
ou une longue grève). La forme se tire avec la graine de la salle ; le
panneau peut l'imposer (« Forme des salles »). La boutique ne change pas.

Salles spéciales (ajout, `src/run/run.ts` et `room.ts`) : une porte sur
plusieurs peut en annoncer une (35 %, deux par acte au plus, jamais vers la
boutique ou le boss). **Défi** ⏱ : les vagues sous chrono (30 s + 10 s par
vague) ; réussi, ₽ ×3 et un don garanti, raté, les sauvages s'enfuient sans
récompense. Il s'annonce en grand (« Défi : 12 sauvages en 70 s ») et le
chrono compte les vaincus (« 5 / 12 sauvages »). **Piège** : sa porte ne le dit pas (retour de test), elle promet
sa récompense comme une autre ; la récompense attend au centre d'une salle
vide, et en approchant, trois vagues serrées à +3 niveaux surgissent (₽ ×2).
Le **Marchand ambulant** (`src/run/merchant.ts`, Miaouss, son Pari et son
Échange) n'est plus tiré (retour de test : « le marchand, j'en veux pas ») ;
son code reste. **Source** ✚ (`run/spring.ts`) : un étang qui soigne l'équipe. **Autel maudit** ☠
(`run/altar.ts`) : sans ennemis, Feuforêve veille sur le cercle magique de la
Tour des morts d'Essentials, entre gargouilles et torches (éteintes au pacte) ; [E], une fois, signe un pacte : un don d'un
cran plus rare (`Boons.bonus`), contre une malédiction tirée à l'arrivée et
lisible sur la fiche, qui pèse jusqu'à la fin de l'acte (`Run.curse`, écrite
sous le lieu en haut à gauche) : **Sauvages enragés** (+2 niveaux, champion
compris), **Bourse percée** (₽ des salles divisés par deux) ou **Sans repos**
(les K.O. ne se relèvent plus en fin de salle). On peut passer son chemin.
**Dojo** ✊ (`run/dojo.ts`) : sans ennemis, le tatami des arènes d'Essentials
et un rocher du tileset, et Machopeur, maître des lieux ; [E] au tatami ouvre l'écran
« Nouvelle attaque » sans prix (apprendre ou renforcer, pour le membre
choisi), deux fois par salle ; fermer l'écran sans choisir ne compte pas.
**Pension** ❀ (`run/pension.ts`) : sans ennemis, un enclos (le foin et la
clôture du tileset) gardé par Écrémeuh ; [E] dans l'enclos, une fois : chaque
membre gagne un niveau (`PENSION_LEVELS`), le plus faible deux (annonce et
évolution comme en combat). [E] à côté d'Écrémeuh, une fois : l'**échange**
(`ui/swapscreen.ts`) — un membre rentre au Repaire, un libéré libre (ni dans
l'équipe ni en mission) prend sa place, au niveau du partant s'il est plus
bas, PV pleins, avec ses attaques et son objet ; l'équipe du Repaire suit.
Pas en ligne.

**Horde** ❖ (ajout, 23 novembre 2026, `HORDE_*` dans run/room.ts) : toute une
colonie d'une seule espèce, que la porte annonce sous son nom (une forme de
base de la faune de la salle, jamais un nageur, `Run.hordePool`) : deux
vagues, deux fois l'effectif d'une salle (36 au plus), 2 niveaux en dessous,
sans dresseur ; la porte garde sa récompense. On recrute une espèce en en
battant assez (10, puis 20) : la Horde remplit une jauge choisie d'un coup.
Au banc, elle se vide plus vite qu'une salle ordinaire (19 s contre 37 au
deuxième acte : les zones fauchent la colonie), pour un peu plus de casse.
Panneau → « Horde ».

**Duel** ⚔ (ajout, 23 novembre 2026, `DUEL_*` dans run/room.ts) : un
dresseur légendaire d'Essentials, Red, Leaf ou Brice (Brendan), entre avec
quatre Pokémon tirés de son équipe emblématique (`LEGEND_TEAMS`,
data/trainers.ts : le Pikachu et les starters de Kanto de Red, les évolutions
d'Évoli de Leaf, des Pokémon de Hoenn pour Brice), un par vague, 3 niveaux
au-dessus de la salle, en Pokémon de champion (le renfort des champions, leurs
six attaques les plus fortes, deux barres) mais sans la signature du champion
de l'acte ; la barre dit « Équipe de Red ». La porte promet un don, la salle
paie ₽ ×2. Jamais avant le troisième acte : au banc, deux ou trois membres
du deuxième acte y perdaient même à son niveau, comme contre un champion.
Ensuite, quatre membres gagnent en 30 s, deux perdent ; cinq, au quatrième
acte, gagnent entamés. Panneau → « Duel ».

Sur la Route Victoire (23 novembre 2026), les portes proposent aussi des
salles spéciales, mais seulement celles où l'on se bat (Défi, Piège, Horde, Duel,
`VICTORY_SPECIALS`) : ni soins, ni niveaux, ni leçons offerts sur l'acte le
plus dur. Avant, elle n'en avait jamais : le compte des salles spéciales par
acte n'avait que quatre cases, et la cinquième valait NaN.

Salles calmes (Source, Autel, Dojo, Pension ; retours de test du 16 novembre
2026 : « une salle couloir, la source sur le chemin… une petite salle faite
pour, plus de décor, une ambiance différente pour chaque salle ») :
- une forme à elles, le **Sanctuaire** (`layouts.ts`, 34 × 28 ou 36 × 28,
  jamais tirée ailleurs, pas au Village ni sur le littoral) : le chemin fait
  le tour d'une grande place par un côté, sans mare ni plateau rocheux ; la
  salle y pose son décor ;
- une **ambiance** à elles (`SPECIAL_AMBIANCE`, main.ts, `WorldMap.ambiance`)
  à la place de celle du biome : l'Autel à la nuit tombée (ses torches
  éclairent), la Source au crépuscule et ses lucioles, le Dojo au soleil
  couchant, la Pension un matin doré ; ni météo ni pièges de terrain ;
- des **décors** tous pris du tileset ou d'Essentials (« pas de trucs
  pixelisés faits à la main »), posés au sol par `WorldMap.decals` (cuits
  avec le sol) ou comme objets (`Placer.prop`), la place dégagée d'abord
  (`Placer.clearArea`) : le Dojo, sa salle au toit rouge, un tatami de
  9 × 6, des torches et des rochers (la leçon se prend sur le tatami) ;
  l'Autel, un dallage de la Tour des morts, le cercle, des gargouilles, des
  urnes et deux torches ; la Source, un étang (le jeu « mare »), des
  nénuphars, des fleurs et des pierres pâles ; la Pension, un enclos de
  13 × 9 avec une ouverture au sud, la paillote, trois tas de foin, des
  tonneaux et des caisses. Deuxième retour de test : la Source a une statue à
  la tête de l'étang, la Rosée Âme d'Essentials qui flotte au-dessus de
  l'eau dans un halo, des halos et des éclats de lumière (dessinés) ; on boit
  en parlant à Leveinard (menu) ; l'Autel, des arbres
  morts, d'autres gargouilles, des champignons et ses esprits violets
  (dessinés) ; le Dojo, des caisses, des tonneaux, des rondins et des
  souches.
- des **habitants** (`run/residents.ts`, `RESIDENTS`) : deux ou trois
  Pokémon par salle (fées à la Source, apprentis au Dojo, spectres à
  l'Autel, pensionnaires à la Pension) qui vont et viennent autour de leur
  coin, s'arrêtent quand on approche ; [E] leur parle (l'invite en bas à
  droite et le « ! » d'Essentials au-dessus de qui a un service, comme au
  Repaire). Parfois, l'un propose
  un **service** (`meta/errands.ts`, `Save.errands`, trois au plus) : un
  contrat comme ceux de Kangourex (même tirage, primes en Baies ×1,3) ;
  rempli, il faut retrouver l'habitant dans une salle de son genre pour être
  payé (il y revient 85 fois sur 100 tant qu'on lui doit une réponse). La
  proposition montre ce qu'il paie, icônes d'Essentials à l'appui, et ce que
  fait l'objet (Super Bonbon, objet tenu) ; les services en cours se lisent
  dans la fiche de l'équipe (C), en run comme au Repaire ;
- à la Pension, un seul interlocuteur, Écrémeuh, et son **menu**
  (`ui/talkscreen.ts`) : entraîner l'équipe (autant de niveaux que de
  membres, plus un, plus un par acte, à **répartir** soi-même,
  `ui/trainscreen.ts` ; d'autres s'achètent, 90 ₽ × l'acte la pièce), échanger
  un membre, ou rien ; chacun une fois.

Les Pokémon des places (boutique, salles spéciales, prisonniers de grotte)
bouclent leur pose de repos et se tournent vers toi quand tu approches.

Météo (ajout, `src/world/weather.ts`) : chaque salle de combat tire son ciel
selon le biome — souvent clair, parfois Pluie, Soleil ardent, Tempête de
sable, Grêle ou Brouillard (jamais à la boutique ni en grotte). Comme dans les
jeux, la Pluie renforce l'Eau (×1,5) et affaiblit le Feu (×0,5), le Soleil
l'inverse ; le Sable et la Grêle usent de 3 % des PV max toutes les 3 s ceux
qui n'y résistent pas (Roche, Sol, Acier ; Glace), sans jamais mettre K.O. ;
le Brouillard voile la vue. Particules, teinte et notification à l'entrée ;
le panneau peut la forcer. Talents météo (ajout, `src/data/abilities.ts`) :
Tarpaud, Bekipan, Kyogre (Crachin), Feunard, Chartor, Groudon (Sécheresse),
Tyranocif, Hippopotas, Hippodocus, Gigalithe (Sable Volant), Blizzi et
Blizzaroi (Alerte Neige) changent le temps de la salle en y entrant, qu'ils
soient de l'équipe, sauvages ou au champion ; une fois par Pokémon et par
salle, le dernier arrivé l'emporte (pas à la boutique, en grotte ni dans
l'arène du Village). La table est tenue à la main : les données PokéAPI
copiées n'ont pas les talents. **Intimidation** (même fichier, 27 espèces :
Arbok, Arcanin, Léviator, Luxray, Crocorible, Baggiguane…) : tout adversaire
debout qui passe à 9 cases d'un intimidateur debout perd un quart de son
Attaque pendant 10 s (comme Rugissement), une fois par salle, dans les deux
sens. Écart voulu : les jeux n'intimident qu'à l'entrée, mais ici les
sauvages arrivent par vagues. Les talents se lisent sur l'espèce dessinée.
**Lévitation** (Fantominus, Smogo, Séléroc, Motisma…) : les attaques Sol ne
le touchent pas (`damage.ts`, comme une immunité de type). **Talents de
contact** (`CONTACT_TALENTS`) : qui frappe au corps à corps un Pokémon doté
de Statik (Pikachu, Wattouat, Élektek…), Corps Ardent (Ponyta, Magmar,
Limagma…) ou Point Poison (Nidoran, Qwilfish, Rosélia…) risque, 3 fois sur
10, la paralysie, la brûlure ou le poison ; dans les deux camps
(`Combat.contactTalent`). **Absorb Eau** (Ptitard, Lokhlass, Aquali,
Axoloto…) et **Absorb Volt** (Voltali, Loupio, Lanturn) : le type absorbé ne
blesse pas, il soigne d'un quart des PV. **Torche** (Goupix, Pyroli, Malosse,
Démolosse) : le Feu ne blesse pas, et embrase ses propres attaques Feu
(×1,5). **Engrais, Brasier, Torrent** (les starters de toutes les
générations) : sous un tiers des PV, les attaques du type gagnent 50 %. Tout
se joue dans `calculateDamage` (damage.ts). **Chlorophylle, Glissade, Baigne
Sable, Chasse-Neige** (23 novembre 2026 : Mystherbe, Chétiflor, Granivol ;
Psykokwak, Hypotrempe, Barpau ; Sabelette ; Polarhume) : sous leur temps, la
cadence des attaques ×1,5 et le pas ×1,2 (`WEATHER_SPEED`,
`Pokemon.speed`, `speedMult` ; écart voulu : les jeux doublent la Vitesse,
qui n'y règle que l'ordre des tours, et un pas doublé traverserait la salle).
**Isograisse** (Ronflex, Écrémeuh, Otaria, Marill, Obalie, Makuhita…) : Feu
et Glace à moitié. **Cran** (Rattata, Machoc, Scarhino, Ursaring,
Charpenti…) : sous un statut, l'Attaque ×1,5 (`Pokemon.attack`).
**Technicien** (Miaouss, Persian, Insécateur, Cizayox, Queulorior,
Chinchidou) : les attaques de puissance 60 au plus ×1,5. **Sniper**
(Dardargnan, Piafabec, Rapasdepic) : critiques ×2,25 au lieu de ×1,5, et
10 % de chance de critique en plus (écart voulu : aucun Pokémon n'en a
d'office ici, seuls le don Précision et les attaques qui affûtent en donnent). **Médic
Nature** (Leveinard, Ptiravi, Stari, Staross) : ses statuts s'usent deux fois
plus vite (écart voulu : les jeux l'effacent au retour dans la Ball, et ici
toute l'équipe reste sur le terrain). L'intimidateur se montre : il fait son geste d'attaque vers sa cible, avec
l'animation de Rugissement et « Intimidation » au-dessus de lui (une fois
par seconde au plus). Le talent est écrit sur la fiche de run (C), sur la
fiche de l'équipe et dans le Pokédex au Repaire (celui d'une évolution aussi :
« une fois évolué, dès le niveau N », `talentInLine`).

Grottes (portée de `_spawn_cave_portals` et `CaveArena.gd`) : passé les deux
premières salles de la run, une bouche peut s'ouvrir au pied d'une falaise —
plus d'une fois sur deux au Rocailleux et au Volcan, une fois sur cinq dans
les biomes à collines, jamais à la boutique ni chez le boss. Elle s'ouvre
avec les portes, salle libérée (« ⛰ Grotte »). Dedans, une carte à part :
un réseau de salles taillées dans la roche (entrée, arène, cachot, salle au
coffre), dans le noir, éclairé par des torches et des cristaux qui luisent.
Un **sbire** de la Ligue attend au milieu de l'arène (`src/data/grunts.ts`) :
son métier et sa planche Essentials suivent le type de son équipe, tiré du
biome (Montagnard en Rocailleux, Cambrioleur au Volcan, Pêcheur ou Marin au
bord de l'eau, Scout en forêt, Sbire Rocket ailleurs… ; et, faute de Team
Aqua ou Magma chez Essentials, Motard, Loubard, Parieur, Gentleman,
Scientifique, Dompteur, Nageurs, Intello, Jongleur, Pokémaniac, ou un
Archéologue et ses Pokémon Sol au Volcan, aux Rocailleux et à la Plage). On l'approche, il
parle (son portrait, une réplique), puis envoie d'un jet de Poké Ball son
Pokémon fort, le gardien (trois barres de PV), et une escorte de sauvages
du biome. Pendant le combat, il lance des **Poké Balls** sur le Pokémon joué
(`src/run/capture.ts`) : un anneau rouge marque le point de chute, on en sort
ou on dashe. Après un lancer, six fois sur dix, il court se poster ailleurs
dans l'arène, loin du joueur : on ne le coince pas. Touché, on est aspiré dans la Ball ; ← et → en alternance
remplissent une jauge, qui se vide d'autant plus vite qu'il reste peu de PV.
Pleine, la Ball éclate ; vide, elle se referme : notification « Capturé ! »,
le Pokémon quitte l'équipe (le suivant debout prend la main ; le dernier
capturé, c'est la défaite). Toute son équipe à terre, le sbire s'enfuit par
la bouche, une réplique de défaite dans une bulle au-dessus de lui
(`GRUNT_DEFEATS`, une autre s'il rend des Pokémon), et rend ses prises ; si l'on fuit avant, elles sont perdues pour la
run. Vaincu : des ₽ et l'équipe soignée ; son Pokémon fort repart avec lui
(il ne se recrute pas). Le prisonnier, enfermé dans une
cellule creusée au fond du cachot (il en secoue la grille, la palissade à
claire-voie du tileset), voit alors la grille se relever comme une herse et
saute de joie. E sur lui ouvre la fiche de
recrutement : ses statistiques et ses attaques, un surnom à lui donner, et
s'il rejoint l'équipe tout de suite (allié de run). Libéré, il débloque son
espèce et part au Repaire dans tous les cas : il s'y promène parmi les
libérés, et Porygon peut le mettre dans l'équipe (sous son surnom,
`Save.names`, qu'on change sur place dans sa fiche). Le coffre donne un
Bandeau Choix la première fois, des Baies ensuite. On ressort par le trou de
lumière, même en pleine bataille, au pied de la falaise ; la bouche est
alors refermée et la salle n'a pas bougé.

Écarts voulus : plusieurs salles reliées plutôt que l'arène unique du jeu ;
un sbire dresseur et ses captures plutôt qu'un demi-boss sauvage ; une carte
agrandie (54 × 36) pour esquiver ses Balls ; prisonniers à libérer (absents
du jeu) ; grottes aussi hors du Rocailleux ; escorte tirée de la faune faute
de planches `CAVE_ELITE` ; trois barres au gardien au lieu de quatre.

Départ : on part par [E] sous l'arche au nord du Repaire (« [E] Partir en run »), sans parler à
Dracolosse ni passer par un écran (retour de test ; le 12 décembre 2026, plus en passant
simplement l'arche : on partait sans le vouloir) ; une équipe trop lourde est refusée sur place,
et chez un hôte en ligne, c'est lui qui lance la run. Dracolosse le rappelle si on lui
parle.

Le Repaire (portée de `HubWorld.gd`, redessinée) : le camp des rebelles, où
le jeu s'ouvre et où l'on revient après chaque run. Une grande clairière de
nuit (carte de 88 × 66 cases), un feu de camp (la flamme d'Essentials,
`Animations/fire5`, dans un cercle de cailloux du tileset) cerclé de huit torches, sous les lucioles ; seul le
Pokémon qui mène s'y promène, l'équipe ne le suit pas. Au sud, un grand lac ;
loin au milieu, une île qu'on n'atteint qu'à la nage, avec la CS Surf : un
temple dont on gravit l'escalier (on y ralentit et l'on grandit en montant),
et Lugia, seul, gardien de l'épreuve du temple (voir « Le temple de Lugia »). Un chevron tressaute au-dessus du
gardien dont on s'approche ; E ouvre son écran, après sa présentation la
première fois. Dans les écrans, les flèches choisissent et Entrée valide.

Hors des gardiens des postes, le camp ne compte que des libérés — les
Pokémon débloqués qu'on n'emmène pas : ceux d'eau nagent dans le lac, les
autres se répartissent entre les rondins du feu, le terrain d'entraînement et
le dortoir, ou flânent sur la place. Au sud du feu, ils s'assoient de dos,
tournés vers les flammes (la pose « Sit » de PMD est vue de dos) — ou, sans
pose assise (Dracaufeu, Ronflex, Onix…), couchés endormis sur leur rondin ;
au nord, ils restent au repos, de face. Un Pokémon couché n'a pas d'ombre au
sol. Ces poses (Sit, Laying, Idle, Hop) ne sont pas
dans le dépôt Godot : `npm run import-assets` les tire de SpriteCollab et
écarte celles dont les dimensions ne collent pas à l'`AnimData.xml`.

Au début, le camp est presque vide : Dracolosse sous l'arche du **départ**,
Porygon devant la hutte de l'**équipe**, Roucarnage au relais du jeu **en
ligne** (voir « Jeu en ligne » plus bas), Démolosse au départ
des **missions** (voir plus bas) et Charpenti, le
**bâtisseur**, devant son atelier de bois sur pilotis (au sud-ouest, sur la
rive), qui vend les aménagements (en Baies, et pour la plupart en ressources
des coffres de run). Il évolue avec le camp : Ouvrifier à 3 bâtiments,
Bétochef à 6.

- **Étude d'Alakazam** (100) : améliorations (places dans l'équipe, Partage
  d'XP, Bourse de départ, charges de dash, Ceinture de Rappels (une réserve commune à l'équipe), Vitalité,
  Aimant à Baies) et CS (Surf, Coupe, Éclate-Roc ; Force annoncée) ;
- **Marché du tuteur** (150, Bois 20, Pierre 10, Nourriture 10) : trois étals
  sous auvent, M. Mime aux deux premiers (20 CT), Miaouss au troisième (ajout :
  douze objets tenus et le Super Bonbon, qui s'y donne et s'y reprend) ;
- **Dortoir** (80, Bois 15, Nourriture 5) : deux tipis et des paillasses de
  paille, et une place de mission de plus ;
- **Terrain d'entraînement** (120, Bois 20, Pierre 15) : terre battue et deux
  mannequins, et la mission Entraînement ;
- **Ponton** (120, Bois 30) : sur la rive, à l'écart du feu ; on marche sur son
  plancher jusqu'au-dessus de l'eau.
- **Défrichage** (150, Nourriture 15) : abat la forêt à l'ouest de la place et
  ouvre une clairière, reliée par une allée, où des libérés se promènent ;
- **Champ de cultures** (120, Bois 10, Pierre 5 ; après le Défrichage) : terre
  labourée et rangées de légumes, où travaillent deux libérés, et un champ de
  tournesols qui ondulent au vent juste au sud (ajout) ; +1 Nourriture par
  salle nettoyée en run ;
- **Maisons** (200, Bois 30, Pierre 20, Nourriture 10 ; après le Défrichage) :
  deux maisons de Pokémon, deux paillasses de plus près du champ, et dix
  libérés de plus au camp ;
- **Jardins fleuris** (140, Bois 10, Nourriture 10) : massifs, hortensias,
  bacs de fleurs, tournesols et deux bancs face au feu, où deux libérés
  s'assoient ;
- **Lampadaires** (160, Pierre 20, Bois 5 ; après l'Étude) : quelques-uns le
  long des allées (départ, clairières), éteints (le Repaire n'a pas de nuit
  qui tombe), jamais devant un gardien ; deux libérés veillent dessous ;
- **Défrichage de l'est** (220, Bois 10, Nourriture 20 ; après les Maisons) :
  une seconde clairière derrière la hutte de l'équipe (`CAMP_EAST_GLADE`),
  reliée par son allée ; les flâneurs s'y répartissent aussi ;
- **Bourg** (300, Bois 40, Pierre 30, Nourriture 15 ; après le Défrichage de
  l'est) : le coin « ville » du camp, une grande chaumière et un cottage
  autour d'une place pavée de chevrons, son puits au milieu ; on y entre par
  deux piliers de pierre, puis une rue de briques qui ondule jusqu'à la place
  (seuil gris, puis briques beiges : le chemin de terre ne bute plus sur le
  pavé) ; douze libérés de plus au camp (ils flânent sur la place). Deux
  d'entre eux portent l'eau du puits à leur maison (chemin calculé case par
  case autour du puits et du banc), et une lavandière frotte le linge à son
  tonneau (le seau et la corde à linge, dessinés à la main, sont retirés) ;
- **Carrière** (Bois 14, Nourriture 6 ; après le Terrain d'entraînement) :
  une poche gagnée sur la forêt au nord-est, derrière le relais (`POSTS.quarry`,
  et une trouée qui la relie) ; du gravier, de gros blocs, un tas de pierres,
  et deux libérés qui frappent chacun leur rocher, dont jaillissent des
  éclats ; +1 Pierre par salle nettoyée en run (`QUARRY_STONE`).

Ce qui attend un autre chantier n'apparaît chez le bâtisseur qu'une run après
que celui-ci est bâti (`buildingsShown`, `Save.builtAt`) ; le bâti passe en bas
de la liste. Un « ! » flotte au-dessus d'un gardien qui a du neuf
(`meta/news.ts`) : plans nouveaux du bâtisseur, Pokémon de plus à la hutte,
mission rentrée, quête à réclamer ; dans l'écran du poste, un « ! » marque
ce qui est neuf. Chaque débloqué dit d'où il vient (biome du recrutement ou
de la grotte, quête, partenaire : `Save.origins`), et le Pokédex donne les
biomes et grottes d'un Pokémon déjà croisé.

Au Repaire, plus aucun sauvage de passage : seuls les Pokémon libérés y vivent
(les seize derniers débloqués, plus la place que fait chaque aménagement).

Démolosse, le pisteur (les expéditions de Godot), envoie des libérés en
**mission** : deux places, trois avec le Dortoir. Cueillette (Nourriture 6,
2 salles), Coupe de bois (Bois 6, 3), Ramassage de pierres (Pierre 5, 4),
Récolte de baies (40 Baies, 4), Entraînement (+2 niveaux de départ, 5 ;
terrain bâti, plafond du Super Bonbon), Grande chasse (Nourriture 21, 6),
Grande coupe (Bois 20, 8), Ouvrir une carrière (Pierre 14, 9), et, la
Carrière bâtie, les **Fouilles** (23 novembre 2026 : 3 matériaux de biome, 6
salles, tirés parmi les biomes déjà atteints ; l'annonce au retour dit
lesquels) : de quoi façonner à l'atelier sans refaire une run au bon endroit.
Les contrats de Kangourex comptent aussi les Hordes (« Viens à bout d'une
Horde », à la place du Défi une fois sur deux, payé en Baies et vivres). Une mission
avance d'un cran à chaque salle nettoyée en run, ne rate jamais, et se
récolte chez lui au retour ; « Rappeler » fait rentrer le Pokémon les mains
vides. Parti, il n'est plus au camp et ne peut pas entrer dans l'équipe
(envoyé depuis l'équipe, il en sort ; le dernier membre reste).

Kangourex, la doyenne (ajout), au camp dès le départ derrière le comptoir de
sa buvette, le tableau des quêtes dans le dos (à l'est, entre la hutte et le
relais), donne des **quêtes** (`src/meta/quests.ts`) :
trois actives au plus, et seule compte la progression d'après l'acceptation.
50 K.O. (Togepi), 60 Baies ramassées (Tropius), 5 salles sans encaisser un
coup (Ptiravi), 3 Défis réussis (Élekid), 3 Pièges (Ténéfix), 30 K.O. sous la
pluie (Tarpaud), l'acte 3 (Goinfrex), 20 K.O. dans le sable ou la grêle
(Hippopotas), 5 champions (Raikou), une run gagnée (Mewtwo). Remplie, une
quête se réclame chez elle : le Pokémon promis — introuvable ailleurs —
rejoint la rébellion. Le Pokédex les montre en silhouette, « Quête ».

Bouldeneu, le savant (ajout), au camp dès le départ au sud du feu, devant son
tableau, donne des **leçons** (`src/data/lore.ts`) : toutes les règles du jeu
par chapitre — Combat (commandes, recharges, combo, dash, dégâts, K.O.),
États (les cinq états, leurs chances par type, la météo), Types (tableau
construit depuis `TYPE_CHART`), Capacités (renforcements, affaiblissements,
soins, CT, ultime), Dons, La run, Salles (formes, Ligne de front, Défi, Piège,
marchand, grottes), Ennemis (comportements, champions, as, signatures) et le
Repaire. Les chiffres y sont recopiés à la main : changer une règle, c'est
changer sa fiche.

À la hutte de l'équipe, on glisse les Pokémon dans l'équipe, hors d'elle ou à
une autre place (le premier mène), et les attaques dans leurs quatre
emplacements — une zone ne s'allume que pour ce qu'elle accepte ; au clavier
ou au double-clic, un Pokémon déjà choisi entre dans l'équipe ou en sort. La
fiche montre les statistiques de tout Pokémon cliqué, même resté au camp.
Son second onglet, le **Pokédex**, montre chaque forme de base de la faune,
des starters et des gardiens de grotte (retour de test : on ne recrute pas
d'évolution, elles n'y ont plus de case) : débloquée, rencontrée (dès qu'elle
apparaît) ou silhouette d'encre, avec les victoires qui lui manquent ; sa
fiche montre sa **lignée** (chaque évolution et son niveau, `evolutionsOf`).
Le filtre **Méga ◈** (25 novembre 2026) garde les lignées qui ont une
Méga-évolution jouable (`megaInLine`, `data/megaline.ts` : celles dont
SpriteCollab a les planches), marquées d'un losange ; la fiche du Pokédex la
nomme et dit à quel niveau elle devient possible, et la fiche de l'équipe
porte une pastille ◈ Méga.

Au premier lancement, on choisit son **starter** parmi les neuf du jeu
(Pikachu, Zorua, Absol, Flamiaou, Grenousse, Ouisticram, Pandespiègle,
Baggiguane, Riolu) : c'est le seul Pokémon débloqué. Les autres se gagnent
en run — 10 victoires contre une espèce de base la première fois (une évolution ne se
débloque pas : elle se gagne en faisant évoluer sa lignée), le prisonnier
d'une grotte libéré, un Pokémon de l'équipe d'un champion vaincu (son as
d'abord, ramené à sa forme de base, `grantChampion`) — et rejoignent le Repaire (« ★ X
rejoint la rébellion ! »). Le premier acte n'aligne que trois espèces de
base dans ses deux premières salles, cinq ensuite, sans itinérants ni top
dresseurs (`Run.fauna`, `Run.variety`) : de quoi en vaincre dix d'une même
espèce dès la première run. La toute première recrue explique, en parlant,
comment entrer dans l'équipe (bâtir l'Étude chez Charpenti, y acheter une
place à Alakazam, puis Porygon) ; ce conseil revient sur sa fiche.

Les Baies sont la monnaie permanente (200 au départ). En run, deux ou trois
**arbres à baies** poussent dans chaque salle (une baie par biome, aucun au
Volcan, en Rocailleux ni en Océan) : deux coups, au corps à corps ou au tir,
en font tomber 2 à 4 baies d'1 Baie (3 dans le jeu), à ramasser en marchant dessus avant
qu'elles ne pourrissent (25 s) ; l'Aimant à Baies les attire. Deux salles
sur trois cachent un **coffre**, souvent au fond d'une alcôve fermée par un
arbuste (CS Coupe) ou un rocher fissuré (CS Éclate-Roc) selon le biome : [E]
le lève, puis ouvre le coffre — des Baies, et des **ressources** (Bois,
Pierre, Nourriture) qui paient avec elles les aménagements du bâtisseur. Un champion vaincu en
rapporte 40 + 25 par acte, le Dresseur final 120 de plus et la victoire
150 + 6 par salle ; une défaite en laisse 4 par salle traversée (écart voulu,
retour de test : « une run gagnée, j'avais déjà 2000 Baies » — le jeu donnait
120 + 80, 300, 500 + 30 et 15 ; les coffres donnent aussi moins). Gagnée
ou perdue, la run se termine sur son **bilan** (ajout, `src/ui/runsummary.ts`,
`src/meta/runstats.ts`) : salles, durée, K.O., dons, PV infligés et
encaissés, Baies et Éclats rapportés, champions vaincus, la part de
chaque membre et le MVP entouré à la bombe ; Entrée rentre au Repaire. La
progression est gardée dans le navigateur (`pokhades-save`) ; le panneau a
trois boutons de test, « +1000 Baies » (et 100 de chaque ressource, 20 Éclats), « Tout débloquer » et
« Tout remettre à zéro » (qui rouvre le choix du starter). « Tout débloquer » (13 décembre 2026,
`debug/unlock.ts`, chargé à part) garde ce qu'on a et ajoute tout le reste : 99 999 Baies, 9 999 de
chaque ressource, 999 Éclats, 20 de chaque matériau et 5 de chaque nectar ; tous les aménagements, prêts
tout de suite, tous les lits, les dix-huit habitats, chaque amélioration au plus haut, toutes les CS ;
chaque forme de base de la faune et les starters, libérés au Repaire même au-delà de sa capacité
(186 pour 48 places : les recrues suivantes iront dans la file de Dracolosse) ; tous les biomes visités, tous les champions rencontrés et vaincus ;
les présentations des gardiens faites. Sur une sauvegarde neuve, il ferme le questionnaire du starter
(Pikachu mène l'équipe). Le panneau passe au-dessus de tous les écrans pour qu'on l'atteigne. Une sauvegarde d'avant le déblocage garde les
huit Pokémon jouables du prototype.

**Montagne glacée** (ajout, `glace` dans `src/world/biomes.ts`) : sol de
neige, falaises enneigées, sapins et feuillus coiffés de neige (le tileset
range ces calottes à côté des arbres : `SpriteDef.cap` les dessine par-dessus),
sentiers de gravier, cristaux de glace qui luisent, et des mares de **glace**.
Le tileset n'a pas de glace : `paintIce` (`src/assets/atlas.ts`) la peint au
chargement dans des cases vides, d'après la forme de la neige, recolorée en
bleu avec des reflets. Comme dans les jeux Pokémon, un pas sur la glace lance
le Pokémon joué en glissade (11 cases/s) dans la direction du pas, sans
qu'on puisse tourner : il s'arrête contre un obstacle, en sortant de la glace
ou sur le gravier ; le dash reste permis. Pendant la glissade, il s'accroupit
et tangue comme un patineur, laisse deux traces de patin et soulève des
éclats de glace (`src/render/fieldfx.ts`). Les compagnons, eux, traversent en
marchant (écart voulu : ils perdraient le joueur). Faune de glace et de roche,
grêle fréquente, Rangers en sbires, Olga (Lorelei) en championne, la Glace
Éternelle dans les coffres.

**Artisanat** (ajout, `src/meta/crafting.ts`) : chaque coffre de run donne le
**matériau de son biome** (Jolie Plume en Prairie, Petit Champi en Forêt,
Champi Suave en Automne, Écaille Cœur au Lac, Boue Noire au Marais, Charbon au
Volcan, Roche Lisse en Rocailleux, Vieux Sou au Village, Coquillage à la
Plage, Perle en Océan, Glace Éternelle en Montagne glacée), et parfois un
**sachet de graines** — pas des Baies, qui sont la monnaie. Au Champ de
cultures, Héliatronc tient le **potager** : trois bacs de bois bien à part, où
l'on sème ces graines ; chacun pousse d'un cran par salle franchie en run (un
piquet montre la plante, les pousses grandissent de la butte de semis à la
fleur, et une rangée de crans, un par salle, s'allume) et donne des herbes (Racine Énergie, Herbes Blanche, Mental, Pouvoir, et l'Herbe Rappel de
la rare Graine Miracle). L'**Atelier de l'artisan** (180, Bois 25, Pierre 15 ;
après le Champ), une maison sur la rive du lac à l'est du ponton, dans sa propre clairière, au
bout d'une allée de galets, est tenu par Queulorior :
avec herbes et matériaux, il façonne des objets tenus introuvables à l'étal
(Ceinture Pro, Grelot Coque, Casque Brut, Bandeau, Évoluroc, Mouchoir Choix,
Lunettes Choix, Lentille Zoom, Orbe Vie), onze **CT** que le tuteur n'a pas
(ajout, 23 novembre 2026, `CRAFTED_TMS` : une par matériau de biome, Éclat
Magique, Éco-Sphère, Plaie Croix, Cascade, Bombe Beurk, Canicule, Lame de Roc,
Luminocanon, Aurasphère, Vibrobscur, Chute Glace ; façonnée une fois, elle
s'apprend à la hutte comme une CT achetée, `Save.tms` ; le tuteur les range
aussi, sous « Façonnées à l'atelier », pour voir qui peut les apprendre) et quatre **nectars**. Posé sur la
coupelle de pierre devant l'atelier (le nectar y luit à sa couleur), un nectar attire en 5 salles un Pokémon de base pas
encore débloqué, d'un type qu'il aime (les espèces déjà croisées d'abord) : il
attend près de la coupelle, on lui parle, il rejoint la rébellion. À l'écran
de l'atelier, les matériaux en réserve sont rangés en casiers (le compte en
gros ; grisés, ceux qu'on n'a pas, avec le biome où les trouver).

**Allées du Repaire** (ajout) : du chemin de terre partent des allées de sols
variés jusqu'aux bâtiments qui n'en avaient pas (galets clairs vers l'atelier,
planches vers le bâtisseur, gravier vers l'étude, briques vers la buvette,
sable vers l'entraînement, pavés beiges vers le dortoir). Leur tracé est une
courbe lissée ; un anneau d'herbe déchiquetée les borde (`WorldMap.lanes`).

Poids d'équipe (GameManager `compute_team_weight`, `src/meta/weight.ts`) :
chaque Pokémon emmené pèse selon le stade avec lequel il part (3, 5, 8 ;
Super Bonbon compris), et au moins selon sa force (total des stats de base,
`src/data/bst.json` tiré des fiches par `scripts/build-bst.ts` : 5 dès 400, 8
dès 480 ; Ronflex pèse 8), un légendaire 10 ; un objet tenu 1 à 3 selon ce
qu'il apporte en tout (+20 %, +35 %, au-delà : `itemWeight`) ; une attaque
équipée 0 à 3 selon sa puissance (≤ 40, ≤ 70, ≤ 90, au-delà). Au-delà du
plafond (24), on compose librement mais « Partir » refuse. Le plafond monte
de 4 par palier, jusqu'à 40, avec le Bracelet de charge d'Alakazam, payé en
**Éclats de Champion** (2, 4, 7, 12) : un champion en lâche 1 + l'acte, le
Dresseur final 3 de plus, soit 13 par run gagnée. Écarts voulus : le jeu
compte 7 au stade final (son commentaire dit 8) et fait peser Rappels et
bourse, qui restent ici des améliorations.

Équipe (portée de `CombatArena._cycle_active` et `TeamMember._companion_process`) :
1 à 6 Pokémon, composée au Repaire (le panneau la change aussi, sans compter
les places, pour tester) ; le premier part devant, Tab passe la
main au suivant encore debout, là où il se trouve. Les autres sont sur le
terrain, menés par l'IA : ils attaquent l'ennemi visible le plus proche
(18,75 cases) avec leur première capacité prête, à sa portée, et rejoignent
le Pokémon joué au-delà de 5,6 cases. Chacun garde ses recharges et son
combo. L'XP (niveau de l'ennemi × 12) va à chaque membre qui l'a touché,
montant plein, et chaque espèce monte à son rythme (groupes de croissance des
jeux : rapide, moyenne, parabolique, lente). Au niveau prévu par la table du
jeu (`EVOLUTIONS` de `GameManager.gd`, reprise dans `src/data/evolutions.ts`),
un membre évolue : il blanchit en pulsant 0,85 s, sans attaquer ni prendre de
coup, change de forme au pic de blanc (planche, fiche, stats ; dons, objet,
bonus et attaques gardés, PV pleins) et l'évolution est annoncée. Parti du
Repaire au-delà d'un seuil (Super Bonbon), il part déjà évolué. Colombeau,
sans planche PMD, est sauté : Poichigeon devient Déflaisan au niveau 32. Un membre K.O. reste couché là
où il est tombé ; un Rappel de la boutique le relève. Les sauvages visent le membre qui craint
le plus leur attaque, à distance égale. Les coups de chaque membre déclenchent
les dons (voir « Dons pour toute l'équipe ») ; seuls ceux du Pokémon joué
figent l'image et secouent l'écran. Pour tester vite,
« Aller à une salle » saute au combat, à la boutique ou au boss d'un acte,
dans le biome choisi pour la run.

Boutique (portée de `CombatArena.gd` et `ShopStock.gd`), 6ᵉ salle de chaque
acte : une petite clairière autour d'une place, toujours la même pour un
biome donné (graine fixe), jamais dans l'eau (à la Plage et à l'Océan, une île
de sable, et l'on nage autour jusqu'à un récif), toujours de plain-pied. Le
biome se lit dans la bordure : un anneau d'eau au Lac (on y nage), de lave au
Volcan, et au Rocailleux comme au Volcan une montagne
à deux étages, au sommet presque nu, qu'on ne peut pas gravir. Perrserker tient le comptoir, où flottent les articles : une CT
(110 ₽ : apprendre ou renforcer une attaque, une par visite), deux soins
selon l'acte (Potion, Super Potion, Hyper Potion, Potion Max), un Rappel
(150 ₽, 50 % des PV) ou Rappel Max (280 ₽, dès l'acte 3) si un membre est
K.O., et « Recharger l'étal » (60 ₽, puis ×1,6 à chaque fois). On se tient
devant un article, il grossit, sa fiche s'affiche, E l'achète. Sur la place : l'affiche
du prochain champion (le grand panneau de bois du tileset), deux mercenaires
de rangs différents (Éclaireur, Vétéran, Champion Sauvage) qui s'entraînent
sur un mannequin et dont la fiche — stats, types, attaques, prix — s'ouvre
quand on s'approche ; recrutés contre des ₽, ils rejoignent l'équipe mais
aucun Rappel ne les relève. Et des Pokémon de passage, pris dans la faune du
biome et répartis sur toute la clairière, jamais cachés par un arbre, à qui
parler (bulles de bande dessinée) : trois à cinq figurants tirés parmi des
dormeurs, un gourmand, Ramoloss et des promeneurs qui flânent, et souvent une
paire qui bavarde face à face. Chacun a un
caractère (commère, ronchon, militant, froussard, gourmand, rêveur, sage,
farceur, src/data/chatter.ts) et ses répliques ; rarement, l'un d'eux fait
un cadeau (quelques ₽, une Potion, une Baie Oran pour l'équipe), un par
visite au plus. On les contourne, ils ne se laissent pas pousser. Sur l'étal,
un **lot de Baies** par visite (7, 17 ou 40 Baies pour 100, 220 ou 480 ₽,
`BERRY_PACKS`, les quantités du jeu divisées par trois) : convertir sa bourse
en monnaie du Repaire, à un taux exprès ingrat. Et un **lot de ressources**
par visite (retour de test du 16 novembre 2026, à la place de l'objet tenu :
« acheter des pierres, d'autres ressources, ça me va ») : 6 Bois, 5 Pierre
ou 5 Nourriture pour 150 à 170 ₽ (`RES_PACKS`, `ShopHost.giveRes` ; refusé
chez l'invité, qui n'a pas de Repaire). Rien ne se revend.

**Solde des mercenaires** (`CombatArena._collect_merc_retainers`) : à
l'entrée de chaque boutique suivante, un mercenaire encore debout réclame la
moitié de son prix (`MERC_RETAINER`, annoncé sur sa fiche) ; sans l'argent,
il quitte l'équipe (sauf s'il est le dernier debout), avant que la place ne
se remplisse, pour que sa place puisse resservir tout de suite. Un
mercenaire tombé ne réclame plus rien.

Boss (porté de `CombatArena.gd`, `PokePools.gd`, `TrainerNPC.gd`,
`PokeballFX.gd`, `ChampionDialogueScreen.gd`) : chaque acte a son champion,
assorti au biome (Blanche, Erika, Ondine, Koga, Pierre, Giovanni, Auguste,
Morgane, Major Bob), jamais deux fois le même dans une run ; celui du dernier
acte est le Dresseur Final. Son équipe est celle des jeux (Rouge Feu / Vert
Feuille, HeartGold / SoulSilver pour Blanche) : de 2 Pokémon pour Pierre à 5
pour Giovanni. Ils sortent de Poké Balls une vague à la fois, escortés de
sbires de leur forme de base ; ils ont 2 barres de PV, son as en a 5, et une barre de boss en haut de l'écran les
montre (le jeu n'en a pas). Plus robustes que dans le jeu (pensé pour un
Pokémon seul), ils attaquent plus souvent et posent au sol des zones
annoncées avant l'impact — disque, cône ou rayon selon le type de leur
attaque ; l'as aux abois fait pleuvoir des disques sur toute l'équipe. Une
fois sur deux, c'est l'**attaque signature** du champion (ajout,
`src/combat/signatures.ts`), son nom affiché au-dessus du lanceur :
Éboulement de Pierre (une cage de rochers ouverte d'un côté), Surf d'Ondine
(une vague qui avance), Cage-Éclair de Major Bob (deux croix d'éclairs),
Danse-Fleur d'Erika (deux spirales de pétales), Toxik de Koga (des flaques
qui piquent quatre fois), Prémonition de Morgane (trois salves qui suivent
l'équipe), Déflagration d'Auguste (un anneau de feu puis une explosion au
centre), Séisme de Giovanni (des ondes qui s'éloignent) et Roulade de
Blanche (trois charges visées). **Phases de l'as** (retour de test du 17
novembre 2026 : « à six, on les éclate tous d'un coup ») : à chaque barre
brisée, « Phase n » au-dessus de lui et une réplique de son dresseur dans une
bulle ; à la 4ᵉ et à la dernière barre, il appelle des sbires de son type (1,
plus un par paire de membres de l'équipe) ; à la 2ᵉ, il méga-évolue s'il le
peut ; à la dernière, il **enrage** (lueur rouge, zones deux fois plus
fréquentes, coups un quart plus rapprochés : `Actor.enraged`). Toutes les
11 s (7 s enragé), l'as **prend le centre** de l'arène 6 s et y enchaîne des
figures autour de lui : deux ondes de choc, une croix de rayons puis sa
diagonale, trois cônes qui balaient, des anneaux qui s'éloignent ou une pluie
de frappes — selon son type, deux fois sur trois (`STANCE_STYLE`) ; il ne
reste jamais planté (`EnemyBrain.centerStance`, 4,5 s, une figure toutes les
1,6 s, 1,1 s enragé) et frappe qui se colle à lui pendant ses figures. Une fois sur deux, au lieu
du centre, il **bondit** sur le membre le plus éloigné : un cercle au sol, il
disparaît dans les airs et retombe en onde de choc (`leap`). Enragé, toutes
les 15 s, sa **plus forte attaque** sur toute l'arène (Séisme, Surf, Écrasement…,
son nom au-dessus de lui ; pas d'« ultime », retour de test), sous un voile
rouge, sauf trois zones sûres cerclées de vert, 2,2 s pour s'y mettre
(`ultimate`, forme `field`). Toutes ses figures reprennent ses propres
attaques, nom et type compris, à tour de rôle (`offense`), et leurs zones
grandissent avec leur puissance (jusqu'à ×1,5). Chaque as a son jeu de
quatre attaques choisi pour son champion (`ACE_MOVES`, data/champions.ts) :
Éboulement, Séisme, Lame de Roc et Queue de Fer pour l'Onix de Pierre ;
Surf, Psyko, Laser Glace et Psykoud'Boul pour le Flagadoss d'Ondine ;
Boutefeu, Draco-Griffe, Colère et Lame d'Air pour le Dracaufeu de Peter…
Un as dont la Méga n'a pas de planches a cédé la place à un Pokémon dont la
Méga en a (Flagadoss chez Ondine, Dracaufeu chez Peter, Alakazam chez Régis).
**Premier acte** (run d'équilibrage du 20 novembre 2026) : l'as n'y garde que
ses attaques de puissance 70 au plus (90 au deuxième acte, `ACE_POWER_CAP`,
trois au moins), et au premier acte son attaque est ×0,8 (`FIRST_ACE_ATK`) et
ses PV par barre ×0,5 (`FIRST_ACE_HP`). L'Écrémeuh de Blanche (niv. 21, 239 PV
par barre) gardait Damoclès et Séisme et ne perdait que 4 à 7 PV par coup
d'une équipe de départ : il fallait deux cents coups, et un pilote de test
qui menait Major Bob à sa dernière barre ne lui en prenait que deux.
Les autres Pokémon d'un champion prennent leurs six attaques les plus
fortes apprises à leur niveau (`Pokemon.strongestMoves`), plus le kit faible
des sauvages : Léviator n'avait que Ligotage, Frénésie, Siphon et Charge.
L'as en a sept (`ACE_MOVES`), et tous en tirent une au hasard à chaque coup et
à chaque zone, jamais deux fois la même d'affilée (`EnemyBrain.choose`) ; de
loin, seulement celles qui portent. **Surprises** (`TWISTS`) quand l'as
entame ses deux dernières barres : Peter envoie un jumeau, un Méga-Dracaufeu
X chromatique (SpriteCollab n'a pas le Y ; planches en data/pmd/20034), qui
partage la vie de l'as (une barre « ×2 », les coups sur l'un usent l'autre,
ils tombent ensemble : `Actor.partner`, `sharesHp`) ; d'autres changent le
temps de l'arène (pluie d'Ondine et de Major Bob, sable de Pierre et
Giovanni, grêle d'Olga et de Flora, soleil d'Auguste et d'Erika, brouillard
de Koga). Agatha envoie un Reflet spectral, double de son as à vie partagée ;
Blanche rend une barre entière à son as (Lait à Boire) ; Aldo enrage une
barre plus tôt (Gonflette) ; Morgane et Giovanni appellent une vague de
sbires de plus ; Régis enrage et appelle les siens. Chaque champion crie sa
réplique au même moment, une seule fois par combat.
Après un champion, pas de don : ses Éclats de Champion attendent au centre,
à prendre avec [E] comme une récompense de salle (perdus si l'on part sans). Les Pokémon d'un champion ne nagent plus (au Lac, ils
partaient au large, hors d'atteinte). Le champion se tient **sur un rocher**
de l'anneau, au nord-est (`WorldMap.podium`), immobile et hors d'atteinte ;
vaincu, il lâche une dernière phrase et disparaît dans un nuage. Sur son
rocher, il suit le joueur du regard (à l'arrêt, au Village aussi) et
piétine ; il bondit quand il envoie un Pokémon ou appelle des renforts. Au
centre de chaque arène en plein air, une Poké Ball tracée dans le sol marque
où sortent ses Pokémon : le liseré de l'emblème de l'arène du Village, changé
par l'atlas en un trait sombre translucide et un reflet clair, comme gravé
(`composeBall`, `ARENA_BALL`) ; il prend la teinte du sol de chaque biome ; les Pokémon du champion, son as compris, y sortent (les sauvages de
l'escorte, à leurs places). Chaque Pokémon ennemi qui apparaît en run
joue l'animation de son type à son arrivée (des vagues pour un Pokémon Eau…).
Les Pokémon d'un champion ne reculent plus pour tirer, et frappent plus
souvent (recharge ×0,7, ×0,55 pour l'as ; zones toutes les 4,8 s, 3,2 s pour
l'as). L'anneau d'eau autour de l'arène n'existe plus qu'au Lac, au Marais et
au Volcan (lave) : la Prairie n'a plus d'eau, mais un enclos de bois ouvert
aux sorties, de la paille et de petits champs dans ses angles. La difficulté
suit l'équipe : +45 % de PV et +5 % d'attaque par membre au-delà du premier,
une barre de plus aux Pokémon du champion dès quatre membres. Le dresseur
n'était jamais visible (effacé juste après son apparition, sa réplique
d'entrée aussi : corrigé). Les arènes de
la Prairie (enclos, paille, champs, fleurs, tournesols) et du Lac (nénuphars,
roseaux sur la rive) ont leur décor à elles (`ARENA_EXTRAS`, arena.ts). Le dresseur attend devant la sortie et s'enfuit
par elle à la fin. Les K.O. rapportent de l'XP (niveau³ par niveau, comme
le jeu) : sans elle, le boss était hors de portée d'un Pokémon resté niveau 10.

Récompenses (portées de `RunBoons.gd` et `BoutiqueScreen.gd`) : « ★ Don d'un
légendaire » propose 3 dons d'un des 10 donateurs (Électhor, Sulfura,
Artikodin, Mew, Darkrai, Groudon, Célébi, Ho-Oh, Rayquaza, Jirachi), en 4
raretés ; reprendre un don le fait monter d'une rareté, deux donateurs
débloquent un duo, et dès l'acte 2 la 3ᵉ carte peut être une ultime (jauge
qui se charge en frappant et en encaissant, touche R). Sur les 84 dons, deux
(Invocation, Conscience Collective) ne sont pas proposés, et ceux qui servent
aux compagnons ne le sont qu'à une équipe. Tout don vaut pour chaque Pokémon
de l'équipe. « ✦ Nouvelle attaque » propose d'apprendre une attaque
forte du répertoire de l'espèce ou d'en renforcer une (+25 %). Au deuxième
renforcement, une capacité d'une lignée évolue (Pistolet à O → Vibraqua →
Hydrocanon, Flammèche → Rebondifeu → Lance-Flammes → Déflagration…,
`MOVE_EVOLUTIONS` de src/run/rewards.ts) : même type, même classe, puissance
jamais en baisse, renforcements remis à zéro ; la carte le montre.

Formes régionales (ajout, src/data/forms.ts) : 42 formes d'Alola, de Galar,
de Hisui et de Paldéa, chacune une espèce à part sous son numéro de forme
PokéAPI (Goupix d'Alola : 10103), avec ses planches SpriteCollab. Vingt formes
de base vivent dans la faune des biomes (Goupix et Sabelette d'Alola en
Glace, Caninos de Hisui au Volcan, Axoloto de Paldéa au Marais…) : on les
bat, on les débloque, elles ont leur ligne au Pokédex, rangée après leur
espèce. Elles évoluent en leurs formes régionales (ou en Ixon, Berserkatt,
Terraiste…, data/evolutions.ts). Certaines évolutions ordinaires prennent la
forme régionale selon le biome où elles ont lieu en run
(`REGIONAL_EVOLUTIONS`) : Pikachu à la Plage → Raichu d'Alola, Feurisson en
Automne → Typhlosion de Hisui, Smogo au Village → Smogogo de Galar.

Méga-évolutions (ajout, src/data/megas.ts) : le **Méga-Anneau** (6 Éclats de
Champion, chez Alakazam) permet, en run, de faire méga-évoluer le Pokémon joué
avec **F** (bouton MÉGA au doigt), une fois par salle, s'il a une forme Méga
et qu'il reste des ennemis. Même mise en scène que l'évolution ; la Méga prend
types et stats de sa forme (fiche PokéAPI à son numéro de forme, 10034 pour
Méga-Dracaufeu X…), garde attaques, niveau et part de PV, et reprend sa forme
quand la salle est libérée, à la salle suivante ou au retour au Repaire. Une
aura violette et rose l'entoure ; seules les formes dont SpriteCollab a les
planches sont proposées (Méga-Florizarre, Méga-Tortank, Méga-Staross… ne le
sont pas : ce n'était que la base grandie). Le HUD
dit « Méga-évolution — F » quand elle est prête. Une espèce à deux formes
(Dracaufeu, Mewtwo, Raichu X / Y ; Absol, Carchacrok, Lucario et leur forme Z)
fait choisir, jeu en pause, à l'écran d'évolution (`MEGA_ALT_FORMS`). L'as
d'un champion méga-évolue aussi, s'il en a une forme, en entamant ses deux
dernières barres (`combat.phase`) : bonus de boss gardés, nom annoncé.

Combat (porté de `TeamMember.gd`, `EnemyAI.gd` et `CombatVFX.gd`) : niveau 10,
capacités par défaut du jeu, portée et recharge propres à chaque attaque,
combo de 3 coups, attaques spéciales qui frappent directement leur cible
(plus d'orbe ; une marque au sol à la couleur du type les annonce 0,12 s),
statuts, hitstop et secousse. Chaque coup joue une planche d'Essentials
choisie par capacité quand elle existe, sinon par type (src/data/attackanims.ts),
et un effet dessiné selon la famille de la capacité (src/data/movestyles.ts,
src/render/movefx.ts) : rayon qui part du lanceur (Ultralaser, Laser Glace),
projectile avec traînée (Ball'Ombre, Flammèche), salve (Tranch'Herbe,
Météores), souffle en cône (Lance-Flammes), ondes (Surf, Mégaphone), foudre
ou rochers venus du ciel (Tonnerre, Éboulement), anneaux psychiques,
tourbillon, sol qui se fend (Séisme), absorption qui revient au lanceur ; au
contact, mâchoires qui se referment (Morsure, Crocs Feu), griffes, lame,
croix, poing, pied, estoc, fouet (Fouet Lianes), ruée et coup de masse. Les
sauvages jouent les mêmes ; un tir de sauvage arrive sur sa marque au moment
où elle frappe. En ligne, l'hôte envoie aux invités chaque effet avec les
points du lancer (`moveCastAt`).
Les sauvages touchés et les Pokémon de champion portent une barre de vie
au-dessus de la tête.

Les sauvages (porté d'`EnemyAI.gd`, niveau 4 à 8) se réveillent quand on
approche à 9 cases ou qu'on les frappe, puis suivent leur archétype :
poursuivant, tireur (s'il a une attaque spéciale), chargeur, harceleur ou
soutien qui renforce ses voisins. Chaque attaque est annoncée (le Pokémon
s'écrase et blanchit, un anneau rouge grandit sous lui) et rate si l'on s'est
éloigné à temps. Leurs attaques spéciales posent une marque au sol, liserée
de rouge, là où était leur cible : elle frappe 0,45 s plus tard, et qui en
est sorti (ou la traverse en dash, qui rend invulnérable) est épargné. Dans l'herbe
haute, on se cache, eux aussi.

Les capacités de statut ont un vrai effet (le jeu ne le donne qu'aux CT) :
hausse de stat du lanceur (Machination, Hâte, Mur de Fer…), baisse chez les
sauvages à portée (Rugissement, Charme, Groz'Yeux…), statut garanti
(Cage Éclair, Poudre Dodo…), soin ou Abri. Les capacités sans effet connu
frappent au contact, comme dans le jeu.

Interface (DA « Tag sacré », `src/ui/da.css`) : la Ligue parle sur des écrans
sombres, la rébellion les tague à la bombe, et ce qui est au joueur tient sur
des bandes de papier. En bas à gauche, la carte du Pokémon (PV, XP, dashs,
ultime, dons) et ses 4 attaques en 2 × 2, chacune avec son type et ce
qu'elle fait (catégorie et puissance, ou effet chiffré) ; en haut le lieu et
les ₽ ; à droite les notifications ; le nom de la zone tagué à la couleur du
biome (« Nouvelle zone » à la première visite seulement) ; le champion parle
en bas de l'écran ; dons et récompenses ont une moitié peinte, « Pour qui ? »,
et le sceau du dieu ou l'aura de particules du type du Pokémon. Les
maquettes de travail sont dans `ui-r4.html` (planche validée) et `ui-lab.html`
(pistes explorées), servies par `npm run dev`.

Polices embarquées via `@fontsource` (Rubik, Bebas Neue, Permanent Marker,
Bangers). Illustrations officielles de toutes les espèces dans
`public/game/artwork/` : celles des légendaires viennent du dépôt Godot, les
autres sont téléchargées une fois depuis PokéAPI par `import-assets` et
réduites à 256 px (ce dossier sert de cache, il n'est pas vidé).

Le plan de portage complet est dans `PORTAGE.md`, à la racine du dépôt Godot.

## Son

`src/audio/` : bruitages et musiques, joués en Web Audio. Le son part au
premier geste (règle des navigateurs). Volumes musique et bruitages au menu
des réglages et au panneau (H) ; **M** coupe tout.

Écart voulu : le jeu Godot (`Sfx.gd`) bruitait le combat avec des sons
génériques Kenney. Ici tout vient d'Essentials, comme dans les jeux :
- **attaques** : chaque animation d'attaque joue le son de sa capacité
  (`SE/Anim` : Tranche, Force Poigne, Lance-Flammes, Séisme…), sinon celui
  de sa famille d'animation (`STYLE_SOUNDS` : un poing claque, une morsure
  croque, un rayon a le son ample de son type), sinon un son de son type ; les zones, tirs, dons et l'ultime compris ;
- **coups** : le « pac » des jeux selon l'efficacité (normal, super
  efficace ou critique, pas très efficace), plus grave quand l'équipe
  encaisse ;
- **cris** (`SE/Cries`, copiés par numéro de Pokédex) : un Pokémon qui tombe
  crie plus grave (plus le bruit du K.O. pour l'équipe et les champions), un
  Pokémon de champion crie à sa sortie, le Pokémon qui entre crie au Tab.
  Les générations 6 et suivantes n'ont pas de cri dans Essentials : un son
  neutre plus grave les remplace ;
- **statuts** (brûlure, poison, paralysie, gel, sommeil), hausses et baisses
  de stats, soin, Abri, montée de niveau, évolution ;
- **combat** : « ! » d'un sauvage qui vous repère, éclair du VS à l'annonce
  du champion, bruit des talents pour sa signature et pour l'ultime ;
- **exploration** : portes (choisie, ouverte, grotte), Coupe et Éclate-Roc,
  coffre (jingle de l'objet trouvé), Baies, butin, fuite ;
- **méta** : Pokémon débloqué, jingle du badge sur le bilan d'une victoire,
  défaite, menus (curseur, validation, refus).

Le dash aussi : un souffle bref de `SE/Anim`. Musiques : Surfing au Repaire et Battle wild
en salle (écarts voulus, le jeu Godot n'en avait pas), Battle trainer au
boss, Battle victory leader ensuite. Les fichiers sont copiés dans
`public/game/audio` par `scripts/import-assets.ts`.

## Menu des réglages

**Échap**, au Repaire comme en run, fige le jeu et ouvre le menu du joueur
(`src/ui/settingsmenu.ts`, dans la DA de l'affiche) : onglet **Réglages**
(musique, bruitages, couper le son, secousses de l'écran) et **Commandes**
(toutes les touches). Zoom, particules, halos et vignette ne se règlent
plus qu'au panneau de test (H).
↑↓ choisit, ←→ règle, Échap reprend ; tout se clique aussi. Les réglages
sont gardés avec ceux du panneau de test, qui se met à jour derrière.

Onglet **Nouveautés** (aussi au menu principal, marqué « Nouveau ! » tant
que la dernière note n'a pas été lue) : les notes de version,
`src/data/patchnotes.ts` — en ajouter une en tête à chaque mise en ligne.

Les touches se **réassignent** dans l'onglet Commandes (`src/input/bindings.ts`) :
Entrée (ou un clic) sur une action, puis la nouvelle touche ; Échap annule.
On change la touche principale de l'action, ses autres touches restent tant
qu'elles ne servent pas ailleurs ; prendre la touche principale d'une autre
action les échange. Échap, M, Entrée (et H, N en test) ne se prennent pas.
« Rétablir » remet les touches d'origine. Les noms affichés suivent la
disposition du clavier quand le navigateur la donne (AZERTY sinon), et les
invites « [E] » prennent la nouvelle touche d'interaction. Mémorisé à part,
dans le navigateur (`pokhades-keys`). Au tactile, rien à réassigner.

## Jeu en ligne (Roucarnage)

Portage web de `Net.gd`, en WebRTC pair-à-pair (PeerJS, `src/net/`) : seule la
mise en relation passe par le serveur de signalisation public de PeerJS.

- Chez Roucarnage, « Ouvrir la partie » ouvre le relais et rend la main : le
  code de 5 lettres reste affiché en haut à droite (un clic le copie), et la
  liste des joueurs présents à gauche, au Repaire. Les autres entrent le code
  chez leur Roucarnage (jusqu'à six joueurs) ; l'hôte est prévenu de chaque
  arrivée.
- L'invité arrive dans le **Repaire de l'hôte** et s'y promène avec lui
  (chacun voit les autres). Il y garde **ses propres Pokémon** : il emmène le
  meneur de sa propre équipe, qu'il change chez Porygon. Chez l'hôte, seuls
  Roucarnage et Porygon lui répondent ; les autres gardiens servent l'hôte.
- L'hôte lance la run chez Dracolosse (ou chez Roucarnage) : un Pokémon par
  joueur. L'hôte simule tout (salles, ennemis, dégâts, récompenses) ;
  l'invité déplace son Pokémon chez lui et envoie ses attaques, l'hôte lui
  renvoie le terrain ~20 fois par seconde. Une salle libérée relève les
  joueurs à terre ; la run est perdue quand tous sont à terre.
- L'invité voit toute la salle : l'hôte enregistre ce qu'il dessine (arbres
  à baies, coffre et son obstacle, portes et récompense, boutique, marchand,
  dresseurs, grotte, zones des dons) en coordonnées du monde, et l'invité le
  rejoue sous sa propre caméra (`src/net/drawrec.ts`), étiquettes HTML
  comprises. Il frappe les arbres, ramasse les baies et ouvre les coffres
  (E).
- Butin partagé : l'argent de la run (₽) est commun, et tout ce que la run
  rapporte (Baies, Éclats, ressources, matériaux, objets) est versé dans la
  sauvegarde de chaque joueur, quel que soit celui qui l'a ramassé : on le
  retrouve en rejouant seul. En fin de run, l'invité revient dans le Repaire
  de l'hôte. « Quitter la partie » le ramène chez lui.

## Publier sur GitHub Pages

Le jeu est un site statique : `.github/workflows/pages.yml` le construit et le
publie à chaque push sur `main`. Une page de projet est servie sous
`/<dépôt>/` : le workflow passe ce chemin à Vite (`BASE_PATH`), et
`vite.config.ts` préfixe les chemins `/game/…` du code. Pour l'activer :
dans le dépôt GitHub, Settings → Pages → Source : « GitHub Actions ».

Pour vérifier le build servi sous un sous-chemin, en local :

```bash
BASE_PATH=/pokhades-web/ npm run build && BASE_PATH=/pokhades-web/ npx vite preview
```

Le jeu en ligne y fonctionne tel quel (HTTPS, signalisation PeerJS publique).
Limite : entre deux réseaux très fermés (réseau d'entreprise, NAT
symétrique), la connexion directe WebRTC peut échouer ; il faudrait alors un
serveur relais TURN.

## Plan du monde et exploits

Ajout (`src/ui/journal.ts`, `src/meta/feats.ts`). Pas de touche (retour de test :
« je ne vais pas ajouter encore une touche ») : tout se passe au Repaire, dans le
coin du départ, à gauche de l'arche de Dracolosse.

- **Le panneau du plan** (`Camp.board`) : E ouvre le plan du monde, peint avec
  les tuiles du jeu (`src/ui/worldplan.ts`) d'après une image de référence du
  joueur : au nord, des falaises en terrasses sur toute la largeur — le Volcan et
  sa lave à l'ouest, les Rocailleux et leur mesa au centre, la Montagne glacée,
  ses sapins enneigés et ses mares de glace à l'est, et la Route Victoire en
  sommet enneigé au milieu ; les escaliers sont taillés dans des faces droites,
  là où arrivent les chemins, et la lave et la glace restent au milieu des plateaux ; à l'ouest, la plage et ses
  palmiers, et la mer de l'Océan ; au centre, le Village, ses maisons, sa rue de briques et sa fontaine, le Marais
  et ses géants moussus, le Lac cerné d'arbres, et son îlot boisé ; à l'est, les bois d'Automne puis
  la Forêt ; en bas, la Prairie et ses herbes hautes. Les positions des noms
  (`PLACES`) ne valent que pour le plan : le sens des portes en run suit
  `world/worldmap.ts`. Les routes déjà prises en run (`Save.trails`, notées à
  l'entrée de chaque biome : « plage>marais ») s'y tracent en pointillés
  d'encre d'une zone à l'autre ; la traversée vers l'Océan, en pointillés
  d'écume, reste pâle tant qu'on ne l'a pas faite. Le nom du champion d'une
  zone ne s'affiche (au plan et au carnet) qu'une fois rencontré dans son
  arène (`Save.met`) ; avant, « Champion ? ». Les routes sont de petits chemins de terre peints, tracés
  à la main (`TRAILS`) : ils partent de la Prairie, se rejoignent comme des
  sentiers et finissent au pied des escaliers des falaises ; seuls ceux qui
  partent d'un biome déjà atteint apparaissent (la traversée vers l'Océan, en
  pointillés d'écume). Chaque zone a son ambiance (`ZONES`) : le Volcan rougeoie
  et crache des braises, une brume traîne sur le Marais, la neige et la grêle
  tombent sur la Montagne, des feuilles en Automne, des reflets sur le Lac, et sur la
  côte de l'Océan le même ressac qu'en run (`ShoreWaves`). Un
  biome atteint porte son nom et ses champions (✓ une fois vaincus), les autres
  un « ? ».
- **Xatu, le chroniqueur** (poste `feats`) : le carnet des exploits, « à la
  Hades » — chaque champion à battre une fois, le Conseil et le Maître, chaque
  biome à atteindre, les runs gagnées, la taille de la rébellion. Une ligne par
  exploit (nom, avancée, récompense), un papier par groupe, en bento à cases
  inégales — la Carte du monde en grande case à gauche sur deux colonnes, les
  Champions et la Rébellion empilés à droite, la Route Victoire en bandeau
  dessous (titres à l'encre, compte en étiquette) ; ceux qui sont faits se
  réclament d'un clic ou tous ensemble (gros bouton rose bombe qui bat), les
  réclamés ne restent qu'au compte.
  Écran du Repaire comme les autres, Xatu dans le volet de gauche
  (`CampScreen.renderFeats`) ; le panneau du plan garde sa feuille volante
  (`src/ui/journal.ts`). Les exploits
  se dévoilent au fil de l'avancée (`Feat.unlocked`) : le champion d'une zone et
  les biomes voisins une fois la zone atteinte, le Conseil et le Maître une fois
  la Route Victoire ouverte, les objectifs suivants de la rébellion une fois le
  précédent atteint. Un « ! »
  flotte au-dessus de Xatu quand il y a de quoi réclamer.

## Difficulté

Retour de test : la première run est dure, puis une équipe de six au niveau
écrase tout, boss compris. Désormais (`src/run/run.ts`) :

- **premier acte doux** : faune réduite (voir plus haut), sauvages de 4 à 8 dans
  les deux premières salles, pas de top dresseur avant le deuxième acte, et un
  champion sans sbires de renfort ;
- **pente qui se raidit** : niveau des salles 10 + salle × 1,2 + acte × 3 (+6 sur
  la Route Victoire) ;
- **boss à la hauteur** : le champion part du niveau de son acte +3 (le jeu :
  18 + salle × 0,7, plus faible que les sauvages du quatrième acte) ; son équipe
  est complétée par des Pokémon de son type jusqu'à 2, 3, 4, 5 puis 6 selon
  l'acte (`reinforce`) : d'abord des formes évoluées, escortées de leur forme
  de base, puis, faute d'en trouver, les autres Pokémon du type, escortés
  d'eux-mêmes en moins grand nombre (run d'équilibrage du 20 novembre 2026 :
  la table des évolutions ne couvre que les lignées jouables, et Olga, la
  dernière championne, restait à deux Pokémon au quatrième acte ; Erika et
  Pierre à trois, Aldo, Agatha et Peter à quatre). Les formes de base que le
  joueur ne vit pas (Férosinge pour Colossinge, Debugant pour Kicklee et
  Tygnon, Stalgamin pour Momartik…) servent aux seules escortes
  (`escortPreviousOf`, `LEAGUE_PREVIOUS` dans data/evolutions.ts) : dans la
  table des évolutions, elles feraient partir une recrue d'une forme qui
  n'évoluerait jamais ; dès le deuxième acte, un champion de biome garde un
  Pokémon de couverture (`coverOf`, 25 novembre 2026) : d'un type qui frappe
  super efficace le plus de types qui battent son arène, sous sa forme de base,
  premier renfort ou, équipe déjà complète, à la place de l'ouvreur (au banc,
  l'équipe Eau bat Auguste en 43 s au lieu de 35, une équipe Feu-Plante ne
  bat plus Pierre qu'une fois sur deux ; sous sa forme finale, la couverture
  renversait le combat) ; les compagnons frappent à 80 % (`COMPANION_DAMAGE`,
  combat.ts : ils faisaient autant que le Pokémon mené, ou plus) ; ses sbires passent de 2 au premier acte à 3 + 2 × acte,
  plus un par paire de membres de l'équipe ; l'affiche de la boutique montre
  les vrais niveaux (`Run.bossLevel`) ;
- **l'équipe compte** : dès le deuxième acte, un sauvage de plus par vague par
  paire de membres (7 au plus), et la part de Pokémon venus d'ailleurs dans les
  équipes de dresseurs monte d'acte en acte (0, 20 %, 40 %).

Les dresseurs des salles (`Trainer.direct`, `src/entities/trainer.ts`) ne font
plus les cent pas au hasard : avant leur tour ils gardent leur place, tournés
vers le joueur ; leurs Pokémon sortis, ils se postent derrière eux, à l'opposé
du joueur, et reculent s'il fonce sur eux.

## Repaire : places et recrues

- La jauge des places est en haut à gauche : « Le Repaire · 5/6 Pokémon · 2 en
  attente ».
- Les recrues en attente ne sont plus sur la place (retour de test du 18
  novembre 2026 : elles encombraient le terrain) : **Dracolosse** en tient la
  liste, un « ! » au-dessus de lui quand une nouvelle arrive (`meta/news.ts`,
  poste `start`). C'est un écran du Repaire comme ceux de Miaouss ou de Monsieur
  Mime, Dracolosse dans le volet de gauche (`CampScreen.renderRecruits`), à la
  façon du Pokédex de Porygon : une carte par recrue (illustration, nom, d'où
  elle vient, « ! » si on ne l'a pas encore vue) et, à droite, la fiche de
  celle qu'on choisit — types, niveau, poids, provenance, talent, stats au
  niveau de départ, attaques en arrivant. « Recruter » ouvre sa fiche d'accueil
  (surnom, équipe ou Repaire, exil si le Repaire est plein), « Renvoyer » la
  laisse partir ; la liste se rouvre après chaque fiche tant qu'il en reste.
  Sans recrue, Dracolosse rappelle qu'on part par l'arche.
  Retour du 27 novembre 2026 (« j'en ai beaucoup en attente, il faut que je
  scrolle de fou, et la fiche scrolle aussi ») : la fiche est ramenée à 32
  unités (elle en faisait 46 et ne laissait qu'une carte par ligne), les cartes
  rapetissent (5 par ligne sur un portable, 7 sur un téléphone ; plus
  d'étiquette « Recrue » sur chacune) et la fiche reste en place
  (`position: sticky`) pendant qu'on fait défiler les cartes.
- En petit écran (moins de 760 px de large, téléphone en portrait), les écrans
  du Repaire passent sur une colonne : le gardien en bandeau en haut, la
  colonne qui défile dessous, la fiche sous les cartes (Pokédex, équipe,
  recrues), et l'unité de taille (`--u`) relevée pour rester lisible.
- Quand la colonne d'un écran du Repaire déborde, un rail jaune dessiné par le
  jeu (`CampScreen.scrollRail`) dit qu'il y a une suite et où l'on en est (le Mac
  cache sa barre tant qu'on ne défile pas), et le bas de la colonne s'estompe.
- Les poches de l'atelier du bâtisseur et de l'Étude d'Alakazam sont plus larges,
  et une trouée sur leur allée les relie à la place (`yardWay`, `studyWay` dans
  `src/run/camp.ts`).

## Arènes des champions

Ajout (`src/world/arena.ts`, option `arena` de `generate`) : chaque biome a son
arène, toujours la même (graine fixe, comme la boutique). La clairière ronde
garde la bordure du biome (anneau d'eau au Lac, de lave au Volcan, montagnes
aux Rocailleux, île de sable à la Plage) et son sol ; un anneau de décor du lieu
la cerne (palmiers à la Plage, rochers aux Rocailleux, sapins enneigés et
cristaux en Montagne, arbres morts au Marais, lampadaires au Village…), ouvert
seulement aux quatre sorties, que deux torches encadrent. On entre par le sud ;
les routes de la carte partent au nord, à l'ouest et à l'est. Le champion attend
au bord nord. (Le terrain pavé d'une première version est retiré : « le sol
d'arène, c'est pas top ».)

## Son

- Volumes de départ plus bas (musique 30 %, bruitages 50 %), au premier lancement.
- Plus de musique de combat dans les salles : chaque lieu a la sienne
  (`BIOME_TRACKS`, `src/audio/sounds.ts`) — Route 1 en Prairie, Parc naturel en
  Forêt, Route 2 au Lac, Grotte aux Rocailleux et dans les grottes, Plateau Indigo
  sur la Route Victoire, Poké Mart à la boutique, Surfing à l'Océan… Le combat
  (Battle trainer) ne joue plus que chez le champion. Ce sont des pistes .mid
  d'Essentials, rendues en .mp3 une fois pour toutes par `node
  scripts/midi-to-mp3.ts` (petit synthé façon console portable, ffmpeg requis)
  dans `public/game/music/`.
- La météo (grêle, sable…) se lève quand la salle est libérée : on peut fouiller
  et prendre sa récompense sans perdre de PV.

## Récompenses

- Portes ordinaires : plus de texte, l'icône seule, en grand. La porte vers la
  boutique le dit (« Boutique », Perrserker en vignette), celle du boss aussi.
- Dons : chaque légendaire est sa silhouette en pixels (planche PMD) dans une
  vignette carrée à la couleur de son type, au lieu de l'illustration officielle.
  Au-dessus de la récompense posée, rien d'écrit : « [E] » apparaît quand on
  s'approche.
- Le donateur d'un don se tire dès que la récompense apparaît, même sans porte
  qui l'annonce : le badge posé et l'écran des dons montrent le même légendaire
  (avant, le badge de Mew s'affichait par défaut).
- Couleurs : l'or pour les dons, l'orange pour les attaques, le papier pour le
  butin (au lieu du cyan, du violet et du vert).

## Tailles des salles

Retour de test : « les zones sont beaucoup trop grandes… les couloirs beaucoup
trop longs ; la montagne, un peu trop longue ». Les tailles de `layouts.ts`
baissent : couloirs de 66 × 28 à 46 × 26 au plus, lignes de front de 66 × 26 à
48 × 24, clairières reliées, carrefours, lacets et littoral d'environ 15 %. La
Montagne glacée tire surtout des arènes et des carrefours, plus guère de
couloirs. Le Lac (clairière et boucle) garde à peu près sa taille.

## Butin

Un coffre (ou un champion) annonce chaque gain à part, à la suite : l'icône de
l'objet (Baies, ressource, matériau, Éclats) et la quantité en gros sur une
étiquette jaune (`RunHud.notifyAll`).

## Le terrain de chaque biome

Ajout (retour de test : « le but, c'est que chaque biome ait vraiment son gameplay ») :

- **Prairie (et biomes à herbe haute)** : les vraies hautes herbes, les touffes de deux
  cases (`PROPS.bunches`), poussent en bosquets serrés dans les champs (`WorldMap.hide`,
  `generate.ts` étape 12). Les sauvages ne se cachent plus que là (`onTallGrass`), et la
  touffe s'agite quand l'un d'eux y bouge (`renderer.ts`, `rustled`). Les petites herbes
  restent pour le décor et l'effet sous les pas.
- **Marais** : la boue (ses plaques, hors chemin) ralentit à 55 % (`Actor.terrainMult`) —
  sauvages compris ; les Vol et les Spectre n'y sont pas pris, le dash la traverse.
- **Volcan** : avec la CS Surf, la lave se traverse (`Actor.lavaOk`), mais elle brûle :
  6 % des PV toutes les 0,6 s, une chance de Brûlure, des flammèches autour du nageur ;
  jamais de K.O., les Feu y sont insensibles (`run/hazards.ts`).
- **Rocailleux** : une salle sur deux, deux ou trois tourbillons de sable errent au
  hasard ; pris dedans, on encaisse 7 % des PV et l'on est éjecté (Roche, Sol, Acier y
  résistent). Jamais dans l'arène.
- **Village** : les dresseurs lancent des Poké Balls sur le Pokémon joué, comme le sbire
  des grottes (`run/capture.ts`), même s'il est seul (le QTE suffit pour s'en sortir) ; la
  prise revient quand l'équipe de son dresseur est battue. En ligne, être capturé met
  simplement K.O. jusqu'à la fin de la salle.
- **Automne** : de temps en temps, une rafale se lève dans une direction, emporte des
  feuilles et pousse l'équipe (sans dégâts).
- **Océan** : deux à quatre tourbillons dérivent sur la pleine eau (les ondes de *Water
  pulse* d'Essentials jouées à l'envers, un œil sombre, une spirale d'écume) ; un nageur
  pris dedans perd 5 % de ses PV et est recraché au hasard.
- **Montagne glacée** : la grêle et la glissade, déjà là.

Les Pokémon cachés dans les hautes herbes laissent dépasser le haut de leur tête. La lave
ne rallume pas la Brûlure plus d'une fois toutes les 10 s (les statuts s'éteignent seuls).
Une salle libérée relève les membres K.O. avec 1 PV (hors mercenaires).

## Nage

Plus de monture Surf : chaque Pokémon nage avec sa propre planche (attaques comprises),
en pagayant sans cesse (sa marche en boucle, plus lente sur place), enfoncé de 10 pixels, une collerette d'écume qui respire, des vaguelettes et
un sillage quand il avance (`Renderer.drawWake`) ; dans la lave, des flammèches.

## Menu principal et logo

`src/ui/titlescreen.ts` et `src/ui/logo.ts` : au lancement, le logo « POKHADES —
Libérez-les tous ! » (l'illustration du jeu, `public/game/brand/logo.webp`) sur le Repaire
flouté, et « Jouer », « Réglages », « Commandes ». Sauté sous `?debug`. Favicon et icône
d'écran d'accueil : la Poké Ball enchaînée du logo (`public/favicon-32.png`,
`favicon-64.png`, `apple-touch-icon.png` ; source détourée : `public/game/brand/ball.webp`).

## Récompenses, records

- Le don d'un légendaire se montre par son illustration, en grand, détourée d'encre sur un
  halo de son type ; l'icône d'une porte ordinaire flotte au-dessus de la sortie.
- Chez Xatu, les records : runs, victoires, salle la plus loin atteinte, champions battus.
- Prime de lignée : la première fois qu'un membre atteint la forme finale de sa lignée en
  run, +1 Éclat et 40 Baies (`Save.evolved`).

## Arène du Village, fontaine

- L'arène du champion du Village est une salle d'intérieur façon arène Pokémon
  (`buildGym`, `src/world/arena.ts`, tuiles de `Gyms interior.png` d'Essentials, relevées
  dans `GYM`, `tiles.ts`) : murs, sol d'arène, terrain tracé avec la Poké Ball au centre,
  statues et paillasson à l'entrée, plantes ; trois couloirs de sortie. Ni météo ni
  particules d'ambiance dedans.
- La fontaine des villages (et du plan) est celle d'Essentials : le bassin d'`Outside.png`
  et le jet animé de l'autotile `Fountain1.png`.


## Jouer en ligne : menu, lien et QR code

Une fois le premier Pokémon libéré, le menu principal propose **Jouer en ligne** (ouvre l'écran de
Roucarnage : héberger ou rejoindre). L'hôte qui ouvre sa partie voit son code et, dessous, un
**QR code** (`ui/qr.ts`), affiché en haut sous le bandeau du code (`ui/netbadge.ts`) : l'écran de
Roucarnage se referme, on peut se promener et préparer la run. Le QR code ne se montre qu'au Repaire
de l'hôte, et disparaît au départ de la run ; un clic dessus copie le lien d'invitation, l'adresse du
jeu suivie de `?join=CODE` (`net/invite.ts`). Qui ouvre ce lien arrive sur le menu avec « Rejoindre CODE » en premier choix ;
le paramètre est retiré de la barre d'adresse (un rechargement ne rejoint pas une partie fermée).
Sans premier Pokémon, rien à emmener en ligne : le code est gardé, et une notification le rappelle
au Repaire une fois le starter choisi.

## Jouer en ligne : ce que fait un invité

- **Au Repaire de l'hôte**, il ne voit plus les recrues qui attendent (elles sont chez Dracolosse) et peut
  acheter chez Monsieur Mime (attaques), Alakazam (améliorations) et Miaouss (objets), avec **sa**
  sauvegarde. Démolosse (missions) et le Charpentier restent ceux de l'hôte.
- **En run**, n'importe quel joueur debout qui franchit une porte (ou une bouche de grotte) lance
  la salle suivante pour tous ; un invité qui appuie sur E près de la récompense ouvre l'écran de
  choix **chez l'hôte** (c'est l'hôte qui choisit le don). Les invités ramassent aussi les baies et
  ouvrent les coffres. Son HUD liste tous les joueurs.
- **Chacun reçoit le Pokémon de tête des autres** (`grantAlly`, `meta/save.ts`) : en ligne, le Pokémon de
  tête de chaque joueur, ramené à sa forme de base, rejoint le Repaire de ceux qui ne l'ont pas (ou attend avec
  les recrues si le Repaire est plein), une seule fois par espèce (`Save.shared`). Ça permet de débloquer vite
  des Pokémon de départ.
- **À la fin de la run**, il voit le même bilan que l'hôte (`end` dans `net/net.ts` porte le bilan).
- **Ses choix, chez lui** (25 novembre 2026) : quand un invité presse E (récompense du centre, boutique,
  Source, Autel, Dojo, Pension), l'hôte joue l'interaction en son nom (`asGuest`, `main.ts`) ; les écrans
  qui s'ensuivent (dialogue, dons, nouvelle attaque) ne s'ouvrent pas chez l'hôte mais chez l'invité
  (`ui` / `pick`, `RemoteUi` dans `net/net.ts`), et la run attend son choix. Un don « Ton Pokémon » va au
  sien ; ses Baies et ressources achetées vont dans sa sauvegarde ; ses attaques apprises ou renforcées
  lui reviennent (`moves`). L'invite [E] de ce qui est devant lui lui est envoyée en HTML
  (`net/prompthtml.ts`, icônes comprises). R lance l'ultime de la run (jauge commune, montrée dans son HUD).
- **La carte telle qu'elle est** : le message de salle porte les objets posés ou ôtés par la salle
  après la génération (torches de l'Autel, enclos…), et `tiles` ce qui change ensuite (cases libérées
  d'un obstacle, coffres ouverts, torches éteintes).
- **Coupure en pleine run** : l'hôte garde la place (`Net.dropped`, par le jeton du navigateur,
  `pokhades-net-token`) ; l'invité retente seul 4 fois (`Net.rejoin`), ou revient avec le code s'il a
  rechargé la page : l'hôte lui relance la run, lui renvoie la carte, et lui rend son Pokémon (PV,
  attaques). `NET_VERSION` passe à 2.
- **Restent à l'hôte** : l'entraînement de la Pension, l'affiche du champion, les services des habitants,
  la grotte.

Tests à deux onglets : deux origines du serveur de dev (`localhost` et `127.0.0.1`), donc deux
sauvegardes ; sous `?debug`, `pokhades.netHost()`, `pokhades.netJoin(code)`, `pokhades.netStart()`.

## Mobile : plein écran et départ en run

Le menu propose « Plein écran » sur téléphone (`ui/fullscreen.ts` : API plein écran et verrouillage
horizontal ; sur iPhone, « Partager → Sur l'écran d'accueil », avec `manifest.webmanifest`). Le
départ par l'arche ralentit le temps (30 %), fait monter un halo doré puis éteint l'écran
(`startDeparture`, `main.ts`). Les dons des légendaires sont des médaillons (`.rw-badge.art`).

## Multijoueur : relais TURN (ExpressTURN, gratuit)

La connexion entre joueurs est directe (WebRTC via PeerJS). Entre un téléphone et un ordinateur,
même sur un seul Wi-Fi, elle échoue souvent (adresses locales masquées par le navigateur, box qui
ne les relaie pas, 4G/5G) : l'invité voit « en attente, l'hôte ne répond pas ». Il faut un
**relais TURN**. Le TURN public de PeerJS (`*.turn.peerjs.com`) n'existe plus (nom de domaine
disparu, vérifié le 6 novembre 2026).

On prend l'offre gratuite d'ExpressTURN (1 000 Go par mois d'après leur site ; la carte bancaire
n'y est pas mentionnée : ne pas en saisir). Mise en place, une fois :

1. Créer un compte sur <https://www.expressturn.com>, puis ouvrir le tableau de bord : il donne
   l'adresse du serveur (`host:3478`), un **Username** et un **Password**.
2. Sur GitHub : *Settings → Secrets and variables → Actions*.
   - Variables : `TURN_URLS` = `turn:HOTE:3478,turn:HOTE:3478?transport=tcp` (l'hôte du tableau de
     bord) ; `TURN_USERNAME` = le Username.
   - Secret : `TURN_CREDENTIAL` = le Password.
3. Relancer le déploiement (merge, ou *Actions → Pages → Run workflow*). En local, mettre
   `VITE_TURN_URLS`, `VITE_TURN_USERNAME` et `VITE_TURN_CREDENTIAL` dans `.env.local`.

Ces identifiants sont lisibles dans le jeu publié : c'est un compte gratuit à quota. Si quelqu'un
en abuse, « Refresh Username, Password » dans le tableau de bord les change (puis mettre à jour
les variables GitHub). Sans ces variables, le jeu marche seulement entre deux appareils qui se
joignent directement.

## Compte et sauvegarde en ligne (Supabase)

Demande du joueur : garder sa progression en passant du téléphone à l'ordinateur, sans être
obligé d'avoir un compte pour jouer. Sans compte, rien ne change : la partie reste dans le
navigateur (`localStorage['pokhades-save']`). Avec un compte, elle suit le joueur partout.

**Côté joueur.** Écran titre → *Compte* (ou Échap → Réglages → Compte en pleine partie). Il tape
son e-mail, reçoit un code à 6 chiffres, le tape : c'est tout, pas de mot de passe. Tant qu'il
n'est pas connecté, un petit mot sous le menu propose de créer un compte. Il peut se
déconnecter (cet appareil seulement) ou supprimer son compte (e-mail et sauvegarde effacés du
serveur ; la partie reste sur l'appareil).

**Ce qu'on garde, rien de plus.** L'e-mail (dans Supabase Auth, pour envoyer le code) et une
ligne par joueur dans la table `saves` : la sauvegarde (le même JSON que le localStorage), un
numéro de version et la date d'écriture. Ni pseudo à part, ni appareil.

**Sécurité.** La clé « anon » (ou *publishable*) du projet est publique, dans le jeu. Ce qui
protège les données, ce sont les règles RLS de `supabase/schema.sql` : une requête ne lit et
n'écrit que la ligne de son propre jeton de connexion ; sans jeton, rien. Testé sur PostgreSQL
(lecture et écriture d'un autre compte refusées, accès anonyme refusé, taille bornée à 512 Ko,
suppression en cascade).

**La synchro (`src/net/cloud.ts`).** Chaque écriture de la sauvegarde part en ligne 4 secondes
après (une requête par rafale), et tout de suite quand on quitte la page. On n'écrit que
par-dessus la version qu'on a vue (`PATCH …?rev=eq.N`) : deux appareils ne s'écrasent jamais.
Au lancement, le jeu attend le serveur 4 secondes au plus (hors ligne, on joue tout de suite) :

| Ici depuis la dernière synchro | Sur le compte | Ce qui se passe |
|---|---|---|
| rien joué | a avancé | la partie du compte est reprise, sans question |
| a joué | n'a pas bougé | la partie d'ici est envoyée |
| a joué | a avancé | conflit : le joueur choisit (deux cartes résumées) |
| les deux identiques | | rien |

Après un envoi, le serveur ne renvoie que le numéro de version (`select=rev`) : le trafic sortant
est compté dans l'offre gratuite, pas l'entrant. Une partie ne redescend qu'au lancement, et
seulement si elle a changé ailleurs.

La partie écartée est gardée sur l'appareil (`pokhades-save-avant-compte`), jamais effacée. Un
conflit découvert en pleine partie s'annonce une fois (« Partie modifiée ailleurs ») et la
synchro s'arrête jusqu'au choix. Pas de bibliothèque `supabase-js` : sept `fetch`.

**Mise en place, une fois** (à faire par le propriétaire du jeu) :

1. Créer un compte et un projet gratuit sur <https://supabase.com> (région Europe). Un projet
   gratuit sans aucune activité pendant une semaine est mis en pause : on le relance depuis le
   tableau de bord.
2. *SQL Editor* : coller `supabase/schema.sql`, *Run*. Le script se relance sans casse.
3. *Authentication → Sign In / Providers* : laisser **Email** activé, couper le reste.
4. *Authentication → URL Configuration* : **Site URL** = `https://moonkeys.github.io/pokhades-web/` ;
   **Redirect URLs** : la même suivie de `**`, et `http://localhost:5173/**` (et le port du
   serveur de test). C'est là que ramène le lien de l'e-mail.
5. *Authentication → Emails → SMTP Settings* : brancher un service d'envoi (Brevo, Resend…).
   Le serveur d'e-mails intégré de Supabase est fait pour les tests : très peu d'envois par
   heure, et seulement vers les adresses de l'équipe du projet. Une fois branché, *Templates* :
   dans **Magic Link** et **Confirm signup**, ajouter le code, par exemple
   `Ton code Pokhades : {{ .Token }}` (Supabase refuse de toucher aux modèles sans SMTP).

   Sans code dans l'e-mail, le **lien** marche aussi : il ramène au jeu avec la session dans
   l'ancre de l'adresse (`#access_token=…`), que `linkLogin` prend au lancement puis efface. Sur
   téléphone, le lien peut s'ouvrir dans un autre navigateur que celui du jeu : le code est plus
   sûr.
6. *Project Settings → API* : copier l'adresse du projet (`https://xxxx.supabase.co`) et la clé
   publique (*anon* ou *publishable*, **jamais** la clé *service_role* ou *secret*).
7. GitHub : *Settings → Secrets and variables → Actions → Variables* : `SUPABASE_URL` et
   `SUPABASE_ANON_KEY`. Relancer le déploiement. En local : `VITE_SUPABASE_URL` et
   `VITE_SUPABASE_ANON_KEY` dans `.env.local`.

Sans ces variables, l'entrée *Compte* n'existe pas et le jeu est celui d'avant.

**Tester sans projet.** `node scripts/fake-supabase.mjs` imite Supabase en mémoire (le code de
connexion se lit sur `http://127.0.0.1:54321/__state`), puis la configuration `dev-cloud` de
`.claude/launch.json`. Deux « appareils » : `http://127.0.0.1:5177` et `http://localhost:5177`.
Vérifié ainsi : création du compte, reprise sur un second appareil, envoi automatique, conflit
au lancement et en pleine partie (dans les deux sens), parties identiques sans conflit, jeton
expiré renouvelé, lancement hors ligne, déconnexion, suppression du compte, écran sur téléphone.

## Notes de version illustrées

Demande du 26 novembre 2026 : « montrer des screenshots du jeu pour mieux visualiser les
nouveautés, mettre aussi les sprites de nouveaux objets ». Une section de note
(`src/data/patchnotes.ts`) porte des `images` : des **captures** (`kind: 'shot'`, sur toute la
largeur, légende dessous) et des **vignettes** (`kind: 'icon'`, en rangée : Pokémon, objets ;
`pixel: true` pour un sprite agrandi sans flou). `artIcons([['Florizarre', 3], …])` fait les
vignettes à partir des illustrations du jeu (`public/game/artwork`). Les images se chargent à
l'approche (`loading=lazy`) ; une image absente disparaît sans laisser de cadre vide.

**Les captures** viennent du vrai jeu, prises par `scripts/shoot.mjs` : il pilote un Chrome sans
fenêtre (profil neuf, la vraie sauvegarde n'est pas touchée), pose une sauvegarde de
démonstration, met chaque scène en place (`window.pokhades` sous `?debug`, dont `talk(poste)` et
`account()`), masque le panneau de test et les notifications, et écrit
`public/game/patchnotes/<scène>.webp` (1280 × 720, une soixantaine de Ko).

```
npm run dev
node scripts/shoot.mjs                    # toutes les scènes
node scripts/shoot.mjs pokedex-mega       # une seule
node scripts/shoot.mjs --url http://localhost:5175
```

Pour une nouveauté : ajouter une scène à `SCENES`, la lancer, regarder l'image, puis la citer
dans la note. Une note déjà publiée garde son texte ; on peut lui ajouter des images.

`pokhades.spawn(espèce, niveau, dx, dy)` fait apparaître un sauvage près du joueur : la scène
`faune-village` lance une run au Village par temps clair, met le joueur au centre de la place et
y pose quatre des nouvelles lignées. `--out DOSSIER` écrit des captures de contrôle ailleurs que
dans le jeu. Chrome sans fenêtre met jusqu'à une demi-minute à démarrer sur macOS.

## Icônes d'Essentials plutôt que des symboles

Retour du 26 novembre 2026 : pas de symboles dessinés hors de la DA, des sprites d'Essentials,
pixelisés. `src/ui/essicon.ts` (`essIcon`, `iconText`) remplace ◈ par le symbole Méga de
l'interface de combat (`UI/Battle/icon_mega.png`), ⚖ par le Poids Pouvoir (`POWERWEIGHT`) et le ✦
des Éclats de Champion par leur Comète (`COMETSHARD`) : Pokédex (coin des cartes, filtre, fiche),
hutte de Porygon (jauge d'équipe, cartes, puces, attaques lourdes), recrues, départ, HUD de la
Méga, bilan de run. Affichées à la hauteur du texte, sans flou (`img.ess-ico`). Les fichiers sont
dans la liste de `scripts/import-assets.ts`.

Puis tous les autres signes, chacun par un sprite qui a le bon sens dans les jeux (liste et raisons
en tête de `essicon.ts`) : portes des salles spéciales, grotte, météo, as et MVP, Débloqué,
Nuzlocke, talent, nature, provenance, contrats, exploits, Route Victoire, dons. Les légendaires
donateurs montrent leur icône de menu (`Graphics/Pokemon/Icons`, première des deux images,
`donorIcon`, recentrée par un décalage mesuré pour chaque espèce). Sur une planche de choix, le
joueur a retenu le VS des transitions de combat (Duel), le ruban doré (as, MVP) et le rocher
d'Éclate-Roc (grotte), et voulu des dessins en pixel art pour le chrono du Défi, la Horde (trois
silhouettes de Pikachu) et la météo. La météo est ombrée comme les objets des jeux DS : chaque forme
sur cinq tons éclairés d'en haut à gauche, contour de sa propre couleur assombrie (`paint` dans le
script). Un don duo montre ses deux légendaires l'un devant l'autre (`duoIcon`). `python3 scripts/pixel-icons.py` (Pillow) recadre les uns et
dessine les autres dans `public/game/assets/pixel/`, hors de la copie d'import. Scènes de contrôle
de l'outil de captures : `node scripts/shoot.mjs --out /tmp ctl-hud ctl-dons equipe`.

## Raretés des dons et fidélité des légendaires

Retour du 27 novembre 2026 : « des dons épiques et rares très vite ; il faudrait plus de communs,
une suite logique de plus en plus rare, et retrouver facilement un légendaire déjà rencontré, comme
Poséidon dans Hades ». Écart voulu avec `CombatArena._roll_boon_rarity` du jeu Godot.

- **Rareté** (`RARITY_CURVE`, `Boons.rollRarity`) : 87 % de Communs en début de run ; Rare et Épique
  montent par salle (+0,9 et +0,6 point) jusqu'à 42 % et 20 %. Une salle sans coup reçu ne monte
  une carte qu'une fois sur cinq, jamais jusqu'au Prismatique, qui se gagne en reprenant un don
  (un cran par reprise). Dette et le pacte de l'Autel gardent leur cran.
- **Fidélité** (`Boons.pickDonor`) : un légendaire qui a déjà donné revient trois fois plus souvent
  (`MET_WEIGHT`), et une run n'en réunit pas plus de quatre (`MAX_DONORS`, la règle des dieux de
  Hades) ; les portes l'annoncent déjà (le donateur est tiré à la génération des portes).
- **Banc** : `(await import('/src/debug/boonsim.ts')).simulate()` dans la console du serveur de dev
  (2 000 runs, un joueur qui prend toujours la carte la plus rare). Avant → après, dons pris :
  acte 1 9/29/42/20 % → 37/44/17/2 % (Commun/Rare/Épique/Prismatique), acte 4 0/4/54/42 % →
  7/26/43/24 % ; légendaires par run 7,3 → 4 ; part du premier rencontré 17 % → 29 %.
- **Pages des légendaires** (`meta/feats.ts`, groupe `dons`) : retour du même jour, « chez Xatu, une
  quête par légendaire qui se complète au fur et à mesure, il faut avoir tous ses dons ». Comme le
  Codex de Hades : `Save.boonsGot` note chaque don pris au moins une fois (et `__ult__<légendaire>`
  pour l'ultime), dans `claimBoon` (main.ts, `noteBoon`), qui annonce « Nouveau don · n / N ». Une
  page par légendaire (ses dons `solo` et son ultime ; 60 Baies, 2 Éclats, un Super Bonbon), les
  alliances (les dons duo) et le Panthéon (les dix pages). Une page n'apparaît qu'au premier don du
  légendaire ; le carnet liste ce qui manque. Les sauvegardes d'avant partent de zéro (rien
  n'était noté).
- **Revue de tous les dons** (même jour : « j'ai l'impression que plein de dons ne marchent pas, le
  gel par exemple ; à vérifier tous, et à équilibrer »). `Boons.fire` compte chaque déclenchement,
  et le banc `src/debug/boonbench.ts` (`(await import('/src/debug/boonbench.ts')).start()` puis
  `.table()`, dans la console de `?debug`) joue des combats réels avec chaque don seul, via le
  pilote de `debug/balance.ts` (option `boons`). Les dons à condition (gel puis Éclat, paralysie
  puis Réseau, K.O. pour Phénix, Souhait, Renaissance, Sacrifice, évolution pour Phénix Doré) ont
  été vérifiés dans des combats montés pour eux. Corrigé :
  - Souffle Gelé et Cauchemar se tirent avant Braises et Flamme Sacrée (qui brûlaient à coup sûr
    et les masquaient) et remplacent un statut moins fort (`BoonHooks.inflict`, `force`) ; Souffle
    Gelé passe à 20 % au Commun ; un champion gelé ou endormi par un don l'est moitié moins longtemps.
  - Dons de statistique : `step` × `RARITY_SCALE` (`statGain`), la reprise n'ajoute que l'écart.
  - Branchés : Empathie, Lien Psychique, Résurrection, Sacrifice (`TEAM_BOONS`, proposés à une
    équipe d'au moins deux), Ascension, Pluie d'Étoiles, Phénix Doré. Restent hors jeu Invocation et
    Conscience Collective.
  - Rembobinage : seulement si on avait plus de PV 3 s avant, toutes les 8 s (il jouait à chaque
    dash, qui n'avançait donc plus). Fortune remplit l'ultime (elle doublait Plumage). Braises
    (chance qui monte avec la rareté) et Ombre Portée (durée) prennent une valeur.
  - Moins forts : Transfert, Flamme Sacrée, Plumage, Sève (les salles se finissaient presque sans
    PV perdus), Continent (faille de 1,5 s au lieu de 4), Vide, Ascendant (plafond +60 %).
  - Un don `flag` déjà pris n'est plus reproposé (`Boons.usable`).
  Le banc est bruité (±15 % sur le temps, ±20 points de PV avec trois combats) : il sert à repérer
  un don muet ou un écart flagrant, pas à régler au pour cent.

## Un combat plus nerveux (8 décembre 2026)

Retour du 8 décembre 2026, après un essai de Poké Arena 2D (pokearena2d.com) : « j'aimerais bien
avoir un jeu avec un gameplay un peu plus nerveux », puis « très bien ce que tu proposes, il faut
aussi rendre notre gameplay plus nerveux ». Première étape (le ressenti) du plan proposé ; on n'a
repris de Poké Arena 2D que des idées de mécanique, pas de code. Suivront, si le joueur les veut :
la visée, le duel du gardien de la tour (choc de rayons, évolution en combat), l'économie de la tour.

- **Gel à l'impact selon le coup** (`combat.ts`, `hitEnemy`, `HITSTOP_*`) : avant, 45 ms à chaque
  coup du Pokémon joué, 90 ms au coup fatal. Maintenant de 35 ms (une égratignure) à 120 ms (un coup
  qui emporte un tiers des PV de la cible ou plus), 90 ms au moins pour un K.O. ; un rebond ou un
  écho (`extra`) ne gèle que 12 ms, sinon une chaîne figeait l'écran. Poké Arena 2D va de 35 à
  130 ms selon les dégâts.
- **Statuts par séries, plus au hasard** (`STATUS_BUILD`, `Combat.buildStatus`, `Actor.statusBuild`) :
  chaque coup d'un type compte pour son statut, et au dernier coup de la série, en moins de 4 s,
  le statut prend et s'annonce en gros à sa couleur (« BRÛLÉ ! », « PARALYSÉ ! »…,
  `CombatFx.number` reçoit un texte et une couleur). Trois coups pour Feu, Poison et Électrik,
  quatre pour la Glace, cinq pour Plante, Psy et Spectre : à peu près le rythme des anciennes
  chances (`STATUS_ROLL` de StatusFx.gd, 25 % pour le Feu…). Dans les deux sens : un sauvage qui
  enchaîne trois Flammèches brûle ; on voit venir la série, on peut en sortir d'un dash. Les dons
  qui imposent un statut (Braises, Souffle Gelé, Cauchemar) et les attaques à statut garanti ne
  changent pas.
- **Esquive parfaite** (`Combat.perfectDodge`, `Pokemon.sureCrit`, `Actor.dodgeStreak`) : un coup
  évité en plein dash par le Pokémon joué ralentit tout 0,45 s (pas ×0,35, `Combat.slowmo`, appliqué
  dans la boucle de `main.ts`), rend une charge de dash, rend le critique certain 1,5 s et affiche
  « PARFAIT ! » en or (« PARFAIT ×3 ! » en série, remise à zéro au premier coup encaissé). Une au
  plus toutes les 1,2 s : un dash à travers un groupe n'en donne qu'une. Le critique passe par
  `sureCrit` et non par un renforcement de critique, que le plafond de 60 % aurait bridé (et le HUD
  affichait « +2900 % CRIT »). Pas de ralenti chez un hôte en ligne : sa simulation fait aussi jouer
  ses invités, qui n'ont rien esquivé.
- **Des sauvages plus vifs** (`enemy.ts`, `WILD_SPEED`, `WILD_COOLDOWN`) : ils marchaient à
  3,4 cases/s contre 9,4 pour nous, et frappaient toutes les 1,8 s ; maintenant 4,3 cases/s et une
  attaque toutes les 1,6 s. L'anticipation (`WINDUP`, 0,32 s) ne change pas : on les voit toujours
  venir. Les Pokémon de champion et les as gardent leur pas et leurs recharges. Banc
  (`balance.fight`, Reptincel seul au niveau 24, salle 21) : 2 victoires sur 4 avant ; 1 sur 4 à
  1,35 s, 0 sur 6 à 1,45 s, 2 sur 6 en ne changeant que le pas, 1 sur 6 au réglage retenu. Le pilote
  n'esquive jamais en dash : un vrai joueur gagne plus, mais le jeu est un peu plus dur si l'on
  reste planté. Pas fait : des vagues moins nombreuses (les recrues se gagnent au nombre de K.O.).
- **Une recrue de la tour au niveau du meneur** (`main.ts`, `teamMember(…, atLeast)`) : elle
  arrivait à son niveau de départ alors que le meneur en avait pris en montant.
- Vu au banc : dans une salle à trois, les compagnons font environ quatre fois les dégâts du
  Pokémon joué. C'est l'argument de la visée et d'un joueur qui pèse plus (étape suivante).

## La visée dans la tour (8 décembre 2026)

Deuxième étape du plan « plus nerveux » (« tu peux passer à la suite, je testerai après ») : « le
physique frappe en arc devant soi, les spéciales deviennent de vrais tirs, cônes et pluies
annoncées, avec une aide qui attire le tir vers la cible ; au clavier, on vise dans la direction où
l'on regarde ; on l'essaie d'abord dans la tour ». Écart voulu avec TeamMember.gd, où le coup au
contact touchait tout le disque autour du Pokémon et le tir allait seul au plus proche.

- **Le sens visé** (`Combat.aimDx/aimDy`, `InputSample.ax/ay`) : le stick droit d'une manette, sinon
  le sens de la marche (flèches, stick tactile) ; à l'arrêt, on garde le dernier.
- **L'aide à la visée** (`Combat.assist`, `AIM_ASSIST`) : l'ennemi visible et à portée le plus
  proche de l'axe, à moins de 29° (un peu plus de près, son corps compte), attire le coup vers lui.
- **La forme du coup selon sa famille** (`Combat.aimPlan`, `data/movestyles.ts`) :
  - au contact, un arc de ±63° devant soi (`MELEE_ARC`) ; un ennemi collé (1,2 case) est touché
    même hors de l'arc ; Séisme et Explosion gardent tout le disque. Un croissant balaie l'arc
    (`MoveFx.swing`), qu'on touche ou non ;
  - un projectile (Ball'Ombre, Flammèche, salves, Méga-Sangsue) frappe le premier ennemi sur sa
    ligne et vole à 28 cases/s ; rien sur la ligne : il part dans le vide jusqu'au mur ;
  - un rayon (Laser Glace, Ultralaser) traverse tout ce qui est sur sa ligne, jusqu'au premier mur ;
  - un souffle (Lance-Flammes, ±26°) ou une onde (Surf, Mégaphone, ±40°) touche tout son cône, aux
    deux tiers de la portée (`CONE_REACH`) ;
  - une pluie (Tonnerre, Psyko, Tourbillon, Séisme spécial) se pose au sol, sur la cible attirée ou
    4,5 cases devant, se marque 0,28 s (`ZONE_DELAY`, bordée de sa couleur et non de rouge :
    `CombatFx.drawArea(…, hostile)`) et frappe ce qui s'y trouve encore (disque de 1,6 case, 1,9
    pour Séisme ; `Combat.resolveZone`).
  Le premier touché déclenche les dons (rebonds de Surtension, Écho) ; les suivants frappent en
  `extra` (ni on_hit, ni long gel). Les capacités de statut ne se visent pas.
- **Ce qu'on voit** (`Renderer.drawAim`) : la forme du coup choisi au sol, dans le sens visé, à la
  place de l'anneau de portée (dorée si prête, rouge sinon), et un anneau en quatre arcs aux pieds
  de la cible attirée (des crochets se cachaient sous le sprite). En entrant dans la tour, une
  notification « Ici, on vise » le dit.
- **Où** (`main.ts`, `combat.aimed`) : dans la tour du temple seulement, pour le Pokémon joué ; les
  compagnons frappent comme avant. `?visee` dans l'adresse, ou `pokhades.aimAll = true` sous
  `?debug`, l'allume dans toutes les runs. La tour ne se joue pas en ligne : rien à relayer.
- **Banc** (`balance.fight({…, aim: 'naive' | 'juste'})`, `Combat.aimAt`) : « naive », le pilote
  vise où il marche et garde ce sens à l'arrêt ; « juste », il vise l'ennemi le plus proche à chaque
  pas. Reptincel seul au niveau 24, salle 21, 16 combats chacun : dégâts par seconde 15,8 avant,
  14,2 en visant mal (−10 %), 17,2 en visant juste (+9 %) ; PV perdus par seconde 1,26, 1,31 et
  1,22. Pas de bonus de dégâts : bien viser paie déjà (les rayons, cônes et pluies touchent
  plusieurs ennemis), mal viser coûte un peu. Le pilote ne gagne aucun de ces combats, visée ou non.
- Pas fait : la visée à la souris (les flèches et Z Q S D prennent les deux mains), et la visée
  hors de la tour, à décider après l'essai.

## Le gardien de la tour : arène, choc des rayons, évolution (8 décembre 2026)

Troisième étape du plan « plus nerveux » (« yes enchaine please ») : « l'arène fermée qui
rétrécit, le choc des rayons, et l'évolution en plein combat qui reste jusqu'au sommet », pris à
Poké Arena 2D. Dans la tour du temple seulement (elle ne se joue pas en ligne : rien à relayer).

- **L'arène du gardien** (`Combat.closeArena`, `updateArena`, `CombatFx.drawArena`) : quand le
  gardien d'un étage paraît (`main.ts`, `spawnEnemy`, rôle `boss`), un cercle de 15 cases se pose
  sur le hall (`ARENA_R0`), voile violet au-dehors. 15 s plus tard (`ARENA_WAIT`), « L'arène se
  resserre ! » : il perd 0,3 case/s (`ARENA_SHRINK`) jusqu'à 5 (`ARENA_MIN`), le bord rose pulse.
  Dehors, un membre de l'équipe perd 8 % de ses PV max par seconde (`ARENA_BURN`, par demi-seconde ;
  ni dash ni Abri n'y font rien) ; les ennemis sont ramenés dedans. Le gardien à terre, l'arène
  tombe. Corrigé en route : le Pokémon du gardien se charge après coup, l'arène se levait aussitôt
  posée (on teste `!pokemon?.fainted`, pas `pokemon`).
- **Le choc des rayons** (`Combat.tryClash`, `updateClash`, `MoveFx.clash`) : une spéciale visée
  (tir, rayon, souffle ; pas une pluie) lancée vers le gardien (à 0,5 rad près, `CLASH_ANGLE`)
  pendant que son rayon ou son souffle couvre le joueur : les deux jets se heurtent, « CHOC ! ».
  Chacun est tenu en place 1,4 s au plus (`CLASH_TIME`), sans autre attaque ; le point de
  rencontre glisse toutes les 0,14 s (`CLASH_PULSE`) vers le plus faible, de 0,12 au plus
  (`CLASH_STEP`), avec des poussées critiques (×1,8) d'autant plus fréquentes qu'on a peu de PV
  (12 % à pleine vie, 47 % à vide). Le perdant prend le coup de l'autre, ×1,5 (`CLASH_MULT`) :
  « CHOC GAGNÉ ! » ou « CHOC PERDU… ».
  La force d'un jet : la puissance de l'attaque × son efficacité sur l'autre, ±25 % de chance au
  départ (`CLASH_LUCK`), pas les dégâts réels. Avec les dégâts, un légendaire de la tour gagnait
  presque toujours (simulé : à 0,8 de rapport, 18 % de victoires) ; avec la puissance, Laser Glace
  en fin de combo bat la Ball'Météo d'Ho-Oh (173 à 214 contre 50 à 59), et le gardien perd 23 à 24
  PV par choc gagné.
- **L'évolution en plein combat** (`main.ts`, `towerEvoGain`, `towerEvolve`, `Actor.towerEvo`,
  `Hud.setEvo`) : chaque membre qui peut encore évoluer remplit une jauge en frappant (pleine pour
  15 fois ses PV max infligés, `EVO_DEALT`), en encaissant (3 fois, `EVO_TAKEN`) et avec le temps
  de combat (1/150 par seconde, `EVO_PASSIVE`). Pleine : « Évolution prête », et F fait évoluer le
  Pokémon joué (avant la Méga, qui garde F sinon ; le bouton tactile passe de MÉGA à ÉVOL.), même
  sous le niveau d'évolution ; il se soigne de 30 % de ses PV max (`EVO_HEAL`, ajoutés à sa part
  d'avant). Un compagnon évolue seul. Évoli et ses semblables : l'écran d'évolution laisse choisir
  la forme (`evolutionScreen`, « Choisis sa forme »), la forme régionale du biome s'il y en a une.
  La forme tient jusqu'au sommet et ne se garde pas : la run suivante repart de la sauvegarde
  (`evolvedStart`), comme toute évolution en run. La jauge est au HUD, à la place du bouton Méga.
- Essayé sous `?debug` : Pikachu niveau 30 (au-dessus de la tour) remplit 45 % de sa jauge en 8 s ;
  F le fait passer Raichu, de 67 à 83 % de PV (jauge cachée ensuite : Raichu n'évolue plus) ;
  arène de 15 cases au gardien, 8,7 à 36 s, le joueur dehors brûle ; choc contre Électhor (ancienne
  force, perdu) et contre Ho-Oh (nouvelle, gagné). Pas de banc : le pilote ne vise pas le gardien et
  ne lance pas de choc.
- Pas fait : le choc et l'arène en ligne (la tour est hors ligne), la jauge pour un invité.

## La fureur du gardien : l'arène attaque (8 décembre 2026)

Retour du joueur, pendant la troisième étape : « dans la tour, je veux que des bouts de sol se
détruisent, des rochers qui volent et qui m'envoient des dégâts, des attaques vraiment puissantes
qui fassent vraiment combat de boss ; de l'eau qui tombe du ciel, le sol qui se remplit d'eau, des
typhons, des tornades, à esquiver ». Tant que l'arène du gardien tient, elle attaque en plus de lui
(`combat/fury.ts`, `GuardianFury`, branchée sur `Combat.update` et `Combat.drawStrikes`).

- **Le rythme** : premier danger 4 s après que l'arène se pose (`FURY_FIRST`), puis un toutes les
  7 s à pleine vie du gardien, 4,5 s à vide (`FURY_GAP_FULL`, `FURY_GAP_LOW`). Sous la moitié de
  ses PV (`FURY_RAGE`), « Ho-Oh entre en fureur ! » : un danger sur trois vient en double
  (`FURY_DOUBLE`). Rien ne part pendant un choc des rayons. Le gardien crie le nom du danger.
- **Pour tous les gardiens** :
  - l'éboulement : un rocher tombe du ciel sur chaque membre de l'équipe et trois au hasard
    (rayon 1,2 case, 1,3 s de préavis, puissance 50, Roche) ;
  - le sol cède : trois plaques (une sous le Pokémon joué) se fissurent 1,6 s, puis s'effondrent
    (puissance 45, Sol) en trous de 1,5 à 2,1 cases ouverts 10 s ; qui y met le pied tombe (10 %
    de ses PV max, sans esquive) et en est rejeté ; un dash passe par-dessus ; sept trous au plus ;
  - les rochers lancés : trois rochers se soulèvent à 6,5 cases de leur cible, dans un halo de la
    couleur du gardien, tremblent, puis filent tout droit à travers l'arène (bande de 1,5 case,
    puissance 55, Roche) ;
  - le typhon : deux colonnes qui naissent au bord, chassent le membre le plus proche (3,2 cases/s,
    virage limité : on les déborde en courant), aspirent dans un rayon de 3,5 cases, frappent toutes
    les 0,8 s (puissance 35) et recrachent de biais. Leur élément suit le gardien : tornade de feu
    (Sulfura, Ho-Oh), blizzard (Artikodin), typhon d'orage (Électhor), trombe (Lugia).
- **La signature** (le premier type du gardien qui en a une, tirée deux fois plus souvent) :
  - la grêle d'Artikodin : douze grêlons, trois sur l'équipe (puissance 35, Glace) ;
  - la foudre d'Électhor : cinq éclairs à 0,45 s d'écart, chacun posé là où est le Pokémon joué à
    cet instant, 0,8 s de préavis (puissance 50, Électrik) : il faut bouger sans arrêt ;
  - la pluie de feu de Sulfura et d'Ho-Oh : six boules de feu qui tombent en biais (puissance 55,
    Feu) ; le sol brûle 5 s où elles tombent (4 % des PV max par demi-seconde, sauf Feu) ;
  - le déluge de Lugia (Psy : le gardien des mers) : la pluie tombe, l'eau monte sur toute l'arène
    en 2,8 s, sauf trois îlots où courir (liseré vert, comme la grande attaque de l'as), puis frappe
    (puissance 80, Eau) et se retire.
- **Comment c'est fait** : chaque impact est une zone de champion (`Combat.enemyArea`, avec un type
  et une classe imposés par `opts`, et `hidden` quand la fureur dessine elle-même sa marque :
  fissures, eau). Le dash l'esquive, l'esquive parfaite y compte, les compagnons la fuient
  (`Combat.threatAt` demande aussi à la fureur : trous, feu, typhons). Les dégâts suivent les stats
  du gardien et le type du danger. Ce qui tombe du ciel est dessiné par-dessus les Pokémon
  (`MoveFx.fall`, `bolt`, `hurl`, `rain`), les trous, le feu et l'eau au sol (`drawGround`), les
  typhons triés avec les Pokémon (`extras`, dans `runExtras`). Les dégâts sans esquive (dehors de
  l'arène, chute, feu) passent par `Combat.burn`, qui fait aussi flasher le Pokémon. Le gardien à
  terre, tout s'efface.
- **Essayé** sous `?debug`, Pikachu niveau 30 immobile, gardiens niveau 21, chaque danger lancé à la
  main : fissures, trous, « Chute ! » et rejet ; pluie de feu et sol en feu ; typhons ; rochers
  soulevés autour de Pikachu ; déluge et îlots ; éclairs qui le suivent ; grêle ; fureur à 45 %.
  Les coups du gardien lui-même font 8 à 21 PV à ce Pikachu (61 PV max), sa grande attaque plus de
  61. Premières puissances trop fortes : un éclair (résisté) 23 à 25 PV, un rocher lancé 38, un
  rocher tombé 34 ; baissées d'un quart environ. Après : éclair 17 à 19 PV (28 à 31 %), typhon
  d'orage 12 à 14, grêlon 19, effondrement (Sol, super efficace) 26. L'eau du déluge virait au gris
  sur le sol brun de l'Automne : bleu plus franc. Pas de banc : le pilote ne joue pas la tour.
- Écart voulu avec les jeux, où le terrain ne bouge pas : l'esprit de Poké Arena 2D (arène fermée,
  boss qui sature l'écran), pour la tour seulement. Seule l'équipe du joueur subit les dangers.

## La visée accrochée (8 décembre 2026)

Retour du joueur après l'essai de la visée : « c'est compliqué de viser ; c'est rectiligne, quand
c'est tout droit c'est pas évident ; tu es obligé d'avancer ». Au clavier, le sens visé était celui
de la marche : pour toucher, il fallait marcher vers l'ennemi (et vers ses coups), et l'on ne
pouvait pas fuir en tirant. L'aide (29° autour de l'axe) ne rattrapait que les huit directions.

- **La cible accrochée** (`Combat.locked`, `updateLock`, `LOCK_SWITCH`) : le coup s'accroche à un
  ennemi visible à portée du coup choisi, le plus proche d'abord, et le garde tant qu'il est debout
  et à portée, même dans le dos : on fuit en tirant. En marchant, l'ennemi le plus dans l'axe de la
  marche (à moins de 46°) la prend s'il l'est nettement plus que la cible actuelle (0,15 rad
  d'écart, pour ne pas sauter d'une cible à l'autre). Plus de cible : la plus proche. Sans ennemi
  à portée, le coup part devant soi, comme avant.
- **Dans `aimPlan`** : la cible accrochée si ce coup-ci la porte ; sinon l'aide sur le sens visé ;
  sinon, au clavier, le plus proche à portée de ce coup (une capacité au contact porte moins loin
  que l'accroche, choisie sur la portée du coup sélectionné). La forme du coup reste orientée vers
  la cible : bien se placer paie toujours (un rayon, un cône ou un arc en touchent plusieurs).
- **Le stick droit d'une manette** garde la visée libre (l'aide seule), comme le pilote du banc
  (`aimAt`). La notification « Ici, on vise » dit le nouveau geste.
- **Banc** (Reptincel seul niveau 24, salle 21, 16 combats, le pilote « naive » qui marche sans
  viser) : 15,5 dégâts par seconde (14,2 avant, 15,8 sans visée, 17,2 en visant juste), 1,18 PV
  perdu par seconde (1,31 avant). Toujours aucune victoire du pilote, cinq combats à la limite de
  temps.
- Essayé sous `?debug` (trois sauvages figés autour de Pikachu) : au contact (portée 3,7), le plus
  proche à l'arrêt, puis Rattata en marchant vers lui, gardé en s'éloignant ; avec Éclair (8,3),
  Tiboudet en marchant vers le haut, et la pluie tombe sur lui.

## L'économie de la tour : règle du gardien, objets à double tranchant, potions (8 décembre 2026)

Quatrième et dernière étape du plan « un combat plus nerveux » (pris à Poké Arena 2D), lancée par
le joueur avec « on peut passer à l'étape 4 aussi ». Jusqu'ici, au palier, on prenait les trois
meilleurs objets sans hésiter, et rien ne se décidait en plein combat. Trois ajouts, pour qu'un
choix coûte quelque chose :

- **La règle du gardien** (`meta/temple.ts`, `TOWER_RULES`, `drawTowerRules`, `Run.templeRules`) :
  chaque étage a la sienne, tirée au départ, toutes différentes. **GÉANT** : 1,5 fois ses PV, 1,3
  fois sa taille (`Actor.sizeMult`, `Renderer.spriteScale`), 0,8 fois sa vitesse. **FURIE** : la
  fureur de l'arène dès le début (`GuardianFury.rage`), dangers 25 % plus serrés
  (`FURY_RULE_GAP`). **RAPIDE** : 1,4 fois sa vitesse, recharges ×0,7 (`Actor.cooldownMult`, lu par
  `Enemy.cooldown`). **FER** : Défense et Déf. Spé. ×1,5 (un tiers de dégâts en moins).
  **ESCORTE** : un mini-boss de plus dans la vague du gardien (`run/room.ts`, comme celui de la
  cinquième vague). Annoncée en arrivant à l'étage (« Règle du gardien : … »), redite par Roigada
  au palier d'en dessous (« Plus haut : … ») pour choisir ses objets en conséquence, et écrite sous
  la barre du gardien (« Gardien de l'étage N · RÈGLE »). Posée quand son Pokémon arrive
  (`applyTowerRule`, après le renfort des boss) ; le terrain de l'étage, lui, reste une surprise.
- **Les objets à double tranchant** (`TOWER_ITEMS`, champs `also`, `cost`, `drawback`) : un gain
  d'environ trois objets simples, payé d'une perte. **Bandeau Choix** (Attaque +30 %, Défense
  −20 %), **Lunettes Choix** (Atq. Spé. +30 %, Déf. Spé. −20 %), **Mouchoir Choix** (Vitesse +20 %,
  attaques −10 %), **Orbe Vie** (attaques +25 %, PV max −20 %), **Vive Griffe** (recharges −15 %,
  défenses −10 %), **Œuf Chance** (expérience +50 %, `TOWER_EGG_XP`, attaques −10 %). La
  contrepartie s'écrit en rouge sur l'invite du palier (`.shop-drawback`) et dans le message de
  l'objet pris. Comme les autres, pour toute l'équipe, recrues des paliers suivants comprises.
  Écarts voulus avec les jeux : le Bandeau Choix ne bloque pas sur une capacité (on en a quatre à
  enchaîner), l'Orbe Vie coûte des PV max plutôt que des PV à chaque coup, la Vive Griffe raccourcit
  les recharges (pas de tours ici).
- **Les potions de combat** (`TOWER_POTIONS_START` 1, `TOWER_POTIONS_MAX` 3, `TOWER_POTION_HEAL`
  40 %, `TOWER_POTION_WAIT` 5 s) : une au départ, une rendue par étage vaincu, deux de plus avec
  l'objet **Potions** du palier. Touche **X** (action `potion`, réglable dans les touches) : le
  Pokémon joué reprend 40 % de ses PV max, puis 5 s d'attente. Refusée (bourdon et mot au-dessus
  du Pokémon) sans potion, pendant l'attente ou à PV pleins ; rien sur un K.O. Un ruban vert sous
  le HUD du Pokémon (`Hud.setPotions`) : « Potion 2/3 — X », « Potion 2/3 · 4 s », « Plus de
  potion ». Sur mobile, un bouton vert **SOIN** au-dessus de l'ultime, visible quand une potion
  est prête (`input/touch.ts`). Seulement dans la tour.
- Essayé sous `?debug` : règles tirées et annoncées au départ ; FURIE (fureur allumée, `gapMult`
  0,75) ; GÉANT sur Sulfura (122 → 183 PV, taille 1,3, vitesse 0,8, barre « GÉANT ») ; ESCORTE (un
  Magmar de plus dans la vague du gardien) ; palier avec l'Orbe Vie (Attaque 1,15 → 1,44, PV max
  85 → 68, contrepartie en rouge) et les Potions (3/3) ; X à 31/35 PV (bue), puis sans potion
  (refusée) ; bouton SOIN sur mobile (+14 PV sur 35, puis caché). RAPIDE et FER : non vus en jeu.
- Pas fait : de bouton de potion à la manette ; les potions et les règles en ligne (invités) ;
  d'objet qui ne se prend qu'une fois (un Bandeau Choix pris deux fois cumule).

## Les boss de la tour, plus variés : mur de l'arène, chute, pics, Rayquaza (8 décembre 2026)

Retour du joueur après l'étape 4 : « pour le cercle : si tu fais une zone qui se rétrécit, mais qui
ne bouge plus une fois rétrécie, tu peux faire, si c'est un Pokémon électrique, un champ électrique
qui touche l'extérieur : ça fait perdre des dégâts et ça fait reculer le Pokémon s'il touche. De
l'eau avec des typhons pour le Pokémon eau, de la lave pour Pokémon feu, en fonction des types. » ;
« le Lugia était pas très bien animé, on va peut-être changer de Pokémon de fin ; encore un peu plus
de suspense » ; « le trou : c'est pas une chute, c'est juste tu peux plus y aller ; ou tu tombes » ;
« des pics à des endroits, des pièges, qui peuvent être détruits si on tape dessus ». Puis : « on a
encore de quoi rendre les boss plus originaux et plus diversifiés ».

- **Le mur de l'arène** (`combat/arenawall.ts`, `Combat.touchWall`) : le cercle rose, dont le dehors
  brûlait (8 % des PV par seconde), devient un mur à l'élément du gardien, qui prend tout le dehors.
  Champ électrique d'Électhor (éclairs qui zèbrent le dehors, bord jaune qui crépite), lave de
  Sulfura et d'Ho-Oh (croûte, lueur, bulles qui crèvent), glace d'Artikodin (pics de glace dressés),
  Courant-Delta de Rayquaza (traînées de vent qui tournent, typhons qui font le tour), eaux en furie
  pour un gardien Eau (courant et typhons), rochers pour les autres. Choisi au premier type qui en a
  un (`wallStyle`), annoncé à la fermeture (« Un champ électrique ferme l'arène ! »). Le toucher (à
  moins de 0,4 case du bord, `WALL_BODY`) coûte 8 % des PV max (`WALL_SHARE`, au plus toutes les
  0,6 s) et rejette à 11 cases/s vers le centre (`WALL_PUSH`) ; on ne passe pas, même en dash.
  L'arène se resserre toujours (15 s d'attente, 0,3 case/s, 5 cases au plus serré) puis ne bouge
  plus ; le mur pousse devant lui. Les compagnons s'en écartent (`Combat.threatAt`).
- **Les trous où l'on tombe** (`combat/fury.ts`, `Actor.fall`, `FALL_*`) : y mettre le pied (sans
  dash) fait tomber pour de bon. Le Pokémon glisse vers le fond en rapetissant (`renderer.ts`), sans
  commande ni coup possible pendant 0,6 s, puis remonte au bord du côté d'où il venait (`rim`, à 0,9
  case du trou, hors d'un autre trou, dans l'arène) avec 15 % de ses PV max en moins. Avant, il était
  seulement rejeté (10 %) : ça ne se lisait pas comme une chute.
- **Les pics** (`SPIKE_*`) : des plaques de métal d'où jaillissent cinq pointes, en cycle (1,7 s
  rentrées, 0,7 s de préavis où elles dépassent et où la plaque clignote en rouge, 1,1 s dressées).
  Dressées, elles piquent qui est dessus (Acier, physique, puissance 45, esquivable au dash) et le
  repoussent. Trois à la fermeture de l'arène ; le gardien en plante d'autres près de l'équipe (un
  nouveau danger, « Pics ! », neuf au plus). Deux coups les brisent (`GuardianFury.smash`) : l'arc au
  contact, le tir (le premier sur sa route), le rayon, le souffle et la pluie les touchent ; sans
  ennemi à portée, le coup vise le pic le plus proche (`nearSpike`, dans `aimPlan`). L'arène qui se
  resserre les fait s'effriter.
- **Rayquaza au sommet** (`meta/temple.ts`) : Lugia n'a que deux images d'attente et deux de marche
  dans SpriteCollab ; Rayquaza en a douze de marche et une attaque de 176 px de large, et il règne
  sur une tour dans les jeux (le Pilier Céleste). Il ne s'obtient nulle part ailleurs. Sa signature :
  le **Draco-Météore** (`draco` : sept boules d'énergie bleu-violet, Dragon, puissance 60, sur
  l'équipe et autour), et un ouragan pour typhon. Lugia, déjà battu dans une sauvegarde, reste
  recruté ; le déluge reste pour un futur gardien Eau ou Psy. Le hall s'appelle « Le sommet ».
- **Plus de suspense** (`run/room.ts`, `FINAL_ENTRANCE` ; `main.ts`, `finalEntrance` ;
  `MoveFx.skyShadow`) : la dernière vague du sommet ne s'annonce pas. Le ciel s'assombrit
  (« Le ciel s'assombrit… »), une longue ombre de serpent passe sur le Pokémon joué, puis repasse ;
  deux cris de plus en plus proches, le sol qui tremble de plus en plus ; son nom (« Le maître du
  sommet ») ; l'ombre se resserre au centre et il s'y pose, sans Poké Ball, 4,2 s après. Le sommet est
  plongé dans un ciel d'orage (`HALL_AMBIANCE` : pénombre qui allume les torches, bords noirs). Sa
  règle s'annonce sans le nommer (« Le maître du sommet… »), et l'écran de Roigada garde son « ? »
  tant qu'on ne l'a pas affronté.
- Essayé sous `?debug` (avec `pokhades.step`, le panneau ne dessinant que deux images par seconde) :
  le champ d'Électhor touché (−5 PV sur 61, rejeté d'une case) ; un pic brisé en deux Double Pied ;
  Pikachu tombé dans un trou ouvert sous lui (remonté à 2,6 cases du centre, −9 PV) ; la lave de
  Sulfura, la glace d'Artikodin ; l'entrée de Rayquaza de bout en bout (ombre, nom, atterrissage,
  niveau 61, Draco-Ascension, Vol, Dracogriffe, Lame d'Air, Mégaphone, Mâchouille), et son mur de
  vent. Pas joué en temps réel : le rythme de l'entrée et des pics est à juger.
- Pas fait : d'autres pièges (le joueur en a ouvert la porte : « on a encore de quoi rendre les boss
  plus originaux ») ; le mur et les pics en ligne (invités).

## Le dehors de l'arène en vraies tuiles (8 décembre 2026)

Retour du joueur sur le mur de l'arène : « quand c'est de la lave, tu mets vraiment les sprites de
lave qu'on a ; pour l'eau, avec les tornades, tu mets vraiment les sprites d'eau, et les ronds un peu
plus gros. […] Dans la délimitation du rond, là où on peut être, de l'arène qui s'est rétrécie, t'as
mis des espèces de ronds tout moches : tu mets un truc plus crédible. »

- **Le terrain du jeu** (`render/arenaterrain.ts`, `TERRAIN` dans `combat/arenawall.ts`) : le voile
  brun de la lave, sa rangée de ronds sombres et ses bulles disparaissent. Les cases dont le centre
  sort du cercle (à 0,15 case près, `TERRAIN_INSET`) prennent les tuiles du jeu, bordées comme un lac
  des cartes (`blobTile`) : la lave du Volcan et sa berge rocheuse, avec des halos qui respirent et
  des flammèches ; l'eau des mares et sa berge de terre, avec ses reflets ; la glace de la Montagne
  glacée, hérissée de ses cristaux sur la berge (sans eux, elle se lisait comme un sol où glisser) ;
  le massif de roche des grottes, semé de rochers (sans eux, un sol de terre). L'arène devient une
  île. Le champ électrique et le Courant-Delta, qui ne sont pas des terrains, restent en cercle.
- **Les typhons des eaux en furie** sont plus gros (×1,15 au lieu de ×0,75) et tournent au large de
  la berge, à deux cases.
- Le contact reste au cercle (`Combat.touchWall`) : relevé sur 120 directions, le Pokémon s'arrête
  en moyenne pile au bord de la berge (de −0,55 à +0,65 case selon l'escalier des cases). Plus rien
  ne pousse dehors : fleurs, touffes et herbe haute que le terrain couvre ne se dessinent plus.
- Les cases se dessinent dans un calque à la taille de la carte, seulement quand elles changent et
  qu'elles sont à l'écran : moins d'un dixième de milliseconde par image.
- Essayé sous `?debug` : la lave de Sulfura, la glace d'Artikodin, l'eau d'un Tortank gardien, la
  roche d'un Onix, et le champ d'Électhor, inchangé. Aucune erreur dans la console.

## Les pics en stalagmites d'Essentials (8 décembre 2026)

Question du joueur : « parmi les sprites, il y a des trucs que tu peux récupérer pour créer les
pièges, non ? » Oui : les plaques de métal et leurs pointes, dessinées à la main, font place aux
stalagmites des grottes de Pokémon Essentials.

- **Ce qu'on a trouvé** en passant les planches en revue : `Caves.png` (Essentials, dans le dossier
  du projet Godot) a, pour chaque grotte, une colonne de rochers : un gros rocher, une stalagmite de
  deux cases (pointe et corps) et ses éboulis. Roche brune, glace, roche moussue, roche grise. Le
  grand tileset n'a pas de pics. Autres pièges possibles, pas encore utilisés : la barrière
  électrique à poteaux de `Gyms interior.png` (rangées 30-35), ses dalles à flèches (rangée 102-106,
  colonne 7 : des tapis qui poussent), les trous de grotte de `Caves.png` (une case, sol autour
  opaque), le rocher dans la lave du grand tileset (colonnes 30-31, rangées 37-38 : un évent).
- **L'import** (`scripts/import-assets.ts`, `ESSENTIALS_SHEETS.caves`, `ESSENTIALS_BLOCKS`) :
  `Caves.png` est recopié dans `public/game/assets/essentials/tilesets/`, et l'atlas en reprend les
  quatre blocs de 2 × 2 cases, réduits de moitié, dans des cases vides (colonnes 130-137, rangées
  9-10). `STALAGMITES` (`world/tiles.ts`) nomme pointe, corps et éboulis de chaque roche.
- **Le piège** (`combat/fury.ts`, `drawSpikes`) : trois stalagmites, une derrière, deux devant (un
  massif d'environ deux cases). Rentrées, leurs pointes affleurent (`SPIKE_REST`, 38 % de leur
  hauteur) avec une ombre au pied : on voit où est le piège. Au préavis, elles sortent à moitié en
  tremblant ; puis elles jaillissent. Fêlé, la stalagmite de devant à droite est tombée en éboulis ;
  brisé, il en reste trois tas qui s'effacent en 1,6 s (`RUBBLE_TIME`). Un coup reçu les éclaire.
- **La roche de l'étage** (`STONE_OF`) : glace à l'étage de la Montagne glacée, roche moussue dans la
  Prairie, roche brune au Volcan et en Automne, grise ailleurs (le sommet). Les pics de glace piquent
  en Glace, les autres en Roche (c'était de l'Acier) ; même puissance (45, physique).
- Essayé sous `?debug`, la boucle du jeu figée pour regarder de près : les quatre roches, rentrées,
  au préavis, dressées, fêlées, puis brisées (deux coups sur trois pièges : trois tas d'éboulis,
  partis 2 s après). Aucune erreur dans la console.

## Les habitats du vallon (8 décembre 2026)

Demande du joueur : « des zones qui sont archétypes de chaque type de Pokémon […] on les achète au
charpentier, et quand on les débloque, ça donne des bonus de départ aux Pokémon du type associé. Et
un Pokémon de double type, si on a les deux zones correspondantes, ça fait un double bonus. »

- **Les dix-huit habitats** (`meta/habitats.ts`, `HABITATS`) : un par type, chacun avec son nom, sa
  carte et sa réplique d'habitant. Pâturage, Jardin, Tatami, Mare, Banquise, Perchoir, Fontaine,
  Sanctuaire, Grotte au nord ; Sous-bois, Dune, Éboulis, Marais, Coulée de lave, Centrale, Forge,
  Cimetière, Nid du dragon au sud.
- **Le bonus** : chaque habitat bâti donne `HABITAT_LEVELS` (2) niveaux de départ aux Pokémon de son
  type ; un Pokémon à deux types en gagne 4 si ses deux habitats sont bâtis. C'est `startLevel`
  (`meta/save.ts`) qui l'ajoute, comme le Super Bonbon et l'entraînement : il se voit partout où le
  niveau s'affiche (équipe, départ, run). Les types viennent de `src/data/types.json`, tiré des
  fiches PokéAPI par `scripts/build-types.ts` (516 espèces et formes) : on les lit sans attendre le
  chargement d'une fiche.
- **Le prix** (`habitatCost`) : bois, pierre et vivres, 8 / 6 / 4 pour le premier, +2 de chaque à
  chaque nouvel habitat (42 / 40 / 38 pour le dernier). Une fois tout le camp bâti, les ressources
  des coffres et des missions ont enfin de quoi servir.
- **Chez Charpenti** (`ui/campscreen.ts`, `renderHabitats`) : un onglet « Habitats n / 18 » à côté des
  chantiers. Les cartes à bâtir d'abord, celles des types de l'équipe en tête, avec le nombre de
  membres qui en profiteraient. Sur la fiche d'un membre, une pastille « ⌂ +2 » (ou +4) dit d'où
  vient son bonus.
- **Le vallon** (`run/camp.ts`, `VALLEY`, `buildValley`, `decorateHabitat` ; agrandi le soir même,
  voir « Le vallon, en grand ») : la carte du camp descend de 66 à 88 rangées (`CAMP_H`, `generate.ts`), le lac et tout le camp gardent leur place
  (`CAMP_LAKE`). Au premier habitat bâti, une prairie s'ouvre au sud du lac, et deux sentiers de
  terre y descendent de part et d'autre de l'eau jusqu'à une promenade entre deux rangées de neuf
  parcelles. Une parcelle pas encore bâtie a son panneau. Chaque habitat est fait des tuiles et des
  objets du jeu : la mare a sa vraie eau et ses nénuphars, la coulée de lave, le marais et le nid
  du dragon leurs blobs bordés, le Tatami la salle du Dojo et deux nattes, la Fontaine la fontaine
  du camp, la Centrale deux lampadaires allumés la nuit.
- **Les habitants** : chaque habitat loge deux libérés de son type, les derniers venus d'abord, en
  plus des libérés du camp. Ceux qui nagent ne vont qu'à la Mare, où ils barbotent ; au Tatami, ils
  frappent un mannequin comme au terrain d'entraînement. Ils parlent de leur habitat avant leurs
  propres répliques.
- **En ligne** : l'hôte envoie ses habitats avec son camp (`net/net.ts`, message `camp`) ; les
  invités voient son vallon, et gardent leurs propres bonus.
- Essayé sous `?debug` : les dix-huit décors bâtis (vue de toute la carte), l'achat (ressources
  prises, prix suivant à 10 / 8 / 6, camp rebâti, notification), Pikachu de N.10 à N.12 avec la
  Centrale, la pastille de sa fiche ; `habitatLevels` rend 4 pour Léviator (Eau et Vol) avec la
  Mare et le Perchoir, 2 avec la Mare seule. La Centrale de nuit, en jeu. Aucune erreur dans la
  console.

## Le vallon, en grand : du froid au feu (8 décembre 2026)

Retour du joueur, le soir même : « je veux que la zone au sud soit plus large […] et que chaque zone
de Pokémon par type soit plus grande. Et qu'on puisse en retrouver un Pokémon ou deux qui traînent,
voire trois […] avec des paillasses pour dormir […] Parce que sinon, on comprend pas trop. » Et :
« la zone en lave tout à droite, la zone en glace tout à gauche, tu traverses un désert entre temps,
après tu traverses des champs électriques […] un marécage, avec les effets […] les hautes herbes,
pour la prairie, le marécage avec le sable boueux ». Sur la Grotte : « on a l'impression qu'on peut
rentrer, mais en fait, on peut pas rentrer. Ou sinon, tu fais une espèce de falaise un peu mieux
foutue ».

- **Une carte plus grande** (`world/generate.ts`, `CAMP_W`, `CAMP_H`) : 104 colonnes sur 108 rangées
  (88 sur 88 avant). Le camp et le lac gardent leur place : tout se compte depuis le centre et
  `CAMP_LAKE`.
- **Une grille de six sur trois** (`run/camp.ts`, `VALLEY`, `habitatCell`) : six colonnes de 16
  tuiles, trois rangées d'environ 10,5. Deux promenades passent entre les rangées, trois liaisons
  les relient (à gauche, au milieu, à droite), et les deux sentiers du camp descendent sur la
  première. Chaque parcelle est une clairière arrondie taillée dans la forêt (une superellipse,
  `Pocket.p`) ; une parcelle pas encore bâtie reste de la forêt, avec son panneau au bord de la
  promenade.
- **Du froid au feu** (`meta/habitats.ts`, l'ordre de `HABITATS` suit la grille) : chaque rangée va
  du froid, à l'ouest, au chaud, à l'est. La rangée du milieu est la traversée : Banquise, Pâturage
  (hautes herbes), Marais (boue), Dune (désert), Centrale (champs électriques), Coulée de lave. Au
  nord : Perchoir (un piton enneigé), Mare, Sous-bois, Jardin, Forge, Tatami. Au sud : Sanctuaire,
  Fontaine, Cimetière, Éboulis, Falaise, Nid du dragon.
- **Un sol et une ambiance par habitat** (`decorateHabitat`, `ZONE_LOOK`) : neige, glace, sable,
  boue, terre sèche, dalles, gravier ou cailloux sombres, faits des vraies tuiles de terrain
  (`world.decals`), et les hautes herbes du jeu au Pâturage et au Sous-bois (`world.tallGrass`). Par
  dessus, une teinte (`AmbientZone`, `world.zones`, en dégradé radial) et des particules qui ne
  tombent que sur la parcelle : neige, sable, pollen, lucioles, braises, et quatre nouvelles sortes
  (`render/particles.ts`) : les étincelles (brèves, elles luisent), les bulles (elles montent et
  crèvent), les feux follets (ils luisent violet) et les pétales (roses, poussés du bord).
- **Des paillasses et des habitants** : chaque habitat a deux ou trois paillasses de foin (la paille
  d'Essentials, 3 sur 3), et deux ou trois habitants. Les libérés du type d'abord (jusqu'à trois),
  puis des Pokémon sauvages du type, de passage (`Habitat.visitors`, des espèces qui ont leurs
  planches PMD). Le premier et le troisième dorment sur leur paillasse ; les nageurs barbotent dans
  la Mare, les combattants frappent les mannequins du Tatami, les autres flânent sur la parcelle.
  Un visiteur dit ses propres répliques s'il en a, sinon une des trois du vallon (`VISITOR_LINES`).
- **La Falaise plutôt que la Grotte** : l'habitat Ténèbres n'a plus d'entrée de grotte où l'on ne
  peut pas entrer. C'est une haute falaise : un plateau de roche, deux rangées de paroi
  (`world.faces`, des tranches de la tuile de bord, dessinées comme la falaise des salles), des
  arbres sombres au sommet et les paillasses à son pied. Le piton du Perchoir, le rocher de la
  Banquise, les pans de l'Éboulis et le plateau du Nid du dragon ont aussi leur paroi.
- **Des décors revus** : la Coulée de lave sur des cailloux sombres (la terre se confondait avec le
  sentier), le Cimetière avec des stèles (les gargouilles de l'Autel : le tileset n'a pas de
  tombes), le Sanctuaire avec un cristal violet sur la dalle de l'Autel, le Tatami avec une
  paillasse de chaque côté de la salle. Charpenti dit où est le froid et où est la lave.
- Essayé sous `?debug`, sur une sauvegarde aux dix-huit habitats bâtis et un seul Pokémon (tout le
  vallon est donc peuplé de visiteurs) : la carte entière, parcelle par parcelle ; en jeu, de nuit,
  la Dune et la Centrale (sable, étincelles, lampadaires), le Pâturage (hautes herbes, deux
  dormeurs sur leur paillasse, un flâneur), le Marais. 56 habitants, 2118 objets, le camp bâti en 152 ms, aucune erreur dans la
  console.

## Les vraies planches chromatiques (9 décembre 2026)

Les chromatiques se repeignent au chargement par une table « couleur normale → couleur
chromatique » (`src/data/shiny.json`). Chez treize espèces, la table trahit la version
officielle : une même couleur y prend deux teintes selon la zone (Carabaffe, Aquali, Empiflor,
Magnéton…), ou la planche chromatique est redessinée (Félinferno). Pour elles seules,
`scripts/import-shiny.ts` livre les vraies planches de SpriteCollab dans
`public/game/data/pmd/NNNN/shiny/` (101 planches, 1,6 Mo), seulement celles qui ont les mêmes
dimensions que les nôtres, et leur liste dans `src/data/shiny-sheets.json`. `loadSheet`
(`assets/pmd.ts`) charge ces planches à la place du repeint ; une planche absente se repeint comme
avant. Reste Mateloutre (502), dont la chromatique n'a pas les mêmes dimensions (teinte tournée).

## Deux lignées et des éboulis (9 décembre 2026)

- **Vipélierre, Lianaja, Majaspic** (Automne) et **Tylton, Altaria** (Montagne glacée) : les
  deux candidates notées dans `A-FAIRE.md`, complètes chez SpriteCollab. Évolutions aux niveaux
  des jeux (`data/evolutions.ts` : 17, 36 ; 35), placées dans la faune après les espèces déjà
  là (on les croise à partir de la troisième salle d'un acte). Vipélierre a déjà Engrais
  (`PINCH`, les starters) ; Tylton et Altaria prennent Médic Nature. Leurs chromatiques
  (`shiny.json`, illustrations) et la Méga-Altaria (10067) viennent avec, et leurs cris
  d'Essentials (`audio/cries/`).
- **Les éboulis de l'éboulement** (`combat/fury.ts`, `ROCK_RUBBLE`) : chaque rocher qui tombe
  laisse au sol, 6 s, les pierres des pics brisés, à la roche de l'étage (mousse en Prairie,
  glace en Montagne glacée…). Du décor : on y marche.

## Souvenirs, tour et plan du Repaire (9 décembre 2026)

Un lot pris dans les « À voir » et « Pas fait » de `A-FAIRE.md`.

- **Les souvenirs des légendaires** (`Save.keepsake`, `Boons.keepsake`), comme les gages de Hades :
  une page de légendaire réclamée chez Xatu débloque son souvenir ; on le choisit au carnet de Xatu
  (et sur l'écran de départ de l'hôte en ligne : `CampScreen.keepsakes`). Tant que son légendaire
  n'a pas donné, ses portes passent avant les autres (`pickDonor`) et ses cartes sont au moins Rares
  (`offer`) ; son premier don pris, la run reprend son cours (`keepsakeDone`). Pas dans la tour, ni
  chez un invité.
- **Invocation** (`psy_summon`, `SUMMON_RANKS`, `main.ts`, `summonAlly`) : un mercenaire de la
  boutique, gratuit et sans solde, dont le rang suit la rareté (Éclaireur, Vétéran, Champion
  Sauvage, +2 niveaux au Prismatique). Une fois par run, pas en ligne, ni l'équipe pleine
  (`Boons.summonOk`).
- **Conscience Collective** (`psy_hivemind`), repensée pour l'équipe : le dernier ennemi touché par
  le Pokémon mené (`BoonHooks.focus`) attire ses compagnons (`CompanionBrain.pickTarget`, −8 au
  score) qui le frappent plus fort (`companionMult(target)`, 25 % au Commun). Don d'équipe
  (`TEAM_BOONS`). Plus aucun don `solo: false`.
- **Des dons `flag` qui gagnent une valeur** : Nerf à Vif, Traînée et Verglas posent trois petites
  nappes le long du dash (`TRAIL_AT`), qui durent la valeur du don (2 s, 2 s, 1,5 s au Commun) :
  paralysie, brûlure et petits dégâts, ralentissement (le statut d'une nappe : `Zone.status`). Dette
  vaut ×2 au Commun, ×1,7, ×1,55, ×1,4 (`debtMult`). Les cartes disent « sillage de 2,8 s »,
  « coups encaissés ×1,7 ». La carte de l'Orage disait « 8 s × l'échelle » alors qu'il frappe toutes
  les 8 s ÷ l'échelle : corrigé, avec des décimales à la française.
- **La tour** (`meta/temple.ts`) :
  - Restes, Grelot Coque et Baie Sitrus à partir du deuxième palier (`minFloor`), une fois chacun
    (`unique`) ; effets dans `BoonHooks` (`towerRegen` : 1 % des PV max par seconde après 2 s sans
    coup ; `towerLeech` : 12 % des dégâts portés ; `towerSitrus` : 35 % sous un tiers des PV, une
    fois par étage), valables même sans aucun don.
  - Un objet à double tranchant pris ne revient plus (`towerItemUnique`, `drawTowerItems(…, had,
    floor)`) : un Bandeau Choix ne se cumule plus.
  - L'équipe du Repaire épuisée, des volontaires de la rébellion (hors équipe) complètent l'offre
    de recrues.
  - À la manette : potion à la gâchette gauche, évolution ou Méga au clic du stick gauche
    (`input.ts`, `PAD_POTION`, `PAD_MEGA`).
- **Le plan du Repaire** (`ui/journal.ts`, `CampPlan` ; `Renderer.plan` ; `Camp.planMarks`) : le
  panneau du plan a un second onglet (Tab), la carte du camp en réduction (son sol cuit et ses
  décors, les vraies tuiles), recadrée sur ce qu'on parcourt à pied ; les gardiens à leur poste, le
  feu, les passeurs, les habitats bâtis à la couleur de leur type, et « Toi ».
- **La mare de Surf** (`RoomDirector.surfPools`) : une porte gardée par Surf est barrée d'une mare
  en tuiles (`BLOB.pond`) posée dans les décors de sol, recuits après `start`. Chez un invité en
  ligne, la bande dessinée reste.
- Essayé sous `?debug` : les tirages de la tour (pas d'objet rare au premier palier, un Bandeau pris
  ne revient pas), les recrues volontaires, la Baie Sitrus et les Restes, le Grelot Coque ; le
  souvenir de Mew (portes et cartes Rares) ; Conscience Collective (×1,6 au Prismatique sur la
  cible) ; un combat de champion avec les sillages ; la mare de Surf ; le plan du Repaire, petit et
  tout bâti. `tsc` et `vite build` passent.

## Le passeur du vallon (9 décembre 2026)

Suite du vallon : ce qui restait « pas fait » le 8 décembre.

- **Le passeur** (`run/camp.ts`, `Camp.ferries`, `crossing`) : dès le premier habitat bâti, un
  Lokhlass attend sur la rive nord du lac (au pied de l'échelle du ponton s'il est bâti, sinon au
  bord de l'eau, avec un panneau), et un autre sur la rive sud, à l'est de l'île du temple. Se tenir
  sur sa rive (`FERRY_REACH`) affiche « [E] Lokhlass — Traverser vers le vallon » ; E fait tomber un
  voile (`Camp.fade`, que main.ts ajoute au sien), pose le joueur sur l'autre rive, puis le relève
  (`CROSS_FADE`, `CROSS_HOLD`). Un sentier (`VALLEY.landing`) descend du débarcadère sud tout droit à
  la première promenade, entre le Jardin et la Forge, avec une petite clairière au bord de l'eau.
- **Des visiteurs qui font la navette** : entre deux habitats bâtis voisins d'une même rangée, un
  sauvage du premier sur deux (six au plus, `VALLEY_ROAMERS`) va de l'un à l'autre par la
  promenade, comme le porteur d'eau (`Talker.errand`), et s'attarde à chaque bout.
- **Des tombes et un sol de cendre** (`world/tiles.ts`, `GRAVES`, `GROUND.ash`) : pas de dessin à la
  main, mais deux stèles gravées du tileset (la bleue et la grise à plaque dorée) et le terrain gris
  moucheté d'Outside.png d'Essentials, recopié dans une case libre de l'atlas. Le Cimetière a deux
  rangées de tombes sur la cendre, deux gargouilles qui les gardent ; la Coulée de lave est sur la
  cendre plutôt que sur des cailloux sombres.
- **Le plan du vallon** (`ui/campscreen.ts`, `valleyPlan`) : chez Charpenti, l'onglet des habitats
  montre la grille de six sur trois sous le lac, le froid à gauche, la lave à droite ; les habitats
  bâtis à la couleur de leur type.
- **Debug** : `pokhades.step(n)` dessine aussi une image (`startLoop` rend la fonction de rendu),
  pour regarder le jeu quand le navigateur ne cadence plus l'affichage.
- Essayé sous `?debug` : la traversée dans les deux sens (voile, arrivée tournée vers le camp ou
  vers le vallon), avec et sans ponton ; le Cimetière et la Coulée de lave ; six visiteurs qui
  alternent entre leurs deux habitats en une minute de jeu ; le plan avec cinq habitats bâtis.
  Aucune erreur dans la console, `tsc` et `vite build` passent.

## Les spectres ligotent, les arches remontent (18 décembre 2026)

Retour du joueur sur le portail et la carte.

- **Ligoté** (`GhostTrial.grab`, `struggle`, `drawLinks`) : un spectre qui touche ne blesse plus, il tient. On ne bouge plus ; chaque touche ou
  direction de plus desserre les liens (`raw`, les commandes telles quelles). `HOLD` secondes pour `STRUGGLE` touches, `TIGHTER` de plus à
  chaque prise ; trop tard, un cœur. Dans le dos et tout près, ils se jettent (`LUNGE`), et marchent plus vite (`PACE`). Aucune planche PMD
  n'a de pose ligotée : « Hurt », et trois anneaux de brume au pixel, la moitié du fond derrière le Pokémon.
- **Les feux follets** filent deux fois en crochet, puis s'essoufflent ; un dash les prend en vol. Gerbe, onde au sol et « plouf »
  (`plouf`, `wash`, `drawWash`), aussi pour les âmes. La mission reste à faire une seule fois (`Save.trials.ghost`).
- **L'arche des Ténèbres** monte de quatre cases, au fond du plateau, avec l'urne et les brasiers : l'allée est libre. **Celle du Cimetière**
  monte de trois, contre la grille. Leurs pieds barrent sur toute leur épaisseur : on marchait dessus.
- **Le couloir** entre la Falaise et le Cimetière : le pied du plateau recule, les brasiers et les aiguilles de la grille s'en vont, rien n'y pousse.
- **La lave sous le pont** (`LAVA.line`) : droite et sans ondulation, de la largeur de l'arche. Elle y passait de biais.
- **Les Eau au sec** : `SPOTS.water` pointait encore l'ancienne Mare. Goélise, Gobou et Otaria flânaient sur la Falaise.
- Essayé sous `?debug`, à la manette simulée : la mission en 15 secondes ; 15 âmes en deux prises et trois cœurs, 30 âmes en quatre ou cinq
  prises et deux ou trois cœurs (le robot martèle sept touches par seconde et se retourne toujours). Ni piège, ni urne hors d'atteinte.

## Le désert jusqu'à la plage, la Banquise outre-mer (18 décembre 2026)

Retour du joueur, sur la carte : « tu as mis une forêt à la place [du lac]. Tu peux agrandir l'espace ténèbres » ; « le coin avec le
sable peut prendre toute la largeur […] c'est un désert qui mène à la plage » ; « la banquise, je la vois bien de l'autre côté de
l'océan : une espèce de chemin de glace, tu glisses tout le long » ; « au sud, toute une montagne de neige qui empêche de passer ».

- **Deux rectangles par zone** (`Zone.more`) : la Dune et la Falaise sont en équerre. Le second ne prend que ce qu'aucune autre
  zone ne veut. La Dune teinte ses deux cadres à part (`WorldMap.zones`) : un seul couvrait aussi le Marais.
- **La Falaise** gagne l'est (x -41 à -28) : son plateau est fait de deux ovales (`levelAt`), une allée y mène du parvis à l'autel.
- **Le désert** (`Plot.ground`) : tout le sud de l'île, du rebord (`sandEdge`, l'ancien bord de neige, en terre) à la mer, avec une
  seconde oasis. Les cinq dernières cases sont la plage, en sable clair (`soils`, `strand`), là où poussent les palmiers.
- **Le chemin de glace** (`ICE_WAY`, `Valley.iceRoad`) : cinq cases de large entre deux liserés de neige, droit, et rien dessus. Là
  même sans l'habitat. Un seul pas, et l'on glisse de la plage à l'autre rive (22 cases).
- **La Banquise** est sur sa propre terre (`COAST.far`), carte de 205 rangées au lieu de 171. Le chemin vise l'îlot de l'urne.
- **La montagne de neige** (`SNOW_PEAKS`, `Valley.snowRange`) : le volcan du joueur, repeint en glace au chargement, son cratère
  refermé en pointe, sous trois hauteurs de neige (`paintSnowPeaks`, assets/atlas.ts ; dix rangées d'atlas en plus). Trois rangs
  serrés, hors du pays : même un dash s'y arrête.
- Le plan de Charpenti (`VALLEY_PLAN`) a une rangée de plus.
- Essayé sous `?debug`, à la manette simulée : la traversée dans les deux sens, l'îlot, le pied des sommets ; le vallon entier et huit
  vallons à moitié bâtis, sans piège ni urne hors d'atteinte. `tsc` et `vite build` passent.

## Des commandes qui répondent, des vagues qui s'enchaînent (22 décembre 2026)

Demande du joueur : un jeu « plus nerveux », comme Poké Arena 2D. Mesuré au banc d'abord, puis choisi par lui.

- **L'appui en mémoire** (`MOVE_BUFFER`, `Combat.wanted` ; `DASH_BUFFER`, `Actor.dashWait`) : une attaque ou un dash pressé
  jusqu'à 0,2 s trop tôt part dès qu'il est prêt. Touche martelée 5 fois par seconde (Flammèche, 30 s) : l'attaque partait en
  moyenne 111 ms après être prête, maintenant tout de suite ; 38 attaques au lieu de 33.
- **La touche maintenue** (`InputSample.hold`, `Combat.repeats`) : l'attaque se relance seule ; pas les capacités de statut. La
  dernière touche pressée l'emporte. Clavier, manette, tactile. En ligne, l'hôte garde aussi l'appui de l'invité.
- **Le dash à l'arrêt** (`Actor.restDash`) : en run, dans le sens du regard. Au Repaire, il faut toujours bouger (le dash y sert
  aussi de touche d'action dans les jeux).
- **Les vagues se chevauchent** (`WAVE_OVERLAP`, `RoomDirector.chained`) : la suivante part quand il ne reste qu'un sauvage debout,
  0,6 s après (1,4 s avant). Son dresseur s'approche pendant la vague en cours (`standBy`, `STANDBY_RANGE`), au pas de course. Pas
  en salle de boss, en Duel ni dans la tour.
- **Plus de « combo ×n »** à l'écran : le combo compte toujours (×1,18, puis ×1,55), sans se montrer.
- Au banc, un Pokémon seul, deux combats par salle : salle 3, 9 et 10 s au lieu de 14 et 17, un ennemi présent 60 à 66 % du temps au
  lieu de 44 à 49 %. Salle 12, 90 % au lieu de 74 % (un seul combat avant) ; le pilote y perd toujours à la quatrième vague, mais à
  45 et 48 s au lieu de 77. Pas mesuré : une équipe complète, une run entière. Pas essayé : le jeu en ligne.
- (Difficulté reprise le même jour : section suivante.)
- Écarté par le joueur : rendre du dash à un K.O. ou à un coup final. La visée hors de la tour attend son essai (`?visee`).

## Des ennemis qui se battent vraiment (22 décembre 2026, retour de partie)

Retour du joueur : « ils ont pas le temps de faire l'attaque, ils se font enchaîner quand on est 2 », « que les Pokémon adverses
puissent faire des esquives », « on fait trop d'argent », « un peu dur à lire ».

- **L'esquive des ennemis** (`EnemyBrain.react`, `Actor.hop`, `Combat.foeDodge`) : un pas de côté de 0,16 s, intouchable, quand un
  coup part vers eux. 22 % des coups à l'acte 1, 30, 38 puis 42 % ensuite, moitié moins contre un compagnon. Jamais pendant qu'ils
  préparent une attaque, jamais deux de suite (3,5 s au moins pour un sauvage), et ils ripostent aussitôt.
- **De vraies attaques** (`Actor.fierce`) : passé la première salle, un sauvage lance aussi des zones annoncées au sol (0,9 s ; deux à
  la fois au plus, `WILD_AREAS`) et varie ses capacités.
- **Plus d'interruptions en boucle** (`BRACE_TIME`) : un coup final ne casse l'attaque d'un sauvage qu'une fois en 2,4 s, et seulement
  celui d'un joueur. Les compagnons laissent 0,7 s à un sauvage qui vient d'apparaître (`Actor.fresh`).
- **La difficulté** : trois sauvages par vague au moins (deux pour un starter seul, dont les adversaires frappent à ×0,75 au premier
  acte, `LONE_START_ATK`) ; effectif selon l'équipe du moment (`Run.party`, `roomCrowd`), six par vague au plus (`WAVE_MAX`). Par
  membre au-delà du premier : +50 % de PV et +15 % d'attaque aux sauvages (35 et 10 avant), +55 % et +10 % aux Pokémon de champion.
- **Le bon dresseur** (`RoomDirector.nearestLeads`) : le plus proche du joueur prend le tour de celui qui était prévu.
- **Les ₽** (`GOLD_MAX`, `Run.gold`) : 25 + 2 par salle (35 + 6 avant), 100 au plus par gain, boss, butin et grotte compris. Les prix
  n'ont pas bougé.
- **La lecture** : zones ennemies sur fond rouge, cernées de sombre ; plus de petits chiffres des compagnons ; plus de barre au-dessus
  du Pokémon dont la barre est en haut. L'esquive parfaite repousse les sauvages proches.
- **Les titres** (`.run-title`, `.hud-ko`) : Bangers, en jaune cerné de bleu, les couleurs du logo.
- Au banc, une à trois parties par cas (peu : à prendre comme une tendance). Salle 1, starter seul niveau 9 : une victoire à 39 % de
  PV, une défaite. Salle 3 à deux, niveau 20 : 11 et 12 s, 2,7 et 3 attaques par sauvage, contre 2 sans les nouveaux comportements.
  Salle 12, niveau 36 : perdue à deux, gagnée à trois en 31 s (avant le plafond de six par vague). Koga à deux, niveau 34 : gagné
  en 33 s. À deux avec dix niveaux d'avance, la salle 4 se vide encore en 6 s. Le lanceur était le plus proche des dresseurs en
  attente à chacun des douze lancers relevés. Pas essayé : une run entière, le jeu en ligne.

## Une base de son type, de la fumée au dash (22 décembre 2026, sixième retour de partie)

Retour du joueur : « il faut voir si c'est compréhensible pour le joueur », « pour un Pikachu […] l'attaque de base, est-ce qu'elle doit
être du type ? », « quand on esquive, un peu de fumée derrière les pattes ».

- **La base** (`Combat.baseSlot`) : d'abord une attaque du type du Pokémon, la moins puissante, 75 de puissance au plus ; sinon de sa
  spécialité (règle du quatrième retour), sinon la plus faible. Pikachu : Éclair, plus Double Pied. Sous 40, toutes comptent pour 40, la
  plus forte d'abord. Sur 16 espèces aux niveaux 10 et 30, 29 cas sur 32 frappent dans leur type.
- **Le dash** (`FieldFx.kick`) : une bouffée de fumée au départ, puis des boules le long du bond, dans l'herbe aussi, pas dans l'eau. Elle
  remplace la poussière d'avant, trop pâle.
- **La meilleure vibre** (`Combat.bestFinal`) : coup final prêt, l'attaque qui ferait le plus mal à l'ennemi visible le plus proche
  (puissance, type, défense visée) tremble dans le bas de l'écran. « Quand ça devient jaune, faire vibrer l'emplacement de l'attaque qui
  peut être meilleure ».
- **Les mots** : sous les attaques, « Frappe 2 fois » puis « Coup final ! » (la puissance de la base se lit dans la fiche). Annonce, carte
  du prologue (au clavier, à la manette, au doigt) et Codex réécrits en phrases courtes ; portée au contact corrigée dans le Codex.

## Une touche pour la base, une portée qu'on voit (22 décembre 2026, cinquième retour de partie)

Retour du joueur : « c'est quelle touche pour attaquer ? il faut que ce soit logique », « à la manette ça va être galère », « la portée
correspond pas à l'impact », « c'est beaucoup plus dur », et sur les titres, « les couleurs vont pas ensemble ».

- **Les touches** (`Combat.baseFirst`) : l'attaque de base est toujours la première, 1 ou Q, X à la manette. Les trois autres finissent :
  2 à 4 (Z, S, D), ou Y, LB, RB. Les attaques gardent leurs recharges quand l'ordre change, et les invités en ligne reçoivent le même
  ordre. Le bas de l'écran écrit les touches réassignées, ou les boutons de la manette dès qu'on la prend (`moveKeys` ; □ △ L1 R1 sur
  PlayStation).
- **La portée au contact** (`tune`, `Combat.swingPlan`, `MoveFx.swing`) : de 3,4 à 4,6 cases avant, de 2,6 à 3,5 maintenant. Le coup d'un
  joueur touche un arc devant lui, tourné tout seul vers l'ennemi le plus proche ; un croissant le dessine, son bord à la vraie portée.
  Les compagnons frappent toujours tout autour, à la nouvelle portée.
- **La difficulté** : attaque des sauvages ×0,85 (`WILD_ATK`), +10 % par membre au lieu de 12. Les boss ne changent pas.
- **Les titres** (« Prairie », « K.O. ! ») : police et couleurs de l'interface, crème cerné d'encre ; seul le trait du dessous est à la
  couleur du biome. Le jaune cerné de bleu datait du deuxième retour.
- Au banc, 11 combats gagnés sur 11 (salles 1, 3 et 12, équipes d'un, deux, trois et six). Boutons testés avec une manette simulée,
  pas une vraie. Pas essayé : une run entière, un boss, le jeu en ligne.

## Moins d'effets, une base à sa spécialité (22 décembre 2026, quatrième retour de partie)

Retour du joueur : « c'est encore trop bordélique, plein d'effets de partout », « ceux qui ont une attaque physique et spéciale
devraient avoir des attaques de base différentes », « que les dresseurs arrêtent d'esquiver en arrière, qu'ils nous regardent tout le
temps », « un butin va toujours rapporter 100 », « quand tu recharges une fois, les objets sont un peu plus chers aussi ».

- **Les effets** (`Combat.hitEnemy`, `CombatFx`, `MoveFx`) : la planche d'Essentials et le grand éclat ne sortent plus qu'au coup final.
  Un coup ordinaire : petit éclat, trois étincelles, son chiffre. Les attaques des compagnons, et celles qui les visent, passent à 35 %
  d'opacité, plus petites, sans planche ni chiffre, et leurs coups sonnent plus bas. Une planche au plus au même endroit. Marques au
  sol : les zones, et les tirs qui visent le Pokémon joué.
- **L'attaque de base** (`Combat.baseSlot`, `Pokemon.specialist`) : la moins puissante de sa spécialité, un tir pour un attaquant
  spécial, un coup au contact pour un physique ; sinon la moins puissante de toutes. Sur 28 espèces à quatre niveaux, 97 cas sur 112
  suivent la spécialité ; les autres n'ont pas d'attaque de ce genre. Puissance 40 au moins. La base et le coup final frappent avec sa
  meilleure statistique. Une base à distance recharge un peu moins vite (×0,55 contre ×0,45).
- **Un, deux, effet** : le second coup de base frappe à ×1,2 ; seul le coup final monte le statut de son type (il compte pour trois
  coups : brûlure, poison et paralysie d'un coup, gel et sommeil en deux).
- **Les dresseurs** (`Trainer.direct`) : à leur place, toujours tournés vers le joueur ; ils ne marchent que vers lui, si le combat part à
  plus de 8 cases, et ne reculent plus. Sur 11 combats du banc : regard 100 %, aucun recul. Le sbire des grottes regarde aussi le joueur
  à l'arrêt.
- **L'argent** : le Butin vaut 100 ₽ ; chaque recharge de l'étal renchérit ses objets de 15 % (`RESTOCK_RISE`), pour cette visite. La
  hausse de 30 % des soins achetés reste, à l'essai.
- Au banc, base-base-final contre quatre touches martelées : +12 % (Dracaufeu), +28 % (Bulbizarre), +65 % (Mackogneur). Finir
  avec une attaque sans effet sur la cible fait perdre : le type compte. Pas essayé : une run entière, un boss, le jeu en ligne.

## Base, base, coup final (22 décembre 2026, troisième retour de partie)

Retour du joueur : « je balance mes attaques en boucle, sans trop réfléchir », « attaque basique et attaque spéciale pour finir »,
« ça manque un peu de raison d'esquiver », « on commence avec trop d'argent », « des trucs qui coûtent à 1000 à la fin, voire 2000,
genre dans Hades », « il faut que la difficulté s'adapte si tu as un Pokémon ou 6 », « il en envoie 3 d'un coup ».

- **Le coup final** (`Combat.attack`, `AttackState.elan`) : la moins puissante des attaques est la base (recharge ×0,45). Deux touches
  de base préparent un coup final avec n'importe quelle autre : ×2,2, il interrompt, ne s'esquive pas et part aussi de près. À froid,
  une attaque forte ne fait que ×0,6. Un coup encaissé fait perdre une touche ; une esquive parfaite prépare le coup final et recharge
  tout. Pas de compteur : les attaques prêtes s'allument, un anneau clair paraît aux pieds. Les dons de finisher marchent maintenant
  aussi avec un coup final spécial. Les compagnons gardent leur chaîne de trois coups.
- **Les prix** (`Run.price`) : ×1, ×1,7, ×2,6, ×3,6 puis ×4,5 selon l'acte (la moitié de la hausse pour ce qui part au Repaire), sur des
  prix de base relevés. Chaque soin acheté renchérit les suivants de 30 %, jusqu'à la fin de la run. À l'acte 4 : Super Potion 430,
  Potion Max 1 080, Rappel Max 1 150, mercenaires de 720 à 2 160. Leur solde passe de la moitié au quart du prix.
- **Les gains** : un Butin vaut toujours 200 ₽ (`LOOT_GOLD`) ; la Bourse de départ, 50 ₽ par palier au lieu de 100 (`PURSE_STEP`).
- **La difficulté selon l'équipe** : seul, PV des sauvages ×0,8 et attaque ×0,75 puis ×0,85, une vague de moins, trois par vague au plus.
  Par membre en plus : +40 % de PV et +12 % d'attaque (50 et 15 avant), +45 % de PV aux Pokémon de champion (55 avant). Les ennemis
  esquivent deux fois moins contre un Pokémon seul, un quart de moins contre deux.
- **Les arrivées** (`SPREAD`, `SPAWN_STEP`) : à 4,5 cases au moins l'un de l'autre si la place le permet, l'un après l'autre (0,45 s ;
  0,8 s contre un Pokémon seul ; 0,2 s dans les Défis, Pièges et Hordes).
- Au banc, sur une cible fixe (10 s par mesure), base-base-final contre quatre touches martelées : +27 % (Dracaufeu), +63 %
  (Mackogneur), +82 % (Ectoplasma) ; avec deux attaques seulement, de 0 à 15 %. Combats : salle 1 seul, 3 gagnés sur 3 ; salle 3 à
  deux, 3 sur 3 ; salle 12 seul, 2 sur 2 (0 sur 2 avant réglage) ; à trois et à six, 2 sur 2, avec des membres à 1 % de PV. Écart médian
  entre deux arrivées : 5 cases. Pas essayé : une run entière, un boss, le jeu en ligne.

## Plus fluide, et plus de doublons (22 décembre 2026, deuxième retour de partie)

Retour du joueur : « le jeu, il lag beaucoup », « il y a plein d'endroits où ça charge, faut mettre un petit loader », « à droite, c'est
pas sticky », « ça m'a jeté 2 fois le même Pokémon », « le dash, un truc un peu moins énervé ».

- **L'herbe** (`Renderer.drawSwayingRect`) : la cause du lag. Chaque touffe se dessinait en une quinzaine de bandes à chaque image. Ses
  39 poses au vent sont peintes une fois, puis chaque touffe se fait d'un seul dessin. Mesuré à Chrome, fenêtre de 865 × 779 : salle 1,
  27 ms par image, puis 8,3 ; salle 3, 30 puis 8,3 ; salle 4, 16 puis 8,3 (8,3 ms : la limite d'un écran à 120 Hz).
- **Les teintes** (canevas `tint`) : il ne fait plus que grandir, au lieu d'être recréé à chaque Pokémon touché.
- **Le dash** : une seule image pâle derrière lui, au lieu de trois.
- **Les doublons** (`CampScreen.stale`) : après un achat ou un changement d'équipe, l'ancien écran restait cliquable le temps que le
  nouveau se prépare. Il ne répond plus (sauf ✕), et un Pokémon déjà dans l'équipe n'y entre pas deux fois. `migrate` répare les
  équipes déjà touchées ; `meetCandidate` n'accueille plus deux fois la même recrue.
- **Les chargements** (`ui/loader.ts`) : une Poké Ball qui tourne, en bas à droite, passé 0,18 s de chargement ; une Poké Ball pâle à la
  place d'une illustration en route. Les fiches lues restent en mémoire (`fetchJson`), les espèces d'une salle se chargent dès l'entrée
  (`RoomDirector.species`), et les cartes du Pokédex ne chargent leur image qu'à l'approche de l'écran.
- **La fiche de droite** (`.cs-team-detail`, `.cs-dex-detail`) : elle reste à l'écran dans les deux onglets, et défile seule si elle est
  trop haute. Sur petit écran, celle du Pokédex se colle en bas. Choisir une espèce ne recompose plus toute la grille.

## La piste vidée, la Centrale sur la barrière, le wagonnet et le duel en trois temps (22 décembre 2026, cinquième retour)

Retour du joueur après la course : « on voit pas les autres Pokémon », « le truc de boost, c'est pas top le design », « plus
d'objets », « il faut que tous les autres Pokémon disparaissent », la Centrale « comme si la base touchait la barrière », le biome
Acier « pas très fun », « un nid superposé sur un autre asset », « on voit pas le Drattak », « des cartes qui se baladent, on sait
pas ce qu'elles font ».

- **La course** (`src/run/trials/race.ts`) : pendant la course, seul Libégon reste (`campers`, main.ts ; `camp.empty` cache les
  étiquettes ; plus de volée). Chaque rival a sa couleur (`RIVALS.color`) : disque au sol, flèche sur la tête, portrait au bord de
  l'écran quand il en sort, point sur le plan, ligne du classement en direct (`.race-board`). Le peloton reste groupé jusqu'au dernier
  tiers (`band`). Boosts : les panneaux à flèches des arènes d'Essentials, recolorés (`drawPad`). Neuf objets, l'aspiration
  (`DRAFT`), le départ lancé (`JUMP`).
- **La Centrale** (`electric`, valley.ts) : l'usine et ses tours sont posées sur la clôture du nord et la cachent. Cour de 23 × 15
  cases, terrain d'arène électrique, câbles entre les pylônes (`ValleyHome.wires`), trois portes. Dans le casse-tête, les Magnéti
  (sans planche chez PMD, donc invisibles) laissent la place à des Voltorbe.
- **L'Acier** (`steel`, `src/run/railway.ts`) : un wagonnet fait la navette entre la mine et le dépôt, [E] pour y monter, un dash
  pour sauter ; un tapis roulant emporte les caisses et pousse qui marche dessus ; dépôt et quai de tôles rivetées.
- **Les nids** se posent en dernier, là où rien n'est posé, et `freeBeds` retire les arbres qui en couvrent un.
- **Le duel du ciel** (`src/run/trials/sky.ts`) : la planche de Drattak se charge pendant qu'il nous emporte (on le voit nous
  poser). Sa vie en losanges au-dessus de lui, une flèche sur la colonne où se cacher, puis sur lui quand il est sonné. Trois
  temps (`STAGES`) : charges, comètes, feu. Une colonne brisée laisse une écaille : un cœur, ou cinq secondes. Plus de gemmes
  décoratives sur la dalle ; six îlots de ruine flottent autour (`SKY_ISLES`, trialrooms.ts).
- **À générer** : huit planches pour l'Acier, le ciel, la Centrale et la course (`ASSETS-GEMINI.md`).
- Essayé sous `?debug` avec des robots : les trois circuits, sans blocage (celui qui ne fait que courir finit 6e, 2e et 3e, celui qui
  se sert de tout gagne) ; le duel gagné ; chaque urne accessible à pied (`unreached` vide).

## La course de Libégon (22 décembre 2026)

Demande du joueur : « j'aimerais bien avoir un jeu de course […] t'as des boosts, t'as pas le droit de nager, juste de courir, tu peux taper
certains Pokémon […] encore plus que KO, c'est ralentir, avec plein de bonus », puis « que le départ soit sur du désert et fasse le tour
vraiment de tout le hub, il y a plusieurs circuits ». Elle remplace la fouille du désert (`Tresor`, retiré).

- **Les circuits** (`src/run/circuits.ts`) ne sont que des étapes ; le tracé se calcule sur la carte du moment (`trackOf`, Dijkstra qui
  préfère le milieu des chemins, sans eau ni glace), puis s'adoucit tant qu'un corps y tient (`fits`). Trois boucles de deux tours :
  l'ouest (229 cases le tour), le volcan (260), le grand tour par le camp du nord (432). Un arbre déplacé, un habitat pas bâti : le tracé
  passe à côté ; sans passage, le circuit n'est pas proposé.
- **La règle** (`Course`, `src/run/trials/race.ts`) : cinq rivaux qui courent avec le vrai moteur (`Actor.updatePlayer`, `Actor.gear` pour
  l'allure). Un coup, un dash, un piège ou une onde : arrêté `STUN`, ralenti `SLOW`, puis `SAFE` de répit. Un rival annonce son coup
  (« ! », 0,42 s). Plaques de vent (`PAD`), Poké Balls à bonus (turbo, bouclier, piège, onde, étoile ; mieux garnies pour les derniers),
  gens du coin qui traversent (les assommer donne un bonus). Les rivaux attendent un peu devant, forcent derrière (`band`).
- **Pas de raccourci** : l'avance, c'est le point du tracé le plus proche, cherché à quelques cases du dernier (`follow`) ; loin de la piste
  (`LOST`), une flèche ramène là où on l'a quittée, et l'on est hors course au bout de `GONE` s. `canSwim` est coupé le temps de la course.
- **La fiche** : `TrialCardInfo.choices`, un bouton par circuit avec son plan (flèches, Q et D). `Save.races` garde la meilleure place et
  le meilleur temps de chacun. Payé dans les trois premiers, bien plus au premier. `GAMES.ground.tour` lève l'arrêt en sortant de l'habitat.
- Pendant la course, les dashs se rechargent au rythme d'une run (`HabitatTrial.touring`) : au rythme des jeux, on finissait loin devant.
- Essayé sous `?debug` avec deux robots : l'un ne fait que courir (4e à l'ouest, 3e au volcan, 3e au grand tour), l'autre dashe, frappe et
  se sert de ses bonus (1er partout). Un tour prend de 18 à 39 s. `tsc` et `vite build` passent.
- (Les gens du coin qui traversaient la piste sont partis au retour suivant : voir plus haut.)

## Drattak emporte, et l'on entre partout (21 et 22 décembre 2026, quatrième retour)

- **Le duel du ciel** (`src/run/trials/sky.ts`, `skyRoom`) remplace les œufs : « il t'emporte dans le ciel […] une plateforme avec un peu
  ruine ». Phase `lift` de habitattrial.ts : Drattak vient au-dessus du joueur (`GRAB`), monte (`RISE`), et le pose là-haut (`SET`). Il vise,
  charge en ligne droite ; une colonne debout sur sa route l'assomme (`DIZZY`), et on le frappe. Elle repousse après `MEND` s. Six touches en
  80 s, trois cœurs. On sort par la jetée (`SKY_DECK.jetty`). `Game.mute` : [E] à côté de lui n'ouvre pas sa fiche.
- **La grande volée** (`src/run/trials/gusts.ts`) remplace les plumes : un tourbillon jette en l'air, on dirige son vol par-dessus les
  falaises, on touche les Roucool. Repasser sur un tourbillon relance (un peu moins longtemps à chaque fois, `TIRED`). On ne se pose que sur
  du terrain de l'habitat, et `offer` garde toujours un tourbillon accessible à pied. Rapasdepic à partir de 3 petits.
- **Les ballons** : le cerceau ne dérive plus ; les Tentacool plongent (`UP`, `DOWN`, des bulles avant, `RISING`), Tentacruel se dresse entre
  le nageur et le cerceau à partir de 4. Visée aidée à moins de `REACH` cases ; entrer dans le cerceau ballon en main compte. Huit en 80 s.
- **La Mine de fer** est une grotte (`mineRoom`, `src/run/visit.ts`) : six filons, trois par run (`DIGS`), le butin selon le filon (`SEAMS`).
- **Le village de la forêt** (`VILLAGE`, valley.ts ; `src/world/huts.ts`, `hutRoom`) : cinq huttes où l'on entre (`hutUpdate`, main.ts).
  Intérieurs tirés de « Interior general.png » d'Essentials (scripts/import-assets.ts).
- **La Centrale** touche la barrière du nord ; `Relais` (`src/run/trials/plant.ts`) : cinq générateurs, des téléporteurs par paires de couleur.
- **Le vallon** : l'Acier prend la plaine sous la Centrale, le volcan recule de huit cases, la terrasse du dragon gagne quatre rangées, le
  Perchoir ses statues, son grand nid et ses fleurs ; une volée de Piafabec passe (`src/run/flock.ts`).
- Essayé sous `?debug`, à la manette simulée, un robot par jeu : duel gagné en 17 s, volée en 22 s, ballons entre 16 s et 80 s (7 sur 10
  avant l'aide à la visée) ; les cinq huttes, la mine, un filon ouvert, le retour de chaque salle. `tsc` et `vite build` passent.

## Les jeux de l'autre côté (21 décembre 2026)

Retour du joueur sur la première version : « les jeux sont pas très jouables », « faudrait que tous les espaces soient plus grands »,
« il n'y a pas de fin », « c'est pas très clair », « passer de l'autre côté ». Tout le déroulé est repris :

- **Un terrain par jeu** (`fieldRoom`, world/trialrooms.ts) : une clairière du biome du type (`FIELD_BIOME`), fermée en ovale de
  15 × 11 cases autour du référent ; un bassin pour l'Eau, un lac gelé pour la Glace, le grand nid de Drattak pour le Dragon. Chaque
  jeu y entre par `enterRoom` et en ressort à la porte, comme le dojo. La tombe des Psy et la grotte de Grolem gardent leur salle.
- **Une fin nette** (`HabitatTrial.update`) : l'objectif atteint, c'est gagné et fini ; le temps écoulé ou les cœurs perdus, raté.
  Pas de jauge (`.trial-hud.timeless`) : le compte et les secondes. Le record, ce sont les secondes d'avance (`trialWon`, plus c'est
  mieux) ; la paie monte avec elles. Parler au référent arrête toujours.
- **La fiche** (`src/ui/trialcard.ts`) remplace le dialogue : le référent en grand, l'objectif tamponné, deux ou trois consignes
  (`goalText`, `steps`, data/trials.ts), le temps, les cœurs, le meilleur temps, la paie ; Entrée ou E lance, Échap referme.
- **Le cercle** (`RunHud.update`, `iris`) : on entre et on sort dans un cercle qui se referme, bordé de la couleur du type ; aussi
  pour l'Envers, l'éruption et le dojo (`irisColor`, main.ts).
- **Ils flânent** : les référents autour de leur poste au vallon (`wander`, camp.ts), et dans le jeu (`Game.roam`, kit.ts).
- **Trois jeux refaits** : le troupeau (six Moumouton qui se baladent, un enclos barré qui ne s'ouvre qu'au sud), les ballons
  (pousser des ballons dans un cerceau qui finit par dériver, à la place des bouées), les voleurs (des Farfuret dans le noir,
  qui esquivent le dash, et deux Grahyèna en ronde, à la place des gemmes de Noctali).
- **L'arche de Noctali** : son Morceau d'Étoile est tombé dans un autre habitat (`Camp.star`) ; on le ramasse, on le lui rend
  (`Save.star`), l'arche s'ouvre sur un tourbillon violet (`drawGate`, ghosttrial.ts), et l'on passe dessous pour avoir sa fiche.
- **Givrali** remplace Obalie à la Banquise (« Ovali », dit le joueur). Objectifs relevés (potager 10, dune 10, glace 11,
  bal 40 pas et un cœur par pas raté, rochers 4 salles).
- Corrigé au passage : les Pokémon des jeux se dessinaient à mi-chemin de leur point de départ (`prevX` jamais reporté) ; un
  mouton qui courait semblait ailleurs que là où il était. C'est sans doute ce qui rendait le troupeau « impossible à jouer ».
- Essayé à la manette simulée sous `?debug` : le troupeau rentré en une minute par un robot, les ballons en 40 s, les voleurs en
  36 s sans les gardes (un robot qui les ignore perd ses trois cœurs). La fiche, le cercle, l'étoile et l'arche aussi.

## Sur place, la grande ferme, les verrous et Galeking (21 décembre 2026, le soir)

Troisième retour du joueur dans la journée : « ouvre le passage, je veux pas ça, c'est trop chelou », « je veux pas me téléporter
dans un autre endroit, c'est pas l'intérêt du jeu, pour l'immersion », « tu enlèves tous les portails qui apparaissent sur le sol »,
« à part certains biomes où ça se convient bien parce qu'il y a un portail ». Le passage du matin (section suivante) est défait :

- **Sur place** (`HabitatTrial.start`, `GAMES[…].room`, `inRoom`) : douze jeux se jouent autour du référent du Repaire
  (`Camp.keeper`), dans sa zone (`valleyZone` ; le Lagon et la Banquise débordent sur la plage et la mer), au grand jour
  (`HabitatTrial.light`, `Renderer.dawn`, rétabli). On arrête en sortant de l'habitat (`AWAY`, 1,6 s d'avertissement). Les
  référents ne bougent plus, même en jeu (`Game.roam` à false d'office).
- **Les vraies entrées** gardent leur salle : la tombe (le trou de Mentali), le noir (l'arche de Noctali, tourbillon violet
  `drawGate`, à l'aller comme au retour), la grotte de Grolem (sa bouche, `ValleyHome.cave`, `Camp.cave`). On en remonte en se
  tenant à l'entrée (`HOME`). `render/portal.ts` et `Camp.gates` sont retirés.
- **La ferme** (`valley.ts`, `normal`, `berryPatch`) prend tout l'ouest jusqu'au bord de la carte et au sanctuaire de Noctali
  (`more: [-65, 34, -47, 77]`) : le potager d'arbres à baies d'Essentials (`ValleyHome.orchard`, dessinés par `Camp.extras`
  avec les planches des runs), la bergerie de barrière blanche (`ValleyHome.pen`, porte à l'est), le grand pré, la chaumière du
  fermier. Le puits et la hutte ronde (le « kiosque ») sont retirés.
- **Le troupeau** (`Troupeau`, trials/meadows.ts) se joue dans la bergerie du décor (`Stage.pen`). Les moutons bêlent, se
  débattent sur le dos (`GRIP`, une jauge), dorment moins à chaque palier. Au 2ᵉ rentré, Moumouflon (832) vise et charge
  (`AIM`, `CHARGE`, `DAZE`) ; au 4ᵉ, Mastouffe (508) court après qui porte et réveille les assommés (`HOUND`). Trois cœurs.
- **Les verrous de la Centrale** (`Verrous`, trials/works.ts) remplacent la panne : le casse-tête de l'arène de Carmin, deux
  interrupteurs dans quinze bornes, le second contre le premier ; trois lampes en 2 min.
- **Galeking** (306, poste `dig`, camp.ts) tient la Mine de fer avec sa fiche (`meetDigger`, main.ts ; `TrialCard.limit` pour
  les parois au lieu du temps) ; entrer dans la mine l'ouvre aussi. L'écran de fouille est agrandi.
- **Des formes finales** pour les référents (`TRIAL_NPCS`) : Magnézone, Élekable, Libégon, Mélodelfe ; `TRIAL_EXTRAS` fait
  importer Moumouflon et Mastouffe.
- Essayé sous `?debug` : le troupeau dans la ferme (un mouton porté à la bergerie, la charge de Moumouflon qui coûte un cœur,
  l'arrêt en sortant de l'habitat), les onze autres jeux lancés sur place, la grotte de Grolem aller-retour, l'arche de Noctali,
  les trois verrous, la fiche de Galeking et la fouille. `tsc` et `vite build` passent.

## On entre à pied, et la Mine de fer (21 décembre 2026)

Retour du joueur sur « Les jeux de l'autre côté » : « j'aime pas le fait de se téléporter », « tu parles au Pokémon, après il ouvre
le portail, et après t'as juste à rentrer dedans », « je peux pas quitter le jeu », « j'aime pas les transitions », « le potager,
je comprends pas le jeu », « le bassin, c'est injouable », et « une bonne manière de débloquer des Pokémon fossiles ».

- **Le passage** (`openGate`, `gateUpdate`, `gateExtras`, main.ts ; `drawPortal`, render/portal.ts) : la fiche n'envoie plus nulle
  part, son bouton ouvre un tourbillon aux couleurs du type à côté du référent (`Camp.gates`, une case libre près du poste). On y
  entre à pied. Noctali ouvre son arche (`drawGate` en violet), Mentali la tombe sous le trou, Ectoplasma son portail (« J'y vais »).
  L'étoile de Noctali (`Camp.star`, `Save.star`) est retirée.
- **Plus de cercle** : un fondu au noir de 0,45 s (`FADE`, habitattrial.ts), et `iris` quitte `RunHud.update`.
- **Rentrer quand on veut** (`HabitatTrial.exit`) : un passage reste ouvert là où l'on arrive ; on s'en écarte, on y revient, on
  y reste 0,9 s (`HOME`), et l'on rentre (raté si l'objectif n'est pas atteint). Parler au référent n'arrête plus le jeu ([E] lance
  et frappe).
- **Le retour au vallon** (`backToCamp`, main.ts) : on garde l'équipe telle quelle et on la replace devant la porte, au lieu de la
  reconstruire. Le bug « plus mes attaques, plus mon sprite » n'a pas été reproduit ; c'est le chemin le plus sûr.
- **Les référents** ne flânent plus (`wander`, camp.ts : seulement Dracolosse) ; leur « ! » reste tant que leur jeu n'a pas payé
  cette run. Papilusion (12) remplace Insécateur au Sous-bois.
- **La fiche** (`ui/trialcard.ts`) en trois cadres : le référent et sa bulle, la mission (objectif tamponné, consignes), puis le
  temps (gros chrono, cœurs, record) et les récompenses (grosses icônes).
- **Le troupeau** (`flock`, trials/meadows.ts) : frapper un mouton (ou foncer dedans) le met K.O. (pose `Sleep`, `KO` = 7 s) ;
  [E] ou une attaque le ramasse, on le porte, et on le pose dans l'enclos. Pousser marche toujours.
- **Les ballons** : on touche un ballon pour le prendre, on vise en nageant, on le lance en cloche (`THROW`, `LOB`, `G`) ; il compte
  s'il passe par le cerceau. Une piqûre de Tentacool le fait lâcher et coûte 3 s. Objectif 10.
- **Les voleurs du potager** (remplace l'arrosage) : neuf pousses, des Mystherbe qui en sortent ; on les arrache avant que le
  cercle se referme (`MUNCH`), sinon la pousse est mangée et l'on perd un cœur. 25 en 60 s, de plus en plus vite.
- **La ferme** s'étend au nord-ouest (`more` dans `ZONES`, valley.ts : une zone en L) : un pré clos, deux carrés de cultures, un
  puits, une hutte, du foin, un verger. La forêt descend plus au sud.
- **La Mine de fer** (`src/ui/mining.ts`, `src/data/mining.ts`) : le jeu de fouille de Pokémon Essentials, refait sur ses planches
  (`Graphics/UI/Mining`, importées par `npm run import-assets`) et ses sons (« Mining … »). On entre dans la bouche de la mine
  (`ValleyHome.dig`, `Camp.dig`, `digUpdate`, main.ts) ; deux parois par run (`Save.mine`). Les sept fossiles d'Essentials
  ramènent leur Pokémon la première fois (`FOSSILS`, `welcomeMon(…, 'Fossile')`), puis 30 Baies ; les autres trésors se
  revendent, l'Écaille Cœur et la Pierre Dure donnent aussi leur matériau. Les lignées fossiles évoluent (data/evolutions.ts).
- Essayé sous `?debug`, à la manette et au clavier simulés : chaque passage (Rafflesia, Noctali, Mentali, Ectoplasma), le retour
  par le passage, un mouton K.O. porté à l'enclos, un ballon lancé, les voleurs, la fouille jusqu'à l'effondrement et jusqu'au
  fossile (Ptéra réveillé). `tsc` et `vite build` passent.

## Les quinze autres jeux d'habitat (18 au 21 décembre 2026)

« Le jeu pour les autres types » : chaque habitat a maintenant son référent, toujours là, et son mini-jeu, chacun sa règle.
Le déroulé est commun (`src/run/habitattrial.ts`), la règle à part (`src/run/trials/`), les textes dans `src/data/trials.ts`.

- **Le référent** se tient près de l'urne de son habitat (`keeperAt`, valley.ts ; `TRIAL_NPCS`, species.ts). On lui parle : la règle à
  la première rencontre, le record ensuite, et ce que ça rapporte tant que la run ne l'a pas payé.
- **Le déroulé** : trois tops, puis le jeu ; la cible à atteindre, mais on peut continuer au-delà, ça paie mieux (15 à 40 Baies et 1 à 3
  d'un matériau, une fois par run ; le nectar du type à la première victoire). On s'arrête en revenant parler au référent (tout contre
  lui si [E] sert aussi au jeu, et pas dans les cinq premières secondes), ou en s'éloignant de plus de 46 cases : sans rien.
- **Le jour se levait** le temps d'un jeu dehors (`Renderer.dawn`, retiré le 21 décembre : chaque jeu a son terrain), à moitié chez Noctali : la nuit du Repaire cachait les pousses, les plumes et
  les ombres. Le vallon prend son recul de caméra aussi dans les deux salles.
- **Les quinze règles** :
  - Normal, Écrémeuh : pousser les Moumouton dans un enclos blanc posé sur un coin dégagé (`Field.spot`, `bare`) ; ils fuient qui approche.
  - Plante, Rafflesia : puiser au tonneau (trois gorgées), arroser les pousses avant qu'elles sèchent, sur leur carré de terre.
  - Eau, Tarpaud : nager de bouée en bouée au large de la plage (remplacé le 21 décembre par les ballons, plus haut).
  - Insecte, Insécateur : un buisson secoué deux fois cache un Chenipan, une fois c'est le vent ; dans les autres, un Aspicot pique.
    De vrais arbustes taillés (`TOWN_DECOR.bushes`) : les touffes d'herbe se perdaient dans le sous-bois.
  - Vol, Roucarnage : être sous la plume quand elle touche le sol (remplacé le 22 décembre par la grande volée, plus haut).
  - Acier, Magnéton : [E] attire ou repousse ; garder le métal, rejeter les piquants qui viennent avec.
  - Électrik, Élektek : relancer la borne qui grésille, hors des lignes de courant qui s'allument au sol.
  - Poison, Grotadmorv : deux champignons pour la couleur demandée, chacun cerclé de sa couleur.
  - Sol, Kraknoix : le trésor ne se voit pas ; les pas battent plus vite et plus rouge à l'approche. [E] creuse. Jamais aux pieds du référent.
  - Glace, Obalie (Givrali depuis le 21 décembre) : on glisse sans tourner ; chaque case passée se fend (un fil, puis une case pâle étoilée, puis le trou). Repêché, le
    lac se referme d'un coup ; une seconde sans rien fendre pour repartir.
  - Ténèbres, Noctali : un, deux, trois, Noctali (remplacé le 21 décembre par les voleurs, plus haut).
  - Fée, Mélofée : un pas vers le cœur qui touche la ronde, au rythme qui accélère. Des cœurs de pixels, de la couleur de leur côté.
  - Dragon, Drattak : rapporter les œufs au grand nid (remplacé le 22 décembre par le duel du ciel, plus haut).
  - Psy, Mentali : **un trou** près du Sanctuaire, on y tombe (`Actor.fall`), et c'est la tombe en dessous (`tombRoom`, world/trialrooms.ts) :
    six dalles jouent un air, on le refait du pied ; il s'allonge d'une note à chaque fois. On remonte au bord, devant Mentali.
  - Roche, Grolem : sa grotte, au pied de la montagne (`rockRoom`) ; des rochers à pousser sur leurs dalles, salle après salle.
    Chaque salle est faite à l'envers, rochers tirés depuis leurs dalles (`makeLevel`) : toujours une solution. [E] près de Grolem remet la salle.
- Essayé sous `?debug`, à la manette simulée, un joueur robot par jeu (trois parties chacun) : la cible est atteinte par un joueur
  appliqué, pas à coup sûr (troupeau 5 à 19 Moumouton pour 7, glace 8 à 14 cristaux pour 10, dune 17 à 21 trésors pour 7 en déduisant
  le chaud et le froid, rochers 12 à 24 dalles pour 5, Noctali près de 50 gemmes pour 18 avec un robot parfait). Paie une seule fois par
  run, nectar à la première victoire, défaite, abandon chez le référent ou au loin, retour des deux salles : vérifiés. `tsc` et `vite build` passent.

## Le portail du Cimetière, troisième épreuve d'un habitat (18 décembre 2026)

« Il y a une espèce de portail. Il faut que le portail il s'ouvre dès que tu fais une mission, et ça t'emmène quelque part »
(`src/run/ghosttrial.ts`).

- **L'arche** est celle des Ténèbres, ses runes repeintes en feu spectral (`GHOST_ARCH`, `paintValley`), au bout de l'allée ouest.
  Fermée, elle est éteinte, sur un trou noir. **Ectoplasma** la garde (`TRIAL_NPCS.ghost`).
- **La mission, une fois pour toutes** : cinq feux follets entre les tombes, qui s'échappent une fois chacun. Attrapés, ils vont se loger
  dans le croissant de l'arche : la lune se remplit, la porte s'ouvre. `Save.trials.ghost` existe dès ce moment. S'éloigner l'abandonne.
- **L'Envers** (`underRoom`, world/arena.ts) : le cimetière de l'autre côté, une île de cendre dans le noir, refaite au hasard à chaque
  passage. Une lueur autour de soi (elle s'élargit à chaque âme), les âmes et les yeux des spectres percent le noir.
- **Les spectres n'avancent que dans le dos.** Regardés, ils se figent ; fixés deux secondes, ou chargés de face, ils s'effacent et
  reviennent ailleurs. Deux au départ, un de plus toutes les trois âmes, huit au plus, et de plus en plus vifs. Trois cœurs.
- **On repart quand on veut**, avec ce qu'on a : cinq âmes au moins pour que ça compte. À terre, tout est perdu. Le score est le nombre
  d'âmes ; la paie, une fois par run : 20 à 40 Baies et 1 à 3 Herbes Rappel, un Nectar Étrange au premier retour.
- Essayé sous `?debug`, à la manette simulée, avec un robot qui se retourne dès qu'on l'approche : 8 âmes sans une égratignure, 15 âmes avec
  un ou deux cœurs perdus, à terre entre 21 et 28 quand il en voulait 30.

## Le volcan agrandi, le dojo au corps à corps (18 décembre 2026)

- **L'Éruption sur un terrain à part** (« tout le terrain s'agrandit, un terrain un peu imaginaire ») : `craterRoom` (world/arena.ts), une
  plaine de 42 cases dans une mer de lave, le volcan au milieu. La roche gagne sur la lave sous les yeux du joueur (`Eruption.drawSea`).
- **Ce que le volcan crache se lit à sa couleur** : l'or se ramasse, le rouge éclate, le violet est un piège qui se pose près d'une braise,
  bat et saute (« des fois c'est pas des braises, c'est des pièges »). Deux bouquets mêlent les deux. On s'arrête en parlant à Chartor.
- **Au vallon** : un lac de lave tout autour du cône (`moat`), où se jettent aussi ses coulées des flancs ; plus de flambeaux au pont ; le pont
  deux cases plus à l'ouest et le plateau plus à l'est, pour remonter droit vers le nord de l'île.
- **Au dojo**, « il faut vraiment être au corps à corps » : 1,7 case de portée pour tous (`Actor.reachCap`), sans cercle. Le maître retient un
  peu plus ses coups (`MASTER_ATK` 0,42) : de près, on en prend davantage.
- Essayé : trois éruptions gagnées sur quatre (17 à 54 braises) ; deux dojos sur cinq avant d'adoucir le maître.

## Le dojo, deuxième épreuve d'un habitat (18 décembre 2026)

« Le dojo s'ouvre avec le combat et là tu as des épreuves, t'as un truc à faire » (`src/run/dojotrial.ts`).

- **Mackogneur** se tient à droite de la porte de la salle au toit rouge, dès que le Tatami est bâti (`TRIAL_NPCS.fighting`).
- **Une vraie salle** (`dojoRoom`, world/arena.ts) : celle de l'arène du Village, en plus petit, un grand tatami au milieu. Le
  Repaire se range pendant l'épreuve (`Camp.clear`) et se recompose au retour, devant la porte.
- **Trois épreuves à la suite**, soigné en entier entre deux :
  1. *la frappe* : douze mannequins en 40 secondes, trois debout à la fois, qui se relèvent loin du joueur (`Combat.breakables`,
     comme les arbres à baies) ;
  2. *la mêlée* : trois élèves puis quatre, au niveau du joueur ;
  3. *le maître* : Mackogneur en Pokémon de champion, deux barres, son arène autour de lui. Il retient ses coups (`MASTER_ATK`) : à
     pleine force, un seul emportait la moitié des PV d'un Pokémon de base.
- **Le score est un temps**, le chrono ne tourne que pendant les combats. La paie, une fois par run : 15 à 40 Baies et 1 à 3 Herbes
  Pouvoir, un Nectar Ardent à la première victoire (`trialWon`, partagé avec le volcan).
- On s'y bat avec son meneur seul. Pas d'XP (`Combat.givesXp`) : le niveau pris s'effacerait en sortant. À terre, compte épuisé ou
  reparti par le paillasson : on se retrouve dehors, rien n'est perdu. Avec des invités en ligne, la porte reste fermée.
- Le poste `trial` du camp sert maintenant plusieurs référents : espèce, titre et « ! » propres à chacun.
- Essayé sous `?debug`, à la manette simulée : en esquivant, quatre victoires sur cinq (43 à 56 secondes, de 3 à 33 % des PV
  restants) ; en martelant, la défaite. Abandon, compte épuisé, nouvelle run en pleine épreuve, duel d'une urne et Éruption vérifiés.

## L'Éruption, première épreuve d'un habitat (18 décembre 2026)

« Un Pokémon référent pour chaque habitat […] tu lui parles et tu peux lancer une épreuve en mini-jeu […] le volcan qui rentre
en éruption, un truc stylé. » Le volcan ouvre la série (`src/run/eruption.ts`).

- **Chartor** se tient en haut des marches, près de l'urne, dès que la Coulée de lave est bâtie (`TRIAL_NPCS`, `Plot.fire`). On lui
  parle, il propose l'épreuve (`meetKeeper`, main.ts).
- **Une minute à tenir, trois cœurs.** Les bombes sortent du cratère, montent en cloche et retombent sur leur marque ; dès quatorze
  secondes, des failles courent au sol puis crachent leur lave ; dans les vingt dernières, des salves se referment sur le joueur, un
  passage laissé ouvert. Un dash traverse tout, mais il reprend son rythme de run le temps de l'épreuve.
- **Les braises** font le score : une bombe qui éclate en laisse souvent une, qui refroidit en cinq secondes et demie.
- **La paie**, une fois par run : 15 à 40 Baies et 1 à 4 Charbons, selon les braises ; un Nectar Ardent à la première victoire. On
  rejoue pour le record (`Save.trials`). Perdre ne coûte rien, et les PV du Pokémon ne bougent pas. Quitter l'île abandonne.
- **Le rendu** : ce qui brûle se dessine après l'étalonnage (`Renderer.lit`), la nuit n'éteint plus la lave en vol ; la caméra lève
  les yeux vers le cratère (`Renderer.lift`). Les rochers sont ceux de la planche du joueur (`VOLCANIC.rocks`).
- Essayé sous `?debug`, au clavier simulé : immobile, on tombe en 7 à 12 secondes ; en esquivant, une victoire (52 braises) et une
  défaite (47 secondes). Victoire, paie, seconde visite et abandon vérifiés.
- Au passage : le plan du vallon chez Charpenti montre le Lagon au sud-ouest, et le Perchoir n'y est plus « enneigé ».

## Le vallon redessiné : le Perchoir, le lagon, le pont (18 décembre 2026)

Une promenade du joueur, et une liste de retouches.

- **Les dragons** : leurs colonnes brisées flottent (`DRAGON_ART.broken`, `float`), comme au Sanctuaire.
- **La montagne finit sur ses falaises** (`levelAt`) : à l'est, chaque terrasse file jusqu'au bord de la carte. Plus de pied de
  montagne ni de sentier « en bas à droite ». Le passage de l'est n'a plus d'effet : tout y est en hauteur.
- **Le Perchoir** va jusqu'au coin nord-est, en trois crêtes. Plus de neige, sur la zone ni dans la forêt autour : de la roche, des
  pins, trois nids de plus. Des nuages passent (`ZONE_LOOK.flying.mist`). Les Vol ne se posent plus au pied de la montagne (`haunts`).
- **Le lagon de l'Eau** (`ZONES.water`, `Plot.water`) : la petite mare près du dojo laisse sa place à la forêt. L'Eau a une plage au
  sud-ouest, sous le Cimetière, à la place de la Banquise : un lagon, ses nénuphars et roseaux, un ponton jusqu'à l'urne, des
  palmiers. La marche du Cimetière y est de sable. Zone en relief : la plage est là même sans l'habitat. L'habitat s'appelle Lagon.
- **La Dune** gagne quatre rangées vers le sud ; ses escaliers et la lisière de sapins descendent avec elle.
- **La mer** : une barrière serrée de rochers, deux rangs par endroits. Plus de vapeur là où la lave rejoint l'eau.
- **Le pont** (`STONE_BRIDGE.deck`) : dessiné d'un seul tenant, une demi-case plus haut que ses cases. On ne monte plus sur le
  garde-corps du haut, et l'on passe derrière celui du bas. Ses flambeaux sont aux quatre coins. La lave sous le tablier ne
  s'anime plus : sa lueur de nuit, repeinte par-dessus tout, voilait le pont de rose.
- **Le volcan** remonte encore (`VENT`), avec son île et la boucle nord de la lave. Son lac ne passe plus sous le cône : on le
  voyait « sur le volcan » quand il s'effaçait, ou sous la lueur de nuit.
- Pas fait : les épreuves de chaque habitat (A-FAIRE.md).
- Essayé sous `?debug` : le vallon entier et des vallons à moitié bâtis, sans piège ni urne hors d'atteinte. `tsc` et `vite build` passent.

## L'île du volcan retouchée (15 décembre 2026)

Retour du joueur : « ajouter de la lave autour du volcan ? Remonter un peu le volcan. Quand la lave se jette dans la mer,
c'est pas top, il n'y a pas de transition. Et la transition entre les falaises et le sol du biome volcan se voit beaucoup trop. »

- **Le volcan** (`VENT`) remonte de deux cases. À son pied, un lac de lave en ellipse, à distance des rebords de l'île : ses
  coulées y finissent, et le cône le cache à moitié.
- **La falaise de l'île** (`VOLCANIC.cliff`, `paintVolcanicCliff`) : la roche sombre du jeu, repeinte aux teintes de la roche du
  joueur. Son dessus est évidé, sauf une bande de trois pixels le long du rebord : le pavé passe dessous, le kaki disparaît.
- **L'embouchure** : la roche suit la lave à travers la plage jusqu'à la mer. La coulée s'arrête une case avant l'eau, arrondie,
  et fume. Le bord de mer y est de roche mouillée (`VOLCANIC.shore`, `paintVolcanicShore` : le sable de `BLOB.island` évidé).
  Plus de palmier ni de galet clair sur cette roche.
- Essayé sous `?debug` : le vallon entier et 14 à moitié bâtis, sans piège ni urne hors d'atteinte. `tsc` et `vite build` passent.

## La roche et la lave du joueur, le dash du Repaire (15 décembre 2026)

« Voilà tout ce qu'il faut pour le tileset du biome volcan. » Cinq images Gemini au grain de 7,8 px : un bassin de lave, une
texture de lave et un sol de roche qui se raccordent, une bordure en neuf cases et vingt-cinq rochers. Elles sont ramenées au
pixel du jeu dans `assets/valley/volcanic.png` (`VOLCANIC`).

- **Les bords de lave** (`VOLCANIC.blob`) : un jeu « blob » taillé dans le bassin. Chaque bord est le morceau dont le contour
  se raccorde le mieux à ses coins. Les quatre coins rentrants sont refaits d'après le profil du bord, en arc de cercle.
  `atlas.ts` les pose à la place de `BLOB.lava` : vallon, salles Volcan, arènes de lave et plan du monde.
- **La surface** (`lavaflow.ts`, `useLavaTexture`) : la texture du joueur, 128 px. On lit la chaleur de chaque pixel et ses cinq
  teintes. Chaque image la déforme d'une houle lente, puis la repeint : les formes ondulent, le grain reste le sien.
- **Le sol** (`VOLCANIC.floor`) : 5 × 5 cases qui se répètent (83 px chez lui, 80 ici), ramenées à six teintes, à la place de
  la cendre de la Coulée de lave. Une allée peut maintenant avoir k × k cases (`laneTile`).
- **Les rochers** (`VOLCANIC.rocks`) : au milieu du flot, loin des berges et du pont, au vallon ; dans les lacs de lave des
  salles Volcan (`Biome.water.rocks`, tirés d'un hachage pour ne rien changer aux graines).
- **Le dash au Repaire** (`Actor.dashRate`, `HUB_DASH_RATE`) : « on peut dash vraiment plus souvent, juste dans le hub ». Les
  charges reviennent quatre fois plus vite (0,4 s au lieu de 1,6 s). En run, rien ne change.
- Essayé sous `?debug` : le vallon sans piège ni urne hors d'atteinte, une salle Volcan, le dash au Repaire et en run.
  `tsc` et `vite build` passent.

## Le vallon jusqu'à l'océan : volcan, nids et grands espaces (14 décembre 2026)

Retour du joueur, avec une nouvelle fournée de décors. « C'est pas grave si le HUB n'est pas un espace rectangulaire. »

- **La carte** (`CAMP_W` 152, `CAMP_H` 171, `CAMP_X` 66) : plus large des deux côtés, plus haute au sud. `CAMP_SHIFT` garde au camp
  et au lac leur dessin : le bruit se lit aux anciennes coordonnées.
- **L'océan** (`WorldMap.sea`, `Valley.ocean`, `COAST`) : la Banquise et une plage finissent sur la mer, qui ferme aussi l'est. On y nage ;
  des rochers posés en vrac arrêtent au large. Rides d'écume près du bord, eau unie ensuite. Les vagues (`shorewaves.ts`)
  sont cuites par blocs de huit cases, le long de la côte seulement.
- **Ténèbres et Cimetière** : le plateau gagne l'ouest, le Cimetière prend six rangées à la Banquise, et une même allée de
  pierre violette va de l'arche à l'urne des Spectre (`VALLEY_ART.paving`, les galets du jeu repeints).
- **Les dragons** : un plateau deux fois plus grand, qui déborde à droite. Nid géant, crâne et trésor au fond, colonnes
  entières et brisées autour, Dracolosse d'or à l'entrée.
- **Le volcan** (`VOLCANO`) : 24 images du joueur. Endormi sans la Coulée de lave ; bâtie, il s'éveille (douze images), puis boucle.
  `SpriteDef.anim` sert aussi à la fontaine et au bassin des Psy.
- **La lave** (`lavaflow.ts`) : « le bruit est chelou, trop pixelisé ». Le bruit laisse la place à de grands plis aux bords nets,
  aux couleurs du volcan. 96 images peintes une à une. Elle se jette dans la mer, avec de la vapeur.
- **Le pont** (`STONE_BRIDGE`) : celui du joueur. Son garde-corps de devant passe par-dessus qui le traverse.
- **Les décors** (`DECOR_ART`) : grange, tours de refroidissement et pylônes, fontaine à trois vasques, statue, portail, nid de brindilles.
- **Dormir dans son nid** (`Camp`, `restingBody`) : on mesure le Pokémon couché sur sa planche. Son ventre touche le fond du nid, le
  bord de devant (`over`) passe devant lui ; plus large que le creux, il va flâner. Les plus petits d'abord. Le second nid d'une zone reste
  vide une fois sur deux.
- **Se nicher** (`Camp.nestle`, `Camp.nesting`) : E devant un nid libre ; une direction, un dash ou E, et l'on se lève où l'on était.
- **Psy** : le cristal et les éclats flottent (`SpriteDef.float`). On bute sur les coussins ; de petits Psy (`CUSHIONED`) y dorment.
- Essayé sous `?debug` : le vallon complet et 14 à moitié bâtis sans piège ni urne hors d'atteinte ; huit nids, entrée et
  sortie au clavier ; de jour et de nuit. `tsc` et `vite build` passent.

## Le vallon arpenté : on nage, on circule, chaque urne à sa place (14 décembre 2026)

Seize remarques du joueur après une promenade dans le vallon habité.

- **L'eau** (`WorldMap.pools`, `Plot.blob`) : « on peut pas nager dans l'eau des habitats ». Les bassins de la Fontaine et
  les mares du Marais étaient des obstacles peints. C'est maintenant de l'eau : on y nage, elle scintille comme le
  lac. `pools` dit au rendu de ne pas repeindre en bleu ce qui a déjà son décor. La Dune a une oasis.
- **Le lac** (`Camp.build`) : il débordait de la zone jouable, et l'on butait en pleine eau sur la droite. Toute son
  eau est ouverte. **L'île** du temple touchait la rive sud une fois le vallon ouvert : quatre rangées d'eau l'en
  séparent, toujours (`inLake`, `inIsland`).
- **Dune et volcan** (`NORTH_STEPS`) : la corniche se sautait d'un dash vers le bas, sans retour. Trois escaliers
  taillés dans le bord nord, vus de derrière (une rangée, `rise: -1`). Une volée de plus vers la Banquise.
- **Les urnes** : 20 × 28 px au lieu de 28 × 39. Le joueur les a fait repeindre dans la foulée, en deux planches (pleines,
  vides) au même cadrage : le col vide n'est plus retouché par nous, la flamme du Spectre dépasse du sien. Une seule règle pour les placer
  (`Plot.urnAt`) : au bout de l'axe par où l'on entre, au point fort de la zone, et rien d'autre autour.
- **E répond toujours** (`main.ts`, `Camp.barren`, `lureable`) : nectar posé, déjà posé, réserve vide (et lequel il faut),
  ou plus personne à attirer, ce que l'invite dit avant même d'appuyer. Avant, les refus étaient muets.
- **Ténèbres, Dragon, Psy** (`DARK_ART`, `DRAGON_ART`, `PSYCHIC_ART`) : d'abord des pièces du jeu recolorées, puis les planches
  du joueur, peintes par Gemini. Arche en croissant de lune, Absol d'obsidienne et brasiers mauves ; nid géant où dort un
  dragon, Dracolosse d'or, crâne, trésor, œufs et crocs de roche ; cristal en lévitation, sphère armillaire, bassin et
  coussins. L'urne reste au centre, sur son cercle de runes. `SpriteDef.glowAt` dit d'où vient la lueur (la flamme,
  les yeux, l'étoile), et sur quel rayon.
- **Les nids** (`BEDS`) : les tapis carrés « rendaient chelou ». Dix-huit nids peints, un par type, en 3 × 3 cases, et le même
  en 2 × 2 (`SMALL_BED`) là où la place manque. Le Combat a le sien, posé sur le tatami ; le Cimetière aussi, qui n'en avait
  jamais eu : entre les stèles, aucun ne tenait.
- **Les planches** (`PLATES`, `assets/valley/`) : découpées à leur grain (5 px chez Gemini), ramenées à l'échelle, rangées côte
  à côte sous l'atlas. `paintBeds`, `roundNest` et `Interior general.png` ne servent plus : retirés.
- **Moins de rochers** (`Plot.edge`) : ils se tiennent contre les parois, les passages restent nets.
- **Les Vol** : leurs perchoirs venaient d'un parcours à pied depuis le sommet, qui ne descendait pas les escaliers. Ils
  ont toute la montagne, chacun son coin, et le Perchoir trois terrasses larges au lieu de quatre corniches.
- **La lave** : cinq fois plus lente, sans dérive, peu de bulles ; motif de 128 px, peint image par image.
- **Un seul Lokhlass** (`Camp.moor`) : il y en avait un par rive, plus ceux qu'on avait libérés. Le passeur est le
  vôtre ; il attend du côté où l'on est.
- Essayé sous `?debug` : 46 vallons, puis 36 avec les nouvelles planches (chaque habitat seul, les 18, et au hasard) sans piège ni urne hors d'atteinte ;
  Dune et volcan dans les deux sens, nage dans chaque bassin, les quatre réponses de l'urne. `tsc` et `vite build` passent.

## Le vallon habité : urnes, ambiances, conversations (14 décembre 2026)

Le joueur, à trois propositions : « on peut faire les trois », « voir les Pokémon discuter entre eux, ajouter plein
de lignes de dialogues », « tu peux ajouter ces dragons au biome », et « il y a beaucoup de murs invisibles
entre les différents biomes ». Puis la planche de ses dix-huit urnes, peintes par Gemini.

- **Les murs invisibles** (`Valley.openGaps`, `wildMargins`) : hors des cases ouvertes, la carte était barrée
  d'un bloc, arbre ou pas. Les bandes de forêt entre deux zones se traversent entre les troncs, l'herbe nue au
  bord aussi, et un décor ne barre plus que les cases qu'il couvre (`Valley.put`). De 486 cases barrées sans
  rien de visible à environ 200, presque toutes des bassins, des garde-corps ou la coulée de lave.
  `traps(pokhades)` (`debug/valley.ts`) cherche les cases où l'on saute d'un dash sans pouvoir revenir.
- **Les urnes** (`URNS`, `URN_GLOW`, `assets/valley/urns.png`) : une par type. La planche de 2000 × 1500 a été
  découpée et ramenée à 28 × 39 px par urne, en deux états : pleine, et vide (le nectar du col assombri). Le camp
  échange l'un pour l'autre ; pleine, elle luit la nuit (`SpriteDef.glow`) et son parfum monte. Visiteur arrivé :
  une colonne de lumière, qui jaillit quand on approche. Elle se place à découvert, pas derrière un lampadaire.
- **Une ambiance par zone** (`ZONE_LOOK`, `render/haze.ts`) : fumée aux quatre cheminées de la Centrale et au
  cratère (`WorldMap.chimneys`), brume au Cimetière, au Marais, à la Falaise et au Nid (`AmbientZone.mist`). Ce
  sont la bouffée et la nappe de brouillard d'Essentials. Duvet au Perchoir, éclats au Sanctuaire, poussière à
  l'Éboulis et à la Mine, pétales plus serrés à la Fontaine.
- **Des habitants actifs** (`run/habits.ts`) : les Feu se chauffent au bord de la lave, les Spectre se
  dissipent et reparaissent ailleurs, les Insecte se cachent dans l'herbe haute (on les déniche en
  approchant), les Vol voltigent, les Psy lévitent, les Glace patinent, les Ténèbres vous suivent à distance. Les
  autres parcourent leur zone. Écart voulu : on avait dit « les Spectre ne sortent que la nuit », mais il fait
  toujours nuit au Repaire. `Valley.haunts` relève où aller ; `gridPath` les garde dans leur zone.
- **Les conversations** (`run/gossip.ts`, `data/chatter.ts`) : deux voisins à l'écran se retrouvent, se font face
  et se répondent. Environ 500 répliques : de tout et de rien (une moitié pour le Repaire seul), par type, entre
  types, et ce que chacun marmonne seul. Deux conversations à la fois au plus ; parler à l'un d'eux (E)
  l'interrompt, passer à côté non. Les figurants de la boutique discutent aussi.
- **Quatre dragons** (`RARE_FAUNA`, `bestiary.json`) : Minidraco au Lac, Draby au Rocailleux, Griknot au Volcan,
  Mucuscule au Marais. Dans une salle sur trois, dès la troisième salle du deuxième acte (`Run.fauna`).
  Leurs planches Idle et Hop, que le dépôt Godot n'a pas, viennent de SpriteCollab.
- Essayé sous `?debug` : 121 vallons à moitié bâtis sans piège ni urne hors d'atteinte, chaque habitant dans sa
  zone pendant une minute, nectar posé, conversations au vallon et à la boutique. `tsc` et `vite build` passent.

## Le vallon prend vie (14 décembre 2026)

Retour de partie sur le vallon redessiné : la lave est figée, les Pokémon « ne sont pas vraiment triés par
habitat », les sols se raccordent mal, « on ne peut pas traverser les barrières », le Nid du dragon est petit.

- **Chacun chez son type** (`homeType`, `meta/habitats.ts`) : un libéré va à l'habitat de son *premier*
  type (les Normal/Vol au Perchoir). Son second type ne sert que si l'habitat du premier n'est pas bâti, ou
  si l'autre serait vide. Avant, l'un ou l'autre suffisait, dans l'ordre de la liste. Et personne n'est plus
  posé chez le voisin (`freeSpot` reçoit un filtre, `valleyZone`).
- **La lave** (`render/lavaflow.ts`) : au moment de cuire le sol, on relève les pixels rouges ; à l'écran, un
  bruit périodique de 24 images, aux couleurs du tileset, les remplace et dérive. Des bulles, des flammèches,
  une lueur, et la nuit elle éclaire. Les cascades (`SpriteDef.flow`) défilent par motif de 16 px, l'écume
  reste au pied. Le biome Volcan en profite. Moins d'une milliseconde par image.
- **La caméra recule** au vallon (`Renderer.setWide`, `inValley`) : un cran d'échelle entière de moins, donc
  des pixels nets, en 0,9 s ; à mi-chemin sur une petite fenêtre. `projector` suit l'échelle du moment.
- **Une couche par type** (`BEDS`, `paintBeds`) : dix-sept, nées de la paille ou d'un tapis du jeu, recolorées,
  avec un petit décor ; le Combat garde son tatami. Deux cases sur deux là où trois ne tiennent pas.
- **Les sols** (`Renderer.blendSoils`) : entre deux sols du relief, ou un sol et le chemin, la limite ondule
  pixel par pixel, soulignée d'un trait d'ombre. Plus de carrés rouges au dos des berges de lave, ni de
  carrés clairs au coin des rebords (`shadeElevation` suit le dessin de la tuile).
- **Le dash** traverse clôtures, grilles et haies, et saute une corniche vers le bas (`WorldMap.ledge`),
  jamais vers le haut : la montagne se monte toujours par ses escaliers.
- **Le Nid du dragon** gagne cinq rangées sur l'Éboulis.
- Essayé sous `?debug` : 2 395 dashs au hasard dans le vallon sans un blocage, 74 vallons à moitié bâtis sans
  une urne hors d'atteinte, chaque habitant dans sa zone après une minute. `tsc` et `vite build` passent.

## Le vallon dessiné par le joueur (14 décembre 2026)

Le joueur : « tu peux me donner juste le plan global sans les nouveaux habitats du hub central je vais
faire des annotations dessus pour te dire ce que j veux vraiment », puis une image du Repaire entier et
sa légende, zone par zone. Le vallon d'avant (des zones tirées d'un bruit) laisse la place à ce plan.

- **Un fichier à lui** (`run/valley.ts`, sorti de `run/camp.ts`, qui perd 1 500 lignes) : le plan est
  relevé case par case, compté depuis le feu. `ZONES` (la place de chaque habitat), `DIRT` et `PAVED`
  (les routes), `levelAt` (les étages), `STAIRS`, `LAVA`, `BRIDGE` ; puis `Valley` pose le paysage et
  `Plot` le décor de chaque habitat bâti.
- **La carte** passe de 104 × 108 à 118 × 158 cases (`CAMP_W`, `CAMP_H`). Les colonnes sont gagnées à
  droite : le feu garde la sienne (`CAMP_X`), le camp, le lac et l'île ne bougent pas.
- **Deux sortes de zones** : le relief (montagne, falaise, volcan, dune, banquise) est là dès le premier
  habitat, avec ses escaliers ; les autres zones sont de la forêt qu'on défriche en bâtissant. Les étages
  ne dépendent donc plus de ce qui est bâti à côté. `generate` ouvre ces cases par `open` (`valleyOpen`),
  plus par des poches rondes.
- **La montagne** : des ovales emboîtés, jusqu'à quatre étages au Perchoir ; quatre volées du Sanctuaire au
  sommet, deux de la Mine au Nid du dragon. La Banquise est une marche plus bas : un rebord et trois
  escaliers sans changement d'étage (`rise: 0`).
- **Les sols se touchent** (`WorldMap.lanes[].edge`) : roche, cendre, sable, neige et pavé comptent
  comme un même sol pour leurs bords, sans liseré d'herbe entre eux.
- **Décors** (`VALLEY_ART`) : usine à quatre cheminées, cuves, haies et bac d'Essentials, dans 24 rangées
  ajoutées sous l'atlas (`ATLAS_ROWS`) ; cerisiers, champignons violets, cristaux violets, grille de fer et
  clôture d'acier repeints à partir du tileset (`paintValley`, `assets/atlas.ts`).
- **Le plan de Charpenti** suit (`VALLEY_PLAN`, `meta/habitats.ts`) : chaque habitat à sa place.
- **Ce qui manque** pour ressembler tout à fait à l'image est dans [ASSETS-GEMINI.md](ASSETS-GEMINI.md),
  que le joueur fera générer.
- Essayé sous `?debug` : l'image du Repaire entier comparée au plan (`debug/valley.ts`, `picture`) ; les
  quinze escaliers montés et descendus au clavier, la route du lac à la neige, le pont ; 60 vallons à
  moitié bâtis sans une urne hors d'atteinte. `tsc` et `vite build` passent.

## L'esquive parfaite, pour de bon (13 décembre 2026)

Retour de partie : « les esquives, les dashs, je trouve pas très intéressant ». L'esquive parfaite existait
depuis le 8 décembre (README, « Un combat plus nerveux »), mais on ne la voyait presque jamais : il fallait
qu'un coup nous touche en plein bond, et un dash emporte à quatre cases.

| Dash parti avant l'impact | Zone, avant | Tir et mêlée, avant | Maintenant (les trois) |
| --- | --- | --- | --- |
| 0,08 s ou moins | parfait | rien | parfait |
| 0,08 à 0,3 s | rien | rien | parfait |
| plus de 0,3 s | rien | rien | rien |

- **Sortir au dernier moment compte** (`Combat.escaped`, `PERFECT_WINDOW`, `Actor.dashAge`) : une zone, un
  tir ou un coup de mêlée qui frappe là d'où le dash vient de nous emporter, parti depuis moins de 0,3 s.
  Traverser le coup en plein bond compte toujours. Sortir à pied, non.
- **La riposte** (`PERFECT_CRIT`, `RIPOSTE_TAIL`) : le prochain coup qui porte est critique, et lui seul ; on a
  3 s pour le placer (avant, tous les coups pendant 1,5 s, souvent finies avant d'être revenu au contact). La
  charge de dash rendue sert à revenir.
- **Ça se voit** (`renderer.ts`) : les bords de l'écran se dorent pendant le ralenti ; tant que la riposte
  attend, une lueur au corps et un anneau doré qui se referme avec le temps.
- Essayé sous `?debug`, à la touche, sur des attaques posées exprès : le tableau ci-dessus ; 12 ripostes
  critiques sur 12, et 0 sur 12 au coup d'après. Pas mesuré : l'effet sur la durée d'une run.

## La montagne de glace (13 décembre 2026)

Suite de la montagne de lave, à l'ouest, avec le joueur : du relief de ce côté aussi, et de la vraie glace
(« la glace, elle n'existe pas dans cette partie-là »).

- **Deux étages** (`VALLEY_SEEDS.level`) : du Cimetière, au sol, on monte au Perchoir, au premier, puis à
  la Banquise, au deuxième. Mêmes règles qu'à l'est (`valleyFloors`), en roche enneigée (`COLD`). Le Perchoir
  n'a plus son petit piton : l'étage entier en tient lieu, la statue ailée entre ses sapins. Le sentier de
  l'ouest contourne la montagne.
- **Le lac gelé** : au sommet, on y glisse tout droit jusqu'au premier obstacle, comme à la Montagne glacée
  des runs (`WorldMap.ice`, `Actor.onIce`). Un îlot de neige porte l'urne : d'en face, on y glisse ; par la
  rive, on en fait le tour.
- **Un sommet, un lac** (`summitLake`) : la lave et la glace se taillent de la même façon, là où le sommet est
  le plus profond, l'île au milieu de la largeur.
- **Plus de pelouse inaccessible** : au pied des montagnes, les bandes que rien n'atteint deviennent de la
  forêt (verte à l'est, gelée à l'ouest).
- **Un accès garanti** (`clearWay`) : un vallon à moitié bâti sur quarante coupait toute la montagne de lave
  (un décor semé dans le seul passage, à l'entrée de la prairie). Le décor posé, si une zone n'est plus
  atteinte, on ôte l'arbre, le rocher ou la clôture du chemin le plus court. Et chaque urne est à l'étage le
  plus haut de sa zone.
- Essayé sous `?debug` : les dix-huit urnes rejointes à pied, la glissade jusqu'à l'urne de glace, le duel sur
  l'îlot, et 200 vallons à moitié bâtis (`debug/valley.ts`) sans une urne coupée.

## La montagne du vallon (13 décembre 2026)

Retour de partie : « la zone métal, ville, je suis pas fan » ; « des endroits où les Pokémon dorment, il
faudra pouvoir marcher dessus » ; « un Blizzi dans une prairie, un Pokémon crabe dans la forêt » ; « la
banquise, qu'elle continue derrière les arbres […] des arbres gelés » ; « le sol du cimetière plus
grand » ; « plusieurs étages, pour avoir plus de relief […] un grand lac de lave au milieu, et une petite
île, et un petit passage […] en passant par un désert ».

- **Les étages** (`run/camp.ts`, `VALLEY_SEEDS.level`, `valleyFloors`) : l'est du vallon monte vers le
  nord (vu de dessus, un escalier descend vers le sud). Du Pâturage, au sol, on gagne le pied de la Dune ;
  au premier, la Dune et la mine ; au deuxième, la Centrale ; au troisième, la Coulée de lave. Rebord,
  paroi et dessus praticable comme aux plateaux des runs ; un escalier par zone. Là où deux étages
  d'écart se toucheraient, le plus haut recule en terrasse. Le plan se fait à part : chaque escalier doit
  donner sur l'étage juste en dessous, en un point qu'on atteint à pied depuis le feu ; une zone sans
  escalier possible (ses voisines pas encore bâties) reste au sol, et monte quand on les bâtit. Le sentier
  de l'est contourne la montagne et rejoint celui du débarcadère.
- **Le lac de lave** : il remplit le sommet ; une île au milieu, deux braseros, l'urne ; une passerelle de
  deux cases depuis la rive sud.
- **La Forge, une mine de fer** : du gravier, l'entrée de la mine entre deux braseros, des filons, du
  minerai en caisses et en tonneaux. (Avant : un dallage, des piliers, une statue.)
- **La forêt gelée** (`frozenWoods`) : la Banquise bâtie, la neige gagne la forêt du nord-ouest jusqu'au
  lac et tout le flanc ouest, d'un seul tenant avec elle ; les arbres deviennent des sapins enneigés.
- **Chacun chez soi** (`build`, `HABITAT_DWELLERS`, `homeless`) : cinq libérés par habitat ; un libéré dont
  un type a son habitat ne flâne plus ailleurs au Repaire. Quelques-uns, dont l'habitat est plein, vont
  s'asseoir au feu et à la buvette. `data/types.json` oubliait Vipélierre, Tylton et leurs évolutions :
  ils ont leur habitat et leur bonus de niveaux.
- **On marche partout** : tapis et paille ne barrent plus leurs neuf cases (`denTiles`), et un habitant du
  Repaire ne repousse presque plus le joueur (main.ts, `CAMP_SHOVE`).
- **Aussi** : la cendre sur tout le Cimetière ; un enclos de bois au Pâturage, où ses habitants paissent ;
  les mannequins du Tatami toujours là, même sans élève.
- **Réparé** : au Perchoir et au Nid du dragon, l'urne était hors d'atteinte (le pied de l'escalier était
  barré). Les urnes se posent maintenant en dernier, toujours sur une case qu'on atteint (`walkable`).
  `debug/valley.ts`, un banc à charger à la main dans la console de `?debug`, parcourt le Repaire à pied et
  dit quelles urnes sont coupées, pour le vallon entier ou à moitié bâti : aucune sur 40 tirages.

## Un vallon aux zones libres (13 décembre 2026)

Suite du même retour : « la façon dont tu répartis les biomes, de gauche à droite sur plein de
rectangles qui s'enchaînent comme ça, c'est un peu bizarre […] la glace sort un peu de nulle part » ;
« l'espace magma, on peut améliorer » ; « tout de dragon, il est très chelou ».

- **Plus de grille** (`run/camp.ts`, `VALLEY_SEEDS`, `valleyOwner`) : chaque habitat a son germe, posé
  librement (en trois bandes décalées, du froid à l'ouest au feu à l'est, des eaux au nord à la roche
  au sud, comme VALLEY_ORDER), et sa taille. Une case du vallon revient au germe le plus proche, la
  distance divisée par sa taille et mesurée sur un plan tordu par deux bruits lisses : des zones de 11
  à 23 cases de large, de formes toutes différentes, qui s'emboîtent comme des alvéoles, aux lisières
  sinueuses. Le bord du vallon ondule lui aussi. Mis en cache par position du feu.
- **Ce qui en découle** : le cadre d'une zone (`habitatCell`) est le rectangle de ses cases ; son décor
  se pose autour de son germe (`seedAt`) ; sa poche dans la forêt suit sa forme (`regionPockets`, de
  petits ronds semés sur ses cases) ; son terrain (`zoneArea`) va jusqu'à la lisière d'une voisine
  bâtie et s'arrête `ZONE_INSET` plus tôt face à la forêt ; le chemin de terre s'efface là où tout
  autour est bâti (`between`, en sondant les cases voisines) ; les promenades serpentent davantage ;
  le piquet d'une zone à bâtir se plante au bord de la promenade, à hauteur de son germe.
- **La Coulée de lave, un volcan** : un cône de roche brune sur la cendre, son cratère plein de lave au
  sommet, l'escalier taillé dans son flanc entre deux braseros, l'urne en haut ; deux grandes coulées
  à son pied, de part et d'autre (grandes et peu bruitées : l'autotuile de la lave a des angles
  droits, une petite nappe bruitée finissait en croix).
- **Le Nid du dragon, un piton** : sur une steppe d'herbe sèche, un piton de roche brune ; au sommet,
  le grand nid de paille où dorment ses habitants et le cristal qui luit ; l'escalier, l'urne en
  haut ; plus de lave (le volcan est à côté).
- Essayé sous `?debug`, les dix-huit habitats bâtis : la Banquise contre la Fontaine et la Mare, le
  Perchoir et son escalier, le volcan, le piton. `tsc` et `vite build` passent. Le plan de Charpenti
  reste une grille (un schéma).

## Le duel du visiteur, les falaises du vallon (13 décembre 2026)

Retour de partie du 13 décembre 2026 (capture d'une falaise à l'appui) : le passager de Lokhlass
« devant le Lokhlass, sur la tête », et figé ; les rayons de la Centrale ; « toutes tes falaises, elles
font un truc chelou » ; « pour l'avoir, faut le combattre, et si on gagne le combat, il nous rejoint
[…] s'il y a de la place, sinon il va en attente avec le Dracolosse […] ça crée un peu une arène » ;
« les urnes, là où tu as mis des falaises, en hauteur, avec un petit escalier » ; des particules
« un peu trop too much » ; « toutes tes zones, c'est vraiment des carrés ».

- **Le duel** (main.ts, `startDuel`, `DUEL_*`) : parler au visiteur d'une urne le met en garde, en
  Pokémon de champion (deux barres, son entrée en puissance, pas de recul), deux niveaux au-dessus de
  la moyenne de l'équipe. L'arène de la tour se pose sur lui (`Combat.closeArena`, qui prend
  désormais un rayon : 7,5 cases, 4,5 une fois resserrée ; elle tient tant qu'un Pokémon de champion
  est debout, plus seulement un gardien), son mur au style de son type. La barre du haut dit
  « Visiteur de “l'habitat” ». Battu (`combat.defeated`, au Repaire), il est marqué `beaten`
  (Save.habitatLures) et l'écran du visiteur s'ouvre : dans l'équipe, au Repaire, ou dans la file de
  Dracolosse si le Repaire est plein (`welcomeMon`). Perdu (toute l'équipe à terre : au Repaire, ce
  n'est plus la fin de run) ou abandonné (à plus de 12 cases) : il retourne près de l'urne, l'équipe
  se relève, on peut revenir.
- **Lokhlass** (`Camp.ride`) : quand il nage vers le sud, son passager est dessiné juste avant lui (la
  tête de Lokhlass passe devant) ; il tangue au rythme de la nage, les pattes en mouvement.
- **La Centrale** : plus de barrière électrique (des rayons immobiles) ; deux piliers à l'entrée, des
  caisses et des tonneaux le long du bord.
- **Les falaises** (`decorateHabitat`, `cliff`) : une seule rangée de paroi sous le rebord (il y en
  avait deux, empilées comme des briques) ; comme aux plateaux des runs, seul le rebord bloque et le
  dessus se parcourt (`WorldMap.cliff` : il s'éclaire, on y est un étage plus haut). Au Perchoir, à la
  Falaise et au Nid du dragon, un escalier de deux cases est taillé dans le rebord sud, et l'urne de
  l'habitat est posée en haut, à côté (`ValleyHome.urn`).
- **Moins carré** (`zoneArea`, `smoothNoise`) : du côté de la forêt aussi, le bord d'une zone ondule ;
  l'herbe perce le sol de chaque zone par endroits (`ZONE_HOLES`), jamais dans le coin où l'on flâne.
- **Les particules** (`ZONE_LOOK`) : une sorte par lieu, là seulement où elle dit quelque chose (neige
  à la Banquise, braises à la lave, étincelles à la Centrale, lucioles, bulles, feux follets, pétales,
  sable, pollen du Jardin) ; plus rien au Perchoir, à la Mare, à la Forge, au Tatami, au Pâturage, au
  Sanctuaire, à l'Éboulis, au Nid du dragon. Les teintes sombres (Falaise, Cimetière, Marais) adoucies.
- Essayé sous `?debug` : un duel gagné (Salamèche, arène de lave, écran du visiteur), un duel perdu
  (pas d'écran de fin de run, le visiteur à sa place, le nectar gardé) ; la traversée vers le sud ;
  l'escalier de la Falaise monté jusqu'à l'urne. `tsc` et `vite build` passent. Pas fait : un vallon
  qui ne soit plus une grille de rectangles (« la glace sort un peu de nulle part ») ; la Coulée de
  lave et le Nid du dragon à refaire ; les autres zones à rendre crédibles.

## Les urnes du vallon (13 décembre 2026)

Retour de partie du 12 décembre 2026 : « je veux que ce soit que des Pokémon débloqués qui aillent
dans ces zones. Et […] dans chacune de ces zones, une espèce d'encens spécial qui peut permettre de
faire venir des Pokémon […] les encens qu'on crée avec le [Queulorior] » ; « une suite un peu plus
logique entre les enchaînements » ; « la centrale électrique, on dirait pas vraiment une centrale » ;
« un espèce de tatami, on peut même pas aller dessus ».

- **Que des libérés** (`run/camp.ts`, `build`) : un habitat ne loge que les libérés de son type (trois
  au plus, les derniers venus). Plus de sauvages de passage ni de navettes entre voisins
  (`Habitat.visitors` et `VALLEY_ROAMERS` retirés) : un habitat sans libéré de son type reste vide.
- **Les urnes** (`Camp.urns`, `Save.habitatLures`, `meta/crafting.ts`, `nectarFor`) : chaque habitat a
  une urne de pierre au bout de son coin de flâne. Les quatre nectars de Queulorior se partagent les
  dix-huit types, un chacun : devant l'urne, l'invite dit lequel il faut et combien on en a ; E le
  pose (`camp.onLure`, main.ts). Le visiteur se choisit tout de suite (`lureVisitor`, ui/campscreen.ts :
  une forme de base de la faune, pas encore libérée, pas légendaire, du type de l'habitat, ni déjà
  attendue par un autre nectar), arrive en `NECTAR_ROOMS` salles franchies en run (`tickCraft` rend les
  types arrivés, une notification le dit), et attend à côté de l'urne, pastille allumée
  (`posts`, station `visitor` avec `arg` = 1 + l'habitat). Lui parler ouvre l'écran du visiteur de
  l'atelier, avec sa réplique ; accueilli, il est libéré et s'installe dans l'habitat.
- **Un vallon dans l'ordre** (`meta/habitats.ts`, `VALLEY_ORDER` ; `habitatCell` et `zoneArea` passent
  par la place de chaque habitat, le plan de Charpenti aussi) : chaque zone touche celles qui lui
  ressemblent. Au bord du lac, la Banquise, la Mare, le Marais, le Sous-bois, le Jardin, le Pâturage ;
  au milieu, le Perchoir, la Fontaine, le Sanctuaire, le Tatami, la Forge, la Centrale ; au sud, le
  Cimetière, la Falaise, l'Éboulis, le Nid du dragon, la Dune, la Coulée de lave. HABITATS garde
  l'ordre du bâtisseur (ses prix).
- **La Centrale** (`world/tiles.ts`, `POWER_PLANT`) : une enceinte de dalles, la turbine, le
  générateur, le réacteur au bouton rouge et des bonbonnes au fond (Factory interior.png
  d'Essentials, recopiée dans l'atlas), le poste de contrôle, la barrière électrique de l'arène
  d'Électhor de part et d'autre de l'entrée, des pylônes aux quatre coins ; les éclats et les rochers
  restent sur l'herbe, dehors.
- **Le Tatami** : plus de natte à part qui bloquait le passage ; on dort à même le grand tatami, qui
  se traverse (`DENS`, `{ spot: true }`).
- Essayé sous `?debug` : les dix-huit urnes ; un Nectar Ardent posé à la Coulée de lave (visiteur
  Funécire, Spectre/Feu), cinq salles, Funécire à côté de l'urne, accueilli, installé dans la zone ;
  le tatami sans case bloquée ; la Centrale. `tsc` et `vite build` passent. Pas fait : la traversée de
  Lokhlass plus fluide (« pas très grave »).

## Des combats plus longs (12 décembre 2026)

Retour de partie du 12 décembre 2026 : « le jeu est trop simple. Il faudrait que les Pokémon
adverses aient plus de vie et […] moins de Pokémon en général dans les runs, mais que les combats
soient plus longs […] Dès que tu as 2 Pokémon, le jeu est trop facile ». Proposé, puis choisi par
le joueur :

- **Plus de vie** (`main.ts`, `ENEMY_HP_BY_ACT`) : les sauvages d'une run ont ×1,6 PV au premier
  acte, ×1,8 au deuxième, ×2 au troisième et après. Les Pokémon de champion et l'as n'en prennent
  que la moitié (×1,3 à ×1,5), réglés qu'ils sont barre par barre. Pas dans la tour du temple.
- **Moins de sauvages** (`run/room.ts`, `ROOM_CROWD`) : 30 % de moins dans une salle de combat
  ordinaire, en autant de vagues (Défi, Piège, Horde inchangés).
- **Un chef par salle** (`CHIEF_LEVELS`, `CHIEF_BARS`) : dès le deuxième acte, la dernière vague est
  menée par un Pokémon de champion trois niveaux au-dessus : deux barres, son entrée en puissance,
  ses attaques les plus fortes, il ne recule pas. Si un top dresseur ajoute sa vague, le chef mène
  l'avant-dernière ; le top dresseur garde le niveau de la salle.
- **L'équipe compte dès deux** (`WILD_BASE_TEAM` à 1, `WILD_HP_PER_MEMBER` à 0,35) : les sauvages se
  renforcent dès le deuxième membre, +35 % de PV et +10 % d'attaque par membre (au lieu de +20 % dès
  le troisième). Les compagnons frappent à 40 % du Pokémon mené (`COMPANION_DAMAGE`, 80 % avant).
- Ce que ça donne (salle 12, deuxième acte, deux membres) : un sauvage niv. 24 a 140 à 157 PV, au
  lieu d'une soixantaine ; quatre vagues de 3 à 5 sauvages, la dernière menée par le chef (un
  Loupio niv. 27, 218 PV par barre). Les fiches du savant (`data/lore.ts`) le disent.
- Pas mesuré au banc (`debug/balance.ts` ne joue que des combats de champion) : la durée d'une
  salle, et si le jeu en solo, qui perdait déjà une fois sur deux à l'acte 3, reste faisable.

## Un vallon d'un seul tenant (12 décembre 2026)

Retours de partie du 12 décembre 2026 : « quand je suis dans le hub, ça rentre tout seul dans la
tour » ; « quand on est sur le Lokhlass […] si on le voit se déplacer très vite, ça peut rendre ça
plus sympa » ; « que la transition entre chaque zone d'habitat paraisse naturelle […] pas forcément
qu'on passe sur les petits chemins de terre » ; « pour la lave, un peu plus grand » ; « pas que des
paillasses partout […] adapter les lieux de repos de chaque Pokémon » ; « un [Pokémon] caché
derrière un arbre » à la Banquise.

- **[E] pour partir** (`run/camp.ts`, `atGate`, `atTemple`) : l'arche et la porte de la tour ne
  partent plus quand on marche dessus. Devant elles, l'invite « [E] Partir en run » ou « [E] Entrer
  dans la tour » ; E lance `onLeave` ou `onTemple` (mêmes refus qu'avant).
- **À dos de Lokhlass** (`Camp.crossing`, `waterPath`, `ride`) : plus de voile. Le joueur saute sur
  le dos du passeur (`Actor.perch`), qui file sur le lac, sillage et éclaboussures, par le plus court
  chemin d'eau (parcours en largeur sur les cases d'eau, puis lissé en lignes droites), en deux
  secondes et demie au plus (`RIDE_SPEED`, `RIDE_MAX`), et le dépose sur l'autre rive ; l'autre
  Lokhlass s'efface le temps du voyage et chacun retrouve sa rive. Les touches attendent l'arrivée
  (`Camp.riding`, main.ts). Sans chemin d'eau, l'ancien voile reste en secours.
- **Des zones qui se touchent** (`zoneArea`, `seam`) : du côté d'une voisine bâtie, le terrain d'une
  zone s'avance jusqu'au milieu de la promenade, par une lisière qui ondule (deux ondes de bruit
  lisse, la même pour les deux voisines) ; le chemin de terre s'efface là où toutes les zones qui le
  bordent sont bâties (`buildValley`, `between`) et ne reste que le long de la forêt et des zones
  qui attendent. La neige du Perchoir et de la Banquise est posée d'un seul tenant
  (`ValleyTools.grounds`), sans liseré d'herbe entre elles.
- **La Coulée de lave**, deux fois plus de lave : un lac sur toute la moitié nord (deux nappes qui
  se chevauchent et la coulée qui en sort vers le sud-est), une mare au sud-ouest ; on flâne sur la
  bande de cendre du sud.
- **Une couche par type** (`DENS`) : la paille reste au Perchoir, au Pâturage et au Nid du dragon.
  Ailleurs, des tapis d'Essentials (Interior general.png, 3 × 3 cases, recopiés dans l'atlas,
  `DEN_RUGS`) : une serviette de plage à la Mare, une natte orange à la Dune, un tapis de circuits à
  la Centrale, le tapis de méditation au Sanctuaire, le rose à la Fontaine, le bleu-gris à la Forge,
  le coussin orange de l'arène du feu (Gyms interior.png) à la Coulée de lave ; à même le
  grand tatami au Tatami (13 décembre : une natte à part bloquait le passage).
  Ou bien on dort au pied d'un décor : devant un tipi à la Banquise (elle en a
  deux), contre un tronc couché au Sous-bois, au pied d'un massif au Jardin, d'un champignon géant
  au Marais, d'un arbre creux au Cimetière, d'un gros rocher à l'Éboulis, d'un arbre sombre à la
  Falaise.
- **Personne derrière un arbre** (`decorateHabitat`, `hides`) : un grand décor semé (arbre, tipi,
  cactus…) ne peut plus couvrir de son feuillage le coin où l'on flâne ni une couche.
- Essayé sous `?debug` avec les dix-huit habitats bâtis : les lisières (Centrale et Coulée, Mare et
  Pâturage, Marais et Cimetière, Éboulis et Falaise), la neige d'un seul tenant, les couches de
  chaque type ; sur quarante secondes de jeu, aucun habitant sous un grand arbre (seuls des buissons
  de deux cases cachent un instant qui passe derrière) ; la traversée à dos de Lokhlass ; l'arche et
  la tour à [E]. Aucune erreur dans la console, `tsc` et `vite build` passent.

## Les chromatiques (4 décembre 2026)

Demande du 4 décembre 2026 : « il faut ajouter la gestion des shiny et décider comment on pourrait
en avoir ». Décidé avec le joueur : on les chasse en run (1 sur 1024, après la mesure du 7 décembre
ci-dessous), la Horde et la tour du temple font monter la chance, et un Charme Chroma s'achète chez
Alakazam.

- **Les couleurs** (`scripts/import-shiny.ts`, `src/data/shiny.json`, `assets/pmd.ts`) : SpriteCollab
  range la version chromatique de chaque planche à part (`<espèce>/0000/0001/`), repeinte pixel pour
  pixel. Plutôt que de doubler les 58 Mo de planches, le script compare les deux marches et en tire
  une table « couleur normale → couleur chromatique » par espèce (476 espèces sur 488, 44 Ko) ;
  `loadSheet(id, actions, shiny)` repeint toutes les planches de l'espèce au chargement. La table
  ne se charge qu'au premier chromatique (import dynamique, un morceau à part au build). Limite :
  quand l'artiste a repeint à part deux zones de même couleur (les oreilles de Carabaffe), elles
  prennent la teinte majoritaire. Les douze espèces sans chromatique chez SpriteCollab (ou redessiné)
  ont leur teinte tournée. Les illustrations chromatiques officielles (PokéAPI, 256 px) sont dans
  `public/game/artwork/shiny/` ; `setArt` retombe sur l'illustration normale teintée s'il en manque une.
  À relancer après `npm run import-assets` quand de nouvelles espèces arrivent :
  `node scripts/import-shiny.ts`.
- **L'individu** (`meta/mons.ts`, `Mon.shiny` ; `meta/save.ts`, `Candidate.shiny`) : un drapeau
  `true` ou absent (les sauvegardes d'avant n'en ont pas ; `migrate` retire toute autre valeur). Il
  suit le Pokémon partout : équipe en run, évolution et Méga (`Actor.shiny`), Repaire (`camp.build`
  reçoit les rangs des chromatiques), jeu en ligne (`ActorSnap.sh`, `Loadout.shiny`, message `camp`).
- **Les obtenir** (`meta/shiny.ts`, `main.ts` `spawnEnemy` et `combat.defeated`) : un sauvage dont la
  lignée se recrute est chromatique une fois sur 1024, une fois sur 128 en Horde ; au temple, le
  légendaire d'un étage déjà vaincu, une fois sur 16. Le **Charme Chroma** (`catalog.ts`, `charm`,
  icône SHINYCHARM d'Essentials ; 400, 800, 1 200 Baies) multiplie ces chances par 1,5, 2 puis 3.
  Vaincu, le sauvage chromatique fait attendre au Repaire sa forme de base, chromatique
  (`shinyRecruit`), sans jauge, même si une recrue ordinaire de l'espèce attend déjà ; le légendaire
  rejoint à la fin de son étage (`templeFloorDone`).
- **Le voir** : à l'apparition, une gerbe d'étoiles dorées (`CombatFx.shinySparkle`), le tintement
  « Shiny sparkle » d'Essentials (`sfx('shiny')`) et « Un X chromatique ! » ; puis deux petites étoiles
  qui scintillent sur son corps (`Renderer.drawTwinkles`, sans état : pareil chez l'invité). Dans
  l'interface, l'étoile rouge des fiches d'Essentials (`UI/shiny.png`, `essIcon('shiny')`,
  `shinyMark`) et l'illustration chromatique : HUD d'équipe, hutte de Porygon (pastille
  « Chromatique »), Pokédex (filtre Chromatiques, compte, vignette, chances de l'espèce), recrues de
  Dracolosse et fiche d'accueil (« Une recrue chromatique »), fiche C, Pension, évolution, bilan de
  run, notifications, exil, missions, joueurs en ligne.
- **Leçon** : « Les chromatiques », chez Bouldeneu (chapitre du Repaire).
- **Mesure du 7 décembre 2026** (« la fréquence sur de vraies runs ») : sous `?debug`, `goto(salle)`
  sur des runs entières (équipe de 1, 3 et 6), en comptant les sauvages des vagues que chaque salle
  planifie (`director.waves`, rôle `wild`, escortes des champions comprises ; les sbires invoqués en
  combat s'y ajoutent). Une run complète en fait apparaître **660 à 830** — environ 62 au premier
  acte, 145 à 255 au deuxième, 200 à 270 à chacun des deux derniers — et une Horde 14 à 36 ; la
  première estimation (100 à 200) était très en dessous. À 1 sur 512, une run complète donnait un
  chromatique 76 fois sur 100 (1,4 en moyenne), une grande Horde 43 : le joueur a choisi **1 sur
  1024** (Horde 1 sur 128) — un sur cinq pour une run arrêtée à l'acte 2, 37 % à l'acte 3, 51 %
  pour une run complète, 25 % pour une grande Horde.
- **En ligne, chacun le sien** (testé à deux onglets le 7 décembre 2026, deux origines) : l'invité
  voyait déjà le chromatique (planches repeintes, scintillement, message, vignettes des joueurs),
  l'hôte voyait le sien, mais seul l'hôte voyait la gerbe et recevait la recrue. La gerbe joue
  maintenant son tintement elle-même et part avec les effets relayés (`fxQueue`), et l'hôte envoie
  le chromatique vaincu à ses invités (message `shiny`, `grantShiny`) : chacun le retrouve dans son
  Repaire. Le légendaire chromatique du temple aussi.

## La tour du temple (28 novembre 2026)

Retour du 28 novembre 2026, après un essai à six : « on a roulé jusqu'à la vague 25 ; tous les dix,
on monte un escalier et on change de terrain, cinq étages ; de quoi se soigner ou une amélioration
entre deux ; des mini-boss évolués, de plus en plus forts ; pas de forme évoluée en récompense, des
légendaires, à battre en boss, plus rares plus on monte ; pas Lugia comme gardien, Roigada ; les
tipis du hameau, c'est juste des arbres ».

- **Roigada garde la tour** (`run/camp.ts`, `STATIONS.temple`) : Lugia quitte l'île ; il attend au
  sommet. L'écran (`renderTemple`) liste les cinq étages, leur terrain et leur gardien (silhouette
  tant qu'il n'est pas battu).
- **Cinq étages de dix vagues** (`meta/temple.ts`, `TEMPLE_FLOORS` ; `run/room.ts`) : Montagne
  glacée, Prairie, Volcan, Automne (l'arène de chacun), puis le hall du temple. Vague 5 : un mini-boss,
  la forme finale d'une espèce du terrain (Pokémon de champion, 2 barres + l'étage) ; vague 10 : le
  gardien, un légendaire en Pokémon d'as (renfort, entrée en puissance, barre de boss « Gardien de
  l'étage N », 3 barres + l'étage, ses attaques les plus fortes), escorté de formes finales.
  +0,8 niveau par vague, +2 par étage, plus de sauvages à chaque étage.
- **Les gardiens** : Artikodin, Électhor, Sulfura, Ho-Oh, Lugia — légendaires aux planches de combat
  complètes, qu'on n'obtient nulle part ailleurs. Battu pour la première fois, chacun rejoint la
  rébellion (recrue chez Dracolosse ; `Save.temple.beaten`). Drattak n'est plus une récompense.
- **Le palier** (`main.ts`, `templeFloorDone`) : entre deux étages, la moitié des PV pour chacun (les
  K.O. se relèvent avec), un don à choisir (`director.grant('boon')`), puis l'escalier : l'étage
  suivant sur son terrain (`Run.templeBiome`). Les dons restent jusqu'à la fin de la tour. (Remplacé
  le 7 décembre 2026 par Roigada et ses objets, plus bas.)
- **Hameau du lac** : trois tipis au lieu des huttes moussues, dont le toit vert passait pour des arbres.

**Les étages habillés (7 décembre 2026).** Retour : « là, on change vraiment de biome, mais j'ai
envie d'avoir vraiment l'impression d'être dans la tour quand même ; le décor tour qu'il y avait
avant, mais un décor tour pour chaque biome ». Les quatre premiers étages ne se jouent plus dans
l'arène de plein air de leur biome (`decorateArena`) : tous sont le hall du temple
(`world/arena.ts`, `decorateTemple`), même plan clos dans le noir, mêmes colonnades de statues et
de torches, mêmes statues à l'entrée, habillé aux couleurs de l'étage (`TOWER_THEMES`).

- **Le dallage** du hall (`LANE.paleCobble`) est recoloré par l'atlas pour chaque étage
  (`TOWER.floors`, `assets/atlas.ts`, `paintTower` : la luminosité de chaque pixel choisit sa
  teinte dans une palette, le dessin des galets reste) : glacé, moussu, de basalte, de grès doré.
- **Au fond**, l'escalier qui monte à l'étage suivant (`TOWER.stairs`, celui de *Graveyard tower
  interior* d'Essentials, passé du mauve à la pierre grise) ; le dernier étage garde l'autel de Lugia,
  inchangé (sauf ses particules : de la poussière dans la lumière, plus le pollen du Village).
- **Le décor du biome**, au pied des murs et des colonnes et en quatre massifs autour du centre (un
  peu de couvert pendant les vagues) : chez Artikodin, des congères contre les murs (la plaque de
  neige du tileset, `BLOB.snow`, en décalques sur le dallage), deux nappes de glace où l'on glisse
  comme dehors, des cristaux qui luisent, des rochers enneigés ; chez Électhor, des parterres
  d'herbe (`beds` : le sol du biome à la place du dallage) de tournesols et d'hortensias, des pots,
  des fleurs entre les dalles ; chez Sulfura, des coulées et deux bassins de lave (elle bloque et
  brûle comme dehors), des rochers, des troncs calcinés ; chez Ho-Oh, une allée d'arbres roux dans
  leurs parterres d'herbe sèche, des souches, des rondins, des champignons.
- **Le bord des parterres** (retour du même jour : « rendre un peu plus beau les taches, les
  transitions entre le parterre de tournesols et le reste ») : l'herbe ne s'arrête plus net sur le
  dallage. Les dalles qui touchent un parterre reçoivent l'anneau d'herbe déchiquetée du biome
  (`TowerTheme.edge` : `BLOB.ringGrass` à la Prairie, `BLOB.ringDry` à l'Automne), celui qui borde
  déjà les allées pavées du Repaire : l'herbe mord sur la pierre et le jeu « blob » arrondit les
  coins. Les deux massifs de tournesols et d'hortensias sont des taches rondes (`oval`), plus des
  rectangles. Pas de parterre d'une case de large (`erodeThin`) : le moteur peindrait en sable une
  case d'herbe prise entre deux dalles (`renderer.ts`, `bridged`).
- **La lumière** : chaque étage a la sienne (`world.ambiance`), avec une pénombre qui allume les
  torches et les cristaux, et ses particules (neige, pollen, braises, feuilles). Ni météo ni pièges
  de plein air (bourrasques d'automne) dans la tour (`main.ts`, `loadRoom`).
- **Toujours jouable** : le centre, l'allée de l'entrée et le pied de l'escalier restent dégagés, la
  salle est symétrique, et une case que le décor enfermerait serait bouchée (et signalée en dev).
  La clé de salle (`WorldKey.temple`) vaut pour toute la tour et son biome dit l'étage : les invités
  en ligne bâtissent la même salle (un invité d'avant voit le hall à tous les étages).
- **Captures** : `node scripts/shoot.mjs tour-glace tour-prairie tour-volcan tour-automne` (et
  `tour-hall`, contrôle).

**Le palier de Roigada et l'escalier à monter (7 décembre 2026).** Trois retours du même jour.
« Quand tu finis un étage, t'as pas les bonus, les dons des Pokémon, ça on s'en fout. Il faut un
choix de six objets, t'en choisis que trois pour monter la tour. Et il faut que la personne monte
la tour elle-même sur les escaliers, pas qu'on se téléporte. » Puis, après un premier essai sur un
écran de cartes : « je veux que Roigada apparaisse avec un pouf, de la fumée, genre t'as réussi, un
petit texte en bulle quand tu te rapproches, et des objets qui sont en flottant ; plutôt qu'avoir un
menu, c'est moins vivant. Et un truc pour pas que la personne monte l'escalier pendant les vagues :
détruit, réparé, bloqué. » Et pour l'écran de Roigada au Repaire : « juste rentrer dans la tour,
une explication très vite fait, un onglet pour dire ce qu'on combat ; il faut pas savoir le nom
d'étage à l'avance, c'est quand on l'atteint qu'on sait. Comme ça il y a la surprise. » Et, sur
la première version : « Roigada et ses objets, au centre de la tour ; un symbole Poké Ball sur
chaque étage, comme dans toutes les arènes ; l'escalier, qu'on puisse monter normal », puis
« des escaliers classiques, à l'extérieur de la map, qui montent vers l'étage suivant ».

- **L'escalier** (`run/landing.ts`, `drawSteps` ; `WorldMap.climb`) : un escalier droit de trois
  cases, qui part du bord nord de la salle et monte vers le nord, hors de la salle, jusqu'au bord de
  la carte : des marches de pierre grise entre deux joues, qui se perdent dans le noir en montant.
  Il remplace l'escalier d'Essentials posé dans la salle, qu'on avait l'air de traverser (« pas juste
  passer à travers l'escalier et se téléporter, c'est bizarre ; des escaliers classiques, à
  l'extérieur de la map, qui montent vers l'étage suivant »). Le hall de Lugia garde son autel.
- **L'éboulis** (`TowerLanding.start`) : pendant les vagues, des rochers bruns bouchent le bas de
  l'escalier (ses cases, hors de la salle, sont bloquées ; l'éboulis dit pourquoi).
- **Roigada surgit** (`arrive`) : l'étage vaincu (et le soin de moitié, comme avant), Roigada
  apparaît dans trois nuages au centre de l'étage, debout sur l'emblème Poké Ball (`fx.poof`, relayé
  aux invités) ; six objets apparaissent un à un en éventail devant lui et flottent comme les
  articles du marchand (`run/merchant.ts`). Approché, il parle dans une bulle de bande dessinée
  (`.shop-bubble`).
- **Les objets** (`meta/temple.ts`, `TOWER_ITEMS`) : les objets de combat des jeux avec leur icône
  d'Essentials — Attaque +, Atq. Spé. +, Défense +, Déf. Spé. + (+10 %), Vitesse + (+8 %), Muscle +
  (+5 pts de critique), Poudre Claire (+4 pts d'esquive), PV Plus (+10 % de PV max), Élixir
  (recharge −7 %), Potion Max (tout de suite : PV pleins, K.O. relevés, statuts soignés), Pièce Rune
  (+25 % de Baies à la sortie). Six tirés au sort, tous différents ; on s'approche, la fiche
  s'affiche, [E] le prend, pour toute l'équipe et jusqu'à la sortie de la tour ; repris à un autre
  palier, il se cumule (`applyTowerItem`, `main.ts`, `takeTowerItem`). Chaque gain vaut à peu près la
  moitié d'un don de statistique Commun. Plus de don entre deux étages.
- **L'escalier s'ouvre** : au troisième objet, les autres s'évanouissent, Roigada lève l'éboulis par
  la pensée (les pierres montent en tremblant, nimbées de rose, et partent en fumée), puis
  `RoomDirector.openStairs` : une lueur chaude au pied des marches et des particules qui montent
  (`drawOverlay`, et `drawLight` après l'assombrissement de la salle, sinon elle s'y perdait),
  l'étiquette « ↑ Étage N ». Ses cases se débloquent et on le gravit vers le nord ; en haut des
  marches, écran noir, l'étage suivant (`RoomHost.climb`), et son terrain annoncé à l'arrivée. Le terrain d'au-dessus n'est dit nulle part
  avant : même lumière à tous les étages, pas de nom sur l'étiquette.
- **L'écran de Roigada** (`ui/campscreen.ts`, `renderTemple`) : deux onglets. « La tour » : trois
  lignes, le record, l'entrée. « Ce qu'on y combat » : un étage par ligne, dévoilé (terrain, vagues)
  seulement une fois atteint, son gardien une fois sa dixième vague atteinte (en couleur une fois
  battu) ; le reste, un point d'interrogation. La fiche du lexique ne nomme plus les terrains.
- **L'emblème Poké Ball** des arènes (`ARENA_BALL`) au sol, au centre de chaque étage (« comme il y a
  dans toutes les arènes ») : posé en trois couches, l'emblème étant fait translucide pour l'herbe.
- **En ligne** : l'hôte tient le palier ; un invité prend aussi un objet avec [E] (`asGuest`, son
  invite lui est envoyée). L'invité bâtit sa salle chez lui et y garde l'escalier bloqué : c'est
  l'hôte (ou qui la gravit chez lui) qui fait monter toute l'équipe. Pas encore essayé à deux onglets.
- **Captures** : `node scripts/shoot.mjs tour-palier tour-escalier tour-escalier-nord` (la scène attend que la salle
  tourne : à froid, Chrome sans écran restait figé plusieurs secondes sur l'intro).

**Seul au départ, des recrues en montant, des étages tirés au sort (7 décembre 2026).** « On
commence solo, et après on recrute au fur et à mesure parmi les gens de notre équipe. On choisit
au fur et à mesure qui nous rejoint. Et tous les étages sont aléatoires : comme ça tu sais vraiment
pas à l'avance ce qui va se passer. Ce sera plus original, plus de suspense. Je te challenge. »

- **Seul au départ** (`main.ts`, `buildTeam`) : on entre dans la tour avec le seul meneur de
  l'équipe du Repaire (comme au Repaire). `Run.templeTeam` suit la taille de l'équipe et règle les
  vagues (`run/room.ts` : un ennemi de plus tous les deux membres au-delà du premier) : seul, le
  premier étage est moins fourni.
- **Les recrues au palier** (`run/landing.ts`, `TowerLanding.arrive`, `enlist`) : l'étage vaincu,
  jusqu'à trois membres de l'équipe du Repaire pas encore montés (`TOWER_RECRUIT_OFFER`, tirés au
  sort) sortent de leur Poké Ball derrière Roigada (`fx.ballSend`). On s'approche de l'un : sa fiche
  (comme celle d'un mercenaire : illustration, niveau, types, statistiques, attaques) ; [E] le
  prend dans l'équipe, les autres rentrent dans un nuage. Il arrive PV pleins, au niveau où il part
  en run (`teamMember`, la même fabrique que `buildTeam`), avec tous les objets de la tour déjà pris
  (`recruit`, `applyTowerItem`). L'escalier ne s'ouvre qu'une fois les trois objets pris **et** la
  recrue choisie ; plus personne à recruter (équipe du Repaire épuisée, ou six sur le terrain) :
  les objets suffisent. Roigada le dit dans sa bulle.
- **Des étages tirés au sort** (`meta/temple.ts`, `shuffleFloors` ; `Run.templeFloors`) : à chaque
  essai, les quatre terrains (et leur gardien) dans un ordre neuf ; le hall de Lugia reste le
  sommet. La force d'un étage tient à sa hauteur (niveau, barres du gardien), pas à son terrain :
  Artikodin peut garder le quatrième. Le palier, le gardien, la fin de la tour suivent
  `run.templeFloors` (`templeFloorDone`, `climb`, `floorPlace`, `RoomDirector.templeBoss`). Le
  tirage de la tour (étages, objets, recrues) ne suit pas la graine de la run (`towerRoll`,
  `Math.random`) : `opts.seed` n'avance qu'à la fin d'une run ordinaire, et deux essais de suite
  auraient eu le même ordre.
- **L'écran de Roigada** (`renderTemple`, `renderTempleFoes`) : la carte le dit (« tirés au sort à
  chaque essai », « tu entres seul… un des tiens te rejoint ») ; l'onglet « Ce qu'on y combat » ne
  numérote plus les étages : un terrain par ligne, dévoilé une fois atteint (`save.temple.seen`), son
  gardien une fois affronté (`met`, noté à son apparition), en couleur une fois battu ; le sommet
  ferme la liste. Les anciennes sauvegardes en déduisent `seen`/`met` depuis l'ancien ordre fixe et
  le record (`meta/save.ts`).
- **En ligne** : chaque joueur a déjà son Pokémon, pas de recrue (`recruitOffer` rend vide) ; les
  vagues comptent les joueurs. L'ordre des étages est tiré chez l'hôte.
- **Captures** : `node scripts/shoot.mjs tour-recrues`.

**Entrer par la porte du temple (7 décembre 2026).** « Pour rentrer dans le temple, juste rentrer,
sans parler à Roigada : ça simplifierait. » On gravit l'escalier du temple, sur l'île, et en
poussant vers le nord contre la porte (le palier du haut, bloqué) la tour commence (`run/camp.ts`,
`Camp.onTemple`, comme l'arche du départ et `onLeave` ; `main.ts`, `camp.onTemple`). Mêmes refus
que le bouton de Roigada (`templeBlocked` : en ligne, pas d'équipe ; chez l'hôte) : une
notification, et l'on redescend d'une case. Parler à Roigada ouvre toujours son écran (règles, ce
qu'on y combat, le bouton d'entrée), qui le dit en une ligne.

## Repaire agrandi, temple redécoré, tableau de bord (27 novembre 2026)

Retours du même jour : « j'ai tout construit : agrandir le Repaire » ; « le décor du temple, pas
celui du village ; et s'il n'y a pas d'animation du tout, on change de Pokémon à débloquer » ;
« un petit dashboard des données : les gens, leur avancement, pour améliorer le jeu, les bugs ».

- **Deux chantiers de fin** (`meta/catalog.ts`, `run/camp.ts`) : le **Verger** (après l'atelier de
  l'artisan ; 30 Bois, 20 Nourriture) ouvre la forêt du sud-ouest, au-delà du coin du savant : trois
  rangées de fruitiers, des tonneaux ; +2 Baies par salle libérée en run (`ORCHARD_BAIES`). Le
  **Hameau du lac** (après le bourg ; 40 Bois, 30 Pierre, 15 Nourriture) ouvre la forêt du sud-est,
  au-delà de l'atelier : trois huttes moussues, +10 places au Repaire. Chacun a sa poche
  (`campPockets`, `POSTS.orchard` / `lakeside`) et sa trouée vers la partie ouverte ; des libérés
  y flânent.
- **Le hall du temple** (`world/arena.ts`, `decorateTemple` ; `WorldKey.temple`) : un dallage de
  galets pâles dans le noir, deux colonnades de statues et de torches, et au fond l'autel (la
  façade du temple de l'île). Le HUD dit « Temple de Lugia · vague N ».
- **La récompense du temple** : Drattak (`TEMPLE_PRIZE`), que Lugia confie à la 15ᵉ vague. Lugia
  restait sans attaque ni tir (ses planches PMD n'en ont pas) ; Mewtwo et Raikou, seuls légendaires
  complets, sont déjà ceux des quêtes. `Save.temple.prize` remplace `lugia` (jamais en ligne).
- **Tableau de bord** (`ui/dashboard.ts`, écran Compte → « Données du jeu ») : pour un
  administrateur seulement. Les chiffres (joueurs, actifs 7 et 30 j, runs, victoires, erreurs),
  l'entonnoir (compte → partie commencée → une run → un champion → une victoire → le temple), les
  records par acte, chaque joueur (identifiant court, jamais l'e-mail) et les erreurs du jeu,
  regroupées. **À faire une fois dans Supabase** : coller `supabase/admin.sql` dans le SQL Editor,
  puis s'ajouter administrateur avec la ligne `insert into public.admins …` du haut du fichier (son
  propre e-mail). Le script garde les règles de `schema.sql` : un joueur ne lit toujours que sa
  ligne ; `admin_stats()` vérifie `public.admins` et ne rend que des compteurs.
- **Journal des erreurs** (`net/cloud.ts`, `reportError` ; `report_error`) : une erreur JavaScript
  non rattrapée part au journal (message, début de pile, version = dernière note de version ; ni IP
  ni navigateur), cinq au plus par page, une même erreur ne fait qu'incrémenter son compteur.
  Avant `admin.sql`, l'appel échoue en silence. Testable avec `scripts/fake-supabase.mjs`, où tout
  compte dont l'e-mail commence par « admin » est administrateur.

## Le temple de Lugia (27 novembre 2026)

Retour du même jour : « il faut faire quelque chose de l'île ; un seul Pokémon, mais qui a un
rôle ; entrer dans le temple pour avoir accès à une salle spéciale ou des jeux ».

- **L'île** (`run/camp.ts`) : Roigada et Noadkoko partent ; Lugia reste, seul, gardien d'un poste
  (`Station` `temple`) à côté de l'escalier du temple. Son écran (`ui/campscreen.ts`,
  `renderTemple`) : record, essais, ce que rapporte l'épreuve, « Entrer dans le temple » (pas en
  ligne, et il faut une équipe).
- **L'épreuve** (`run/room.ts`, special `temple` ; `main.ts`, `newRun(true)`) : une « run » d'une
  salle, l'arène d'intérieur du Village (le seul hall clos), sans porte ni récompense au sol, qui ne
  compte ni comme run ni dans les records. 40 vagues tirées de toute la faune (sans les nageurs) :
  la première au niveau moyen de l'équipe moins deux, +1,2 niveau et un demi-sauvage par vague (plus
  un par paire de membres) ; toutes les cinq, un Pokémon de champion (`TEMPLE_*`). Chaque vague
  s'annonce. Sans dons : l'équipe du Repaire telle quelle.
- **La fin** (`finishTemple`, `meta/temple.ts`) : à la chute de l'équipe (ou au bout des 40
  vagues), retour direct au Repaire, sans bilan de run : 12 Baies par vague vaincue, un Éclat de
  Champion par palier de 5 vagues franchi pour la première fois, et à la 15ᵉ vague, une fois,
  Drattak rejoint la rébellion (recrue chez Dracolosse, provenance « Épreuve du temple » ; voir
  plus haut pour Lugia). Record et
  essais dans `Save.temple`. Les victoires y comptent pour les recrues, comme ailleurs.

## Formes de base, icônes, sols du Repaire (27 novembre 2026)

Retour du même jour : « dans le Pokédex je peux déjà avoir du Blizzaroi, du Tarpaud ; on ne prend
que les formes de base. Le poids est énorme et mal aligné, les icônes en général sont grosses, les
contrats de Kangourex débordent. De l'herbe entre chaque texture ; une jardinière sur le chemin ».

- **Formes de base** (`data/evolutions.ts`, `evolvedInGames` ; `meta/save.ts`, `isBaseForm`) : les
  formes évoluées dans les jeux dont la forme précédente n'est pas jouable (`LEAGUE_PREVIOUS`, et
  Tarpaud) ne remplissent plus de jauge de recrue ni ne se proposent au nectar. Elles restent au
  Pokédex (la grille garde toute espèce sans pré-évolution jouable), avec « seules les formes de base
  rejoignent la rébellion ». Pikachu, Rondoudou et Marill, dont le bébé n'est pas embarqué, restent
  des formes de base.
- **Icônes** (`ui/da.css`) : une icône d'objet dans le texte (`img.ess-item`) fait 1,5 em au lieu de
  1,9 ; sur les puces de poids, 1,3 em ; dans une case de carte (`.cs-icon`), 85 % de la case.
- **Pokédex** : grille comme celle des recrues (cartes de 5,1 unités, fiche de 32), cinq par ligne.
- **Sols** (`render/renderer.ts`, `bake`) : les bords du chemin de terre se calculent avec les allées
  et dallages du Repaire (plus de liseré d'herbe entre eux), et une case d'herbe seule entre une allée
  et le chemin prend la terre (dessin seulement).
- **Bac fleuri des jardins** (`run/camp.ts`) : à sa place s'il n'y a pas de chemin dessous, sinon un
  pas de côté, sinon pas de bac.

## Grande équipe, dresseurs, routes gardées (27 novembre 2026)

Retour du même jour : « à six Pokémon on roule sur le boss, le jeu est trop facile ; les routes à CS
ne doivent pas dire "accessible seulement avec Coupe", juste une lignée d'arbres devant, de l'eau
pour Surf ; l'ombre de Forgelina est trop basse ; dans les grandes zones, que les dresseurs lancent
leurs Pokémon quand on s'approche ; les attaques qui endorment sont abusées ; trop de notifs ».

- **Difficulté selon l'équipe** (`main.ts`, `attach`) : au-delà de trois membres, l'attaque d'un
  Pokémon de champion monte de +15 % par membre (`BOSS_ATK_PER_BIG_MEMBER` ; +5 % jusqu'à trois,
  comme avant). Les sauvages, escortes comprises, prennent +20 % de PV et +10 % d'attaque par membre
  au-delà de deux (`WILD_*_PER_MEMBER`). Banc (`debug/balance.ts`, équipe de six) : boss de l'acte 2
  fini à 100 % de PV pour la plupart des membres avant, avec deux ou trois membres entamés ou K.O.
  après ; salle 21, le Pokémon joué finit à 40-85 % au lieu de 100 %.
- **Routes gardées** (`run/room.ts`, `drawCsBlock`) : une porte de sortie de champion qui demande
  une CS n'affiche plus « CS … requise » ; une rangée d'arbustes (Coupe), de rochers fissurés
  (Éclate-Roc) ou de gros rochers (Force), les planches des coffres, barre l'ouverture, ou une bande
  d'eau (Surf). Buter contre dit ce qui barre et quelle CS il faut.
- **Ligne de sol des sprites** (`assets/pmd.ts`, `measure`) : elle descend au plus à 2 px sous la
  4ᵉ direction la plus haute, au lieu du pixel le plus bas de la planche (le marteau de Ferdeter, de
  dos, pendait 7 px sous ses pieds : il flottait au-dessus de son ombre). 397 planches sur 470 ne
  bougent pas.
- **Dresseurs** (`run/room.ts`, `held`, `updateHeld`) : à leur tour, ceux qui sont loin marchent
  vers le joueur le plus proche (`Trainer.approach`) et lancent à 8,5 cases (ou après 6 s) ; leurs
  Pokémon sortent près d'eux. Le Duel lance d'emblée.
- **Sommeil** : Poudre Dodo, Berceuse, Bâillement réussissent une fois sur deux (`SLEEP_MOVE_CHANCE`)
  et passent par `BoonHooks.inflict` (moitié de la durée sur un champion) ; Cauchemar 10 % au lieu de
  15 %, +50 % de dégâts sur un endormi au lieu du double.
- **Notifications** (`ui/runhud.ts`, `main.ts`) : trois cartes au plus, 3,5 s ; plus de carte pour
  un niveau gagné (« Niv. N ! » monte au-dessus du Pokémon), l'éclaircie, un don ou une attaque
  qu'on vient de choisir (sauf choix d'un invité en ligne), l'avancée d'une page du carnet.

## Dons pour toute l'équipe, CT en coop, rebonds

Retour du 27 novembre 2026 : « les dons, je préfère que ça aille pour toute l'équipe ; on ne fait
plus de dons que pour un Pokémon, sinon c'est compliqué en multi. Pareil pour les CT : en coop,
chaque Pokémon de l'équipe peut avoir une nouvelle CT ; sinon, c'est une seule CT. Et un don pour
avoir plusieurs projectiles, ou des Flammèches qui rebondissent de Pokémon en Pokémon, comme dans
Hades ».

- **Dons pour toute l'équipe** (`combat/boonhooks.ts`, `combat/combat.ts`) : plus de portée « Ton
  Pokémon » (`BoonDef.scope` retiré, la carte dit « Toute l'équipe »). Les coups, finishers et K.O.
  de chaque membre, compagnons de l'IA et invités en ligne, déclenchent les dons ; les coups qu'il
  encaisse aussi (Phénix, Souhait, Renaissance, Épines, Armure de Givre). Ce qui se compte par
  salle ou tous les N coups se compte par Pokémon (`Guard` : bouclier, Phénix, Souhait, coups de
  Décharge Statique et de Continent, Sève, Racines, Rembobinage) ; Renaissance, une fois par run et
  par Pokémon (`Boons.rebirth`). Restent communs la jauge d'ultime, l'Orage, et les coups
  encaissés de la salle (Carapace, rareté), qui ne comptent que les Pokémon menés par un joueur.
  Dons de dash : ceux d'un invité partent aussi (son dash arrive avec sa position ; Rembobinage ne
  lui rend que ses PV, sa position est la sienne). Lien Psychique recharge les autres membres.
- **Dons de statistique pour tous** (`BoonHooks.syncStats`, `Pokemon.boonRanks`) : chaque membre
  reçoit le gain à la rareté du don, y compris un membre arrivé ensuite (recrue, invité revenu),
  à la prise du don et à chaque salle. La vitesse voyage jusqu'à l'invité (`ActorSnap.ms`), qui
  déplace son Pokémon chez lui.
- **Nouvelle attaque en coop** (`main.ts`, `skillTakers`) : seul, une attaque pour le membre qu'on
  choisit ; en ligne, chaque joueur presse E et prend la sienne pour son Pokémon, la récompense
  part avec le dernier. L'offre de chaque Pokémon reste la même tant que la récompense est là
  (`skillFor`) : refermer l'écran ne la retire plus.
- **Surtension** (Électhor) rebondit pour de vrai : le tir repart de sa cible vers l'ennemi le plus
  proche qu'il n'a pas touché (5,5 cases), avec l'attaque elle-même (sa planche, son type,
  l'efficacité recalculée), à 60 % du coup d'avant ; 1 rebond au Commun, 4 au Prismatique
  (`extraShots`, `Combat.bounce`). Tempête de Feu enflamme les rebonds.
- **Écho** (Mew, nouveau) : chaque tir part aussi vers 1 à 4 autres ennemis à portée, à 45 % des
  dégâts. Jamais deux fois sur la même cible : contre un as seul, il ne double rien.
  Rebonds et tirs d'Écho appliquent les statuts (type, Souffle Gelé…) mais ne redéclenchent pas
  `onHit` (ni rebond d'un rebond, ni soin de Transfert).
