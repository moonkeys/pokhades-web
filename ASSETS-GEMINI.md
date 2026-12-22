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

## À générer maintenant (22 décembre 2026) : l'Acier, la Centrale, le ciel, la course

Huit planches : quatre d'objets, et pour chacune la même en « second état » (allumé, ouvert, en marche). Avec les deux, je peux
animer. Dans l'ordre : l'Acier d'abord (c'est lui qui en a le plus besoin), puis le ciel, la Centrale et la course.

**Comment faire** : colle la consigne commune, puis le texte de la planche. Joins `essentials.png` (la capture du tileset
d'Essentials) à chaque fois. Pour la planche « B », joins aussi la planche « A » que tu viens d'obtenir.

### La consigne commune des planches

> Planche de sprites de décor en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS).
> Strictement la même direction artistique que le tileset Pokémon Essentials joint : mêmes contours, mêmes aplats, même
> palette, même grain de pixel, même lumière. Niveau de détail moyen : dessin à 1,5 fois la taille finale, 2 à 3 tons par
> matière, pas de micro-détails, silhouette simple et lisible, contour d'un pixel sombre coloré (pas noir pur), lumière venant
> d'en haut à gauche. Gros pixels nets, aucun anticrénelage, aucun flou, aucun dégradé.
> Chaque objet est entier, vu de face légèrement du dessus, posé droit, **bien séparé des autres par un large vide**, sans sol ni
> ombre au-delà de son pied. Tous à la même échelle : les tailles indiquées sont les tailles finales en pixels.
> **Fond transparent (PNG avec canal alpha).** Pas de texte, pas de numéro, pas de cadre, pas de personnage, pas de Pokémon.

### Acier, planche A (`acier-a.png`) : la fonderie et le dépôt

> Douze objets d'une fonderie de montagne, en acier gris bleu, rouille orange et fonte sombre, sur quatre colonnes et trois
> rangées :
> 1. une grande grue à électroaimant, mât riveté, bras horizontal, le disque de l'aimant pendu à sa chaîne, vide (64 × 88) ;
> 2. une presse hydraulique massive, son bloc relevé, cadre jaune et noir (48 × 56) ;
> 3. un creuset de métal en fusion sur ses deux supports, la fonte orange qui luit (40 × 40) ;
> 4. un engrenage géant à demi enterré, rouillé (48 × 40) ;
> 5. une pile de lingots d'acier bien rangés (32 × 24) ;
> 6. un tas de minerai de fer brun rouge à éclats brillants (40 × 28) ;
> 7. un tas de ferraille : tôles, boulons, ressorts, tuyaux (48 × 32) ;
> 8. une enclume sur son billot, un marteau posé dessus (24 × 28) ;
> 9. un silo cylindrique riveté, échelle sur le côté (40 × 72) ;
> 10. un coude de gros tuyaux avec sa vanne rouge (48 × 40) ;
> 11. une statue de serpent d'acier dressé, faite de blocs de métal, sur un socle (48 × 72) ;
> 12. une lanterne de mineur au bout d'un poteau de fer, allumée (16 × 40).

### Acier, planche B (`acier-b.png`) : les mêmes, en marche

> Exactement la même planche que l'image jointe : mêmes objets, mêmes places, même taille, même cadrage. Seuls changent :
> 1. la grue tient une grosse boule de ferraille collée à l'aimant, un halo bleu autour du disque ;
> 2. la presse est refermée, des étincelles sur les côtés ;
> 3. le creuset penche et verse un filet de métal orange vif ;
> 4. l'engrenage a tourné d'une demi-dent ;
> 10. la vanne du tuyau crache un jet de vapeur blanche ;
> 11. les yeux et les jointures du serpent luisent en rouge ;
> 12. la lanterne est éteinte.
> Les autres objets sont identiques.

### Ciel, planche A (`ciel-a.png`) : les ruines qui flottent

> Dix ruines d'un temple de dragons qui flottent dans le ciel, pierre bleu nuit et ornements d'or, sur quatre colonnes et trois
> rangées. Chaque morceau de sol montre dessous une pointe de roche effritée, comme arraché à la terre :
> 1. un îlot rond de dalles, vide, sa roche en pointe dessous (96 × 72) ;
> 2. un îlot plus petit couvert de mousse, un arbre tordu dessus (64 × 72) ;
> 3. une arche de temple brisée en son milieu, ses deux moitiés sur un bout de sol (80 × 72) ;
> 4. un escalier de pierre qui ne mène nulle part, sur un bout de sol (56 × 56) ;
> 5. un grand anneau de pierre gravé de runes, debout, vide au centre (64 × 64) ;
> 6. un bassin dont l'eau déborde et tombe en cascade dans le vide (64 × 96) ;
> 7. une cloche de bronze pendue à un portique à têtes de dragon (48 × 56) ;
> 8. un gros cristal bleu nuit, pointu aux deux bouts, qui lévite (32 × 56) ;
> 9. une tête de statue de dragon tombée, à moitié cassée, sur un bout de roche (56 × 48) ;
> 10. trois éclats de pierre qui flottent ensemble (40 × 32).

### Ciel, planche B (`ciel-b.png`) : les nuages et les états éveillés

> Même style et même échelle que l'image jointe. Huit éléments bien séparés, sur quatre colonnes et deux rangées :
> 1 à 4. quatre nuages dodus tout blancs, ventre bleu pâle, contour bleu clair, de formes différentes (128 × 56, 96 × 40,
> 72 × 32, 48 × 24) ;
> 5. l'anneau de runes (objet 5 de l'image jointe), ses runes allumées en bleu vif, une lumière tournoyante au centre ;
> 6. la cascade (objet 6), l'eau à un autre moment de sa chute ;
> 7. la cloche (objet 7), penchée comme si elle sonnait ;
> 8. le cristal (objet 8), brillant de l'intérieur.

### Centrale, planche A (`centrale-a.png`) : la cour électrique

> Dix machines d'une centrale électrique de jeu Pokémon, tôle claire, bandes jaunes et noires, cuivre, sur cinq colonnes et deux
> rangées :
> 1. une grande bobine Tesla à anneaux de cuivre (32 × 72) ;
> 2. un transformateur électrique à ailettes, trois isolateurs dessus (48 × 48) ;
> 3. une batterie géante debout, sa jauge vide (32 × 48) ;
> 4. une éolienne trapue à trois pales (56 × 88) ;
> 5. un panneau solaire incliné sur son pied (48 × 36) ;
> 6. une armoire électrique ouverte, fils et voyants éteints (32 × 40) ;
> 7. un portail coulissant d'acier fermé, bande jaune et noire (64 × 36) ;
> 8. un panneau triangulaire jaune avec un éclair (16 × 24) ;
> 9. un projecteur sur trépied, éteint (24 × 40) ;
> 10. une bobine de câble noir couchée (32 × 28).

### Centrale, planche B (`centrale-b.png`) : sous tension

> Exactement la même planche que l'image jointe : mêmes objets, mêmes places, même taille, même cadrage. Seuls changent :
> 1. des éclairs jaunes sautent d'un anneau à l'autre de la bobine ; 2. un arc bleu entre les isolateurs ; 3. la jauge de la
> batterie est pleine, vert vif ; 4. les pales ont tourné de soixante degrés ; 6. les voyants sont allumés ; 7. le portail est
> ouvert, il ne reste que ses deux montants ; 9. le projecteur éclaire. Les autres objets sont identiques.

### Course, planche A (`course-a.png`) : la piste

> Neuf objets d'une course à pied de Pokémon dans la nature, bois clair, toile rouge et blanche, touches d'or, sur trois colonnes et
> trois rangées :
> 1. un panneau d'élan posé au sol, vu strictement du dessus : une plaque sombre à cadre doré, trois gros chevrons orange qui
>    montent, éteints (48 × 64) ;
> 2. le même panneau, ses chevrons allumés en jaune vif, un halo (48 × 64) ;
> 3. une grande arche de départ en bois, banderole à damier noir et blanc, sans texte (112 × 80) ;
> 4. un podium de trois marches en bois peint, sans chiffres (72 × 40) ;
> 5. une guirlande de fanions rouges et blancs tendue entre deux poteaux (80 × 40) ;
> 6. un poteau de virage avec un grand chevron rouge et blanc (24 × 32) ;
> 7. un ballot de paille ceint d'une bande rouge et blanche (32 × 24) ;
> 8. une petite tribune de bois à deux gradins, vide, son auvent rayé (96 × 64) ;
> 9. un tonneau de baies avec une louche, un verre à côté (32 × 32).

### Course, planche B (`course-b.png`) : les objets qu'on ramasse

> Neuf icônes d'objets en pixel art, style des objets de Pokémon Émeraude, chacune de 24 × 24 pixels, bien séparées, sur trois
> colonnes et trois rangées, contour sombre net, très lisibles : un éclair orange avec des traits de vitesse ; un bouclier bleu ;
> un bouquet de trois piques violettes ; une onde bleue en cercles ; une étoile dorée ; une boule de fer à pointes ; un ballon
> rouge ; un tourbillon de sable ; deux flèches rouge et bleue qui s'échangent.

Dépose-les telles quelles, avec ces noms, et dis-le-moi : je les découpe et je les pose. En attendant, le jeu utilise les
décors d'Essentials.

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
