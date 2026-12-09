import type { BiomeId } from '../data/species';
import type { Save } from './save';

// La tour du temple (ajout du 27 novembre 2026, refaite le 28 : « faire quelque chose de l'île ;
// entrer dans le temple ; un seul Pokémon sur l'île, avec un rôle »). Roigada, ermite de l'île,
// garde le temple : une tour de cinq étages de dix vagues, avec l'équipe du Repaire, hors run
// (run/room.ts, special `temple` ; main.ts, newRun(true)).
//
// Retour du 28 novembre 2026, après un essai à six (« on a roulé jusqu'à la vague 25 ») :
//   • tous les dix, on monte un escalier et on change de terrain (cinq étages, cinq terrains) ;
//   • entre deux étages, de quoi se soigner et une amélioration (un don), comme dans Hades ;
//   • les mini-boss sont des formes évoluées, de plus en plus fortes ;
//   • au sommet de chaque étage, un boss — un légendaire jouable — à battre : battu, il rejoint la
//     rébellion. Plus on monte, plus il est rare. Pas de forme évoluée en récompense (les
//     légendaires n'évoluent pas), et pas Lugia comme gardien : il est le boss du dernier étage.
//
// Retour du 8 décembre 2026 : « j'ai l'impression que le Lugia était pas très bien animé, donc on
// va peut-être changer de Pokémon de fin ; encore un peu plus de suspense ». Ses planches n'ont que
// deux images d'attente et deux de marche (public/game/data/pmd/0249). Rayquaza prend le sommet :
// douze images de marche, une attaque de 176 px de large, et il règne sur une tour dans les jeux (le
// Pilier Céleste). Il ne s'obtient nulle part ailleurs (son portrait sert seulement à l'écran des
// dons). Son entrée se fait attendre (main.ts, finalEntrance) ; Lugia, déjà battu, reste recruté.
//
// Retour du 7 décembre 2026 : « quand tu finis un étage, t'as pas les bonus, les dons des
// Pokémon, ça on s'en fout. Il faut surtout un choix de six objets, t'en choisis que trois pour
// monter la tour. Et il faut que la personne monte la tour elle-même sur les escaliers, pas qu'on
// se téléporte dans l'étage suivant. » Plus de don entre deux étages : un palier, six objets de
// combat tirés au sort (TOWER_ITEMS), trois à prendre, qui valent jusqu'à la sortie de la tour ;
// puis l'escalier du fond s'ouvre et l'on y monte à pied (run/room.ts, openStairs). Le même jour,
// « plutôt qu'un menu, Roigada qui apparaît avec un pouf et des objets en flottant » : le palier
// se joue dans la salle (run/landing.ts), l'escalier bouché d'un éboulis pendant les vagues.
// Puis : « on commence solo et on recrute au fur et à mesure ; tous les étages sont aléatoires »
// (shuffleFloors, TOWER_RECRUIT_OFFER).

/** Un étage de la tour : son terrain, et le légendaire qui l'attend au sommet. */
export interface TempleFloor {
  biome: BiomeId;
  /** Le boss de l'étage, qui rejoint la rébellion la première fois qu'il est battu. */
  boss: number;
  name: string;
  /**
   * Le dernier étage : le hall du temple tel quel, avec son autel. Les autres sont le même
   * hall, habillé aux couleurs de leur biome, un escalier au fond (world/arena.ts, decorateTemple,
   * qui choisit l'habillage d'après le biome : le Village n'en a pas).
   */
  hall?: boolean;
}

/**
 * Les cinq étages, du plus accessible au plus rare. Les trois oiseaux, puis Ho-Oh, puis Rayquaza, le
 * maître du sommet (Lugia jusqu'au 8 décembre 2026). Tous ont leurs planches de combat complètes, et
 * aucun ne s'obtient ailleurs.
 */
export const TEMPLE_FLOORS: readonly TempleFloor[] = [
  { biome: 'glace', boss: 144, name: 'Artikodin' },
  { biome: 'prairie', boss: 145, name: 'Électhor' },
  { biome: 'volcan', boss: 146, name: 'Sulfura' },
  { biome: 'automne', boss: 250, name: 'Ho-Oh' },
  { biome: 'village', boss: 384, name: 'Rayquaza', hall: true },
];
/** Vagues par étage : la dernière est celle du boss, la cinquième celle du mini-boss. */
export const TEMPLE_FLOOR_WAVES = 10;
export const TEMPLE_MINIBOSS_WAVE = 5;
export const TEMPLE_WAVES = TEMPLE_FLOORS.length * TEMPLE_FLOOR_WAVES;
/** Entre deux étages : part des PV rendus à chacun (les K.O. se relèvent avec elle). */
export const TEMPLE_REST_HEAL = 0.5;

/**
 * Les objets du palier (retour du 7 décembre 2026, ci-dessus) : les objets de combat des jeux,
 * avec leur nom et leur icône d'Essentials. Chacun vaut pour toute l'équipe et jusqu'à la sortie de
 * la tour ; un objet simple repris à un autre palier se cumule (pas un objet à double tranchant ni
 * un objet rare : `unique`, drawTowerItems). Chaque gain vaut environ la moitié
 * d'un don de statistique Commun (combat/boons.ts, STAT_BOONS) : trois objets par palier pèsent un
 * peu plus que l'ancien don, sans l'écraser.
 */
export type TowerItemId =
  | 'x-attack'
  | 'x-sp-atk'
  | 'x-defense'
  | 'x-sp-def'
  | 'x-speed'
  | 'dire-hit'
  | 'bright-powder'
  | 'hp-up'
  | 'elixir'
  | 'max-potion'
  | 'amulet-coin'
  | 'choice-band'
  | 'choice-specs'
  | 'choice-scarf'
  | 'life-orb'
  | 'quick-claw'
  | 'lucky-egg'
  | 'potion'
  | 'leftovers'
  | 'shell-bell'
  | 'sitrus-berry';

/** Ce que touche un objet : une statistique de l'équipe (en points de chance pour critique et esquive). */
export type TowerStat = 'atk' | 'spAtk' | 'def' | 'spDef' | 'speed' | 'crit' | 'dodge' | 'hp' | 'cooldown';

export interface TowerItem {
  id: TowerItemId;
  name: string;
  /** Icône d'Essentials (Graphics/Items, copiée par scripts/import-assets.ts). */
  icon: string;
  desc: string;
  /** L'étiquette de la carte : la valeur, et sa légende. */
  value: string;
  label: string;
  /** Gain de statistique ; sans lui, l'effet est à part (Potion Max, Pièce Rune, Œuf Chance, Potions : main.ts). */
  stat?: { apply: TowerStat; gain: number };
  /** Gains en plus (le Bandeau Choix et l'Orbe Vie touchent deux statistiques). */
  also?: { apply: TowerStat; gain: number }[];
  /** La contrepartie d'un objet à double tranchant : des pertes (gains négatifs), et leur mot, en rouge sur la carte. */
  cost?: { apply: TowerStat; gain: number }[];
  drawback?: string;
  /**
   * Un seul par essai (9 décembre 2026, A-FAIRE : « un Bandeau Choix pris deux fois cumule ») : plus
   * proposé une fois pris. Vrai d'office pour un objet à double tranchant (`cost`).
   */
  unique?: boolean;
  /** Pas proposé avant ce palier (0 : celui du premier étage vaincu) : les objets rares, plus haut. */
  minFloor?: number;
}

export const TOWER_ITEMS: readonly TowerItem[] = [
  { id: 'x-attack', name: 'Attaque +', icon: 'XATTACK', desc: 'Les attaques physiques de toute l’équipe frappent plus fort.', value: '+10 %', label: 'Attaque', stat: { apply: 'atk', gain: 0.1 } },
  { id: 'x-sp-atk', name: 'Atq. Spé. +', icon: 'XSPATK', desc: 'Les attaques spéciales de toute l’équipe frappent plus fort.', value: '+10 %', label: 'Atq. Spé.', stat: { apply: 'spAtk', gain: 0.1 } },
  { id: 'x-defense', name: 'Défense +', icon: 'XDEFENSE', desc: 'Toute l’équipe encaisse mieux les coups physiques.', value: '+10 %', label: 'Défense', stat: { apply: 'def', gain: 0.1 } },
  { id: 'x-sp-def', name: 'Déf. Spé. +', icon: 'XSPDEF', desc: 'Toute l’équipe encaisse mieux les attaques spéciales.', value: '+10 %', label: 'Déf. Spé.', stat: { apply: 'spDef', gain: 0.1 } },
  { id: 'x-speed', name: 'Vitesse +', icon: 'XSPEED', desc: 'Toute l’équipe court et attaque plus vite.', value: '+8 %', label: 'Vitesse', stat: { apply: 'speed', gain: 0.08 } },
  { id: 'dire-hit', name: 'Muscle +', icon: 'DIREHIT', desc: 'Plus de coups critiques pour toute l’équipe.', value: '+5 pts', label: 'Critique', stat: { apply: 'crit', gain: 0.05 } },
  { id: 'bright-powder', name: 'Poudre Claire', icon: 'BRIGHTPOWDER', desc: 'Les coups ennemis ratent plus souvent toute l’équipe.', value: '+4 pts', label: 'Esquive', stat: { apply: 'dodge', gain: 0.04 } },
  { id: 'hp-up', name: 'PV Plus', icon: 'HPUP', desc: 'Les PV max de toute l’équipe montent (et ses PV avec).', value: '+10 %', label: 'PV max', stat: { apply: 'hp', gain: 0.1 } },
  { id: 'elixir', name: 'Élixir', icon: 'ELIXIR', desc: 'Les attaques de toute l’équipe se rechargent plus vite.', value: '−7 %', label: 'Recharge', stat: { apply: 'cooldown', gain: 0.08 } },
  { id: 'max-potion', name: 'Potion Max', icon: 'MAXPOTION', desc: 'Tout de suite : toute l’équipe reprend tous ses PV, K.O. compris, et guérit de ses statuts.', value: '100 %', label: 'PV' },
  { id: 'amulet-coin', name: 'Pièce Rune', icon: 'AMULETCOIN', desc: 'Plus de Baies à la sortie de la tour, quelle qu’elle soit.', value: '+25 %', label: 'Baies' },
  // Les objets à double tranchant (8 décembre 2026, étape 4 du plan « plus nerveux », pris à Poké
  // Arena 2D : « des objets avec contrepartie »). Un gain d'environ trois objets simples, payé
  // d'une perte. Écarts voulus avec les jeux : le Bandeau Choix ne bloque pas sur une capacité
  // (on en a quatre à enchaîner), l'Orbe Vie coûte des PV max plutôt que des PV à chaque coup, la
  // Vive Griffe raccourcit les recharges plutôt que de faire jouer en premier (pas de tours ici).
  { id: 'choice-band', name: 'Bandeau Choix', icon: 'CHOICEBAND', desc: 'Les attaques physiques de toute l’équipe frappent bien plus fort…', value: '+30 %', label: 'Attaque', stat: { apply: 'atk', gain: 0.3 }, cost: [{ apply: 'def', gain: -0.2 }], drawback: 'Défense −20 %' },
  { id: 'choice-specs', name: 'Lunettes Choix', icon: 'CHOICESPECS', desc: 'Les attaques spéciales de toute l’équipe frappent bien plus fort…', value: '+30 %', label: 'Atq. Spé.', stat: { apply: 'spAtk', gain: 0.3 }, cost: [{ apply: 'spDef', gain: -0.2 }], drawback: 'Déf. Spé. −20 %' },
  { id: 'choice-scarf', name: 'Mouchoir Choix', icon: 'CHOICESCARF', desc: 'Toute l’équipe court et attaque bien plus vite…', value: '+20 %', label: 'Vitesse', stat: { apply: 'speed', gain: 0.2 }, cost: [{ apply: 'atk', gain: -0.1 }, { apply: 'spAtk', gain: -0.1 }], drawback: 'Attaques −10 %' },
  { id: 'life-orb', name: 'Orbe Vie', icon: 'LIFEORB', desc: 'Toutes les attaques de l’équipe frappent plus fort…', value: '+25 %', label: 'Attaques', stat: { apply: 'atk', gain: 0.25 }, also: [{ apply: 'spAtk', gain: 0.25 }], cost: [{ apply: 'hp', gain: -0.2 }], drawback: 'PV max −20 %' },
  { id: 'quick-claw', name: 'Vive Griffe', icon: 'QUICKCLAW', desc: 'Les attaques de toute l’équipe se rechargent bien plus vite…', value: '−15 %', label: 'Recharge', stat: { apply: 'cooldown', gain: 0.18 }, cost: [{ apply: 'def', gain: -0.1 }, { apply: 'spDef', gain: -0.1 }], drawback: 'Défenses −10 %' },
  { id: 'lucky-egg', name: 'Œuf Chance', icon: 'LUCKYEGG', desc: 'Toute l’équipe gagne bien plus d’expérience…', value: '+50 %', label: 'Expérience', cost: [{ apply: 'atk', gain: -0.1 }, { apply: 'spAtk', gain: -0.1 }], drawback: 'Attaques −10 %' },
  // Les potions de combat (même étape : « des potions utilisables en combat ») : de quoi en remplir.
  { id: 'potion', name: 'Potions', icon: 'SUPERPOTION', desc: 'Deux potions de combat de plus (touche X), trois au plus : chacune rend 40 % des PV du Pokémon joué.', value: '+2', label: 'Potions' },
  // Les objets rares, plus haut (9 décembre 2026, A-FAIRE : « des objets plus rares plus haut
  // (Restes, Grelot Coque, Baie Sitrus), qui demandent un crochet en combat ») : à partir du
  // deuxième palier, un seul de chaque par essai. Effets : combat/boonhooks.ts (towerRegen,
  // towerLeech, towerSitrus), posés par main.ts (takeTowerItem).
  { id: 'leftovers', name: 'Restes', icon: 'LEFTOVERS', desc: 'Toute l’équipe regagne des PV peu à peu, après deux secondes sans être touchée.', value: '1 %/s', label: 'PV max', unique: true, minFloor: 1 },
  { id: 'shell-bell', name: 'Grelot Coque', icon: 'SHELLBELL', desc: 'Chaque coup porté rend au Pokémon qui frappe une part des dégâts infligés.', value: '12 %', label: 'Des dégâts', unique: true, minFloor: 1 },
  { id: 'sitrus-berry', name: 'Baie Sitrus', icon: 'SITRUSBERRY', desc: 'Sous un tiers de ses PV, un Pokémon de l’équipe en reprend d’un coup 35 %, une fois par étage.', value: '35 %', label: 'PV', unique: true, minFloor: 1 },
];
/** Restes : part des PV max rendue par seconde, après TOWER_REGEN_CALM s sans coup encaissé. */
export const TOWER_REGEN = 0.01;
export const TOWER_REGEN_CALM = 2;
/** Grelot Coque : part des dégâts portés rendue en PV. */
export const TOWER_LEECH = 0.12;
/** Baie Sitrus : seuil (part des PV max) et soin, une fois par étage et par Pokémon. */
export const TOWER_SITRUS_AT = 1 / 3;
export const TOWER_SITRUS_HEAL = 0.35;
/** Le palier : objets proposés, objets à prendre. */
export const TOWER_ITEM_OFFER = 6;
export const TOWER_ITEM_PICKS = 3;
/** Pièce Rune : part de Baies en plus, par pièce prise. */
export const TOWER_COIN_BONUS = 0.25;

export const towerItem = (id: TowerItemId): TowerItem => TOWER_ITEMS.find((i) => i.id === id)!;

/** Un objet qu'on ne prend qu'une fois par essai : rare, ou à double tranchant. */
export const towerItemUnique = (it: TowerItem): boolean => !!it.unique || !!it.cost;

/**
 * Les six objets d'un palier, tous différents (`int(n)` : un entier de 0 à n − 1). `had` : les objets
 * déjà pris (un objet `unique` pris ne revient plus) ; `floor` : l'étage qu'on vient de vaincre (0 au
 * premier palier), pour les objets rares (`minFloor`).
 */
export function drawTowerItems(int: (n: number) => number, had: readonly TowerItemId[] = [], floor = 0): TowerItem[] {
  const pool = TOWER_ITEMS.filter((it) => (it.minFloor ?? 0) <= floor && !(towerItemUnique(it) && had.includes(it.id)));
  const out: TowerItem[] = [];
  while (out.length < TOWER_ITEM_OFFER && pool.length) out.push(pool.splice(int(pool.length), 1)[0]);
  return out;
}

/**
 * Ce qu'un objet change chez un Pokémon de l'équipe (combat/pokemon.ts, `mult`) : son gain, ses gains
 * en plus, et sa contrepartie (des gains négatifs).
 */
export function applyTowerItem(mon: { mult: Record<Exclude<TowerStat, 'hp'>, number>; boostMaxHp(f: number): void; movesVersion: number }, it: TowerItem): void {
  const all = [...(it.stat ? [it.stat] : []), ...(it.also ?? []), ...(it.cost ?? [])];
  if (!all.length) return;
  for (const s of all) {
    if (s.apply === 'hp') mon.boostMaxHp(1 + s.gain);
    else if (s.apply === 'crit' || s.apply === 'dodge') mon.mult[s.apply] += s.gain;
    // La cadence : un temps de recharge plus court (le même calcul que les dons, BoonHooks.syncStats).
    else if (s.apply === 'cooldown') mon.mult.cooldown /= 1 + s.gain;
    else mon.mult[s.apply] *= 1 + s.gain;
  }
  mon.movesVersion++;
}

/** Œuf Chance : part d'expérience en plus, par œuf pris (main.ts, Combat.hooks.metaXp). */
export const TOWER_EGG_XP = 0.5;

/**
 * Les potions de combat (8 décembre 2026, étape 4 du plan « plus nerveux », comme dans Poké Arena 2D :
 * « des potions utilisables en combat, trois au plus, cinq secondes entre deux ») : on entre dans la
 * tour avec TOWER_POTIONS_START, chaque étage vaincu en rend une, l'objet Potions deux ; jamais plus
 * de TOWER_POTIONS_MAX. Touche X : le Pokémon joué reprend TOWER_POTION_HEAL de ses PV max, puis il
 * faut attendre TOWER_POTION_WAIT s. Pas sur un K.O., ni à PV pleins.
 */
export const TOWER_POTIONS_START = 1;
export const TOWER_POTIONS_MAX = 3;
export const TOWER_POTION_HEAL = 0.4;
export const TOWER_POTION_WAIT = 5;

/**
 * La règle du gardien (même étape : « chaque gardien reçoit une règle annoncée », comme dans Poké
 * Arena 2D) : à chaque essai, chaque gardien en tire une, toutes différentes (cinq étages, cinq
 * règles). Roigada dit au palier celle du gardien d'au-dessus (pas son nom : le terrain reste une
 * surprise), et elle s'affiche en arrivant à l'étage puis sous sa barre de vie. De quoi choisir ses
 * objets en connaissance de cause. Effets : main.ts (applyTowerRule), combat/fury.ts (FURIE),
 * run/room.ts (ESCORTE).
 */
export type TowerRuleId = 'geant' | 'furie' | 'rapide' | 'fer' | 'escorte';
export interface TowerRule {
  id: TowerRuleId;
  name: string;
  /** Ce qu'elle fait, après le nom du gardien (« Électhor … »). */
  desc: string;
  color: string;
}
export const TOWER_RULES: readonly TowerRule[] = [
  { id: 'geant', name: 'GÉANT', desc: 'a une fois et demie ses PV et grandit, mais il est plus lent.', color: '#e8a040' },
  { id: 'furie', name: 'FURIE', desc: 'est en fureur dès le début : l’arène attaque plus souvent.', color: '#e84a3a' },
  { id: 'rapide', name: 'RAPIDE', desc: 'court et frappe bien plus vite.', color: '#f2d84f' },
  { id: 'fer', name: 'FER', desc: 'encaisse un tiers de dégâts en moins.', color: '#a8bccc' },
  { id: 'escorte', name: 'ESCORTE', desc: 'arrive avec un mini-boss de plus.', color: '#b47ae8' },
];
export const towerRule = (id: TowerRuleId): TowerRule => TOWER_RULES.find((r) => r.id === id)!;
/** GÉANT : PV, taille, vitesse. RAPIDE : vitesse, recharge entre deux attaques. FER : défenses. */
export const RULE_GIANT_HP = 1.5;
export const RULE_GIANT_SIZE = 1.3;
export const RULE_GIANT_SPEED = 0.8;
export const RULE_FAST_SPEED = 1.4;
export const RULE_FAST_COOLDOWN = 0.7;
export const RULE_IRON_DEF = 1.5;

/** Une règle par étage, toutes différentes, dans un ordre tiré au sort (`int(n)` : de 0 à n − 1). */
export function drawTowerRules(int: (n: number) => number, floors: number): TowerRuleId[] {
  const pool = TOWER_RULES.map((r) => r.id);
  const out: TowerRuleId[] = [];
  for (let f = 0; f < floors; f++) {
    if (!pool.length) pool.push(...TOWER_RULES.map((r) => r.id));
    out.push(pool.splice(int(pool.length), 1)[0]);
  }
  return out;
}

/** Baies par vague vaincue, à chaque essai. */
export const TEMPLE_BAIES_PER_WAVE = 12;
/** Un Éclat de Champion par palier de vagues franchi pour la première fois (record battu). */
export const TEMPLE_SHARD_STEP = 5;

export interface TempleReward {
  baies: number;
  shards: number;
  /** Record battu. */
  record: boolean;
}

/** Ce que rapporte un essai qui a vaincu `cleared` vagues, d'après le record d'avant ; `coins` : Pièces Rune prises. */
export function templeReward(save: Save, cleared: number, coins = 0): TempleReward {
  const best = save.temple.best;
  return {
    baies: Math.round(TEMPLE_BAIES_PER_WAVE * cleared * (1 + TOWER_COIN_BONUS * coins)),
    shards: Math.max(0, Math.floor(cleared / TEMPLE_SHARD_STEP) - Math.floor(best / TEMPLE_SHARD_STEP)),
    record: cleared > best,
  };
}

/** Inscrit l'essai dans la sauvegarde (record, essais) ; les Baies et Éclats, l'appelant les verse. */
export function noteTemple(save: Save, cleared: number): void {
  save.temple.tries++;
  save.temple.best = Math.max(save.temple.best, cleared);
}

/** Le gardien d'un étage (son espèce) vient d'être battu : rend vrai s'il rejoint la rébellion (la première fois). */
export function claimFloorBoss(save: Save, boss: number): boolean {
  if (save.temple.beaten.includes(boss)) return false;
  save.temple.beaten.push(boss);
  return true;
}

/**
 * L'ordre des étages d'un essai (retour du 7 décembre 2026 : « tous les étages sont aléatoires,
 * comme ça tu sais vraiment pas à l'avance ce qui va se passer ») : les quatre terrains tirés au
 * sort, chacun avec son gardien ; le hall du sommet reste le dernier, Rayquaza en maître des lieux.
 * Leur force tient à la hauteur (run/room.ts), pas au terrain : Artikodin peut garder le quatrième.
 */
export function shuffleFloors(int: (n: number) => number): TempleFloor[] {
  const pool = TEMPLE_FLOORS.filter((f) => !f.hall);
  const out: TempleFloor[] = [];
  while (pool.length) out.push(pool.splice(int(pool.length), 1)[0]);
  return [...out, ...TEMPLE_FLOORS.filter((f) => f.hall)];
}

/** Un étage atteint (`seen`) ou son gardien affronté (`met`) : l'écran de Roigada le dévoile. Rend vrai si c'est nouveau. */
export function noteTempleFloor(save: Save, boss: number, what: 'seen' | 'met'): boolean {
  if (save.temple[what].includes(boss)) return false;
  save.temple[what].push(boss);
  return true;
}

/**
 * Partir seul, recruter en montant (même retour : « on commence solo, et après on recrute au fur
 * et à mesure parmi les gens de notre équipe ; on choisit qui nous rejoint ») : on entre avec son
 * meneur ; à chaque palier, Roigada fait sortir de leur Poké Ball jusqu'à trois autres membres de
 * l'équipe du Repaire, un seul rejoint (run/landing.ts).
 */
export const TOWER_RECRUIT_OFFER = 3;
