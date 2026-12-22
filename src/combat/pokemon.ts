import { sfx } from '../audio/audio';
import { loadMove, type Move } from './moves';
import { currentWeather, type Fighter } from './damage';
import { GUTS, GUTS_MULT, NATURAL_CURE, SNIPER, SNIPER_CHANCE, WEATHER_SPEED, WEATHER_SPEED_CADENCE, WEATHER_SPEED_MOVE } from '../data/abilities';
import { growthOf, xpAt } from '../data/growth';
import { sheetOf } from '../data/bestiary';
import { fetchJson } from '../assets/json';

// Un Pokémon en combat : stats, PV et capacités équipées, comme
// PokemonInstance.gd. Les stats d'attaque et de défense sont les stats de
// base de l'espèce, sans effet du niveau (get_effective_* : base × bonus) ;
// seuls les PV en dépendent.

export type Status = 'burn' | 'poison' | 'paralysis' | 'freeze' | 'sleep';

/** StatusFx.gd:12-20 : durée (s) et part des PV max perdue à chaque tic. */
export const STATUS: Record<Status, { duration: number; dot: number; label: string; color: string }> = {
  burn: { duration: 7, dot: 0.045, label: 'BRÛ', color: '#ff8a3a' },
  poison: { duration: 8, dot: 0.06, label: 'PSN', color: '#b56ae0' },
  paralysis: { duration: 5, dot: 0, label: 'PAR', color: '#f5d63a' },
  freeze: { duration: 3, dot: 0, label: 'GEL', color: '#8fe3ff' },
  sleep: { duration: 3, dot: 0, label: 'DOR', color: '#9aa6c8' },
};
/** PokemonInstance._DOT_INTERVAL */
const DOT_INTERVAL = 0.9;

/**
 * Stats modifiables en combat. `acc` (précision) et `eva` (esquive) jouent
 * sur les chances de toucher ; `crit` ajoute (mult − 1) aux chances de
 * critique. Un multiplicateur < 1 est une baisse (Rugissement, Grimace…).
 */
export type BuffStat = 'atk' | 'def' | 'spd' | 'acc' | 'eva' | 'crit';
export const BUFF_LABEL: Record<BuffStat, string> = { atk: 'ATT', def: 'DÉF', spd: 'VIT', acc: 'PRÉC', eva: 'ESQ', crit: 'CRIT' };

/**
 * XP cumulée pour atteindre le niveau n : selon le groupe de croissance de
 * l'espèce (data/growth.ts) ; le jeu n'avait que la courbe cubique, n³.
 */
export const xpForLevel = (n: number, id = 0) => xpAt(growthOf(id), n);
/** GameManager.XP_MULTIPLIER : un K.O. rapporte niveau × 12 points. */
export const XP_MULTIPLIER = 12;

/** GameManager.BASE_TEAM_LEVEL : niveau de l'équipe en début de run. */
export const BASE_TEAM_LEVEL = 10;
const MOVE_SLOTS = 4;

interface PokemonJson {
  name_fr?: string;
  types?: string[];
  stats?: Record<string, number>;
  level_up_moves?: { level: number; name: string }[];
  learnable_moves?: string[];
}

export class Pokemon implements Fighter {
  hp: number;
  private baseCrit = 0;
  status: Status | null = null;
  statusTime = 0;
  private dotTimer = 0;
  /**
   * Bonus temporaires (chant d'un soutien, EnemyAI.apply_buff) : un nouveau
   * bonus sur la même stat rafraîchit la durée sans s'empiler.
   * Écarts voulus avec le jeu, où ATT et DÉF ne touchaient que la paire
   * physique et VIT rien du tout : ici ATT renforce aussi l'Atq. Spé, DÉF la
   * Déf. Spé, et VIT accélère le déplacement.
   */
  readonly buffs = new Map<BuffStat, { mult: number; t: number }>();
  /** Temps (s) pendant lequel chaque coup est critique : l'esquive parfaite (Combat.perfectDodge). */
  sureCrit = 0;
  /**
   * Multiplicateurs permanents de la run (dons de statistique, PokemonInstance.*_mult) :
   * Attaque, Défense, Atq. Spé, Déf. Spé, Vitesse, portée, cadence ; et points
   * de critique et d'esquive ajoutés.
   */
  readonly mult = { atk: 1, def: 1, spAtk: 1, spDef: 1, speed: 1, range: 1, cooldown: 1, crit: 0, dodge: 0 };
  /**
   * Dons de statistique déjà portés par ce Pokémon, et à quelle rareté (BoonHooks.syncStats) : un
   * don de statistique vaut pour toute l'équipe, y compris un membre arrivé après (recrue, invité
   * qui revient) ; on n'applique à chacun que ce qui lui manque.
   */
  readonly boonRanks = new Map<string, number>();
  /** Augmente à chaque capacité apprise, remplacée ou renforcée : le HUD se reconstruit. */
  movesVersion = 0;
  /** Version des attaques où la base est déjà en tête (Combat.baseFirst). */
  baseSorted = -1;

  private constructor(
    readonly id: number,
    /** Nom de l'espèce, ou le surnom donné au Repaire (rename). */
    public name: string,
    public level: number,
    readonly types: readonly string[],
    private readonly baseAttack: number,
    private readonly baseDefense: number,
    private readonly baseSpAttack: number,
    private readonly baseSpDefense: number,
    private readonly baseSpeed: number,
    private readonly baseHp: number,
    readonly moves: Move[],
    /** Toutes les capacités que l'espèce peut apprendre (PokemonData.learnable_moves). */
    readonly learnable: ReadonlySet<string>,
    /** Capacités apprises en montant de niveau (PokemonData.level_up_moves), pour les niveaux suivants. */
    private readonly levelUpMoves: readonly { level: number; name: string }[],
  ) {
    this.hp = this.maxHp;
    this.xp = xpForLevel(level, id);
  }

  /** Vrai si `name` est un surnom : il passe à la forme évoluée. */
  nicknamed = false;

  /** Donne un surnom (vide : il garde le nom de son espèce). */
  rename(nick: string | undefined): void {
    if (!nick) return;
    this.name = nick;
    this.nicknamed = true;
  }

  /** Expérience cumulée (PokemonInstance.current_xp). */
  xp: number;
  /** Multiplicateur de PV max de la run (Masse, Carapace, Vol d'Ombre) : il survit aux montées de niveau. */
  private hpMult = 1;

  /** PokemonInstance._calc_max_hp, × le multiplicateur de la run. */
  get maxHp(): number {
    return Math.max(10, Math.floor(Math.floor((2 * this.baseHp * this.level) / 100 + this.level + 10) * this.hpMult));
  }

  /** Part de la barre d'XP vers le niveau suivant (0..1). */
  get xpRatio(): number {
    const from = xpForLevel(this.level, this.id);
    const to = xpForLevel(this.level + 1, this.id);
    return Math.max(0, Math.min(1, (this.xp - from) / Math.max(1, to - from)));
  }

  /**
   * PokemonInstance.add_xp : monte de niveau tant que l'XP dépasse le seuil du niveau suivant. Les PV
   * gardent leur proportion, et les capacités du nouveau niveau rejoignent les
   * emplacements libres (check_new_moves). Rend les niveaux gagnés.
   */
  async addXp(amount: number): Promise<number> {
    this.xp += amount;
    let gained = 0;
    while (this.xp >= xpForLevel(this.level + 1, this.id)) {
      const ratio = this.hp / this.maxHp;
      this.level++;
      this.hp = Math.max(1, Math.round(ratio * this.maxHp));
      gained++;
      for (const m of this.levelUpMoves.filter((x) => x.level === this.level)) {
        if (this.moves.length >= MOVE_SLOTS || this.moves.some((x) => x.api === m.name)) continue;
        const move = await loadMove(m.name, m.level);
        if (move && this.moves.length < MOVE_SLOTS) this.moves.push(move);
      }
    }
    if (gained) this.movesVersion++;
    return gained;
  }

  /**
   * Reprend l'état de run de la forme précédente (PokemonInstance.evolve_to) :
   * dons, objet tenu, bonus en cours et attaques. L'XP garde sa proportion
   * dans le niveau (la courbe dépend de l'espèce) ; PV pleins, statut levé.
   * Le niveau aussi : la forme a été chargée avant l'échange, et l'ancienne a
   * pu en gagner d'autres pendant ce temps.
   */
  inherit(prev: Pokemon): void {
    // Un surnom survit à l'évolution, comme dans les jeux principaux.
    if (prev.nicknamed) this.rename(prev.name);
    this.level = prev.level;
    Object.assign(this.mult, prev.mult);
    for (const [id, r] of prev.boonRanks) this.boonRanks.set(id, r);
    this.hpMult = prev.hpMult;
    this.baseCrit = prev.baseCrit;
    for (const [stat, b] of prev.buffs) this.buffs.set(stat, { ...b });
    this.moves.splice(0, this.moves.length, ...prev.moves);
    this.movesVersion = prev.movesVersion + 1;
    const from = xpForLevel(this.level, this.id);
    this.xp = from + prev.xpRatio * (xpForLevel(this.level + 1, this.id) - from);
    this.hp = this.maxHp;
  }

  buff(stat: BuffStat): number {
    return this.buffs.get(stat)?.mult ?? 1;
  }

  get critChance(): number {
    // Esquive parfaite (Combat.perfectDodge) : critique assuré, au-delà du plafond de 60 %.
    if (this.sureCrit > 0) return 1;
    return Math.min(0.6, this.baseCrit + this.mult.crit + this.buff('crit') - 1 + (SNIPER.has(this.id) ? SNIPER_CHANCE : 0));
  }

  /** Chance d'esquiver un coup (Reflet…), plafonnée à 50 % comme PokemonInstance._DODGE_CAP. */
  get dodgeChance(): number {
    return Math.min(0.5, this.mult.dodge + this.buff('eva') - 1);
  }

  /** Stat de Vitesse (elle règle la cadence des capacités). */
  get speed(): number {
    return Math.floor(this.baseSpeed * this.mult.speed * (this.weatherSpeed ? WEATHER_SPEED_CADENCE : 1));
  }

  /** Chlorophylle, Glissade, Baigne Sable, Chasse-Neige : son temps souffle sur la salle. */
  get weatherSpeed(): boolean {
    const w = WEATHER_SPEED[this.id];
    return !!w && w.weather === currentWeather();
  }

  /** PV max imposés (jeu en ligne : ceux que l'hôte ou l'invité a calculés chez lui), PV courants inchangés. */
  fitMaxHp(n: number): void {
    const cur = this.maxHp;
    if (cur > 0 && n > 0 && cur !== n) this.hpMult *= n / cur;
  }

  /** PokemonInstance.apply_hp_boost : les PV gagnés en max le sont aussi en PV courants. */
  boostMaxHp(factor: number): void {
    const before = this.maxHp;
    this.hpMult *= factor;
    this.hp = Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - before));
  }

  /** Chance qu'un coup de ce Pokémon rate (Jet de Sable, Brouillard…). */
  get missChance(): number {
    return 1 - this.buff('acc');
  }

  heal(pct: number): number {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + Math.max(1, Math.floor(this.maxHp * pct)));
    return this.hp - before;
  }

  /** Sa spécialité, selon son espèce : l'attaque spéciale, ou l'attaque physique (à égalité, physique). */
  get specialist(): 'physical' | 'special' {
    return this.baseSpAttack > this.baseAttack ? 'special' : 'physical';
  }

  get attack(): number {
    // Cran : le statut qui l'accable l'enrage (gel et sommeil l'empêchent de toute façon d'attaquer).
    const guts = this.status && GUTS.has(this.id) ? GUTS_MULT : 1;
    return Math.floor(this.baseAttack * this.mult.atk * this.buff('atk') * guts);
  }
  get spAttack(): number {
    return Math.floor(this.baseSpAttack * this.mult.spAtk * this.buff('atk'));
  }
  get defense(): number {
    return Math.floor(this.baseDefense * this.mult.def * this.buff('def'));
  }
  get spDefense(): number {
    return Math.floor(this.baseSpDefense * this.mult.spDef * this.buff('def'));
  }

  applyBuff(stat: BuffStat, mult: number, duration: number): void {
    this.buffs.set(stat, { mult, t: duration });
  }

  tickBuffs(dt: number): void {
    this.sureCrit = Math.max(0, this.sureCrit - dt);
    for (const [stat, b] of this.buffs) {
      b.t -= dt;
      if (b.t <= 0) this.buffs.delete(stat);
    }
  }

  get fainted(): boolean {
    return this.hp <= 0;
  }

  /** Gelé ou endormi : ni déplacement ni attaque. */
  get canAct(): boolean {
    return this.status !== 'freeze' && this.status !== 'sleep';
  }

  /** Paralysie : vitesse de moitié ; bonus de VIT (soutien, Célérité). */
  get speedMult(): number {
    return (this.status === 'paralysis' ? 0.5 : 1) * this.buff('spd') * this.mult.speed * (this.weatherSpeed ? WEATHER_SPEED_MOVE : 1);
  }

  /** Un statut actif n'est jamais écrasé (PokemonInstance.apply_status). `duration` : allongée par un don. */
  applyStatus(kind: Status, duration: number = STATUS[kind].duration): boolean {
    if (this.status || this.fainted) return false;
    // Écart voulu : le son de l'animation du statut dans les jeux (StatusFx du jeu Godot était muet).
    sfx(kind);
    this.status = kind;
    this.statusTime = duration;
    this.dotTimer = 0;
    return true;
  }

  /** Avance le statut ; rend les dégâts du tic (brûlure, poison), 0 sinon. */
  tickStatus(dt: number): number {
    if (!this.status) return 0;
    // Médic Nature : le statut s'use deux fois plus vite (les dégâts de poison ou de brûlure aussi s'arrêtent plus tôt).
    this.statusTime -= NATURAL_CURE.has(this.id) ? dt * 2 : dt;
    if (this.statusTime <= 0) {
      this.status = null;
      return 0;
    }
    const dot = STATUS[this.status].dot;
    if (!dot) return 0;
    this.dotTimer += dt;
    if (this.dotTimer < DOT_INTERVAL) return 0;
    this.dotTimer -= DOT_INTERVAL;
    const dmg = Math.max(1, Math.floor(this.maxHp * dot));
    this.hp = Math.max(0, this.hp - dmg);
    return dmg;
  }

  /**
   * Charge la fiche de l'espèce et équipe le jeu de capacités par défaut.
   * `withMoves` : faux pour les sauvages, dont les fiches de capacités ne sont pas embarquées.
   */
  /**
   * Les `count` attaques offensives les plus fortes qu'il a apprises jusqu'à son niveau (celles de
   * son type comptées ×1,5) : le jeu d'un Pokémon de champion. Le kit par défaut garde les plus
   * faibles d'abord (pensé pour les sauvages) : Léviator n'avait que Ligotage, Frénésie, Siphon et
   * Charge (retour de test du 17 novembre 2026 : « le Léviator, toujours aussi inactif »).
   */
  async strongestMoves(count = MOVE_SLOTS): Promise<Move[]> {
    const names = [...new Set(this.levelUpMoves.filter((m) => m.level <= this.level).map((m) => m.name))];
    const all = (await Promise.all(names.map((n) => loadMove(n)))).filter((m): m is Move => !!m && m.power > 0);
    const score = (m: Move) => m.power * (this.types.includes(m.type) ? 1.5 : 1);
    return all.sort((x, y) => score(y) - score(x)).slice(0, count);
  }

  static async load(id: number, level: number = BASE_TEAM_LEVEL, withMoves = true): Promise<Pokemon> {
    const d: PokemonJson = (await fetchJson<PokemonJson>(`/game/data/pokeapi/pokemon/${id}.json`)) ?? {};
    const s = d.stats ?? {};
    // Attaques imposées par le bestiaire (page de config), sinon celles apprises jusqu'au niveau.
    const imposed = withMoves ? sheetOf(id)?.moves : undefined;
    const learned = imposed?.length
      ? imposed.map((name) => ({ name, level: d.level_up_moves?.find((m) => m.name === name)?.level ?? 1 }))
      : withMoves
        ? (d.level_up_moves ?? []).filter((m) => m.level <= level)
        : [];
    const moves = (await Promise.all(learned.map((m) => loadMove(m.name, m.level)))).filter((m): m is Move => !!m);
    return new Pokemon(
      id,
      d.name_fr ?? `#${id}`,
      level,
      d.types?.length ? d.types : ['normal'],
      s.attack ?? 50,
      s.defense ?? 50,
      s['special-attack'] ?? 50,
      s['special-defense'] ?? 50,
      s.speed ?? 50,
      s.hp ?? 50,
      imposed?.length ? moves.slice(0, MOVE_SLOTS) : defaultLoadout(moves),
      new Set(d.learnable_moves ?? []),
      withMoves ? (d.level_up_moves ?? []) : [],
    );
  }
}

/**
 * GameManager.default_loadout : les attaques offensives d'abord, les plus
 * faibles en tête, puis le statut. Sans ça, un kit de départ fait de
 * Rugissement et de Charme laissait le Pokémon incapable d'attaquer.
 */
function defaultLoadout(moves: Move[]): Move[] {
  const unique = [...new Map(moves.map((m) => [m.api, m])).values()];
  unique.sort((a, b) => {
    if (a.power > 0 !== b.power > 0) return a.power > 0 ? -1 : 1;
    if (a.power === b.power) return a.api < b.api ? -1 : 1;
    return a.power - b.power;
  });
  return unique.slice(0, MOVE_SLOTS);
}
