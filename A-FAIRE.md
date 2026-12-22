# Pokhades web — ce qu'il reste à faire

Note de reprise (30 octobre 2026), tirée d'un retour de test du joueur : à
lire avant de reprendre le prototype web. Elle liste ce qu'il veut voir
ensuite, où regarder dans le code, et ce que le jeu Godot (`../pokhades`)
fait déjà et qu'on peut porter. Les points sont groupés par zone, pas classés
par priorité : demander au joueur par où commencer.

À juger en jeu au vallon arpenté (14 décembre 2026, README) : la place et la taille des urnes, la lave ralentie, le
sanctuaire des Ténèbres, celui des Psy, le Nid du dragon et les dix-huit nids, posés d'après les planches du joueur.

À juger en jeu au vallon jusqu'à l'océan (14 décembre 2026, README) : la lave redessinée, la taille du volcan, l'étendue
des dragons et des Ténèbres, les nids où l'on se niche. Restent les sols (ASSETS-GEMINI.md, section 3, à regénérer).

À juger en jeu (15 décembre 2026, README) : la lave, ses bords et ses rochers d'après les images du joueur, la roche de la
Coulée de lave, le dash quatre fois plus rapide au Repaire ; puis le volcan remonté dans son lac de lave, la falaise
repeinte de l'île, l'embouchure de roche. Le sol de roche ne sert qu'au vallon : le prendre aussi pour les
salles Volcan ? La bordure en neuf cases (image 10) n'est pas utilisée.

**Pour plus tard, idée du joueur (14 décembre 2026)** : « sur chaque biome, tu as une interaction spéciale quand tu as un
Pokémon qui rentre dedans […] tu peux lancer par exemple un mini-jeu […] différent par chaque biome ; le but c'est de
montrer vraiment des interactions pour chaque biome, et de l'intérêt de les débloquer ». Un mini-jeu par habitat, lancé
depuis son urne ou un objet à lui (le volcan, le pont, le cristal). À décider avec lui : le Pokémon doit-il être du type, et
que gagne-t-on (nectars, matériaux, Baies) ? Commencer par deux ou trois : la glisse sur la Banquise, la pêche aux
gemmes des dragons, le duel du Tatami.

Précisé le 18 décembre 2026 : « à chaque fois qu'on a un Pokémon, il y a un Pokémon référent pour chaque habitat. Lui, il
sera tout le temps là, tu lui parles et tu peux lancer une épreuve en mini-jeu ». Chaque habitat a un élément avec lequel on
interagit, qui s'ouvre sur une épreuve :
- Spectre : le portail du Cimetière s'ouvre après une mission, et mène ailleurs. **Fait** (Ectoplasma, `run/ghosttrial.ts`).
- Psy : une tombe, ou le cristal, mène à un souterrain et à une autre épreuve. **Fait** : un trou, et la tombe dessous (Mentali).
- Combat : le dojo s'ouvre par un combat, puis des épreuves. **Fait** (Mackogneur, `run/dojotrial.ts`).
- La ferme (Normal), la Centrale (Électrik), la grotte de l'Éboulis et la mine (Roche, Acier) : chacun son élément. **Fait**.
- Feu : le volcan entre en éruption, « un truc stylé ». **Fait** (Chartor, `run/eruption.ts`).
Le cadre est posé avec la première, le volcan : `ValleyHome.trial` (où se tient le référent), `TRIAL_NPCS` (son espèce), le
poste `trial` du camp, `Save.trials` (record, victoires, paie une fois par run), la bande `.trial-hud`. Le dojo y
ajoute une salle à part, où l'on entre et d'où l'on revient (`DojoTrialHooks.enter`, `exit`) : de quoi faire le souterrain des Psy
(main.ts, `enterRoom` et `leaveRoom` : le portail et le volcan s'en servent aussi). Les quinze autres sont faits (21 décembre 2026,
README, `run/habitattrial.ts`, `run/trials/`).

À juger en jeu, le cinquième retour (22 décembre 2026, README « La piste vidée ») : le peloton de la course (`band`), la force des neuf
objets, le duel de Drattak (110 s, `FALL`, `RAIN`, `FIRE`) sans doute encore facile pour qui a compris, la vitesse du wagonnet et du
tapis (`PACE`, `PULL`). À poser dès que les images arrivent : les huit planches de `ASSETS-GEMINI.md` (Acier, ciel, Centrale, course).
À juger en jeu, le quatrième retour (22 décembre 2026, README « Drattak emporte, et l'on entre partout ») : le duel du ciel (`WIND`,
`MEND`, `DIZZY`, 6 touches), la grande volée (`FLIGHT`, `GLIDE`, 20 petits en 60 s), les ballons avec les plongeurs (8 en 80 s), les
téléporteurs de la Centrale, le prix de la mine (trois filons par run) : réglés sur des robots, pas sur des mains.
À juger en jeu, la course de Libégon (22 décembre 2026, README) : l'allure des rivaux (`RIVALS`, `band`), la fréquence de leurs coups, la
force des bonus (`TURBO`, `STAR`, `SHIELD`), le nombre de plaques et de Poké Balls (`furnish`), la lisibilité des chevrons, deux tours
ou un seul pour le grand circuit. Réglée sur des robots. D'autres circuits s'ajoutent en quelques étapes (`CIRCUITS`).

À juger en jeu, sur place (21 décembre 2026 au soir, README « Sur place ») : chaque jeu dans son habitat (assez de place ?
les jeux réglés sur leur grand terrain : `reach`, objectifs et temps à revoir), l'arrêt en sortant de l'habitat, le troupeau
(la charge de Moumouflon, le chien, la jauge du mouton qui se débat), les verrous (trop longs ? `time` 120), Galeking.

À juger en jeu, les passages et la Mine de fer (21 décembre 2026, README « On entre à pied ») : le retour en restant à l'entrée
des salles, le fondu, les moutons K.O. (`KO` 7 s, `HIT`),
les ballons lancés (portée `THROW`, cerceau `HOOP`), les voleurs du potager (`MUNCH`, 25 en 60 s), la fouille (trois filons par
run, assez de fossiles ?). Le bug « plus mes attaques, plus mon sprite » au retour n'a pas été reproduit : à revoir s'il revient,
avec ce qu'on venait de faire.

À juger en jeu, les jeux de l'autre côté (21 décembre 2026, README « Les jeux de l'autre côté ») : la difficulté de chacun
(`TRIAL_SHEETS`, `time` et `goal` ; réglés sur des robots, pas sur des mains : le troupeau, les ballons et les voleurs surtout), la
fiche (`ui/trialcard.ts`), la nuit des voleurs (`LIGHT`, les Grahyèna peut-être trop mordants), les douze autres jeux sur leur grand terrain (Potager, Cache-cache, Plumes, Aimant, Panne,
Potion, Trésor, Glace, Bal, Œufs : seulement lancés et regardés, pas rejoués). Pas encore compris : « le truc du saut et tout, c'est
pas top » (le saut dans le trou des Psy ? le bond des moutons ?).

À juger en jeu, le dojo (18 décembre 2026, README) : la force du maître (`MASTER_ATK`, `MASTER_BARS`), le compte des mannequins
(40 s), et l'arène de roche qui jaillit dans la salle quand le maître entre en lice. On y entre seul, sans ses invités en ligne.

À juger en jeu, l'Éruption (18 décembre 2026, README) : la difficulté sur le terrain agrandi (sur quatre parties, un joueur simulé
qui esquive en a gagné trois), la lecture des braises et des pièges, la paie. On y va seul, sans ses invités en ligne.

À juger en jeu, l'Envers (18 décembre 2026, README) : le noir (trop, pas assez ?), le pas des spectres (`PACE`), la force des liens
(`STRUGGLE`, `TIGHTER`, `HOLD`), le nombre d'âmes
pour que le retour compte (`SOULS_MIN`), la recherche des feux follets.

À juger en jeu, la carte du sud (18 décembre 2026, README) : la longueur de la glissade jusqu'à la Banquise, le désert (assez garni ?),
la Falaise élargie, et les sommets, qui sont le volcan repeint : de vraies montagnes de neige demanderaient une planche du joueur.

À juger en jeu (18 décembre 2026, README) : le Perchoir sans neige jusqu'au coin nord-est, la montagne qui finit sur ses
falaises, le lagon de l'Eau au sud-ouest, le pont, la barrière de rochers en mer, le
volcan plus au nord. Agrandir le volcan lui-même voudrait une image plus grande (le pixel art ne s'agrandit pas bien).

À juger en jeu au vallon (14 décembre 2026, README, « Le vallon habité ») : la fréquence des conversations
(`run/gossip.ts`, `REST`, `MOST`) et leur ton ; la rareté des quatre dragons (une salle sur trois) ; la force
de la brume et de la fumée (`render/haze.ts`). Les urnes du joueur sont posées.

Déjà fait depuis (lot 1, 30 octobre 2026, détail dans `README.md`) : HUD
compact et équipe cliquable, Rappels en haut, fiche des statistiques (C),
icônes des récompenses, bug « #25 », ponton à garde-corps, nénuphars
traversables, attaques spéciales qui frappent directement après une marque
au sol. Lot 2 : évolutions en run (1.1), Super Bonbon compris ; biomes
enchaînés (1.2) : graphe de biomes, portes de route au choix après chaque
boss, Océan gardé par Surf (ces deux points restent ci-dessous pour mémoire).

Lot 3 (5 novembre 2026, retour de test après la mise en ligne, détail dans
`README.md`) : panneau H réduit au Repaire dans le jeu publié ; première zone
peu variée et recrutement guidé ; difficulté qui monte d'acte en acte (boss
complétés, sbires, effectifs selon l'équipe) ; dresseurs qui mènent leurs
Pokémon ; Piège caché, marchand retiré ; carte du monde fixe, portes du côté
de leur biome et entrée par le bord d'en face ; carnet (J) avec la carte et les
exploits ; Route Victoire (Conseil et Maître) ; Baies divisées par trois ;
Pokédex des formes de base ; plus de nage sans Surf ; recrues visibles au
Repaire, « Plus tard », jauge des places, arbres dégagés. À regarder au
prochain test : l'équilibre réel des niveaux (non joué de bout en bout).

Lot 4 bis (11 novembre 2026) : places au Repaire 8 au départ (au lieu de 6),
Dortoir +4, Maisons +6, Bourg +8, et des **Lits superposés** rachetables chez
le bâtisseur (+2 places, 60 à 400 Baies, six fois, `BUNKS`, `Save.bunks`) ;
chantiers moins chers ; chaque salle libérée rapporte 1 Bois et 1 Pierre, un
champion 4 de chaque plus 4 Nourriture (`ROOM_RES`, annoncés au retour) ; les
coffres donnent aussi l'autre ressource ; missions de bois et de pierre plus
courtes et mieux payées. Les champions alignent autant de Pokémon que
l'équipe, moins un, plus l'acte (4 au plus au premier acte, `reinforce`).
Compagnons plus malins (`companion.ts`) : ils sortent des marques et des
zones avant l'impact (`Combat.threatAt`), restent à moins de 9 cases du
Pokémon joué, protègent d'abord celui-ci et achèvent les affaiblis, prennent
l'attaque la plus efficace contre leur cible, gardent leurs distances avec
une attaque à distance et se replient sous 30 % de PV.
À juger en jeu : le rythme des ressources et des places.

Lot 4 (11 novembre 2026, retour de test). Fait : « Pour qui ? » cliquable
sur l'écran de récompense (la colonne était sous `.rw-boon`) ; les attaques
spéciales visent l'arbre à baies le plus proche (`Combat.breakableNear`) ;
notifications refaites (étiquette d'encre, pastille colorée, « ×n » pour les
doublons) ; exploits de Xatu réclamés au cliquetis des jetons (`claim`), plus
la fanfare, et la fanfare du déblocage espacée de 8 s. En attente, dans
l'ordre proposé au joueur (les animations par attaque et l'évolution des
attaques au renforcement sont faites, voir README ; reste à les juger en jeu ;
l'invité en ligne les reçoit, non testé à deux machines) :
- sons des Poké Balls à revoir ;
- dons rééquilibrés (12 novembre 2026, voir `RARITY_SCALE` de
  combat/boons.ts) : à juger en jeu ;
- méga-évolutions et formes régionales faites (voir README) : à juger en
  jeu (aura, taille, fréquence des formes régionales) ; choix X / Y et
  Méga de l'as des champions faits ; reste : Canarticho de Galar sans évolution
  (pas de planche de Palarticho) ;

---

## 0. Pour reprendre

**Le projet.** Prototype web 2D (Vite + TypeScript + Canvas 2D) du jeu Godot
Pokhades : `README.md` décrit tout ce qui existe (run, combat, boutique,
Repaire). Le jeu Godot de référence est dans `../pokhades`.

**Conventions (non négociables).**
- Tout en français : interface, commentaires, échanges, commits.
- Commentaires denses qui expliquent le *pourquoi*, au ton de ceux du dépôt ;
  les tenir à jour. Un écart voulu avec le jeu Godot se signale en commentaire
  (« Écart voulu : … »).
- Jamais `git add -A` ni `git add .` : pathspecs explicites (d'autres
  sessions travaillent en parallèle). Ne committer que sur demande.
- DA « Tag sacré » : `src/ui/da.css` (encre, papier, Bebas Neue, Permanent
  Marker, Bangers ; pas de rouge sang, pas de police qui bave).
- Sprites : d'abord le tileset du jeu (`public/game/assets/tilesets/tileset
  pokemon.png`, relevé dans `src/world/tiles.ts`), puis Essentials (même
  style, `../pokhades/Pokemon Essentials v21.1 2023-07-30/Graphics`). Le
  joueur n'aime pas les décors dessinés à la main quand un sprite existe.

**Lancer et tester.**
- `npm run dev` → http://localhost:5173 ; `?debug` expose `window.pokhades`
  (monde, joueur, équipe, run, camp, sauvegarde, `goto(salle)`, `step(n)`,
  `newRun()`, `enterCamp()`).
- `npx tsc --noEmit -p .` puis `npx vite build` avant de rendre la main.
- `npm run import-assets` recopie les assets du dépôt Godot ; ce qui manque
  est tiré de SpriteCollab et PokéAPI (`scripts/remote.ts`, cache
  `.cache/remote/`). Toute nouvelle espèce ou planche passe par là.
  Attention (9 décembre 2026) : le script vide d'abord `public/game/assets`,
  `audio` et `data`, puis recopie depuis le dépôt Godot. Si ce dépôt est
  incomplet (le dossier Essentials n'est pas versionné dans `pokhades` : le
  déposer depuis l'archive `Pokemon Essentials v21.1 2023-07-30.zip`, sans
  écraser les fichiers suivis), des fichiers suivis disparaissent ou changent : après
  coup, `git restore -- public/game` remet tout, et seules les nouvelles
  espèces restent (non suivies). Sans `sips` (hors macOS), les illustrations
  restent en 475 px : les réduire à 256 px à la main.
- Pièges de test : dans un onglet en arrière-plan, la boucle de rendu est en
  pause (les dialogues ne se ferment pas, les animations CSS ne jouent pas :
  avancer la simulation avec `pokhades.step(n)`) ; la sauvegarde
  (`localStorage['pokhades-save']`) est partagée par tous les onglets du même
  port — la remettre à zéro après un test (bouton « Tout remettre à zéro » du
  panneau, ou `localStorage.removeItem('pokhades-save')`) ; le
  questionnaire de départ (`.quiz`, `.name`) se masque (`hidden = true`) :
  retiré du DOM, il compte encore pour ouvert et fige le jeu (`paused()`).
- Une autre session développe un **bestiaire** (page `config.html`,
  `src/data/bestiary.ts/.json` : faune par biome, répliques et attaques par
  espèce) : s'appuyer dessus (`linesOf`, `sheetOf`) au lieu de le dupliquer.

**Repères du code.**
- `src/main.ts` : boucle, modes `camp` / `run`, équipe, sauvegarde, écrans.
- `src/run/` : `run.ts` (structure de la run, biomes par acte, vagues de
  boss), `room.ts` (vagues, portes, récompenses), `shop.ts` (boutique),
  `camp.ts` (Repaire), `placement.ts`.
- `src/combat/` : `combat.ts` (attaques, frappes des spéciales, XP, K.O.), `enemy.ts` (IA des
  sauvages, archétypes), `companion.ts`, `pokemon.ts`, `moves.ts`, `boons.ts`.
- `src/world/` : `generate.ts` (cartes, dont le Repaire en `camp`),
  `biomes.ts`, `tiles.ts` (sprites relevés sur la planche).
- `src/ui/` : `hud.ts`, `runhud.ts`, `rewardscreen.ts`, `campscreen.ts`
  (écrans du Repaire), `da.css`.
- `src/meta/` : `save.ts` (progression permanente), `catalog.ts` (CT,
  améliorations, objets, CS, aménagements).

---

## 1. En run

### 1.1 Évolutions (fait)
Les Pokémon n'évoluent pas en montant de niveau. Il faut qu'ils évoluent au
niveau prévu, avec une animation d'évolution (flash blanc, silhouette qui
change, nom du nouveau Pokémon annoncé).
- Jeu Godot : table `EVOLUTIONS` dans `autoloads/GameManager.gd:21` (les
  évolutions par pierre, échange ou bonheur y ont reçu un niveau) ; le Super
  Bonbon peut aussi déclencher une évolution (`use_candy`, même fichier).
- Web : la montée de niveau passe par `Combat.levelUp` (`src/combat/combat.ts`,
  appelé dans `kill`) et `main.ts` (`combat.levelUp = …`). Une évolution
  change l'espèce de l'acteur : planche PMD, fiche, stats, attaques — à
  importer (ajouter les formes évoluées à `allSpecies()` dans
  `src/data/species.ts`).
- Penser au Super Bonbon du Repaire (`save.levels`) : un Pokémon qui part au
  niveau d'évolution devrait partir évolué.

### 1.2 Biomes de la run (fait)
- Une run commence toujours par la Prairie ; **chaque boss vaincu mène à un
  nouveau biome** (aujourd'hui : un biome par acte, `ACT_BIOMES` dans
  `src/run/run.ts`).
- Des biomes conditionnels : la Plage peut mener à l'**Océan si l'on a Surf** ;
  sans Surf, on peut quand même continuer sur une autre variante de Plage.
  Plage et Océan existent déjà (`biomes.ts`) mais ne sont pas dans la
  séquence de run. Généraliser : un graphe de biomes, avec des embranchements
  gardés par des CS.

### 1.3 Boss plus forts (fait)
Champion et as : ATQ / DÉF (spéciales comprises) et PV relevés
(`BOSS_BOOST`, +30 % de PV par membre au-delà du premier, `main.ts`),
recharge ×0,75, et des **attaques de zone** posées au sol avant l'impact
(`tryArea` dans `enemy.ts`, `enemyArea` dans `combat.ts`) : disque autour
du lanceur (Sol, Roche, Combat, Acier), cône devant lui (Feu, Poison,
Ténèbres, Vol, Plante, Insecte, Spectre), rayon pour le reste ; l'as, sur
ses deux dernières barres, fait aussi pleuvoir des disques sous chaque
membre. Une zone sur deux est l'**attaque signature** du champion
(`src/combat/signatures.ts`, une figure par arène, son nom au-dessus du
lanceur ; nouvelle forme `ring` pour les couronnes). Reste à régler les
chiffres au fil des tests (puissances `pow`, délais, portées).

### 1.4 Arbres à baies (fait)
- Deux ou trois **arbres à baies** par salle de run (`WorldMap.berries`,
  étape 11 de `generate.ts`, son propre tirage), au bord du chemin, loin du
  départ, des sorties et de la grotte ; une baie par biome (`Biome.berry`) :
  Oran (Prairie), Ceriz (Forêt), Sitrus (Automne), Mago (Lac), Gowav
  (Marais), Mepo (Village), Nanab (Plage). Aucun au Volcan, en Rocailleux, en
  Océan, ni à la boutique.
- On les frappe au corps à corps ou au tir (`Combat.breakables`) : deux
  coups, puis 2 à 4 baies sautent autour ; on marche dessus, 3 Baies chacune.
  Elles pourrissent en 25 s (`src/run/berries.ts`). Écart voulu : l'arbre
  cueilli reste debout, en fleur, au lieu de disparaître.
- **Aimant à Baies** chez Alakazam (300, achat unique, `magnet` dans
  `UPGRADES`) : les baies à moins de 7 cases filent vers le joueur.
- Les baies restent une monnaie (pas d'objet de soin). Reste : pas de
  repousse (un arbre cueilli le reste pour la salle).

### 1.5 Coffres et CS sur le terrain (fait)
- Un **coffre** dans deux salles de run sur trois (`WorldMap.chest`, étape 12
  de `generate.ts`, son propre tirage ; jamais en boutique). Le plus souvent
  au fond d'une alcôve de rochers dont la seule entrée, au sud, est gardée
  selon le biome (`Biome.guard`) : un **arbuste** à couper (CS Coupe :
  Prairie, Forêt, Automne, Marais, Lac) ou un **rocher fissuré** (CS
  Éclate-Roc : Volcan, Rocailleux, Village, Plage, Océan). L'îlot du Lac
  garde son coffre sans obstacle (l'eau suffit) ; sans place pour l'alcôve,
  le coffre est à découvert (presque toujours en Océan).
- [E] devant l'obstacle le lève si l'équipe a la CS (planches Essentials
  `Object tree 1.png` / `Object rock.png`), sinon l'invite dit laquelle
  acheter ; puis [E] ouvre le coffre (`src/run/chests.ts`). Coupe et
  Éclate-Roc sont en vente à l'Étude.
- Écart voulu : **pas d'objet de run** (le Repaire vend déjà les objets
  tenus). Le coffre donne des **Baies** et des **ressources** de
  construction — Bois (derrière un arbuste), Pierre (derrière un rocher),
  Nourriture — plus dans un coffre gardé (`rollLoot`). Les ressources
  (`Save.resources`) paient, avec les Baies, les aménagements du bâtisseur
  (`BUILDINGS[].cost`) ; l'Étude reste en Baies seules, puisqu'elle vend les
  CS qui ouvrent les coffres.
- **Force** (fait) : dans les biomes rocheux, un coffre gardé sur trois l'est
  par un gros rocher (`Object boulder.png`) que la CS Force pousse de côté
  (220 à l'Étude). Reste : d'autres sources de
  ressources (expéditions ?).
- Jeu Godot : `scripts/world/Chest.gd`, `GameManager.CS_CATALOG`.

### 1.6 Grottes (fait)
Des entrées de grotte, pas à chaque fois, dans les falaises et collines
(Volcan, Rocailleux, ailleurs au hasard). Dedans : des Pokémon à libérer (ils
rejoignent le camp), des mini-boss avec récompenses, des coffres.
- Jeu Godot : `_spawn_cave_portals` (`scripts/combat/CombatArena.gd:7423`),
  scène `scenes/world/CaveArena.tscn` ; le demi-boss d'une grotte débloque son
  espèce.
- Web : `Run.hasCave` (tirage), étape 10 de `generate.ts` (bouche dans une
  paroi), `src/world/cave.ts` (carte), `src/run/cave.ts` (CaveDirector),
  `enterCave`/`exitCave` dans `main.ts`, `save.freed` (prisonniers).
  Pour tester : « Grotte » dans la liste des biomes du panneau (H) ; chaque
  salle de combat part alors de sa grotte (run au Rocailleux).
- Fiche de recrutement (`src/ui/recruitscreen.ts`), surnoms (`Save.names`),
  un seul prisonnier par grotte, dans une cellule fermée d'une grille (niche
  de 3 × 2 cases, `cell` de `CaveLayout`, `CAVE.bars`) qui se relève quand
  le gardien tombe ; libéré, le prisonnier est débloqué (1.7) et entre dans
  l'équipe chez Porygon, qui sait aussi le renommer. On tire de préférence
  une espèce pas encore débloquée. Toute la faune
  importe désormais les planches de combat (Attack / Shoot / Charge) en plus
  des poses de sauvage : chaque sauvage est jouable.
- Ni le tileset ni Essentials n'ont de barreaux de prison : la grille est la
  palissade à claire-voie du tileset. Un vrai sprite de herse ou de cage
  serait mieux, s'il s'en trouve un.
- Le Pokémon fort du sbire (1.6 bis) ne se recrute pas et ne débloque pas
  son espèce : il repart avec lui. Seul le prisonnier se recrute.
- Reste : pas encore de vrais sprites `CAVE_ELITE`
  (le jeu n'en a pas les planches) : l'escorte vient de la faune du biome.

### 1.6 bis Sbire des grottes et captures (fait)
- Le gardien sauvage laisse la place à un **sbire** dresseur
  (`src/data/grunts.ts`) : équipe par biome (`BIOME_GRUNTS`), métier et
  planche Essentials par type (`GRUNT_THEMES`, Characters + portrait de
  Trainers, copiés par `import-assets`), Pokémon fort tiré de sa liste
  (planches PMD importées). Il parle à l'approche (`CaveHost.challenge`,
  `GRUNT_INTROS`), envoie gardien et escorte d'un jet de Ball, s'enfuit par la
  bouche quand son équipe tombe (`Trainer.fleeTo`, `Trainer.aim`).
- **Captures** (`src/run/capture.ts`, `CaptureThreat`) : une Ball toutes les
  3 à 4 s sur le Pokémon joué (visée de 0,45 s, vol en cloche, anneau au
  sol) ; esquivée au dash ou sous Abri. Touché : `Actor.trapped` (ni coups,
  ni ciblage, ni Tab), QTE ← → (jauge `.capture-qte`) qui se vide plus vite à
  bas PV. Refermée : notification « Capturé ! », le membre quitte l'équipe
  (`CaveHost.capture`) ; rendu au sbire vaincu (`CaveHost.release`), perdu
  pour la run si l'on fuit. Le dernier debout capturé : défaite.
- Grotte agrandie à 54 × 36 (arène 12 × 7), pour avoir la place d'esquiver.
- **Mode Nuzlocke** (fait : Échap → Réglages, `Options.nuzlocke`, `nuzlockeToll`
  de main.ts) : en fin de run, un Pokémon encore K.O. ou resté capturé est
  relâché pour de bon (jamais le dernier de l'équipe). Autres sbires (fait,
  18 novembre 2026) : Essentials n'a ni la Team Aqua ni la Team Magma ;
  Motard, Loubard, Parieur, Gentleman, Scientifique, Dompteur, Nageurs,
  Intello, Jongleur, Pokémaniac rejoignent les thèmes, et un thème Sol
  (Archéologue, Montagnard ; Triopikeur, Rhinoféros, Grolem) garde les
  grottes du Volcan, des Rocailleux et de la Plage.
  Changer de place en lançant (fait, 14 novembre 2026) : après un lancer, six
  fois sur dix, le sbire court se poster ailleurs dans l'arène, le plus loin
  possible du joueur (`CaveDirector.relocate`, `Trainer.dashTo`).
  Répliques de défaite (fait, 13 novembre 2026) : en s'enfuyant, le sbire
  lance une réplique dans une bulle qui le suit (`GRUNT_DEFEATS`, ou
  `GRUNT_DEFEATS_RELEASE` quand il rend des Pokémon capturés).

### 1.7 Débloquer des Pokémon, Pokédex (fait)
- **Starter** au premier lancement (`src/ui/starterscreen.ts`), parmi les
  neuf de `GameManager.STARTER_IDS` (`STARTER_IDS`, `src/data/species.ts`,
  importés avec leurs poses du Repaire) : seul lui est débloqué. Une
  sauvegarde d'avant (version 1) garde les huit jouables, ses libérés et son
  équipe (`migrate`, `src/meta/save.ts`).
- **Déblocage** (`Save.unlocked`, `defeats`, `seen` ; `recordDefeat`,
  `unlock`) : 20 victoires contre une espèce de base, toutes mains
  confondues (`Combat.defeated`, branché dans `main.ts`), le gardien de
  grotte vaincu, le prisonnier libéré. Toast « ★ X rejoint la rébellion ! ».
  Une forme évoluée compte ses victoires mais ne se débloque jamais
  (`isBaseForm`, via `preEvolutionOf` de `data/evolutions.ts`).
- **Pokédex** : second onglet du poste de Porygon (`renderDex`,
  `campscreen.ts`), filtres Débloqués / À débloquer / Rencontrés / Tous,
  silhouettes d'encre, « x / 20 » et la fiche de ce qu'il manque. Écart
  voulu : une espèce est « rencontrée » dès qu'elle apparaît, pas à sa
  première défaite.
- Les débloqués peuplent le Repaire (les seize derniers, hors équipe).
- Pour tester : panneau (H) → « Tout remettre à zéro » au Repaire.
- **Champions** (fait, 13 novembre 2026) : un champion vaincu cède un
  Pokémon de son équipe, ramené à sa forme de base, le plus faible d'abord
  (première vague), puis victoire après victoire jusqu'à son as (retour de
  test du 16 novembre 2026, c'était l'inverse) ; un seul par victoire, jamais une espèce qu'on a
  déjà ou qui attend (`grantChampion`, save.ts ; origine « Équipe de X »).
  Reste à voir en jeu la notification (non déclenchée en test automatique).
- Reste : le recrutement en fin de combat du jeu (`RecruitScreen.gd`) n'est
  pas repris ; le panneau compose toujours l'équipe sans tenir compte du
  déblocage (outil de test).

### 1.8 Météo (fait)
- `src/world/weather.ts` : temps clair, Pluie, Soleil ardent, Tempête de
  sable, Grêle, Brouillard, tirés à chaque salle de combat selon le biome
  (`rollWeather`, table `ODDS`, déterministe sur la graine de la salle).
  Jamais à la boutique ni en grotte ou au Repaire.
- Effets façon Pokémon : Pluie Eau ×1,5 / Feu ×0,5, Soleil l'inverse
  (`setWeather` + `calculateDamage`, les deux camps) ; Sable et Grêle usent
  de 3 % des PV max toutes les 3 s ceux qui n'y résistent pas
  (`Combat.weatherTick`). Écart voulu : l'usure s'arrête à 1 PV.
  Brouillard : un voile, rien d'autre.
- Rendu : seconde instance de `Particles` (rideau de pluie, flocons, grains
  de sable), teinte et lumière dans l'étalonnage du `Renderer`, voile du
  brouillard. Notification en entrant dans une salle dont le ciel change ;
  l'étiquette de zone dit « Biome · Pluie ».
- Panneau (H) → « Météo » : la forcer partout.
- Danse Pluie, Zénith, Tempête de Sable et Grêle changent le temps de la
  salle jusqu'à l'éclaircie (`weather` dans `EFFECTS`, `Combat.weatherMove`) ;
  Danse Pluie et Zénith chez le tuteur (150).
- Talents météo (ajout, 15 novembre 2026, `src/data/abilities.ts`) :
  Crachin, Sécheresse, Sable Volant, Alerte Neige, sur 12 espèces (table à
  la main, PokéAPI copiée sans talents) ; en entrant dans la salle (équipe,
  sauvages, champion), une fois par Pokémon et par salle, le dernier arrivé
  l'emporte (`weatherTalents`, main.ts). Écart voulu : talents cachés
  comptés (Feunard, Gigalithe).
- Intimidation (ajout, 16 novembre 2026, même fichier) : 27 espèces ; tout
  adversaire debout à 9 cases d'un intimidateur debout perd 25 % d'Attaque
  10 s (`applyBuff`, comme Rugissement), une fois par salle, dans les deux
  sens (`entryTalents`, main.ts). Écart voulu : pas seulement à l'entrée
  (vagues). Talents lus sur `speciesId` (`baseId` est l'uid au Repaire).
  Reste : d'autres talents.
- Lévitation et talents de contact (ajout, 17 novembre 2026) : immunité au
  Sol (`LEVITATE`, `calculateDamage`) ; Statik, Corps Ardent, Point Poison
  (`CONTACT_TALENTS`, 30 %, `Combat.contactTalent`, mêlée des deux camps).
  Puis (même jour) : Absorb Eau, Absorb Volt, Torche, Engrais / Brasier /
  Torrent (`ABSORB`, `FLASH_FIRE`, `PINCH`, `calculateDamage`). Puis
  (23 novembre 2026) : Chlorophylle, Glissade, Baigne Sable, Chasse-Neige
  (cadence ×1,5 et pas ×1,2 sous leur temps, `WEATHER_SPEED`), Isograisse
  (Feu et Glace ×0,5, `THICK_FAT`), Cran (Attaque ×1,5 sous un statut,
  `GUTS`) ; 50 espèces, talents des jeux vérifiés, cachés compris. Même
  jour, deuxième passe : Technicien (puissance ≤ 60 ×1,5), Sniper
  (critiques ×2,25 et +10 % de chance : les critiques sont à 0 % d'office),
  Médic Nature (statuts deux fois plus courts), 13 espèces. Reste : juger
  en jeu la vitesse sous la pluie ; d'autres talents (Joli Sourire,
  Adaptabilité : sans objet tant que `calculateDamage` n'a pas de bonus de
  même type, comme le jeu Godot).

### 1.9 Salles spéciales (fait)
- Une porte sur plusieurs peut mener à une salle spéciale (`Run.offers`,
  35 %, 3 par acte au plus (2 avant les actes de 9 salles), jamais deux pareilles de suite, jamais vers la
  boutique ou le boss, ni en ouvrant un acte) ; son étiquette dit laquelle.
- **Défi** ⏱ : les vagues sous chrono (30 s + 10 s par vague, puce du HUD) ;
  réussi, ₽ ×3 et un don garanti ; raté, les sauvages s'enfuient et la
  récompense est perdue.
- **Piège** ⚠ : la récompense attend au centre, portes closes ; en
  approchant, trois vagues serrées à +3 niveaux. ₽ ×2.
- **Marchand ambulant** ¤ (`src/run/merchant.ts`) : Miaouss, sans ennemis,
  portes ouvertes ; un Pari (la moitié de ses ₽, pile ou face) et un Échange
  (un tiers des PV de l'équipe, sans K.O., contre un don de légendaire).
- Panneau (H) → « Salle spéciale » : Défi, Piège, Marchand (2ᵉ salle de
  l'acte choisi).
- **Source** ✚ (`run/spring.ts`, ajout) : sans ennemis, la fontaine d'Essentials veillée par
  Leveinard ; [E] une fois : chaque membre regagne 60 % de ses PV et perd son
  statut, un K.O. se relève. Proposée par les portes comme Défi et Piège.
- **Autel maudit** ☠ (`run/altar.ts`, ajout) : un don d'un cran plus rare
  contre une malédiction jusqu'à la fin de l'acte (+2 niveaux, ₽ divisés
  par deux, ou pas de relève en fin de salle). Panneau → « Autel ».
- Objets à la boutique (ajout) : le Marchand ambulant n'est plus tiré, c'est
  donc l'étal de la boutique qui vend un objet tenu par visite, en ₽, versé à
  la réserve du Repaire (voir README).
- **Dojo** ✊ (`run/dojo.ts`, ajout, 13 novembre 2026) : sans ennemis, un
  tatami (Essentials) et un rocher (tileset) veillés par Machopeur ; [E] : l'écran
  « Nouvelle attaque », gratuit, deux leçons par salle (`DOJO_LESSONS`).
  Proposé par les portes ; panneau → « Dojo ».
- **Pension** ❀ (`run/pension.ts`, ajout, 14 novembre 2026) : sans ennemis,
  un enclos de foin gardé par Écrémeuh ; [E] une fois : chaque membre gagne
  un niveau, le plus faible deux (`PENSION_LEVELS`). Proposée par les
  portes ; panneau → « Pension ». Échange (16 novembre 2026) : [E] à côté
  d'Écrémeuh, un membre rentre au Repaire et un libéré prend sa place
  (`ui/swapscreen.ts`).
- Décors (16 novembre 2026, retour de test : pas de décor dessiné à la
  main) : tatami des arènes et cercle de la Tour des morts d'Essentials
  (`DOJO_MAT`, `ALTAR_CIRCLE`, `WorldMap.decals`), fontaine d'Essentials,
  foin, clôture, rocher et torches du tileset ; place dégagée
  (`Placer.clearArea`).
- Salles calmes (16 novembre 2026, deuxième retour) : forme Sanctuaire
  (`layouts.ts`, place libre au milieu, chemin qui en fait le tour),
  ambiance par salle (`SPECIAL_AMBIANCE`, `WorldMap.ambiance`), ni météo ni
  pièges ; décors agrandis (salle de dojo, dallage et gargouilles d'Autel,
  étang de Source, enclos de Pension à entrée) ; PNJ animés et tournés vers
  le joueur. Défi : objectif annoncé et compte des vaincus au chrono.
  Boutique : un lot de ressources à la place de l'objet tenu. Reste : juger
  en jeu les ambiances ; le Village et le littoral gardent leur forme.
- Troisième passe (16 novembre 2026) : salle plus petite (34 × 28),
  habitants qui se baladent et à qui l'on parle (`run/residents.ts`), leurs
  services à rendre puis à faire payer en les retrouvant
  (`meta/errands.ts`), menu d'Écrémeuh (`ui/talkscreen.ts`) et niveaux à
  répartir (`ui/trainscreen.ts`), Source magique (statue, éclats, Heal5),
  esprits violets de l'Autel remis, décors garnis. Reste : montrer les
  services en cours quelque part (fait : fiche de l'équipe, C).
- Quatrième passe (16 novembre 2026) : le « Tipeee » était le tipi du
  Dortoir sur le panneau du plan du monde (tipis décalés à l'ouest) ;
  invite « Parler » et « ! » des habitants comme au Repaire (la bulle
  clignotait) ; Source activée par Leveinard, Rosée Âme flottante et halos
  (plus de Heal5) ; Pension : niveaux selon l'acte, niveaux en ₽ ; Autel :
  plus d'esprits, dont une ronde autour du cercle ; plus de caisses
  (« pancartes ») au Dojo ni à la Pension.
- Cinquième passe : habitants qui sautillaient (position d'avant jamais
  mise à jour, le rendu interpolait depuis leur point de départ) ; tipi de
  gauche ramené hors des arbres ; récompenses des services avec icônes et
  description ; services en cours dans la fiche (C).
- 9 salles par biome (16 novembre 2026, retour de test : « entre 8 et 10 ») :
  7 combats ou salles spéciales, la boutique, le champion
  (`COMBATS_PER_ACT`, `ROOMS_PER_ACT`) ; niveaux à la même pente par acte.
- Horde ❖ (23 novembre 2026) : une colonie d'une seule espèce, annoncée
  par la porte ; deux vagues, effectif ×2 (36 au plus), −2 niveaux, sans
  dresseur ; de quoi remplir la jauge de recrue d'une espèce choisie.
  Reste : juger en jeu la place qu'elle prend parmi les portes (une salle
  spéciale de plus dilue les autres). Route Victoire (même jour) : elle
  n'avait jamais de salle spéciale (`specialsTaken` à quatre cases) ; elle
  propose maintenant Défi, Piège et Horde, jamais de salle calme
  (`VICTORY_SPECIALS`) ; sur 300 graines, autant de portes spéciales qu'au
  quatrième acte.
- Duel ⚔ (23 novembre 2026) : une légende (Red, Leaf, Brice), quatre de ses
  Pokémon en Pokémon de champion, un par vague, +3 niveaux ; un don promis.
  Dès le troisième acte seulement (au deuxième, le banc y perdait comme
  contre un champion). Le dresseur d'un Duel ne fuit qu'après sa dernière
  vague (`TrainerGroup.until`). Reste : juger en jeu (la capture par la
  légende quand un membre faiblit est-elle de trop ?).
- Reste : d'autres salles.

### 1.9 bis Combats de champion plus épiques (17 novembre 2026)
- Retour de test (« à six Pokémon, trop facile, les boss on les éclate ») :
  phases de l'as (réplique du champion, « Phase n », sbires à la 4ᵉ et à la
  dernière barre, Méga à la 2ᵉ, rage à la dernière), difficulté selon
  l'équipe (PV +45 % et attaque +5 % par membre, 3 barres aux Pokémon du
  champion dès 4 membres), champion visible au bord de son arène (il était
  effacé par le chargement de salle, sa réplique d'entrée aussi).
- Deuxième passe : l'as prend le centre et y enchaîne ondes, rayons et
  cônes (`centerStance`) ; Pokémon de champion sans nage (Lac bloqué) ;
  champion perché sur un rocher (`podium`), disparition avec une phrase.
- Troisième passe : Pokémon de champion sans recul et plus vifs ; dresseur
  animé (coups d'œil, bond à chaque envoi) ; animation de type à
  l'apparition des ennemis ; plus d'anneau d'eau dans l'arène de la Prairie
  (enclos de bois, paille, champs) ; paillasses du Dortoir remises.
- Cinquième passe : bond de l'as sur le membre le plus éloigné, grande
  attaque de l'as enragé (sa plus forte, nommée ; pas d'« ultime ») (arène entière sauf trois zones sûres, forme `field`),
  figures au centre selon son type (anneaux, pluie de frappes…).
- Sixième passe : les figures reprennent les attaques de l'as (noms, types,
  taille selon la puissance), sa grande attaque est sa plus forte, et chaque
  as a quatre attaques choisies pour son champion (`ACE_MOVES`). Reste : à
  juger en jeu, arène par arène.
- Septième passe : Pokémon du champion sur la Poké Ball du centre ; l'as
  riposte au corps à corps pendant ses figures, prises de centre plus
  courtes et figures plus fréquentes, plus nombreuses et plus écartées ;
  éclats qui flottent au centre et filent vers le joueur.
- Huitième passe : les Éclats de Champion remplacent le don au centre de
  l'arène, à prendre avec [E] ; Pokémon de champion avec leurs attaques les
  plus fortes (Léviator inactif) ; Méga sans planches retirées, et as de
  rechange (Flagadoss, Dracaufeu, Alakazam).
- Neuvième passe : plus d'attaques (sept pour l'as, six pour les autres),
  tirées à chaque coup ; surprises des champions (`TWISTS`) : jumeau à vie
  partagée chez Peter, temps qui change chez six autres.
- Dixième passe : une surprise pour chaque champion (brouillard de Koga,
  Reflet spectral d'Agatha, Lait à Boire de Blanche, Gonflette d'Aldo,
  sbires de Morgane et Giovanni, rage de Régis…), avec sa réplique. Reste :
  les voir en jeu, une par une.
- Quatrième passe : emblème Poké Ball au sol au centre des arènes, dresseur
  qui suit le joueur du regard, Éclats de Champion qui s'envolent à la
  victoire.
- Arènes : Prairie (fleurs, tournesols) et Lac (nénuphars, roseaux)
  distinctes. Reste : les autres arènes (à voir en jeu), juger l'équilibre
  à six.

### 1.9 ter Run d'équilibrage (20 novembre 2026)
- Méthode : un modèle de la courbe d'XP (sauvages, champions, XP par K.O.),
  les coups pour mettre K.O. et les coups encaissés calculés avec les vraies
  fiches (`calculateDamage`) à chaque acte, puis un pilote automatique en jeu
  (`?debug` : il marche vers le sauvage le plus proche, enchaîne ses quatre
  attaques, esquive au dash les zones marquées, `Combat.threatAt`) sur les
  salles du premier acte et sur des combats de champion.
- Constats : les salles ordinaires tiennent (un sauvage tombe en 2 à 3
  coups à tous les actes, en frappe 4 à 11 ; le pilote vide une salle du
  premier acte en 10 à 20 s, l'équipe garde 2 à 4 niveaux d'avance) ; les
  compagnons gagnent autant d'XP que le Pokémon joué, voire plus ; la marche
  de la Route Victoire (+9 niveaux) ne fait pas de mur (2,4 à 2,9 coups par
  K.O.). Le premier champion détonnait : Écrémeuh de Blanche, 1 195 PV en
  cinq barres, Damoclès et Séisme au niveau 21, 4 à 7 PV par coup d'une
  équipe de départ ; défaite à 3 barres sur 5 quand Major Bob, au deuxième
  acte, tombait presque.
- Fait : `ACE_POWER_CAP` (70 au premier acte, 90 au deuxième),
  `FIRST_ACE_ATK` (×0,8), `FIRST_ACE_HP` (×0,5), dans main.ts. Après : le
  pilote mène l'as à 1 ou 2 barres sans attaques de récompense, et le bat de
  justesse avec (27 s, deux membres à 2 %).
- Ce que le pilote ne dit pas : en fin de run, tout dépend des attaques
  (en run, une attaque apprise ne prend qu'un emplacement libre ; seules les
  récompenses en changent). Avec ses attaques de départ, une équipe niv. 52
  tombe à la deuxième vague d'Auguste ; avec ses meilleures, le champion
  final tombe en 20 s. À juger en jeu : la fin de run avec une équipe et des
  dons réels, et les escortes du quatrième acte (11 sbires par vague à cinq
  membres).

### 1.9 quater Run d'équilibrage, fin de run (20 novembre 2026)
- Méthode : le même pilote, mais en pas à pas (`pokhades.step`, le panneau
  du navigateur masqué fige la boucle de rendu) en attendant le chargement
  des fiches entre deux pas ; une équipe aux meilleures attaques de son
  niveau (`strongestMoves`), au niveau des salles (+2 à +4) ; des séries de
  combats de champion par acte et par taille d'équipe (1, 2, 3, 5), les
  dégâts comptés par source (Pokémon joué, compagnons).
- Constats : la Route Victoire était plus facile que le champion d'avant
  (Aldo battu 4 fois sur 4 en 30 s à cinq membres, Giovanni et Auguste 1 à
  3 fois sur 5) : le Conseil n'alignait que quatre Pokémon. `reinforce` ne
  prenait que des formes évoluées, et la table des évolutions ne connaît
  que les lignées jouables : Olga restait à deux Pokémon au quatrième acte,
  Pierre, Erika et Blanche à trois, Major Bob à trois, Auguste, Aldo,
  Agatha et Peter à quatre. Les escortes du dernier acte (13 sbires par
  vague à cinq membres) ne gênent pas : ils tombent dans les zones des
  compagnons. Chaque compagnon fait autant de dégâts que le Pokémon joué,
  ou plus (à cinq, 10 000 contre 1 700 sur les Pokémon d'Aldo) ; mais à
  champion égal, trois ou cinq membres finissent dans le même temps (40 à
  45 s contre Olga) : l'écart tient aux types bien plus qu'au nombre, et un
  bonus de PV « au carré » pour les grandes équipes, essayé, ne changeait
  rien de mesurable : retiré. La tempête de sable use 1 % des PV par
  seconde, aux deux camps, jamais sous 1 PV : laissée.
- Fait : `reinforce` (run.ts) complète avec les autres Pokémon du type
  quand les formes évoluées manquent (jamais un nageur) ; leur escorte est
  leur propre forme, moins nombreuse (déjà prévu par `bossWaves`). Les
  escortes connaissent en plus les formes de base que le joueur ne vit pas
  (`escortPreviousOf`, 22 espèces dont la fiche et les planches sont là :
  Férosinge, Debugant, Stalgamin, Magby…), y compris pour les équipes
  reprises du jeu (Kicklee, Tygnon, Spectrum s'escortaient d'eux-mêmes) ;
  pas dans `preEvolutionOf`, qui ferait d'une recrue Colossinge un
  Férosinge qui n'évolue jamais. Les portes de route annoncent le
  champion du biome et son type (`Run.championAhead`) : la route se choisit
  aux types, quand l'affiche de la boutique arrive trop tard pour changer
  d'équipe.
  Après : Olga et Aldo à six, battus 3 fois sur 3 à trois et cinq membres
  avec de la casse ; Pierre à quatre contre cinq membres au premier acte,
  2 victoires sur 3, de justesse.
- Ensuite : Peter aligne six Pokémon (Drattak et Carchacrok ajoutés à
  l'équipe des jeux, data/champions.ts : la faune n'avait qu'un Dragon de
  plus) ; contre cinq membres niv. 70, 2 victoires sur 5, l'équipe à bout :
  le Conseil redevient le sommet de la run. Le pilote est rangé dans le
  projet (`src/debug/balance.ts`, `pokhades.balance.fight` / `.series`,
  en dev seulement) au lieu d'être recollé dans la console.
- Reste : le pilote ne sait ni changer de Pokémon, ni viser, ni prendre de
  dons ; le jugement final se fait en jeu.

### 1.10 Son (fait)
- `src/audio/sounds.ts` (catalogue, repris de `Sfx.gd`) et `audio.ts`
  (Web Audio : bus musique / bruitages, fondu entre musiques, anti-rafale
  par son, hauteur un peu aléatoire). Volumes et M (couper) au menu des
  réglages (Échap, `src/ui/settingsmenu.ts` : Son, Affichage, Commandes)
  et au panneau.
- Fichiers copiés par `import-assets.ts` dans `public/game/audio`.
- Bruitages refaits sur Essentials (écart voulu, voir README) : sons
  d'attaque par capacité ou par type (`SE/Anim`, joués par
  `CombatFx.attackAnim`), dégâts selon l'efficacité, cris des Pokémon
  (`SE/Cries` → `audio/cries/<n°>.ogg`), statuts, portes, CS, jingles.
  `SoundDef.gap` espace les sons longs (les dégâts d'Essentials durent plus
  d'une seconde).
- Reste :
  - Safari ne lit peut-être pas l'Ogg (convertir en m4a si besoin) ;
  - des cris pour les générations 6 et plus (absents d'Essentials) ;
  - (fait) une musique par biome (`BIOME_TRACKS`) ; les capacités rangées
    dans une famille d'animation (`data/movestyles.ts`) prennent le son de
    leur famille (`STYLE_SOUNDS` : poing, morsure, griffe, séisme…, et un
    son de rayon par type) ; seules les autres tombent encore sur leur type ;
  - régler les volumes à l'oreille en jeu.

### 1.11 Bilan de fin de run (fait)
- `src/meta/runstats.ts` compte en run (dégâts par membre, K.O., Baies,
  Éclats, champions, durée) ; `src/ui/runsummary.ts` l'affiche quand le
  voile de fin tombe, Entrée rentre au Repaire.
- Records par sauvegarde (`Save.records` : salle la plus lointaine, K.O.,
  victoire la plus rapide) au bilan, « Record ! » sur ceux battus. Une run
  abandonnée par le menu (Échap → Abandonner) a son bilan ; seuls les
  raccourcis de test (N, panneau) n'en montrent pas.
- Menu des réglages : touches réassignables (Échap → Commandes,
  `input/bindings.ts`, voir README) ; « Abandonner la run » est dans
  l'onglet Run. Les écrans de choix (dialogues, récompenses) gardent
  Entrée / E / Espace.

### 1.12 Formes des salles (fait)
- `src/world/layouts.ts` décrit huit formes (Clairière, Arène, Couloir,
  Ligne de front, Deux clairières, Carrefour, Boucle, Lacets, et Île et Terrasses, ajoutées ensuite). Chacune a plusieurs tailles, une
  silhouette faite d'ellipses et de capsules, et des chemins qui suivent son
  squelette.
- Chaque biome tire dans sa liste pondérée (`POOLS`). `generate()` mesure
  la lisière dans la forme. Le cœur des boucles devient de l'eau (Lac,
  Marais, Volcan) ou reste hors zone (bosquet, montagne).
- Ligne de front : `WorldMap.front` donne les deux bouts du couloir.
  `RoomDirector.spawnPoint` y fait surgir chaque vague, au bout le plus
  éloigné du joueur, et les vagues sont regroupées (une de moins). Vérifié
  sur 280 cartes de cette forme.
- Ligne de front selon le biome (`build` reçoit le biome) :
  - Forêt : un sentier étroit (couloir de rayon 5,5 au lieu de 8,5, petites
    places), qui ondule un peu plus ;
  - Prairie : des champs. `Shape.fields` fait couvrir l'intérieur d'herbe
    haute (étape 6 de `generate`), sauf le chemin et une case de bas-côté, la
    place d'entrée (7 cases) et quelques trouées. Environ la moitié des cases
    jouables.
  - Poids montés à 3 dans ces deux biomes : une salle sur quatre (mesuré sur
    200 graines chacun).
- Annonce des vagues (`RoomDirector.announce`) : grondement (`quake`),
  secousse (`RoomHost.rumble`), flèche HTML `.room-incoming` au-dessus du
  bout du couloir ou plaquée au bord de l'écran. Ni texte ni notification,
  à la demande du joueur. Les anneaux attendent 1,3 s (`FRONT_WARN`). Pas de
  couverts : écartés par le joueur.
- Cartes réduites d'environ 20 % par côté (le joueur les trouvait trop
  grandes, les couloirs trop longs). Ligne de front et Couloir passent de
  ~90 à 60-66 cases de long, à largeur égale ; Clairière 46-58 × 30-38 ;
  le littoral 52-66 × 32-36. Le Village garde 64 × 40 (ses rues sont tracées
  pour elle). Lacets : le rayon des bandes suit la hauteur, sinon elles se
  touchent.
- Panneau : « Forme des salles » impose une forme (relance la run).
- Vérifié hors navigateur sur 1 750 cartes (10 biomes × 7 formes et tirage
  libre × 25 graines) : une sortie au moins, et la zone jouable atteignable.
- Reste :
  - juger les formes en jeu et ajuster les poids des listes ;
  - vagues selon la taille (fait) : l'effectif suit la racine des cases
    libres rapportées à 800 (`AREA_REF`, room.ts), entre ×0,75 et ×1,3 ;
    à juger en jeu ;
  - (fait) une île au Lac (`ile`, poids 3 sur 8) : vérifiée sur 240 cartes
    (60 graines × 4 bords d'entrée), toutes les portes et l'arrivée reliées
    à l'île à pied ; reste à juger en jeu la largeur des gués ;
  - (fait) des terrasses au Rocailleux (`terrasses`, poids 3 sur 13) :
    vérifiées sur 400 cartes (100 graines × 4 bords d'entrée), les trois
    étages et au moins une porte atteints à pied ; montée vérifiée en jeu ;
  - Ligne de front : juger en jeu le préavis (1,3 s), la largeur du sentier
    de Forêt et la densité des champs de Prairie (sauvages cachés : trop
    durs ?).

### 1.13 Montagne glacée (fait)
- Ajout (retour de test : « un biome glace montagne… un sol de glace où tu
  glisses ») : biome `glace`, troisième porte après l'Automne et le Lac, en
  dernière étape comme Marais, Rocailleux et Volcan.
- Décor : neige (`GROUND.snow`), falaises et plateaux enneigés
  (`BLOB.cliffSnow`), gravier (`BLOB.gravel`), arbres coiffés de neige
  (`SpriteDef.cap`, calotte dessinée par-dessus l'arbre vert), rochers
  enneigés et pâles, cristaux qui luisent, entrée de grotte enneigée.
- Glace : peinte au chargement (`paintIce`, `atlas.ts`) dans des cases vides
  du tileset, qui n'en a pas ; pas d'arbre dessus, pas d'empreintes.
- Glissade (`Actor.onIce`, `updatePlayer`) : le Pokémon joué seulement ;
  file à 11 cases/s selon l'axe dominant du pas, s'arrête contre un obstacle,
  hors de la glace ou sur le gravier ; dash permis. Vérifié hors navigateur.
- Faune (26 espèces de glace et de roche), Rangers (`grunts.ts`, thème
  `ice`), championne Olga (Lorelei : Lamantine, Lippoutou), grêle ou brouillard
  souvent, Glace Éternelle (recette Lentille Zoom), fiche « La glace ».
- Reste : juger en jeu la glissade (vitesse, mares assez grandes ?) et
  l'allure du biome ; des énigmes de glace (rochers à atteindre en glissant).

---

## 2. Au Repaire

### 2.1 Feu de camp (fait)
- La flamme n'est plus posée sur une bûche couchée : le tileset n'a pas de
  foyer, elle est entourée de huit cailloux gris (`CAMP_PROPS.hearth`).
- Au sud du feu, un Pokémon sans pose assise (Dracaufeu, Ronflex, Onix…)
  dort couché sur son rondin (`Actor.perch` : le sprite monte de la hauteur
  du rondin) au lieu de rester planté devant.
- Un Pokémon couché (rondin ou paillasse du dortoir) n'a plus d'ombre ronde
  au sol (`renderer.ts`).
- À vérifier en jeu : la hauteur du rondin (`LOG_TOP`, 7 px) selon les
  planches.

### 2.2 Rebords (fait)
La berge du lac avait des anses d'une case de large que le jeu blob ne sait
pas border (la lèvre de terre s'y cassait) : le lac du Repaire passe
maintenant par `cleanThin`, comme les mares des runs, et le plancher du
ponton, rogné dans l'eau, ne laisse plus d'anse fine à côté de lui. Relevé
sur un rendu hors ligne de la carte (sans et avec tous les aménagements) :
chemins, place, clairière défrichée et îlot n'avaient pas de raccord cassé.
Si d'autres se voient en jeu, noter leur emplacement.

### 2.3 Le bâtisseur (fait)
- **Charpenti** remplace Ossatueur, et évolue avec le camp (`builderId`) :
  Ouvrifier à 3 bâtiments, Bétochef à 6 (planches PMD Idle et Walk vérifiées).
  Écart voulu : Godot gardait Ossatueur.
- Son chantier devient un **atelier** de bois sur pilotis (tileset), rondins
  et souche autour, au sud-ouest de la clairière.
- Trois aménagements (`BUILDINGS`, champ `needs`) : le **Défrichage** ouvre
  une clairière à l'ouest de la place (`CAMP_GLADE`, option `glade` de
  `generate`), reliée par une allée, avec des souches et deux visiteurs
  sauvages ; le **Champ de cultures** (+1 Nourriture par salle nettoyée,
  `FIELD_FOOD`, deux libérés au travail) et les **Maisons** (deux maisons,
  deux paillasses, 26 libérés au camp au lieu de 16, trois visiteurs de plus)
  s'y bâtissent ensuite. Écart voulu : le camp grandit sur la forêt, pas de
  zone séparée.
- **Carrière** (ajout, 15 novembre 2026) : la clairière de l'ouest est
  pleine (maisons, champ, tournesols) ; la carrière prend une poche à elle au
  nord-est, derrière le relais (`POSTS.quarry`, `quarryWay`), après le
  terrain d'entraînement. Deux libérés y frappent leur rocher (le mannequin
  du terrain, `dummy.rock`, éclats dessinés) ; +1 Pierre par salle
  (`QUARRY_STONE`). Vérifiée atteignable à pied depuis le feu.
- Reste : des récoltes plus variées (le potager mène aussi aux CT de
  l'atelier depuis le 23 novembre 2026 ; les visiteurs sauvages, eux, ont
  été retirés : le Repaire ne loge que des libérés).

### 2.3 bis Agrandir le camp (fait)
- Quatre aménagements de plus (`BUILDINGS`) : **Jardins fleuris** (massifs,
  bacs, deux bancs où s'assoient des libérés), **Lampadaires** (le long des
  allées, posés en cherchant leur bord ; deux libérés dessous), **Défrichage
  de l'est** (`CAMP_EAST_GLADE`, option `eastGlade` de `generate`, allée
  partie du sud-est de la place pour ne pas passer sous la hutte) et
  **Hameau** (grande chaumière, cottage, puits, deux paillasses).
- Les visiteurs sauvages du Défrichage et des Maisons sont retirés : seuls les
  libérés vivent au Repaire. Leur nombre : 16 + la place de chaque
  aménagement (`DWELLERS_PER` : Maisons 10, Hameau 12, Jardins 2,
  Lampadaires 2) ; les flâneurs se partagent la place et les clairières.
- Réplique du bâtisseur selon l'avancée (ouest, puis est, puis hameau).
- Activité au bourg (fait, 14 novembre 2026) : deux porteurs d'eau vont du
  puits à leur maison et reviennent (`Talker.errand`, `gridPath`), le seau
  plein à l'aller ; une lavandière frotte le linge à son tonneau (seau,
  baquet et corde à linge, dessinés à la main, retirés le 16 novembre 2026). (Lampadaires et hameau revus après le test : voir
  2.3 ter.)

### 2.3 ter Retours de test du Repaire (fait)
- Rondins du feu : tous les libérés y dorment (avant : assis, endormis ou
  debout selon le rondin et la planche).
- Lampadaires : moins nombreux (`LAMP_GAP` 7), éteints (`LAMP_OFF`), jamais à
  moins de 3 cases d'un gardien (l'un cachait M. Mime).
- Roucarnage et sa boîte aux lettres (plus un panneau et des pots) à côté de
  Dracolosse ; Kangourex et sa stèle à l'ancienne place du relais ; le puits
  du relais retiré (celui du bourg reste) ; le tournesol entre l'atelier et
  le savant déplacé près de l'étude ; les rondins et la souche de l'atelier
  retirés.
- Le Hameau devient le **Bourg** : place pavée, puits au centre, allée de
  briques, panneau, bacs et pots ; plus de paillasses.
- Bâtisseur : chantiers cachés tant que leur prérequis n'a pas une run
  d'ancienneté (`Save.builtAt`), carte « D'autres idées… » en attendant, le
  bâti en bas.
- Missions : récompenses en icônes, carte « Lancer une mission » à la place de
  « Place libre », tampons et « Rappeler » sous le texte (ils le
  recouvraient).
- Repères « ! » au-dessus des gardiens (`meta/news.ts`, `Save.newsSeen`).
- Rappels : une réserve commune à l'équipe (Ceinture : 3 niveaux).
- Menu des réglages : plus de taille des Pokémon, d'ombres, d'arbres
  translucides ni de couleurs par biome (forcés à leur valeur prévue).
- Reste : voir la deuxième passe ci-dessous.

### 2.3 quater Retours de test du Repaire, deuxième passe (fait)
- « ! » des gardiens : flottant, dessiné au pixel (avant : une barre noire).
  Le même « ! » dans les menus, sur ce qui est neuf.
- Fiche d'un débloqué : d'où il vient (`Save.origins` : biome, grotte, quête,
  partenaire) ; Pokédex : biomes et grottes d'un Pokémon croisé.
- Super Bonbon : se retire (`Save.candied`), il revient en réserve.
- Bourg : piliers d'entrée et panneau, rue de briques qui ondule (seuil gris
  au raccord du chemin de terre, briques beiges, puis la place à chevrons),
  herbes hautes et souches retirées autour, hortensias, banc.
- Kangourex : une buvette (auvent, comptoir et boissons, tonneaux,
  tabourets, une table) avec deux tableaux de quêtes dans son dos ; la stèle
  est partie (on la prenait pour un pylône).
- Roucarnage : contre sa boîte aux lettres, avec hortensias, banc et pots.
- Champ de tournesols (`TOWN_DECOR.sunflowerField`, herbe qui ondule et se
  couche) au sud du champ de cultures.
- Alakazam garde améliorations et CS ; les objets tenus et le Super Bonbon
  passent à **Miaouss** (52, `CAMP_NPCS.items`), au troisième étal du marché.
- Réglages : deux onglets (Réglages, Commandes) ; zoom, particules, halos et
  vignette au seul panneau de test.
- À vérifier en jeu : le vent sur les tournesols, les icônes des étals et de
  la buvette, la portée des postes déplacés (Kangourex, Roucarnage, Miaouss).
- Leçons de Bouldeneu plus courtes (fait, 18 novembre 2026 : les 25 fiches
  les plus longues réécrites, 230 signes au plus) ; potager et artisanat
  (fait, voir 2.8).

### 2.4 Terrain d'entraînement et missions (fait)
- **Démolosse**, le pisteur, au camp dès le départ (à l'est, sous le terrain
  d'entraînement), mène les **missions** (`src/meta/missions.ts`, écran
  `renderMissions` dans `campscreen.ts`) : les six expéditions de Godot
  (bois, pierre, vivres), plus une Récolte de baies et l'**Entraînement**
  (+2 niveaux de départ, une fois le terrain bâti, plafond du Super Bonbon).
- Comme Godot (`ExpeditionManager.gd`) : une mission avance à chaque salle
  nettoyée en run, ne rate jamais, se récolte au retour ; « Rappeler » rentre
  sans rien. Deux places, trois avec le Dortoir. Le Pokémon parti quitte le
  camp et l'équipe ; Porygon le montre grisé.
- Fouilles (23 novembre 2026), Carrière bâtie : 3 matériaux de biome en 6
  salles, parmi les biomes atteints (`materials`, `collect`). Contrat
  « Horde » chez Kangourex (à la place du Défi une fois sur deux). Quêtes
  nouvelles écartées pour l'instant : les espèces libres et embarquées ne
  sont plus que des légendaires déjà donateurs ou PNJ (il faudrait en
  importer, `npm run import-assets`).
- Reste : d'autres places ou missions à débloquer avec de futurs aménagements
  (Godot : Grange, Palissade).

### 2.5 Quêtes de Kangourex (fait)
- **Kangourex**, la doyenne, au camp dès le départ, à l'est entre la hutte
  et le relais, devant une stèle du tileset (station `quests`).
- Dix quêtes (`src/meta/quests.ts`) : 50 K.O., 60 Baies ramassées, 5 salles
  sans encaisser un coup, 3 Défis, 3 Pièges, 30 K.O. sous la pluie, l'acte 3,
  20 K.O. dans le sable ou la grêle, 5 champions, une run gagnée. Trois
  actives au plus ; seule compte la progression après l'acceptation.
- Récompenses (`QUEST_REWARDS`, `species.ts`) : Togepi, Tropius, Ptiravi,
  Élekid, Ténéfix, Tarpaud, Goinfrex, Hippopotas, et deux légendaires,
  Raikou et Mewtwo — des espèces qu'on ne croise nulle part ailleurs.
  Réclamer débloque le Pokémon ; le Pokédex dit quelle quête le promet.
- Événements (`questEvent`) branchés dans `main.ts` : K.O., Baies des
  arbres, salle libérée (drapeau `Combat.hurt`), salle spéciale, champion,
  acte, victoire. Notification « Quête accomplie » en run.
- **Contrats** (ajout) : trois petits objectifs de run toujours renouvelés
  (K.O. d'un type, K.O., Baies, salles sans coup, Défi, champion), payés en
  Baies, ressources ou Éclat (`Save.contracts`, `contractEvent`, sous les
  quêtes chez Kangourex). Objets en prime (fait) : un contrat long sur quatre
  (K.O., salles sans coup, champion) paie aussi un Super Bonbon ou un objet
  tenu de l'étal, versé dans la réserve (`CANDY_ITEM`, `BONUS_HELD`).

### 2.6 Poids d'équipe (fait)
- `src/meta/weight.ts` : Pokémon 3 / 5 / 8 selon le stade de départ,
  légendaire 10, objet tenu 2, attaque 0 à 3 selon la puissance.
- Plafond 24 → 40 (+4 par palier), amélioration `weight` (Bracelet de
  charge) payée en Éclats de Champion (`save.shards`, 2 / 4 / 7 / 12) ;
  champion : 1 + acte Éclats, +3 au Dresseur final.
- Affiché à l'équipe (jauge, poids de chacun, détail dans la fiche, ⚖ des
  grosses attaques) et au départ ; « Partir » bloqué au-delà du plafond
  (`CampScreen.depart`). Le panneau de test compose sans limite.
- Réglages (18 novembre 2026) : un Pokémon pèse au moins selon sa force
  (total des stats, `src/data/bst.json`, `scripts/build-bst.ts`) : 5 dès 400,
  8 dès 480 (Ronflex pesait 3, comme Pichu) ; un objet tenu pèse 1 à 3 selon
  ce qu'il apporte (`itemWeight`), plus 2 pour tous. Reste : juger en jeu.

### 2.7 Leçons de Bouldeneu (fait)
- Bouldeneu (465), le savant, au camp dès le départ, au sud du feu avec un
  tableau et un tonneau (`camp.ts`, poste `lore`) ; dialogue d'accueil au
  premier passage.
- Écran « Leçons » (`CampScreen.renderLore`) : un onglet par chapitre, une
  fiche par notion (`src/data/lore.ts`) ; le chapitre Types se construit
  depuis `TYPE_CHART` (forces, faiblesses, immunités par type).
- Mises à jour (13 novembre 2026) : Méga-évolution, attaques qui évoluent
  et de météo, formes régionales, Nuzlocke, Source, Autel maudit, contrats,
  recrues de champion, compagnons, boutique (solde, lots de Baies), places.
- Reste : relire les textes en jeu ; tenir les fiches à jour quand un
  chiffre change (rien ne les relie au code) ; une fiche Météo plus
  illustrée, des icônes d'états.

### 2.8 Potager, atelier et nectars (fait)
- Ajout (retour de test), `src/meta/crafting.ts` : matériaux de biome dans
  les coffres (un par biome) et sachets de graines (icônes des Paillis :
  pas des Baies, qui sont la monnaie).
- Potager d'Héliatronc (192) au Champ de cultures : 3 parcelles, poussent
  d'un cran par salle franchie, donnent des herbes.
- Atelier de Queulorior (235, bâtiment `atelier`, après le Champ) sur la rive
  du lac (à l'est du ponton depuis 2.9) : 13 recettes, objets tenus `crafted` et 4 nectars. Écart :
  Queulorior plutôt que Tritonde, un artisan qui peint de sa queue.
- Nectar sur la coupelle : en 5 salles, un Pokémon de base non débloqué,
  d'un type qu'il aime, vient attendre ; on lui parle, il reste.
- Repères « ! » : récolte mûre, recette à portée, visiteur arrivé.
- CT de l'atelier (23 novembre 2026) : onze attaques absentes du tuteur
  (Plante, Poison, Acier, Insecte, Fée, Ténèbres, Combat, Eau, Feu, Roche,
  Glace), chacune deux du matériau d'un biome et une herbe du potager
  (`CRAFTED_TMS`, recettes `kind: 'tm'`) ; une seule fois, puis apprise à la
  hutte (`Save.tms`). Visiteurs par zone écartés : le Repaire ne loge plus
  que des libérés (choix du 2.3 ter).
- Reste : vérifier en jeu (bâtir, semer, récolter, façonner, poser un
  nectar, accueillir le visiteur) ; équilibrer les quantités ; des baies
  de combat ? (Les CT façonnées sont rangées chez le tuteur aussi.)

### 2.9 Retours de test du potager, de l'atelier et des allées (fait)
- Potager : trois bacs de bois dessinés à la main (`drawBed`), séparés ; un
  piquet à l'image de la plante, des pousses par stade (semis, pousse,
  feuilles, touffe, fleur), un cran par salle sur le devant.
- Atelier : déplacé à l'est du ponton, dans une clairière à lui
  (`CAMP_ATELIER_GLADE`, ouverte par `generate` quand il est bâti), avec une
  allée de galets depuis le chemin de l'est.
- Coupelle à nectar : socle de pierre et vasque dessinés (`drawLure`),
  visibles même vides ; le nectar y prend sa couleur.
- Allées vers les bâtiments, sols variés, bord d'herbe doux (`WorldMap.lanes`).
- Écran de l'atelier : matériaux en casiers, compte en gros, ceux qui
  manquent grisés avec leur biome.
- Glissade sur la glace : pose accroupie qui tangue, traces de patin,
  éclats de glace.
- Reste : vérifier en jeu le tracé des allées (le dortoir, en briques
  beiges, n'a pas été vu en rendu hors ligne) et la lisibilité des bacs.

### 2.10 Un champion par biome, routes du plan (fait, 17 novembre 2026)

- Un seul champion par biome, et un seul biome par champion
  (`BIOME_CHAMPIONS`) ; Flora (POKEMONTRAINER_May d'Essentials) garde
  l'Océan ; onze champions ouvrent la Route Victoire (les sauvegardes déjà
  montées la gardent ouverte).
- Le Conseil ne remplace plus de champion de biome : il garde la Route
  Victoire, un membre par run (Aldo, Agatha, Peter), puis le Maître.
- Plan du Repaire : les routes déjà prises en pointillés (`Save.trails`).
- Le nom d'un champion n'apparaît au plan et au carnet qu'une fois rencontré
  (`Save.met`), pas dès son biome atteint.
- Recrues en attente chez Dracolosse (18 novembre 2026) : plus sur la place,
  une liste avec « Recruter » et « Renvoyer », un « ! » quand une nouvelle
  arrive. Puis (même jour) : la liste devient un écran du Repaire avec
  Dracolosse sur le côté, comme Miaouss ou Monsieur Mime, et une fiche à droite
  (stats, attaques, talent, poids) ; le carnet de Xatu aussi ; les écrans du
  Repaire passent sur une colonne en petit écran. Puis : carnet de Xatu en
  bento à cases inégales (Carte du monde en grande case), titres lisibles, « Tout réclamer » en gros ; rail de défilement visible.
- Red, Leaf et Brice (Brendan) : les légendes de la salle Duel (23 novembre
  2026, voir 1.9). Reste : leur portrait de combat pour un dialogue, s'il en
  faut un. Plan vu en jeu le 23 novembre 2026 : les routes prises
  s'y pointillent d'encre, la traversée vers l'Océan d'écume pâle, « CS
  Surf » à côté ; rien à reprendre.

---

### 1.9 quinquies Rythme et équilibre (25 novembre 2026)

- Fréquence des salles spéciales mesurée sur 2 000 runs simulées : en run
  classique, une porte propose en moyenne 1 Horde et 0,56 Duel par run (sur
  8 salles spéciales environ) ; avec la Route Victoire, 1,5 et 1,1. Dosage
  gardé tel quel.
- Prix des CS : −10 % par champion de biome battu, jusqu'à moitié prix.
- Champions : un Pokémon de couverture dès le deuxième acte (`coverOf`), sous
  sa forme de base.
- Compagnons : 80 % des dégâts (`COMPANION_DAMAGE`).
- À juger en jeu : le pilote du banc joue mal, et les combats varient
  beaucoup d'une partie à l'autre (Pierre contre Feu-Plante : deux victoires
  sur quatre).

### 2.11 Compte et sauvegarde en ligne (26 novembre 2026)

Demande : « créer une espèce de compte juste pour sauvegarder nos données […]
même si on passe du mobile à l'ordi » ; « sécurisé », « on garde le moins de
choses possible », compte facultatif, un petit mot pour le proposer. Choix
du joueur : e-mail et code à 6 chiffres (plutôt qu'une clé secrète sans
e-mail, irrécupérable si on la perd).

- Supabase : `supabase/schema.sql` (table `saves`, RLS, `delete_account`),
  client `src/net/cloud.ts` (fetch seuls), écran `src/ui/accountscreen.ts`,
  entrée *Compte* au menu principal et dans Échap → Réglages. Voir README.
- Testé avec `scripts/fake-supabase.mjs` (deux origines) et le schéma sur
  PostgreSQL 16 local.
- **À faire par le propriétaire** : créer le projet Supabase, coller le
  schéma, mettre le code `{{ .Token }}` dans les modèles d'e-mail, brancher
  un SMTP (le serveur intégré n'écrit qu'à l'équipe du projet), puis les
  variables GitHub `SUPABASE_URL` et `SUPABASE_ANON_KEY` (README, étapes 1
  à 7). Sans elles, rien ne change dans le jeu publié.
- Pas encore testé contre un vrai projet Supabase (formats exacts des
  réponses d'erreur, envoi des e-mails).

### 2.12 Notes de version illustrées (26 novembre 2026)

- Captures et vignettes dans les notes (`PatchImage`, `artIcons`), outil
  `scripts/shoot.mjs` (Chrome sans fenêtre). Illustrées : le compte, le
  filtre Méga du Pokédex, les dix-sept lignées.
- À chaque nouveauté visible : une scène et une image dans sa note. Pas
  encore de scène en run (salle, faune) : il faudra savoir y amener un
  Pokémon précis, par exemple pour montrer une nouvelle espèce sauvage.

### 2.13 Icônes d'Essentials (26 novembre 2026)

Retour : « je veux pas de symboles dessinés qui n'ont pas la DA du jeu ;
des sprites d'Essentials, pixelisés ». Fait : ◈ (Méga), ⚖ (poids) et ✦ des
Éclats de Champion (bilan de run) → `src/ui/essicon.ts`.

Puis tous les autres (« un sprite qui correspond vraiment, sinon un symbole
pixel art dans le même style ») : portes des salles spéciales (Chrono Ball,
Piquants, Pièce Rune, Eau Fraîche, Rune Sort, Ceinture Noire, Œuf Chance,
Miel), grotte (Corde Sortie), météo (Roches), as et MVP (étoile chromatique),
Débloqué (Poké Ball « possédé » du Pokédex), Nuzlocke (Poké Ball éteinte),
talent (Ability Urge), nature (Herbe Mental), provenance (Carte), contrats
(Lettre), exploits (Morceau d'Étoile), Route Victoire (Couronne Antique),
dégâts du bilan (Bandeau Muscle), dons duo (leurs deux légendaires), légendaires
donateurs (leurs icônes de menu). Deuxième passe, sur planche de choix (même
jour) : VS des transitions de combat pour le Duel, ruban doré pour l'as et
le MVP, rocher d'Éclate-Roc pour la grotte ; dessinés en pixel art (« dans
la même DA des jeux Pokémon ») : chrono du Défi, trois silhouettes de
Pikachu pour la Horde, pictogrammes de météo (`scripts/pixel-icons.py`,
`public/game/assets/pixel/`). Icônes des légendaires recentrées (décalage
mesuré par espèce). Fiche de toutes les icônes : artefact « Icônes de
Pokhades ». Troisième passe : météo redessinée avec
cinq tons par matière, reflets et contours colorés (style des objets des jeux
DS ; tornade de sable, nappes de brume, nuages en bosses), et les dons duo
montrent leurs deux légendaires au lieu du Nœud Destin. Les ☠ des portes de boss et ★ des
textes de notification sont retirés (l'illustration suffit).
Gardés exprès : la Poké Ball barrée de l'écran des récompenses (motif du
logo, pas un petit signe) et les particules d'aura (feuilles, arcs : des
effets animés). Les flèches, ✕ et ✔ restent : ce sont des signes typographiques.

### 1.9 sexies Raretés des dons, fidélité des légendaires (27 novembre 2026)

- Retour : trop d'Épiques et de Rares trop tôt ; une montée logique ; retrouver
  un légendaire déjà croisé (Hades). Courbe `RARITY_CURVE`, au plus quatre
  légendaires par run, ×3 pour ceux déjà rencontrés (README). Banc
  `src/debug/boonsim.ts`.
- À juger en jeu : le banc prend toujours la carte la plus rare ; un vrai
  joueur choisit aussi par effet. Les reprises (un cran chacune) font
  l'essentiel des Épiques du premier acte.
- Pages des légendaires au carnet de Xatu (même jour) : tous les dons et
  l'ultime de chaque légendaire, les duos, le Panthéon (`meta/feats.ts`,
  `Save.boonsGot`). Fait le 9 décembre 2026 (README, « Souvenirs, tour et
  plan du Repaire ») : le souvenir de chaque légendaire, débloqué par sa page
  réclamée, choisi au carnet de Xatu ; son légendaire ouvre la run, cartes au
  moins Rares. À juger en jeu : est-ce assez fort (une seule porte gagnée) ;
  le choix au carnet de Xatu plutôt qu'à l'arche.
- Revue de tous les dons (même jour) : compteur `Boons.fire`, banc
  `src/debug/boonbench.ts`, gel corrigé, dons de stat selon la rareté, sept
  dons branchés, soins et zones rabotés (README). Fait le 9 décembre 2026 :
  Invocation (un mercenaire gratuit, rang selon la rareté) et Conscience
  Collective (les compagnons sur la cible du Pokémon mené, +25 %) ; les
  sillages de dash (de vraies nappes, durée selon la rareté) et Dette (×2 à
  ×1,4). À juger en jeu : Invocation trop forte au premier acte ; les
  sillages lisibles ; Conscience Collective qui vide le côté du Pokémon
  mené (les compagnons ne le protègent plus autant). Reste : un
  banc moins bruité (plus de combats, graine fixe).
- Dons pour toute l'équipe, une nouvelle attaque par joueur en coop, Surtension
  qui rebondit, Écho (même jour, README). À juger en jeu : les compagnons
  déclenchent maintenant les dons de finisher (Fortune, Plumage, Vrille),
  l'ultime peut venir plus vite avec une équipe de trois ou quatre. À tester
  à deux onglets : la nouvelle attaque de chacun, la vitesse de l'invité.
- Grande équipe plus dure, routes gardées dessinées, dresseurs qui lancent à
  l'approche, sommeil adouci, moins de notifications (même jour, README). À
  juger en jeu : la difficulté à six (le banc vise le Pokémon joué, les
  compagnons finissent souvent intacts) ; la solitude reste dure (une salle de
  l'acte 3 perdue une fois sur deux au banc). Fait le 9 décembre 2026 : la
  bande d'eau de Surf est une mare en vraies tuiles (pas chez un invité en
  ligne, qui garde la bande).
- Formes de base seules, icônes plus petites, Pokédex resserré, sols raccordés
  (même jour, README).
- Repaire agrandi (Verger, Hameau du lac), hall du temple, tableau de bord
  et journal des erreurs (même jour, README).
- La tour du temple (28 novembre 2026, README) : Roigada, cinq étages et
  cinq terrains, mini-boss évolués, légendaires à battre, soin et don aux
  paliers. À juger en jeu : la courbe (+0,8 niveau par vague, +2 par étage)
  à six et seul ; les gardiens restent-ils des combats de boss assez durs.
  Restent libres pour plus tard : Mew, Celebi, Jirachi, Darkrai, Groudon,
  Rayquaza (planches complètes).
  **À faire par toi** : passer `supabase/admin.sql` dans Supabase et s'y
  ajouter administrateur. À voir : des niveaux pour les bâtiments, un
  mode de jeu au verger (cueillette), un journal d'événements de jeu
  (morts, abandons par salle) pour un entonnoir plus fin.
- Le temple de Lugia (même jour, README) : Lugia seul sur l'île, l'épreuve
  des vagues dans l'arène d'intérieur. À juger en jeu : la courbe des vagues
  (+1,2 niveau par vague). À voir : des dons entre les vagues, un
  classement en ligne.
- Les chromatiques (4 décembre 2026, README) : un sauvage sur 1024 en run
  (1 sur 128 en Horde, 1 sur 16 pour un légendaire du temple déjà vaincu),
  recrue chromatique aussitôt au Repaire, Charme Chroma chez Alakazam ;
  couleurs de SpriteCollab repeintes au chargement, étoile rouge d'Essentials
  partout où l'on voit le Pokémon. Fait le 7 décembre 2026 : la fréquence
  mesurée (660 à 830 sauvages par run complète, d'où 1 sur 1024 au lieu de
  512) ; en ligne, testé à deux onglets, chacun reçoit le sien et l'invité
  voit la gerbe. À juger en jeu : la gerbe et le scintillement assez visibles ;
  reste à essayer entre deux vraies machines. À voir : les espèces sans
  chromatique chez SpriteCollab (teinte tournée). Fait le 9 décembre 2026 :
  les zones repeintes à part (Carabaffe, Aquali…) et les planches redessinées
  (Félinferno) ont leurs vraies planches chromatiques (13 espèces, README).
  Reste Mateloutre (502), dont la chromatique n'a pas les mêmes dimensions.
- La tour étage par étage (7 décembre 2026, README, « Les étages habillés ») :
  chaque étage est l'intérieur de la tour (le hall dans le noir, ses
  colonnades, ses torches, un escalier au fond) habillé aux couleurs de son
  biome (dallage recoloré, décor, lumière, particules) ; plus de météo dans
  la tour. À juger en jeu : les nappes de glace où l'on glisse chez
  Artikodin gênent-elles le combat ; la pénombre du Volcan est-elle trop
  sombre ; les plantes du fond qui débordent sur le noir. Le même jour, les
  parterres de la Prairie et de l'Automne ont un bord d'herbe déchiquetée
  sur le dallage, et les massifs de tournesols sont ronds : à revoir en jeu.
- Le palier de Roigada (7 décembre 2026, README, « Le palier de Roigada et
  l'escalier à monter ») : plus de don entre deux étages ; un éboulis bouche
  l'escalier pendant les vagues, Roigada surgit en fumée au centre (sur
  l'emblème Poké Ball, nouveau à chaque étage) avec six objets qui flottent,
  trois à prendre avec [E], puis il lève l'éboulis et l'on gravit l'escalier
  qui monte vers le nord, hors de la salle ; le terrain d'au-dessus reste une surprise, et l'écran de Roigada
  n'a plus que deux onglets. À juger en jeu : l'équilibre des objets (chacun
  ≈ un demi-don Commun, trois par palier) ; la Potion Max trop forte ou
  trop faible selon l'état de l'équipe. À tester à deux onglets : un invité
  qui prend un objet, qui monte l'escalier. Fait le 9 décembre 2026 : Restes,
  Grelot Coque et Baie Sitrus dès le deuxième palier, une fois chacun. À
  juger en jeu : leur force (Restes à 1 %/s, Grelot à 12 %). Plus besoin de
  Corde Sortie : un essai perdu garde déjà ses vagues vaincues.
- La tour en solo, avec recrues (7 décembre 2026, README, « Seul au départ,
  des recrues en montant, des étages tirés au sort ») : on entre avec son
  meneur, un membre de l'équipe du Repaire rejoint à chaque palier (au choix
  parmi trois), et les quatre terrains sont tirés au sort à chaque essai.
  À juger en jeu : le premier étage seul est-il trop dur (ou trop facile,
  les vagues étant réduites) ; un Pokémon recruté au niveau de départ
  alors que le meneur a pris des niveaux ; le gardien d'un terrain qui
  tombe au quatrième étage (même force qu'un autre). Fait le 9 décembre
  2026 : l'équipe du Repaire épuisée, des volontaires de la rébellion
  complètent l'offre.
  Fait le 8 décembre 2026 : la recrue arrive au niveau du meneur.
- Des commandes qui répondent, des vagues qui s'enchaînent (22 décembre 2026,
  README) : appui en mémoire, attaque maintenue, dash à l'arrêt, vagues qui
  se chevauchent. À juger en jeu : la difficulté des salles plus serrées, en
  solo surtout ; l'essai en ligne ; la visée hors de la tour (`?visee`), et la
  souris si elle plaît.
- Des ennemis qui se battent vraiment (22 décembre 2026, README) : esquives,
  zones des sauvages, difficulté selon l'équipe, ₽ plafonnés à 100. À juger
  en jeu : la difficulté à deux et à trois, les prix de la boutique face aux
  gains réduits, la police des titres ; l'essai en ligne.
- Une base de son type, de la fumée au dash (22 décembre 2026, README). À voir
  avec un joueur qui découvre : comprend-il « Frappe 2 fois » sans aide ?
- Une touche pour la base, une portée qu'on voit (22 décembre 2026, README).
  À essayer : une vraie manette, le contact à portée réduite face aux boss.
- Moins d'effets, une base à sa spécialité (22 décembre 2026, README). À
  juger en jeu : les soins de plus en plus chers (gardés à l'essai), la
  lisibilité à six, le Butin à 100 face aux prix ; l'essai en ligne.
- Base, base, coup final (22 décembre 2026, README) : élan, prix par acte,
  difficulté d'un à six, arrivées écartées. À juger en jeu : le rythme du
  coup final, le solo (peut-être trop doux), les boss avec le coup à ×2,2,
  les prix de fin de run face aux gains ; l'essai en ligne.
- Plus fluide, et plus de doublons (22 décembre 2026, README) : herbe peinte
  d'avance, dash allégé, signe de chargement, fiche de droite fixe. À juger
  en jeu : la fluidité sur la machine du joueur et sur téléphone.
- Un combat plus nerveux (8 décembre 2026, README, « Un combat plus
  nerveux ») : gel à l'impact selon la part des PV emportée, statuts par
  séries de coups d'un même type (annoncés en gros), esquive parfaite en
  plein dash (ralenti, charge rendue, critique certain 1,5 s), sauvages plus
  rapides (4,3 cases/s) et qui frappent plus souvent (1,6 s). À juger en
  jeu : la difficulté pour qui ne dashe pas (au banc, 1 victoire sur 6
  contre 2 sur 4 avant) ; le ralenti trop long ou trop court ; le rythme
  des séries (Psy à cinq coups, est-ce trop rare). Pas de ralenti en ligne
  chez l'hôte ; l'invité, lui, ne le déclenche pas : à revoir. Pas fait :
  des vagues moins nombreuses. Étapes suivantes proposées au joueur : la
  visée (essayée d'abord dans la tour), le duel du gardien (choc de rayons,
  évolution en combat), l'économie de la tour (règle du gardien annoncée,
  objets à double tranchant, potions).
- La visée dans la tour (8 décembre 2026, README, « La visée dans la
  tour ») : arc devant soi au contact, vrais tirs, rayons, cônes et pluies
  annoncées, aide à la visée (29°), forme du coup dessinée au sol. À juger
  en jeu : l'arc (±63°) trop large ou trop étroit ; la pluie (0,28 s) trop
  lente contre un sauvage qui bouge ; le cône aux deux tiers de la portée ;
  viser au clavier en huit directions. À décider : la visée partout (essai
  avec `?visee`), à la souris, pour les compagnons ; en ligne si elle sort
  de la tour (les croissants `swing` ne sont pas relayés aux invités).
- Le gardien de la tour (8 décembre 2026, README, « Le gardien de la tour :
  arène, choc des rayons, évolution ») : arène de 15 cases qui se resserre
  après 15 s, choc des rayons contre le gardien, évolution en plein combat
  (jauge, F). À juger en jeu : la vitesse de la jauge (45 % en 8 s pour un
  meneur au-dessus de la tour ; trop lente au niveau ?) ; l'arène (15 s
  d'attente, 0,3 case/s, 5 au plus serré, 8 %/s dehors) ; la fréquence du
  choc (il faut viser le gardien pendant son rayon) et son équilibre (un
  gardien à la Ball'Météo perd presque tous les chocs) ; le soin de 30 % à
  l'évolution ; F partagé avec la Méga (l'évolution passe d'abord).
- La fureur du gardien (8 décembre 2026, README, « La fureur du gardien :
  l'arène attaque ») : éboulement, sol qui cède en trous, rochers lancés,
  typhons à l'élément du gardien, et sa signature (grêle, foudre qui suit le
  Pokémon joué, pluie de feu et sol en feu, déluge avec trois îlots). À
  juger en jeu : la difficulté avec un meneur du niveau réel de la tour
  (essayé avec Pikachu niveau 30 immobile : un rocher tombé ≈ 45 % de ses
  PV, un éclair ≈ 30 %) ; le rythme (7 s à 4,5 s, double un sur trois en
  fureur) ajouté aux coups du gardien ; les trous qui, avec l'arène qui
  rétrécit, ne laissent plus de place à la fin ; les typhons qui chassent
  (3,2 cases/s) ; la lisibilité de la pluie de feu sur le sol du Volcan.
  Pas fait : des dangers propres aux autres types (si d'autres gardiens
  arrivent). Fait le 9 décembre 2026 : les rochers de l'éboulement laissent
  leurs éboulis 6 s au sol (les pierres des pics brisés, à la roche de
  l'étage).
- La visée accrochée (8 décembre 2026, README, « La visée accrochée ») :
  le coup s'accroche à l'ennemi le plus proche à portée et le garde, même
  dans le dos ; marcher vers un autre (à moins de 46°) change de cible. À
  juger en jeu : une cible qui change trop ou pas assez ; un rocher ou un
  sauvage qu'on voudrait viser exprès (pas de touche pour changer de cible) ;
  la visée devenue presque automatique (est-ce encore « viser ») ; l'anneau
  doré assez visible pour lire la cible.
- L'économie de la tour (8 décembre 2026, README, « L'économie de la tour :
  règle du gardien, objets à double tranchant, potions ») : une règle par
  gardien (GÉANT, FURIE, RAPIDE, FER, ESCORTE), annoncée à l'étage et au
  palier d'en dessous ; six objets avec contrepartie (Bandeau, Lunettes et
  Mouchoir Choix, Orbe Vie, Vive Griffe, Œuf Chance) ; potions de combat
  (touche X, bouton SOIN sur mobile, 40 % des PV, 3 au plus). À juger en
  jeu : les règles trop fortes l'une que l'autre (ESCORTE et FURIE au
  dernier étage ?) ; GÉANT sur un légendaire déjà grand (il couvre une
  bonne part de l'écran) ; les contreparties assez chères pour hésiter ;
  le nombre de potions (une par étage, est-ce trop) et l'attente de 5 s.
  Fait le 9 décembre 2026 : la potion à la manette (gâchette gauche) ; un
  objet à double tranchant ne se prend plus qu'une fois. Pas fait : la potion
  en ligne. Fin du plan « plus nerveux » : ses quatre étapes sont faites.
- Les boss de la tour, plus variés (8 décembre 2026, README, « Les boss de
  la tour, plus variés ») : mur de l'arène à l'élément du gardien (champ
  électrique, lave, glace, Courant-Delta, eaux en furie) qui blesse et
  rejette ; trous où l'on tombe vraiment ; pics en cycle, à briser en deux
  coups ; Rayquaza remplace Lugia au sommet, avec une entrée (ombre, cris,
  son nom, 4,2 s). À juger en jeu : le mur assez lisible et assez cher (8 %
  par contact) ; la chute (15 %) trop punitive avec les trous sous les
  pieds ; le cycle des pics (rentrés 1,7 s, préavis 0,7 s) ; l'entrée trop
  longue ou trop courte ; Rayquaza au niveau 61 contre l'équipe réelle.
  Pas fait : d'autres pièges et dangers propres aux gardiens (« on a encore
  de quoi rendre les boss plus originaux ») ; en ligne.
- Le dehors de l'arène en vraies tuiles (8 décembre 2026, README, « Le
  dehors de l'arène en vraies tuiles ») : la lave, l'eau, la glace et la
  roche du mur sont les tuiles du jeu, bordées comme un lac ; plus de ronds
  au bord ; typhons plus gros. À juger en jeu : la berge en escalier assez
  proche du cercle du contact ; le champ électrique et le Courant-Delta,
  restés en cercle, à rendre aussi plus crédibles si besoin.
- Les pics en stalagmites (8 décembre 2026, README, « Les pics en
  stalagmites d'Essentials ») : les pièges à pics sont les stalagmites de
  Caves.png, à la roche de l'étage. À juger en jeu : les pointes rentrées
  assez visibles ; la glace à côté des cristaux de décor de l'étage. Pistes
  trouvées dans les planches : barrière électrique (Gyms interior, pour le
  mur d'Électhor), dalles à flèches (un piège qui pousse), évent de lave
  (grand tileset), trous de grotte.
- Les habitats du vallon (8 décembre 2026, README, « Les habitats du
  vallon ») : dix-huit habitats, un par type, bâtis par Charpenti au sud
  du lac (bois, pierre, vivres, de 8 / 6 / 4 à 42 / 40 / 38) ; +2 niveaux
  de départ aux Pokémon du type, +4 pour un double type aux deux habitats ;
  deux libérés du type par habitat. À juger en jeu : le bonus (+2 par
  habitat, +4 en double type) assez sensible sans rendre les premières
  salles trop faciles ; le prix total (450 bois, 414 pierres, 378 vivres)
  face à ce que rapportent coffres et missions ; la marche jusqu'au vallon (le
  sentier fait le tour du lac) ; les décors un peu carrés (mare, lave). Pas
  fait : un raccourci vers le vallon (un pont, un passeur) ; un bonus
  autre qu'en niveaux (statistique, objet tenu) ; les habitats dans le plan
  du monde.
- Le vallon, en grand (8 décembre 2026, README, « Le vallon, en grand : du
  froid au feu ») : carte de 104 sur 108, grille de six sur trois du froid
  (ouest) au feu (est), un sol, une teinte et des particules par habitat,
  deux ou trois paillasses et deux ou trois habitants (libérés, sinon
  sauvages de passage), la Falaise à la place de la Grotte. À juger en
  jeu : la marche jusqu'à la rangée du sud ; les teintes de jour (réglées
  de nuit) ; les stèles du Cimetière (des gargouilles, faute de tombes) ;
  la densité des particules. Fait le 9 décembre 2026 (README, « Le passeur
  du vallon ») : des tombes et un sol de cendre (pris aux planches du jeu,
  pas dessinés à la main) ; des visiteurs qui font la navette entre deux
  habitats voisins ; le plan du vallon chez Charpenti ; le raccourci, un
  Lokhlass passeur. À juger en jeu : les tombes (deux cases de large, un peu
  grandes ?) ; la place du Lokhlass contre le ponton ; si le passeur rend
  les sentiers inutiles. Fait le 9 décembre 2026 : le plan du Repaire, au
  panneau du plan (onglet, Tab). Pas fait : un vrai pont sur le lac.
- Le vallon dessiné par le joueur (14 décembre 2026, README) : refait d'après
  son image, sur une carte de 118 × 158 cases. À juger en jeu : la longueur
  des marches (Lokhlass dépose devant la Fontaine ; faut-il un raccourci vers
  la neige ?) ; les zones trop vides ou trop chargées. Pas fait : les décors
  de ASSETS-GEMINI.md (volcan, grange, pylônes, portail du dojo…), à poser
  quand le joueur les aura générés.
- L'esquive parfaite, pour de bon (13 décembre 2026, README) : sortir d'une
  attaque au dernier moment compte (0,3 s), la riposte est un seul coup
  critique à placer en 3 s, et elle se voit. À juger en jeu : la fenêtre, trop
  large ou trop juste ; si les champions en deviennent trop faciles. Pas fait :
  les dangers de l'arène du gardien (pics, typhons, feu : seulement en plein
  bond) ; l'esquive parfaite pour un invité en ligne.
- La montagne du vallon (13 décembre 2026, README) : trois étages à l'est, du
  Pâturage au lac de lave ; une mine à la place de la Forge ; la forêt gelée ;
  chaque libéré dans son habitat ; couches et habitants qui ne barrent plus le
  passage ; l'enclos du Pâturage. À juger en jeu : la longueur de la montée ;
  si cinq habitants par zone suffisent. Pas fait : des parois plus hautes entre
  deux étages d'écart. Fait le même jour (README, « La montagne de glace ») : le
  relief à l'ouest, un lac gelé où l'on glisse, la bande d'herbe inaccessible
  devenue forêt. À juger en jeu : la glissade au Repaire, amusante ou gênante.
- Un vallon aux zones libres (13 décembre 2026, README) : plus de grille ;
  des zones de formes et de tailles variées autour de leurs germes ; un volcan
  à la Coulée de lave, un piton et son nid au Nid du dragon. À juger en jeu :
  la place de chaque germe (une zone trop étroite, une voisine mal choisie) ;
  le temps de construction du camp (le partage des cases est en cache). Pas
  fait : le plan de Charpenti, encore une grille ; les autres zones à rendre
  crédibles (Forge, Pâturage…).
- Le duel du visiteur, les falaises du vallon (13 décembre 2026, README) :
  le visiteur d'une urne se bat en duel dans une arène avant de rejoindre la
  rébellion ; Lokhlass porte son passager sur le dos ; plus de rayons à la
  Centrale ; des falaises à une rangée de paroi, au dessus praticable, avec
  l'urne en haut d'un escalier (Perchoir, Falaise, Nid du dragon) ; des bords
  qui ondulent, de l'herbe qui perce ; moins de particules. À juger en jeu :
  la force du visiteur (deux barres, deux niveaux de plus) ; l'arène (rayon,
  resserrement). Pas fait : un vallon qui ne soit plus une grille de
  rectangles (une carte plus libre, les zones de formes variées) ; la Coulée
  de lave et le Nid du dragon à repenser ; les autres zones (Forge, Pâturage…).
- Les urnes du vallon (13 décembre 2026, README, « Les urnes du vallon ») :
  que des libérés dans les habitats ; une urne par habitat où poser le nectar
  de son type, qui attire un Pokémon de ce type ; le vallon rangé du froid au
  feu, des eaux à la roche ; une vraie Centrale (machines d'Essentials,
  barrière électrique) ; le Tatami praticable. À juger en jeu : des habitats
  vides au début (assez de nectars ?) ; si un habitat doit attirer plus d'un
  visiteur à la fois. Pas fait : rendre crédibles les autres zones (murs de
  la Forge, enclos du Pâturage…) ; les mannequins du Tatami sans élève (de la
  terre battue seule) ; la traversée de Lokhlass plus fluide.
- Des combats plus longs (12 décembre 2026, README, « Des combats plus
  longs ») : PV des sauvages ×1,6 à ×2 selon l'acte, 30 % de sauvages en
  moins, un chef par salle dès l'acte 2, les sauvages renforcés dès le
  deuxième membre (+35 % de PV chacun), les compagnons à 40 %. À juger en
  jeu : la durée d'une salle ; le jeu en solo à l'acte 3 ; si l'as et les
  champions doivent suivre davantage ; si les dons de dégâts deviennent
  obligatoires. Pas fait : un banc pour les salles ordinaires.
- Un vallon d'un seul tenant (12 décembre 2026, README, « Un vallon d'un seul
  tenant ») : l'arche et la tour à [E] ; la traversée à dos de Lokhlass ; des
  zones qui se touchent par une lisière qui ondule, sans chemin de terre entre
  deux zones bâties ; deux fois plus de lave ; une couche par type (tapis
  d'Essentials, tipis, troncs, champignons…) ; plus d'habitant caché derrière
  un arbre. À juger en jeu : les lisières entre deux sols très différents
  (neige et herbe haute, sable et boue) ; le coussin de la Coulée (un peu
  terne ?) ; la vitesse de Lokhlass. Pas fait : des sols de transition
  (herbe sèche entre la Dune et la Centrale, gravier au pied de la Falaise).

## 3. Déjà notés, toujours en attente

- **Jeu en ligne** (src/net/, voir README) : lobby, visite du Repaire de
  l'hôte, run partagée, salle rejouée chez l'invité et butin partagé en
  place. Fait le 25 novembre 2026 (retour : « je veux régler tous les
  problèmes du jeu en ligne ») : l'invité choisit son don et sa nouvelle
  attaque chez lui (récompense, Dojo, CT de la boutique), achète à la
  boutique, boit à la Source, signe à l'Autel et lance l'ultime ; coffres
  ouverts, obstacles levés, torches éteintes et objets posés par les salles
  sont les mêmes chez lui ; il voit ses invites [E] ; il se reconnecte seul
  après une coupure, ou revient avec le code (sa place est gardée par jeton).
  Testé à deux onglets (deux origines). Reste : l'entraînement de la Pension
  (niveaux répartis sur le Repaire de l'hôte) et l'affiche du champion à la
  boutique restent à l'hôte ; les services des habitants des salles calmes et
  la grotte (prisonniers, coffre) ne répondent qu'à l'hôte ; un hôte qui se
  coupe ferme la partie ; à tester entre deux machines (NAT strict : relais
  TURN, voir README).
- ~~Revente à la boutique de run~~ : abandonnée (18 novembre 2026 : pas
  d'inventaire en run).
- **Surf en run** (tranché le 18 novembre 2026 : on garde) : au Repaire, on ne
  nage qu'avec Surf ; en run, on nage toujours ; seul l'Océan demande Surf.
- **Contenu en plus** : en pause (retour du 25 novembre 2026 : « niveau contenu, on est
  super ; avant d'en rajouter, je veux un jeu vraiment bien »). Seule exception : de
  nouvelles lignées complètes. Fait le 26 novembre 2026 : 17 lignées dans la faune
  (voir README, « Nouvelles lignées »). Candidates suivantes, déjà vérifiées complètes
  chez SpriteCollab : Vipelierre (495), Charmilly (333), et les pseudo-légendaires
  gardés pour les grottes (Minidraco, Terhal, Griknot, Draby, Solochi, Mucuscule,
  Coupenotte). Fait le 9 décembre 2026 : Vipélierre (Automne) et Tylton (Montagne
  glacée ; le 333 est Tylton, pas Charmilly), avec leurs cris.
- Le graphe de biomes est un premier jet (`BIOME_LINKS`) : à rééquilibrer
  au fil des tests. (Un champion par biome depuis le 17 novembre 2026 : voir
  2.10.) Fait le 23 novembre 2026 : Coupe garde Forêt → Automne, Éclate-Roc
  Marais → Volcan, Force Automne → Montagne glacée (une autre route reste
  ouverte de chaque biome) ; le plan écrit la CS qui manque. À juger en jeu :
  sans CS, Pierre, Auguste et Olga sont hors de portée, et la Route Victoire
  attend donc les CS (600 Baies environ) ; est-ce le bon rythme ? Adouci le
  25 novembre 2026 : −10 % par champion de biome battu, jusqu'à moitié prix
  (`csPrice`). Reste à juger en jeu.
- Les objets tenus n'ont pas été vraiment testés en partie par le joueur.
  Relus le 23 novembre 2026 : appliqués à la sortie du Repaire (`applyHeld`),
  gardés à l'évolution (`Pokemon.inherit`), jamais sur un mercenaire ; pas de
  défaut trouvé. Aucun ne donne de critique (la Lentille Zoom de l'atelier
  touche Atq. Spé. et Vitesse, pas la précision des jeux).
