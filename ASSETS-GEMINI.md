# Les décors à générer pour le vallon (14 décembre 2026)

Le vallon suit désormais ton plan, avec ce que le jeu possède déjà. Cette liste est ce qui manque pour
qu'il ressemble *vraiment* à ton image : dans l'ordre, du plus visible au plus accessoire.

## La consigne à coller avant chaque demande

> Sprite de décor en pixel art pour un RPG vu de trois quarts haut, style Pokémon Émeraude / Platine (GBA-DS).
> Un seul objet, vu de face légèrement du dessus, centré, entier, sans sol ni ombre au-delà de son pied.
> Gros pixels nets, aucun anticrénelage, aucun flou, contour sombre coloré (pas noir pur), 12 à 20 couleurs,
> lumière venant d'en haut à gauche. Fond uni magenta #FF00FF. Pas de texte, pas de personnage.
> Taille réelle du dessin : **[largeur] × [hauteur] pixels**, agrandi 8 fois au plus proche voisin.

Trois conseils :

- **joins une capture du jeu** (et ton plan) comme référence de style : sans elle, les couleurs ne collent pas ;
- **une image par objet**, pas une planche : les planches de Gemini ne tombent jamais sur la grille ;
- ne cherche pas la perfection : je détoure, je ramène à la grille de 16 px et je recale les couleurs sur
  celles du jeu. Dépose les images telles quelles, en PNG, avec le nom indiqué.

Une case du jeu fait 16 px ; Pikachu en fait à peu près deux de haut.

## 1. Ce qui se voit le plus

| Fichier | Quoi | Taille (px) | Où |
|---|---|---|---|
| `volcan.png` | Cône de volcan sombre, cratère rougeoyant ouvert, deux coulées sur le flanc avant (sans fumée : le jeu l'anime) | 160 × 128 | Coulée de lave |
| `grange.png` | Grange rouge, toit gris arrondi, grandes portes à croisillons blancs | 96 × 96 | Pâturage |
| `tour-froide.png` | Tour de refroidissement en béton clair, évasée, sans vapeur | 48 × 64 | Centrale |
| `pylone.png` | Pylône haute tension en treillis d'acier, sans câbles | 48 × 96 | Centrale |
| `nid-dragon.png` | Nid géant en paille et branches, creux au milieu (un Pokémon y dort) | 64 × 48 | Nid du dragon |
| `fontaine.png` | Grande fontaine ronde en pierre, bassin large, deux vasques, eau claire | 80 × 80 | Fontaine |
| `statue-ailee.png` | Statue de rapace ailes levées, pierre grise, sur un socle à deux marches | 64 × 80 | Perchoir |
| `portail-dojo.png` | Portail de dojo, toit de tuiles bleu nuit, deux piliers de bois, passage ouvert au milieu | 80 × 64 | Tatami |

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

## 3. Les sols et les raccords

Plus difficiles pour Gemini : un sol doit se répéter sans couture. À tenter en dernier, avec « texture
carrée qui se répète sans raccord visible, vue du dessus » à la place de « un seul objet ».

| Fichier | Quoi | Taille (px) | Où |
|---|---|---|---|
| `sol-dune.png` | Sable à rides ondulées | 64 × 64 | Dune |
| `sol-bitume.png` | Bitume gris foncé, très peu de grain | 32 × 32 | Route de la Centrale |
| `sol-volcan.png` | Roche volcanique craquelée, gris violacé | 64 × 64 | Coulée de lave |
| `passage-pieton.png` | Passage piéton blanc sur bitume | 80 × 32 | Route |
| `pont-pierre.png` | Pont de pierre horizontal, deux parapets, une arche dessous (un vrai objet, celui-ci) | 192 × 80 | Par-dessus la lave |

## Déjà réglé, inutile de les générer

Cerisiers roses, cristaux violets, champignons violets, grille de fer et clôture d'acier (repeints à partir
des décors du jeu) ; haies, parterres, usine et cuves, rails, passerelles, falaises de neige, de sable et de
roche, sapins enneigés, tipis, palmiers et cactus (déjà dans le jeu).
