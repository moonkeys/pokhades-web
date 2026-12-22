// Ce que vend le Repaire, en Baies : les améliorations permanentes
// (UpgradeShopScreen et ShopScreen « La Réserve »), les CT du tuteur
// (MoveShopScreen.MOVE_LIST) et les objets tenus (ItemCatalog.ITEMS).

/** ₽ de départ par palier de la Bourse. */
export const PURSE_STEP = 50;

export type UpgradeId = 'slots' | 'xp' | 'purse' | 'vigor' | 'dash' | 'revives' | 'magnet' | 'weight' | 'mega' | 'charm';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  /** Effet au niveau n (n ≥ 1). */
  effect(n: number): string;
  max: number;
  /** Prix pour passer du niveau n au niveau n + 1. */
  price(n: number): number;
  /** Icône d'objet d'Essentials (assets/essentials/items). */
  icon: string;
  /** Monnaie du prix : les Baies, sauf mention des Éclats de Champion. */
  currency?: 'shards';
}

/** Charme Chroma : multiplicateur des chances de chromatique, par niveau (meta/shiny.ts). */
export const CHARM_MULT = [1, 1.5, 2, 3] as const;

/** GameManager.TEAM_SLOT_COSTS : places 2 à 6. */
const TEAM_SLOT_COSTS = [80, 120, 180, 250, 350];
/** GameManager.DASH_CHARGE_COSTS, moins la première charge que le prototype donne d'office. */
const DASH_CHARGE_COSTS = [120, 200];
/** GameManager.WEIGHT_CAP_COSTS, en Éclats de Champion : plafond 24 → 28 → 32 → 36 → 40. */
const WEIGHT_CAP_COSTS = [2, 4, 7, 12];

export const UPGRADES: readonly Upgrade[] = [
  {
    id: 'slots',
    name: 'Place dans l’équipe',
    effect: (n) => `${n + 1} Pokémon en run`,
    max: TEAM_SLOT_COSTS.length,
    price: (n) => TEAM_SLOT_COSTS[n],
    icon: 'POKEBALL',
  },
  {
    // La Réserve : xp_share, +20 % par niveau, 200 + 150·n.
    id: 'xp',
    name: 'Partage d’XP',
    effect: (n) => `+${n * 20} % d’XP par Pokémon vaincu`,
    max: 3,
    price: (n) => 200 + 150 * n,
    icon: 'EXPSHARE',
  },
  {
    // run_purse_level : 100 ₽ par palier dans le jeu, 50 ici (« on commence avec trop d'argent », 22 décembre 2026).
    id: 'purse',
    name: 'Bourse de départ',
    effect: (n) => `${n * PURSE_STEP} ₽ en poche au départ`,
    max: 3,
    price: (n) => 150 + 100 * n,
    icon: 'COINCASE',
  },
  {
    // UpgradeShopScreen : charges de dash (le jeu en vend 3 ; la première est offerte ici).
    id: 'dash',
    name: 'Charge de dash',
    effect: (n) => `${n + 1} dash d’affilée`,
    max: DASH_CHARGE_COSTS.length,
    price: (n) => DASH_CHARGE_COSTS[n],
    icon: 'CARBOS',
  },
  {
    // La Réserve : « Ceinture de Rappels » (260 + 200·n). Le jeu les faisait porter un à un au
    // terminal, contre du poids d'équipe ; ici, l'équipe emporte une réserve commune de autant
    // de Rappels que le niveau, et le premier K.O. venu en consomme un (écart voulu : retour de
    // test, un compte par Pokémon rendait les runs trop faciles ; d'où un 3ᵉ niveau).
    id: 'revives',
    name: 'Ceinture de Rappels',
    effect: (n) => `${n} Rappel${n > 1 ? 's' : ''} pour toute l’équipe, utilisé${n > 1 ? 's' : ''} seul${n > 1 ? 's' : ''} au K.O.`,
    max: 3,
    price: (n) => 260 + 200 * n,
    icon: 'REVIVE',
  },
  {
    // Écart voulu : pas dans le jeu, à la place des Rappels allégés (le prototype n'a pas de poids d'équipe).
    id: 'vigor',
    name: 'Vitalité',
    effect: (n) => `+${n * 8} % de PV max pour toute l’équipe`,
    max: 3,
    price: (n) => 180 + 140 * n,
    icon: 'HPUP',
  },
  {
    // GameManager.BERRY_MAGNET_COST : 300 Baies, achat unique.
    id: 'magnet',
    name: 'Aimant à Baies',
    effect: () => 'Les baies tombées des arbres filent vers toi (7 cases)',
    max: 1,
    price: () => 300,
    icon: 'MAGNET',
  },
  {
    // GameManager.buy_weight_cap : le plafond de poids d'équipe (meta/weight.ts), seule dépense des Éclats.
    id: 'weight',
    name: 'Bracelet de charge',
    effect: (n) => `Poids d’équipe jusqu’à ${24 + 4 * n}`,
    max: WEIGHT_CAP_COSTS.length,
    price: (n) => WEIGHT_CAP_COSTS[n],
    icon: 'MACHOBRACE',
    currency: 'shards',
  },
  {
    // Ajout (retour de test du 11 novembre 2026) : les méga-évolutions (data/megas.ts). En run, F
    // fait méga-évoluer le Pokémon joué s'il a une forme Méga, une fois par salle, jusqu'à la fin
    // de la salle. Payé en Éclats : c'est la récompense des champions.
    id: 'mega',
    name: 'Méga-Anneau',
    effect: () => 'Méga-évolution en run : touche F, une fois par salle',
    max: 1,
    price: () => 6,
    icon: 'DAWNSTONE',
    currency: 'shards',
  },
  {
    // Ajout du 4 décembre 2026 (les chromatiques, meta/shiny.ts) : le Charme Chroma des jeux, en trois
    // niveaux. Il multiplie toutes les chances (sauvage, Horde, légendaire du temple) par 1,5, 2, puis 3.
    // En Baies, cher : une dépense de fin de partie, quand le reste est acheté.
    id: 'charm',
    name: 'Charme Chroma',
    effect: (n) => `Chromatiques ×${String(CHARM_MULT[n]).replace('.', ',')} plus fréquents`,
    max: CHARM_MULT.length - 1,
    price: (n) => 400 + 400 * n,
    icon: 'SHINYCHARM',
  },
];

/** Éclats de Champion lâchés par un champion (CombatArena._reward_boss) : 1 + l'acte, 3 de plus pour le Dresseur final. */
export const SHARDS = { boss: (act: number) => 1 + act, finalBonus: 3, icon: 'COMETSHARD' } as const;

/** Nombre de Pokémon qu'on peut emmener : 1, plus une place par niveau acheté. */
export const teamSlots = (slotsLevel: number): number => 1 + slotsLevel;

/** CT du tuteur (MoveShopScreen.MOVE_LIST), sans les CS d'exploration. Prix en Baies, achat définitif. */
export const TMS: readonly { api: string; price: number }[] = [
  // Physiques
  { api: 'aerial-ace', price: 80 },
  { api: 'rock-slide', price: 90 },
  { api: 'brick-break', price: 90 },
  { api: 'shadow-claw', price: 100 },
  { api: 'iron-tail', price: 120 },
  { api: 'earthquake', price: 150 },
  // Spéciales
  { api: 'flamethrower', price: 100 },
  { api: 'ice-beam', price: 100 },
  { api: 'thunderbolt', price: 100 },
  { api: 'psychic', price: 100 },
  { api: 'shadow-ball', price: 120 },
  { api: 'dragon-pulse', price: 150 },
  // Effets
  { api: 'protect', price: 120 },
  { api: 'thunder-wave', price: 130 },
  { api: 'will-o-wisp', price: 130 },
  { api: 'sing', price: 130 },
  { api: 'toxic', price: 140 },
  // Météo (ajout) : la salle passe sous la pluie ou le soleil, Eau ou Feu ×1,5.
  { api: 'rain-dance', price: 150 },
  { api: 'sunny-day', price: 150 },
  { api: 'recover', price: 180 },
  { api: 'swords-dance', price: 200 },
  { api: 'calm-mind', price: 200 },
];

export type HeldStat = 'atk' | 'spAtk' | 'def' | 'spDef' | 'speed' | 'hp';

export interface HeldItem {
  api: string;
  name: string;
  stat: HeldStat;
  mult: number;
  /** Autres statistiques touchées (objets de l'atelier) : un multiplicateur chacune, < 1 pour un malus. */
  also?: readonly [HeldStat, number][];
  /** Prix chez Miaouss ; 0 pour un objet qu'on ne fait qu'à l'atelier (`crafted`). */
  price: number;
  icon: string;
  /** Façonné à l'atelier de Queulorior (meta/crafting.ts), introuvable à l'étal. Ajout. */
  crafted?: true;
}

export const STAT_FR: Record<HeldStat, string> = { atk: 'Attaque', spAtk: 'Atq. Spé.', def: 'Défense', spDef: 'Déf. Spé.', speed: 'Vitesse', hp: 'PV max' };

/** ItemCatalog.ITEMS (une sélection) : un multiplicateur de statistique, porté toute la run. */
export const HELD_ITEMS: readonly HeldItem[] = [
  { api: 'oran-berry', name: 'Baie Oran', stat: 'hp', mult: 1.08, price: 70, icon: 'ORANBERRY' },
  { api: 'light-clay', name: 'Lumargile', stat: 'spDef', mult: 1.1, price: 80, icon: 'LIGHTCLAY' },
  { api: 'power-anklet', name: 'Chaîne Pouvoir', stat: 'speed', mult: 1.15, price: 95, icon: 'POWERANKLET' },
  { api: 'hard-stone', name: 'Pierre Dure', stat: 'def', mult: 1.18, price: 100, icon: 'HARDSTONE' },
  { api: 'muscle-band', name: 'Bandeau Muscle', stat: 'atk', mult: 1.15, price: 110, icon: 'MUSCLEBAND' },
  { api: 'twisted-spoon', name: 'Cuiller Tordue', stat: 'spAtk', mult: 1.15, price: 110, icon: 'TWISTEDSPOON' },
  { api: 'wise-glasses', name: 'Lunettes Sages', stat: 'spAtk', mult: 1.2, price: 140, icon: 'WISEGLASSES' },
  { api: 'quick-claw', name: 'Vive Griffe', stat: 'speed', mult: 1.3, price: 150, icon: 'QUICKCLAW' },
  { api: 'metal-coat', name: 'Peau Métal', stat: 'def', mult: 1.45, price: 160, icon: 'METALCOAT' },
  { api: 'leftovers', name: 'Restes', stat: 'hp', mult: 1.25, price: 180, icon: 'LEFTOVERS' },
  { api: 'mystic-water', name: 'Eau Mystique', stat: 'spDef', mult: 1.5, price: 205, icon: 'MYSTICWATER' },
  { api: 'choice-band', name: 'Bandeau Choix', stat: 'atk', mult: 1.5, price: 220, icon: 'CHOICEBAND' },
  // Ajout : les objets de l'atelier (recettes dans meta/crafting.ts). Pas d'objet de Godot à
  // reprendre : ils portent le nom et l'icône de leur pendant des jeux, et touchent souvent deux
  // statistiques à la fois — ce que l'étal ne vend pas.
  { api: 'expert-belt', name: 'Ceinture Pro', stat: 'atk', mult: 1.12, also: [['spAtk', 1.12]], price: 0, icon: 'EXPERTBELT', crafted: true },
  { api: 'shell-bell', name: 'Grelot Coque', stat: 'hp', mult: 1.12, also: [['spDef', 1.12]], price: 0, icon: 'SHELLBELL', crafted: true },
  { api: 'rocky-helmet', name: 'Casque Brut', stat: 'def', mult: 1.25, also: [['hp', 1.06]], price: 0, icon: 'ROCKYHELMET', crafted: true },
  { api: 'focus-band', name: 'Bandeau', stat: 'hp', mult: 1.2, also: [['def', 1.1]], price: 0, icon: 'FOCUSBAND', crafted: true },
  { api: 'eviolite', name: 'Évoluroc', stat: 'def', mult: 1.2, also: [['spDef', 1.2]], price: 0, icon: 'EVIOLITE', crafted: true },
  { api: 'choice-scarf', name: 'Mouchoir Choix', stat: 'speed', mult: 1.5, price: 0, icon: 'CHOICESCARF', crafted: true },
  { api: 'choice-specs', name: 'Lunettes Choix', stat: 'spAtk', mult: 1.5, price: 0, icon: 'CHOICESPECS', crafted: true },
  { api: 'zoom-lens', name: 'Lentille Zoom', stat: 'spAtk', mult: 1.15, also: [['speed', 1.15]], price: 0, icon: 'ZOOMLENS', crafted: true },
  { api: 'life-orb', name: 'Orbe Vie', stat: 'atk', mult: 1.25, also: [['spAtk', 1.25], ['hp', 0.9]], price: 0, icon: 'LIFEORB', crafted: true },
];

/** Toutes les statistiques qu'un objet touche, la principale en tête. */
export const heldBoosts = (it: HeldItem): [HeldStat, number][] => [[it.stat, it.mult], ...(it.also ?? [])];

/** « Attaque +12 % · Atq. Spé. +12 % » ; un malus s'écrit en négatif. */
export const heldText = (it: HeldItem): string =>
  heldBoosts(it)
    .map(([s, m]) => `${STAT_FR[s]} ${m >= 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)} %`)
    .join(' · ');

/** Applique l'objet tenu aux statistiques d'un Pokémon (PV max à part : ils remontent avec). */
export function applyHeld(mon: { boostMaxHp(m: number): void; mult: Record<Exclude<HeldStat, 'hp'>, number> }, it: HeldItem | undefined): void {
  for (const [s, m] of it ? heldBoosts(it) : []) {
    if (s === 'hp') mon.boostMaxHp(m);
    else mon.mult[s] *= m;
  }
}

export const heldItem = (api: string | undefined): HeldItem | undefined => HELD_ITEMS.find((i) => i.api === api);

/**
 * Super Bonbon (GromagoShopScreen) : +5 niveaux de départ pour un Pokémon,
 * +20 au plus. Son prix monte à chaque achat (250 + 90·n, 900 au plus).
 */
export const CANDY = {
  icon: 'RARECANDY',
  step: 5,
  max: 20,
  price: (bought: number) => Math.min(900, 250 + 90 * bought),
};

/** Ressources de construction (GameManager.RESOURCE_DEFS), trouvées dans les coffres de run. */
export type ResourceId = 'wood' | 'stone' | 'food';

/**
 * `icon` : une icône d'objet d'Essentials (assets/essentials/items), ou
 * `tile` : un morceau du tileset, en pixels (x, y, largeur, hauteur) —
 * Essentials n'a pas d'objet « bois » : la petite souche à la coupe claire
 * (PROPS.stump[1], une case carrée de 16 px) en tient lieu, lisible en petit.
 */
export const RESOURCES: Record<ResourceId, { name: string; icon?: string; tile?: [number, number, number, number] }> = {
  wood: { name: 'Bois', tile: [96, 192, 16, 16] },
  stone: { name: 'Pierre', icon: 'HARDSTONE' },
  food: { name: 'Nourriture', icon: 'HONEY' },
};
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

export type Cost = Partial<Record<ResourceId, number>>;

/** Le stock couvre tout le coût (GameManager.can_afford_resources). */
export const canAfford = (stock: Record<ResourceId, number>, cost: Cost = {}): boolean => RESOURCE_IDS.every((r) => stock[r] >= (cost[r] ?? 0));

export type BuildingId = 'outpost' | 'tavern' | 'study' | 'market' | 'dorm' | 'training' | 'jetty' | 'clearing' | 'field' | 'houses' | 'gardens' | 'lamps' | 'eastglade' | 'hamlet' | 'atelier' | 'quarry' | 'orchard' | 'lakeside';

/**
 * Aménagements du Repaire, bâtis par le bâtisseur (Charpenti, puis ses
 * évolutions ; BaseManager.BUILDINGS, HubWorld) : au début, le camp n'a que
 * son feu, Dracolosse, Porygon, le bâtisseur, le messager et le savant ;
 * chaque construction y fait venir du monde. Écart voulu (retour de test) :
 * le pisteur (missions) et la doyenne (quêtes) arrivent eux aussi avec leur
 * chantier, le Poste d'expédition et la Buvette, au lieu d'être là d'office. Le jeu les payait en bois,
 * pierre et vivres rapportés d'expédition. Écart voulu (retour de test :
 * « soit tu as les ressources, soit tu payes, c'est bizarre d'avoir les
 * deux ») : un chantier se paie d'une seule façon. Ceux qui font venir un
 * gardien et son service (Poste d'expédition, Buvette, Étude, Marché,
 * Atelier) coûtent des Baies (`price`) ; les vraies constructions, du bois,
 * de la pierre et des vivres (`cost`), trouvés dans les coffres de run et
 * rapportés des missions.
 *
 * Écart voulu : le Défrichage ouvre une clairière dans la forêt de l'ouest
 * (generate.ts, CAMP_GLADE), où l'on bâtit ensuite le Champ et les Maisons
 * (`needs`) ; Godot n'agrandissait pas son camp.
 *
 * Ajout : la seconde vague, pour agrandir encore le camp et le faire vivre —
 * les Jardins et les Lampadaires (décor, et des libérés qui s'y posent), puis
 * le Défrichage de l'est (CAMP_EAST_GLADE) et son Bourg. Plus aucun sauvage
 * ne vient au Repaire : seuls les Pokémon libérés y vivent, et chaque
 * construction leur fait de la place (camp.ts, `dwellers`).
 */
export const BUILDINGS: readonly { id: BuildingId; name: string; desc: string; price?: number; cost?: Cost; art: number; needs?: BuildingId }[] = [
  { id: 'outpost', name: 'Poste d’expédition', desc: 'Envoie des libérés en mission chercher des ressources.', price: 80, art: 229 },
  { id: 'tavern', name: 'Buvette', desc: 'Des quêtes qui font venir de nouveaux Pokémon.', price: 150, art: 115 },
  { id: 'study', name: 'Étude d’Alakazam', desc: 'Alakazam vend améliorations et CS.', price: 100, art: 65 },
  { id: 'market', name: 'Marché du tuteur', desc: 'Attaques, objets tenus et Super Bonbons.', price: 150, art: 122 },
  { id: 'dorm', name: 'Dortoir', desc: '+4 places au Repaire, +1 mission.', cost: { wood: 8, food: 3 }, art: 143 },
  { id: 'training', name: 'Terrain d’entraînement', desc: 'Les libérés s’y entraînent et gagnent des niveaux.', cost: { wood: 12, stone: 8 }, art: 4 },
  { id: 'jetty', name: 'Ponton', desc: 'Un ponton sur le lac. Pour le décor.', cost: { wood: 30 }, art: 7 },
  { id: 'clearing', name: 'Défrichage', desc: 'Ouvre une clairière à l’ouest.', cost: { food: 8 }, art: 532 },
  { id: 'field', name: 'Champ de cultures', desc: 'Un potager : de la Nourriture à chaque salle, et les herbes de l’atelier.', cost: { wood: 6, stone: 3 }, art: 1, needs: 'clearing' },
  { id: 'houses', name: 'Maisons', desc: '+6 places au Repaire.', cost: { wood: 18, stone: 8, food: 6 }, art: 25, needs: 'clearing' },
  { id: 'gardens', name: 'Jardins fleuris', desc: 'Des fleurs et des bancs. Pour le décor.', cost: { wood: 10, food: 10 }, art: 182 },
  { id: 'lamps', name: 'Lampadaires', desc: 'Des lampadaires le long des allées. Pour le décor.', cost: { stone: 20, wood: 5 }, art: 125, needs: 'study' },
  { id: 'eastglade', name: 'Défrichage de l’est', desc: 'Ouvre une seconde clairière à l’est.', cost: { wood: 8, food: 10 }, art: 75, needs: 'houses' },
  { id: 'hamlet', name: 'Bourg', desc: '+8 places au Repaire.', cost: { wood: 25, stone: 15, food: 10 }, art: 133, needs: 'eastglade' },
  // Ajout (retour de test : « un nouvel aménagement, un atelier avec un Pokémon artisan ») :
  // il suit le champ, dont le potager fournit les herbes de ses recettes (meta/crafting.ts).
  { id: 'atelier', name: 'Atelier de l’artisan', desc: 'Fabrique des objets tenus et des nectars à Pokémon.', price: 220, art: 235, needs: 'field' },
  // Ajout (A-FAIRE 2.3 : « d'autres aménagements » ; Godot projetait une Carrière du sanctuaire) :
  // une poche au nord-est, derrière le relais, où deux libérés taillent la pierre.
  { id: 'quarry', name: 'Carrière', desc: 'Des libérés y taillent la pierre : de la Pierre à chaque salle nettoyée.', cost: { wood: 14, food: 6 }, art: 74, needs: 'training' },
  // Ajout (27 novembre 2026, « j'ai tout construit ; qu'est-ce qu'on peut faire pour rendre ça plus
  // grand, plus sympa ? agrandir le Repaire ») : deux chantiers de fin, qui gagnent les deux pans
  // de forêt restés debout, au sud-ouest et au sud-est du lac (run/camp.ts, campPockets).
  { id: 'orchard', name: 'Verger', desc: 'Défriche la forêt du sud-ouest pour des arbres fruitiers : des Baies en plus à chaque salle libérée.', cost: { wood: 30, food: 20 }, art: 357, needs: 'atelier' },
  { id: 'lakeside', name: 'Hameau du lac', desc: 'Des tipis sur la rive sud-est, au-delà de l’atelier : +10 places au Repaire.', cost: { wood: 40, stone: 30, food: 15 }, art: 270, needs: 'hamlet' },
];

/**
 * Places au Repaire (ajout, retour de test : « un nombre max de Pokémon dans le hub…
 * on achète de l'espace en construisant ») : combien de libérés il loge, en tout. Au-delà,
 * une recrue attend qu'on choisisse qui s'en va (main.ts, meetCandidate).
 */
// Retour de test du 11 novembre 2026 (« plein de Pokémon attendent qu'on
// les regroupe, la capacité est très vite limitée ») : 8 places au départ
// au lieu de 6, des logements plus grands, et des Lits superposés à acheter
// en Baies, autant de fois que BUNKS a de prix.
export const BASE_CAPACITY = 8;
export const HOUSING: Partial<Record<BuildingId, number>> = { dorm: 4, houses: 6, hamlet: 8, lakeside: 10 };
/**
 * Lits superposés, chez le bâtisseur : +BUNK_ROOM places par achat, en Baies
 * seules (la monnaie qu'on a en quantité), sans chantier préalable ni décor.
 */
export const BUNK_ROOM = 2;
export const BUNKS: readonly number[] = [60, 100, 150, 220, 300, 400];
export const bunkPrice = (owned: number): number | null => BUNKS[owned] ?? null;
export const campCapacity = (built: readonly BuildingId[], bunks = 0): number => BASE_CAPACITY + built.reduce((n, b) => n + (HOUSING[b] ?? 0), 0) + bunks * BUNK_ROOM;

/**
 * Les chantiers que le bâtisseur propose ou a faits : ce qui attend un autre
 * chantier n'apparaît qu'une run après qu'il est bâti (Save.builtAt).
 * Écart voulu (retour de test) : tout se voyait, « X requis », dès le début.
 */
export function buildingsShown(save: { built: readonly BuildingId[]; builtAt: Partial<Record<BuildingId, number>>; runs: number }): typeof BUILDINGS {
  const ready = (id: BuildingId) => save.built.includes(id) && (save.builtAt[id] ?? -1) < save.runs;
  return BUILDINGS.filter((b) => save.built.includes(b.id) || !b.needs || ready(b.needs));
}

/** Ce que rapporte chaque salle libérée en run, et un champion (main.ts). */
export const ROOM_RES: Record<'room' | 'boss', Cost> = {
  room: { wood: 1, stone: 1 },
  boss: { wood: 4, stone: 4, food: 4 },
};

/** Champ de cultures : Nourriture récoltée par salle franchie en run (main.ts). */
export const FIELD_FOOD = 1;
/** Carrière : Pierre taillée par salle franchie en run (main.ts). */
export const QUARRY_STONE = 1;
/** Verger : Baies cueillies par salle libérée en run (main.ts). */
export const ORCHARD_BAIES = 2;

export type CsId = 'surf' | 'cut' | 'strength' | 'rock-smash';

/**
 * Capacités spéciales (GameManager.CS_CATALOG), à l'étude d'Alakazam. Surf :
 * sans elle, l'eau du Repaire est un mur, et l'île du lac reste hors
 * d'atteinte. Coupe, Éclate-Roc et Force (pousser un gros rocher) lèvent les obstacles
 * qui gardent les coffres de run (run/chests.ts).
 */
export const CS_LIST: readonly { id: CsId; name: string; price: number; desc: string; ready: boolean; icon: string }[] = [
  { id: 'surf', name: 'Surf', price: 250, desc: 'Nager dans l’eau, au Repaire comme en run.', ready: true, icon: 'machine_WATER' },
  { id: 'cut', name: 'Coupe', price: 200, desc: 'Coupe les arbustes qui gardent des coffres, et ouvre la route de la Forêt à l’Automne.', ready: true, icon: 'machine_GRASS' },
  { id: 'rock-smash', name: 'Éclate-Roc', price: 180, desc: 'Brise les rochers qui gardent des coffres, et ouvre la route du Marais au Volcan.', ready: true, icon: 'machine_FIGHTING' },
  { id: 'strength', name: 'Force', price: 220, desc: 'Pousse les gros rochers qui barrent des coffres, et ouvre la route de l’Automne à la Montagne glacée.', ready: true, icon: 'machine_NORMAL' },
];

/** Baisse du prix des CS par champion de biome battu, et plancher (fraction du prix). */
const CS_BADGE_DISCOUNT = 0.1;
const CS_PRICE_FLOOR = 0.5;

/**
 * Prix d'une CS au Repaire, selon les champions de biome déjà battus (`save.beaten`) :
 * −10 % par badge, jusqu'à moitié prix, arrondi à 10 Baies. Écart voulu (25 novembre 2026) :
 * Coupe, Éclate-Roc et Force gardent les routes de Pierre, Auguste et Olga, et la Route
 * Victoire attend leurs badges ; à plein prix (600 Baies les trois), un joueur qui a battu
 * tout ce qui lui est ouvert piétinait encore une run ou deux. Les badges qu'il a gagnés
 * rapprochent maintenant la suite : après cinq champions, les trois CS de route coûtent 300.
 */
// `badges` : champions de biome battus (ui/campscreen.ts les compte). Le catalogue n'importe pas
// data/champions : scripts/import-assets.ts le lit sous Node, qui ne résout pas les imports sans extension.
export function csPrice(price: number, badges: number): number {
  return Math.round((price * Math.max(CS_PRICE_FLOOR, 1 - CS_BADGE_DISCOUNT * badges)) / 10) * 10;
}

/**
 * Baies gagnées (CombatArena.gd) : boss, victoire finale, et consolation d'une défaite.
 * Écart voulu (retour de test : « on se fait de l'argent beaucoup trop facilement… une
 * run gagnée, j'avais déjà 2000 Baies ») : divisées par trois environ — le jeu donnait
 * 120 + 80 par acte au boss, 300 au Dresseur final et 500 + 30 par salle à la victoire.
 * Les arbres (run/berries.ts) et les coffres (run/chests.ts) donnent moins aussi ; les
 * exploits du carnet (meta/feats.ts) paient surtout en Éclats.
 */
export const BAIES = {
  boss: (act: number) => 40 + act * 25,
  finalBonus: 120,
  victory: (rooms: number) => 150 + rooms * 6,
  defeat: (rooms: number) => rooms * 4,
};
