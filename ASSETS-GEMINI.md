# Les décors à générer pour le vallon (14 décembre 2026)

Le vallon suit désormais ton plan, avec ce que le jeu possède déjà. Cette liste est ce qui manque pour
qu'il ressemble *vraiment* à ton image : dans l'ordre, du plus visible au plus accessoire.

## La consigne à coller avant chaque demande

> Sprite de décor en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS).
> Un seul objet, vu de face légèrement du dessus, centré, entier, sans sol ni ombre au-delà de son pied.
> Gros pixels nets, aucun anticrénelage, aucun flou, contour sombre coloré (pas noir pur), 12 à 20 couleurs,
> lumière venant d'en haut à gauche. Fond transparent (PNG avec canal alpha). Pas de texte, pas de personnage.
> Taille réelle du dessin : **[largeur] × [hauteur] pixels**, agrandi 8 fois au plus proche voisin.

Quatre conseils :

- **joins une capture du jeu** (et ton plan) comme référence de style : sans elle, les couleurs ne collent pas ;
- une image par objet, ou une planche **aux objets bien séparés** (celle des urnes, en 6 × 3, s'est découpée sans peine) ;
- **fond transparent** : Gemini le gère maintenant, plus besoin de magenta (qui bavait sur les contours) ;
- ne cherche pas la perfection : je découpe, je ramène à la grille de 16 px et je recale les couleurs sur
  celles du jeu. Dépose les images telles quelles, en PNG, avec le nom indiqué.

Une case du jeu fait 16 px ; Pikachu en fait à peu près deux de haut.

## Les urnes : une par habitat (reçues et posées le 14 décembre 2026)

La version finale tient en deux planches de 18, fond transparent, au même cadrage : toutes pleines, toutes vides. C'est le
meilleur format : quand un objet a deux états, demande la seconde planche en joignant la première.

Toutes ont la même silhouette (on doit reconnaître une urne au premier coup d'œil), seuls la matière et le
motif changent. Génère d'abord celle du Feu ; quand elle te plaît, joins-la aux demandes suivantes comme
modèle. Remplace **[MOTIF]** par la ligne du tableau.

> Sprite de décor en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS).
> Une urne rituelle à offrandes : un vase ventru à deux petites anses, posé sur un socle de pierre carré à une
> marche, col large et ouvert où luit un nectar. **[MOTIF]**
> Vue de face, légèrement du dessus, centrée, entière, symétrique, sans sol ni ombre au-delà du socle.
> Même silhouette et mêmes proportions que l'image jointe. Lisible en tout petit : formes simples, un seul
> motif bien visible sur la panse, pas de petits détails.
> Gros pixels nets alignés sur une grille, aucun anticrénelage, aucun flou, aucun dégradé, contour sombre
> coloré (pas noir pur), 12 à 16 couleurs, lumière venant d'en haut à gauche.
> Fond transparent (PNG avec canal alpha). Pas de texte, pas de personnage, pas de cadre, un seul objet.
> Taille réelle du dessin : 24 × 32 pixels, agrandi 16 fois au plus proche voisin (image de 384 × 512).

| Fichier | [MOTIF] |
|---|---|
| `urne-normal.png` | Terre cuite crème et brune, une empreinte de patte gravée, une cordelette de paille au col, nectar doré. |
| `urne-flying.png` | Porcelaine blanche et bleu ciel, les anses en forme d'ailes, une spirale de vent, nectar bleu pâle. |
| `urne-dragon.png` | Écailles indigo, anses en cornes dorées, un œil de dragon ambré, nectar violet. |
| `urne-bug.png` | Écorce et mousse, un motif d'alvéoles vert vif, anses en antennes, nectar vert anis. |
| `urne-grass.png` | Céramique vert feuille, une grande feuille en relief, une liane fleurie autour du col, nectar vert tendre. |
| `urne-poison.png` | Verre violet bosselé, des coulures qui débordent du col, nectar magenta qui bulle. |
| `urne-ghost.png` | Pierre gris violet fendue, deux yeux luisants dans l'ombre de la panse, flammèche mauve au col. |
| `urne-dark.png` | Obsidienne noire, un croissant de lune rouge, anses en griffes, nectar rouge sombre. |
| `urne-rock.png` | Taillée dans un bloc de roche brune à facettes, un fossile d'ammonite, nectar ocre. |
| `urne-ground.png` | Argile craquelée orange, des bandes de sable en zigzag, nectar couleur miel. |
| `urne-ice.png` | Glace translucide à facettes, un flocon gravé, des stalactites sous les anses, nectar bleu glacé. |
| `urne-fire.png` | Basalte noir fendu de lave orange, une flamme en relief, braises vives dans le col. |
| `urne-water.png` | Céramique bleu profond, une vague d'écume blanche, anses en coquillages, eau claire au col. |
| `urne-electric.png` | Laiton jaune et noir, un éclair en relief, deux bobines de cuivre pour anses, étincelles au col. |
| `urne-steel.png` | Acier poli riveté, un engrenage sur la panse, anses en boulons, nectar argenté. |
| `urne-psychic.png` | Porcelaine rose et violette, un œil ouvert dans un cercle doré, nectar rose lumineux. |
| `urne-fairy.png` | Nacre rose pâle, un cœur et de petites étoiles, anses en rubans, nectar rose pailleté. |
| `urne-fighting.png` | Terre cuite rouge, un poing en relief, une ceinture noire nouée autour du col, nectar orangé. |

## Les quatre planches (reçues et posées le 14 décembre 2026)

Le sanctuaire des Ténèbres, le Nid du dragon, le Sanctuaire psychique et les dix-huit nids sont dans le jeu
(`public/game/assets/valley/`). Les demandes restent ici comme modèles : ce format (des objets bien séparés, en grille, sur
fond transparent, la planche des urnes jointe) est celui qui se découpe le mieux. Pour la suite, reprends-en une et change
le thème et la liste.

### Planche 1 : le sanctuaire des Ténèbres (`planche-tenebres.png`)

> Planche de 6 décors en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS),
> même style, même grain de pixel et même lumière que l'image jointe. Grille de 3 colonnes × 2 lignes, un objet par
> case, centré, entier, sans jamais toucher les autres ni le bord. Fond transparent (PNG avec canal alpha), sans ombre au sol, sans texte.
> Thème : sanctuaire nocturne des Pokémon Ténèbres, obsidienne noire et violette, liserés rouge sang, lueurs mauves.
> 1. Grande arche de pierre noire en forme de croissant de lune, pointes vers le haut, passage ouvert au milieu.
> 2. Statue d'Absol assis, en obsidienne, yeux rouges luisants, sur un socle carré.
> 3. Aiguille de roche noire torsadée, haute et fine, veinée de rouge.
> 4. Brasero bas en fer noir à trois griffes, flamme violette.
> 5. Arbre mort noir et tordu, un corbeau endormi sur une branche, une petite lanterne rouge pendue.
> 6. Autel bas en pierre noire, une lune rouge gravée, deux bougies violettes.
> Gros pixels nets, aucun flou, aucun dégradé, contour sombre coloré, 12 à 16 couleurs par objet, lumière en haut à gauche.
> Image de 2000 × 1500.

### Planche 2 : le nid des dragons (`planche-dragon.png`)

> Planche de 6 décors en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS),
> même style, même grain de pixel et même lumière que l'image jointe. Grille de 3 colonnes × 2 lignes, un objet par
> case, centré, entier, sans jamais toucher les autres ni le bord. Fond transparent (PNG avec canal alpha), sans ombre au sol, sans texte.
> Thème : antre de dragons en altitude, roche bleu nuit, or ancien, cristaux turquoise.
> 1. Nid géant rond en branches et en os, creux garni de fourrure, vu du dessus à trois quarts, vide au milieu.
> 2. Statue de Dracolosse debout, ailes ouvertes, en or patiné, sur un socle de pierre.
> 3. Crâne de dragon fossile à demi enfoui, cornes entières, mousse par endroits.
> 4. Tas de trésor : pièces d'or, coupes, trois grosses gemmes.
> 5. Trois œufs de dragon à écailles (bleu, rouge, vert) dans un petit nid de paille.
> 6. Grand croc de roche bleu nuit, dressé et courbe, veiné de cristal turquoise.
> Gros pixels nets, aucun flou, aucun dégradé, contour sombre coloré, 12 à 16 couleurs par objet, lumière en haut à gauche.
> Image de 2000 × 1500.

### Planche 3 : le Sanctuaire psychique (`planche-psy.png`)

> Planche de 6 décors en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS),
> même style, même grain de pixel et même lumière que l'image jointe. Grille de 3 colonnes × 2 lignes, un objet par
> case, centré, entier, sans jamais toucher les autres ni le bord. Fond transparent (PNG avec canal alpha), sans ombre au sol, sans texte.
> Thème : temple de méditation, marbre clair, améthyste, or fin, objets qui lévitent.
> 1. Grand cristal d'améthyste qui flotte au-dessus d'un anneau de pierre gravé.
> 2. Colonne de marbre entière, un œil doré sculpté en haut.
> 3. Colonne de marbre brisée, ses morceaux du haut en lévitation au-dessus d'elle.
> 4. Sphère armillaire en or, anneaux croisés, une étoile violette au centre.
> 5. Fontaine basse et ronde en marbre, eau violette lumineuse.
> 6. Coussin de méditation rond, violet à franges dorées, vu du dessus à trois quarts.
> Gros pixels nets, aucun flou, aucun dégradé, contour sombre coloré, 12 à 16 couleurs par objet, lumière en haut à gauche.
> Image de 2000 × 1500.

### Planche 4 : les dix-huit nids (`planche-nids.png`)

> Planche de 18 nids en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS), même
> style et même grain de pixel que l'image jointe. Grille de 6 colonnes × 3 lignes, un nid par case, sans se toucher.
> Chaque nid est un ovale irrégulier, plat, vu du dessus à trois quarts, creux et VIDE au milieu (un petit Pokémon y
> dormira), avec des bords naturels qui se fondent dans le sol : jamais de tapis, jamais de rectangle, jamais de cadre.
> Même taille et même silhouette générale pour les 18. Fond transparent (PNG avec canal alpha), sans ombre, sans texte, sans personnage.
> Ligne 1 : braises et cendre ; algues et coquillages ; feuilles et fleurs ; câbles jaunes enroulés et mousse ; neige
> tassée et glaçons ; cailloux plats et lichen.
> Ligne 2 : sable chaud creusé ; boue et champignons violets ; pétales violets et éclats d'améthyste ; toile et feuilles
> mortes grises ; plumes noires et ronces ; copeaux d'acier et laine grise.
> Ligne 3 : écailles et pièces d'or ; pétales roses et rubans ; plumes blanches et duvet ; mousse, écorce et soie ;
> paille tressée et lanières rouges ; foin doré.
> Gros pixels nets, aucun flou, aucun dégradé, 10 à 14 couleurs par nid, lumière en haut à gauche. Image de 2000 × 1500.

## 1. Ce qui se voit le plus (reçu et posé le 14 décembre 2026)

Le volcan et ses 24 images, la grange, la tour de refroidissement, le pylône, le nid de brindilles, la fontaine, la statue
ailée et le portail du dojo sont dans le jeu (`decor.png`, `volcano.png`). Le pont de pierre aussi (`bridge.png`).

## 2. Ce qui donne leur caractère aux zones

| Fichier | Quoi | Taille (px) | Où |
|---|---|---|---|
| `foin.png` | Botte de foin rectangulaire, ficelée | 32 × 24 | Pâturage |
| `mannequin.png` | Mannequin d'entraînement en bois à bras | 16 × 32 | Tatami |
| `ratelier.png` | Râtelier de bâtons et d'haltères | 48 × 32 | Tatami |
| `hutte.png` | Cabane ronde en rondins, toit de mousse, porte ronde sombre | 64 × 64 | Sous-bois |
| `tronc-creux.png` | Gros tronc couché et creux, couvert de mousse | 64 × 32 | Sous-bois |
| `souche-geante.png` | Souche géante, anneaux visibles, racines | 64 × 56 | Sous-bois |
| `champi-violet.png` | Champignon géant, chapeau violet à pois clairs (j'ai repeint ceux du jeu en attendant) | 32 × 40 | Marais |
| `wagonnet.png` | Wagonnet de mine plein de minerai, de côté | 32 × 24 | Mine de fer |
| `mine.png` | Entrée de mine étayée de poutres, noire au fond, à plaquer sur une falaise | 64 × 48 | Mine de fer |
| `forge.png` | Haut-fourneau de pierre à cheminée, braise dans la gueule | 48 × 80 | Mine de fer |
| `arche-fleurie.png` | Arche de jardin en fer couverte de roses, passage ouvert | 64 × 64 | Fontaine |
| `grille.png` | Portail de cimetière en fer forgé entre deux piliers de pierre | 64 × 48 | Cimetière |
| `tombes.png` | Quatre stèles différentes côte à côte (arrondie, croix, penchée, brisée), espacées | 4 fois 16 × 24 | Cimetière |
| `arbre-mort.png` | Arbre mort noir et tordu, sans feuille | 48 × 64 | Falaise, Cimetière |
| `iceberg.png` | Gros bloc de glace bleu clair à facettes | 64 × 64 | Banquise |

## 3. Les sols (à regénérer)

La première fournée (14 décembre 2026) : **le pont est parfait, il est dans le jeu.** Les quatre autres ne peuvent pas se
poser tels quels :

- **sable et roche** : le dessin ne se raccorde pas d'un bord à l'autre (une couture à chaque répétition), l'image n'est pas
  carrée (450 × 400), et le motif est trop gros : une dune y fait trois fois Pikachu ;
- **bitume** : bon, mais son grain n'est pas celui des autres ;
- **passage piéton** : les bandes s'écartent vers le bas, comme vues en perspective. Le jeu est vu de haut, tout droit.

Demande **une image par sol**, en joignant une capture du jeu. Après l'avoir reçue, une vérification rapide : mets
quatre copies côte à côte en carré ; si tu vois une croix au milieu, demande « corrige la couture ».

### La consigne commune, à coller en tête de chaque sol

> Texture de sol en pixel art pour un jeu vu du dessus, style Pokémon Émeraude / Platine (GBA-DS), même palette douce et
> même grain de pixel que la capture jointe.
> FORMAT : image carrée de 1024 × 1024 pixels, entièrement remplie par la texture, sans marge, sans cadre, sans fond autour.
> GRILLE : le dessin fait exactement 64 × 64 gros pixels ; chaque gros pixel est un carré uni de 16 × 16 pixels, aligné sur la grille.
> RACCORD : texture sans couture. Le bord gauche continue exactement le bord droit, le haut continue exactement le bas : tout
> trait qui sort d'un côté rentre de l'autre à la même hauteur, dans la même couleur.
> VUE : strictement du dessus, à plat. Aucune perspective, aucun horizon, aucun relief haut, aucune ombre portée.
> DISCRÉTION : c'est un fond, des personnages marchent dessus. Contraste faible, détails petits et répartis également, aucun
> élément plus gros ou plus clair que les autres (il se répéterait en damier), lumière égale partout, sans coin sombre.
> COULEURS : 5 teintes unies au maximum, celles indiquées. Aucun dégradé, aucun flou, aucun tramage, aucun anticrénelage.
> Pas d'objet, pas de plante, pas de texte.

### `sol-dune.png` : le sable de la Dune

> [consigne commune]
> SUJET : sable fin à petites rides de vent. Environ 8 rides dans la hauteur de l'image, presque horizontales, légèrement
> ondulées, chacune large de 2 gros pixels : une ligne claire au-dessus, une ligne un peu plus foncée au-dessous. Entre elles, du
> sable uni et quelques grains isolés de 1 gros pixel. Certaines rides s'interrompent et reprennent plus loin.
> TEINTES : #F4E2AE (crête), #EBD394 (sable, les trois quarts de l'image), #DFC07C (creux), #CFAB66 (grains).

### `sol-volcan.png` : la roche du volcan (reçue et posée le 15 décembre 2026, avec la lave, son bassin et ses rochers)

> [consigne commune]
> SUJET : croûte de roche volcanique froide, craquelée en plaques irrégulières de 10 à 16 gros pixels de large, emboîtées comme un
> dallage naturel. Fissures fines de 1 gros pixel, jamais plus de 2. Un liseré clair d'un gros pixel sur le bord haut de
> chaque plaque. Aucune lave, aucune braise, aucune fissure rouge.
> TEINTES : #8A7F86 (liseré), #776C74 (plaques, les deux tiers de l'image), #6A6068 (taches), #51484F (fissures).

### `sol-bitume.png` : la route de la Centrale

> [consigne commune]
> SUJET : bitume lisse et propre, presque uni, piqué de grains isolés de 1 gros pixel, espacés d'au moins 5 gros pixels. Pas de
> fissure, pas de marquage.
> TEINTES : #5E646B (fond, 95 % de l'image), #6A7077 et #535960 (grains).

### `passage-pieton.png` : le passage piéton

Celui-ci n'est pas une texture : remplace les lignes FORMAT, GRILLE et RACCORD par celles-ci.

> FORMAT : image de 1280 × 512 pixels, entièrement remplie, sans marge.
> GRILLE : le dessin fait exactement 80 × 32 gros pixels, chacun un carré uni de 16 × 16 pixels.
> SUJET : morceau de route vu exactement du dessus, sur le même bitume. Cinq bandes blanches : des RECTANGLES parfaits, verticaux et
> parallèles, tous identiques, 8 gros pixels de large et 24 de haut, espacés de 8, centrés. Aucune bande en trapèze, aucune
> bande penchée, aucun effet de perspective. Pas de ligne le long des bords. Deux ou trois pixels usés par bande, pas plus.
> TEINTES : #5E646B (bitume), #E8E8E2 (bandes), #CFCFC8 (usure).

### En bonus, si les quatre passent bien

Même consigne commune, une image chacun : `sol-neige.png` (neige tassée, creux bleutés très pâles : #F4F8FB, #E6EEF4, #D3E0EA) et
`sol-tenebres.png` (terre noire violacée, veines mauves éteintes : #3B3444, #332D3C, #4A4156, #5E4B73).

## Déjà réglé, inutile de les générer

Cerisiers roses, cristaux violets, champignons violets, grille de fer et clôture d'acier (repeints à partir
des décors du jeu) ; haies, parterres, usine et cuves, rails, passerelles, falaises de neige, de sable et de
roche, sapins enneigés, tipis, palmiers et cactus (déjà dans le jeu).
