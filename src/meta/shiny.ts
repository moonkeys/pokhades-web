import { preEvolutionOf } from '../data/evolutions';
import { CHARM_MULT } from './catalog';
import { isBaseForm, level, type Save } from './save';

// Les chromatiques (shiny), ajout du 4 décembre 2026 (retour de test : « il faut ajouter la gestion
// des shiny et décider comment on pourrait en avoir »). Décidé avec le joueur :
//
//   • on les chasse en run : un sauvage a une petite chance d'apparaître chromatique (1 sur 512),
//     avec une étincelle et le tintement des jeux, et il scintille tant qu'il est debout. Vaincu, il
//     attend aussitôt au Repaire comme recrue chromatique, sans remplir de jauge — sous sa forme de
//     base, comme les Pokémon des champions (save.ts, grantChampion) : seule une forme de base se
//     recrute ;
//   • la Horde est le terrain de chasse : toute une salle de la même espèce, chacun huit fois plus
//     souvent chromatique (1 sur 64) — on y va pour l'espèce qu'on veut ;
//   • à la tour du temple, le légendaire d'un étage déjà vaincu revient parfois chromatique
//     (1 sur 16) ; battu, il rejoint la rébellion ainsi, en second exemplaire ;
//   • le Charme Chroma, chez Alakazam (meta/catalog.ts), multiplie toutes ces chances : ×1,5, ×2, ×3.
//
// Une run compte 100 à 200 sauvages : un chromatique toutes les trois à cinq runs sans aide.
// Le drapeau vit sur l'individu (meta/mons.ts, Mon.shiny) et le suit partout : évolutions et
// Méga en run, Repaire, écrans, jeu en ligne. Les couleurs viennent de SpriteCollab
// (scripts/import-shiny.ts ; assets/pmd.ts repeint les planches au chargement).

/** Un sauvage sur SHINY_ODDS apparaît chromatique. */
export const SHINY_ODDS = 512;
/** En Horde. */
export const HORDE_SHINY_ODDS = 64;
/** Le boss d'un étage du temple déjà vaincu une fois. */
export const TEMPLE_SHINY_ODDS = 16;

export type ShinyWhere = 'wild' | 'horde' | 'temple';

/** La chance qu'un Pokémon apparaisse chromatique là où il apparaît, Charme Chroma compris. */
export function shinyChance(save: Save, where: ShinyWhere): number {
  const odds = where === 'horde' ? HORDE_SHINY_ODDS : where === 'temple' ? TEMPLE_SHINY_ODDS : SHINY_ODDS;
  return Math.min(1, (CHARM_MULT[level(save, 'charm')] ?? 1) / odds);
}

export const rollShiny = (save: Save, where: ShinyWhere, rand: () => number = Math.random): boolean => rand() < shinyChance(save, where);

/** La forme de base d'une lignée (un Rattatac vaincu fait venir un Rattata). */
export function baseOf(id: number): number {
  let at = id;
  for (let pre = preEvolutionOf(at); pre !== null; pre = preEvolutionOf(at)) at = pre;
  return at;
}

/** Un sauvage peut-il être chromatique ? Seulement si sa lignée se recrute (forme de base jouable). */
export const canBeShiny = (id: number): boolean => isBaseForm(baseOf(id));

/** « 1 sur 512 », en tenant compte du Charme Chroma (pour les écrans). */
export function oddsText(save: Save, where: ShinyWhere): string {
  return `1 sur ${Math.round(1 / shinyChance(save, where))}`;
}
