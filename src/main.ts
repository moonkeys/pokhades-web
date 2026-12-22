// Polices de l'interface (DA « Tag sacré », src/ui/da.css), embarquées : aucun appel réseau en jeu.
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/500-italic.css';
import '@fontsource/rubik/700.css';
import '@fontsource/rubik/900.css';
import '@fontsource/bebas-neue';
import '@fontsource/permanent-marker';
import '@fontsource/bangers';
import { audio, cry, sfx } from './audio/audio';
import { MUSIC, type MusicId } from './audio/sounds';
import { buildAtlas } from './assets/atlas';
import { useFuryAtlas } from './combat/fury';
import { PLAYER_ACTIONS, WILD_ACTIONS, artUrl, loadImage, loadInfo, loadSheet } from './assets/pmd';
import { sheetIdOf } from './data/forms';
import { megaById, megaFormsOf, type MegaForm } from './data/megas';
import { ACE_MOVES, TWISTS, ELITE_DEFEAT, FINAL_BOSS_DEFEAT, FINAL_BOSS_INTRO, MASTER_DEFEAT, type Champion } from './data/champions';
import { Trainer } from './entities/trainer';
import { MERC_RETAINER, Shop } from './run/shop';
import { Camp, CAMP_SEED, campPockets, STATIONS, stationId, type Station } from './run/camp';
import { inValley, MOUNTAIN_SKY, valleyOpen, valleyZone } from './run/valley';
import { clock as trialClock, DojoTrial } from './run/dojotrial';
import { drawGate } from './run/ghosttrial';
import { drawPointer, drawTalk } from './render/marker';
import { MiningScreen } from './ui/mining';
import { DIGS, FOSSILS, SEAMS, TREASURES, type SeamKind } from './data/mining';
import { Eruption, ERUPTION_TIME } from './run/eruption';
import { GhostTrial, SOULS_MIN } from './run/ghosttrial';
import { Flock } from './run/flock';
import { Railway } from './run/railway';
import { HabitatTrial, inRoom } from './run/habitattrial';
import { CIRCUITS, drawTrack, START, lapOf, trackOf } from './run/circuits';
import { RACE_ITEMS, startGate, startLine, warmRace, type RaceResult } from './run/trials/race';
import { CampScreen, lureable, lureVisitor, movePool, teamWeight, type CampCtx } from './ui/campscreen';
import { NetBadge } from './ui/netbadge';
import { BAIES, FIELD_FOOD, ORCHARD_BAIES, QUARRY_STONE, RESOURCES, RESOURCE_IDS, ROOM_RES, SHARDS, UPGRADES, applyHeld, canAfford, heldItem, teamSlots, type ResourceId } from './meta/catalog';
import { addMon, capacity, exile, grantAlly, grantChampion, isFull, isShiny, level, loadSave, markSeen, onSaveWritten, monName, ownedSpecies, ownsSpecies, recordDefeat, resetSave, roster, shinyRecruit, speciesOf, startLevel, welcomeMon, writeSave } from './meta/save';
import { baseOf, canBeShiny, rollShiny } from './meta/shiny';
import { applyTraits, natureText } from './meta/mons';
import { quest, questEvent, type QuestEvent, contractEvent, contractText } from './meta/quests';
import { leagueOpen, noteBoon, readyFeats } from './meta/feats';
import { busy, mission, rewardText, tick as tickMissions } from './meta/missions';
import { MATERIALS, NECTARS, NECTAR_ROOMS, materialName, nectarFor, tickCraft } from './meta/crafting';
import { HABITATS, HUTS_MAX, HUT_ROOM, hutCount, hutPrice, isHabitat, typesOf, type PokeType } from './meta/habitats';
import { campNews, fresh as freshNews, markSeen as markNewsSeen } from './meta/news';
import { BossPreview } from './ui/bosspreview';
import { RunSummary } from './ui/runsummary';
import { SettingsMenu, type LeaveOffer } from './ui/settingsmenu';
import { RunStats } from './meta/runstats';
import { Dialogue, type Speaker } from './ui/dialogue';
import { Combat, DEATH_TIME, SLOWMO_SCALE } from './combat/combat';
import { CompanionBrain } from './combat/companion';
import { EnemyBrain } from './combat/enemy';
import { BOONS, DONORS, RARITY_COLOR, RARITY_NAME, STAT_BOONS, SUMMON_RANKS, ULT_MAX, type BoonOffer, type DonorId } from './combat/boons';
import { loadMove, tune, type Move } from './combat/moves';
import { BASE_TEAM_LEVEL, Pokemon, xpForLevel } from './combat/pokemon';
import { typeMates } from './data/trainers';
import { escortPreviousOf } from './data/evolutions';
import { STEP, startLoop } from './core/loop';
import { Rng } from './core/rng';
import { CAMP_NPCS, ISLAND_NPCS, MERC_POOLS, SWIMMERS, TRIAL_NPCS, type BiomeId } from './data/species';
import { TRIAL_SHEETS, type HabitatGame } from './data/trials';
import { evolutionChoices, evolutionOf, regionalEvolution, evolutionsOf, evolvedStart } from './data/evolutions';
import { Actor, dirFromVector } from './entities/actor';
import { Input } from './input/input';
import { actionOf } from './input/bindings';
import { CombatFx, typeColor } from './render/combatfx';
import { FieldFx } from './render/fieldfx';
import { Footprints } from './render/footprints';
import { Particles } from './render/particles';
import { WEATHERS, rollWeather, type WeatherId } from './world/weather';
import { setWeather } from './combat/damage';
import { Renderer } from './render/renderer';
import { isTouch, TouchControls } from './input/touch';
import { RoomDirector } from './run/room';
import { BerryGrove } from './run/berries';
import { Hazards } from './run/hazards';
import { CaveDirector } from './run/cave';
import { ChestSite } from './run/chests';
import { Merchant } from './run/merchant';
import { TowerLanding } from './run/landing';
import { SPRING_HEAL, SPRING_NPC, Spring } from './run/spring';
import { Altar } from './run/altar';
import { Dojo } from './run/dojo';
import { PENSION_LEVELS, PENSION_NPC, Pension } from './run/pension';
import { Residents } from './run/residents';
import { MAX_ERRANDS, ROOM_AT, claimErrand, errandDone, errandEvent, errandOf, rewardLines, rewardOf, rollErrand } from './meta/errands';
import { INTIMIDATE, INTIMIDATE_MULT, INTIMIDATE_RANGE, INTIMIDATE_TIME, WEATHER_ABILITIES } from './data/abilities';
import { evolveMove, rollSkillOffer, upgradeMove, type SkillOffer } from './run/rewards';
import {
  RULE_FAST_COOLDOWN,
  RULE_FAST_SPEED,
  RULE_GIANT_HP,
  RULE_GIANT_SIZE,
  RULE_GIANT_SPEED,
  RULE_IRON_DEF,
  TEMPLE_REST_HEAL,
  TOWER_EGG_XP,
  TOWER_POTIONS_MAX,
  TOWER_POTIONS_START,
  TOWER_POTION_HEAL,
  TOWER_POTION_WAIT,
  TOWER_RECRUIT_OFFER,
  applyTowerItem,
  claimFloorBoss,
  drawTowerItems,
  drawTowerRules,
  noteTemple,
  noteTempleFloor,
  shuffleFloors,
  templeReward,
  towerItem,
  towerRule,
  type TowerItem,
  type TowerItemId,
  type TowerRuleId,
} from './meta/temple';
import { COMBATS_PER_ACT, CURSES, LEAGUE_MASTER, ROOMS_PER_ACT, Run } from './run/run';
import { Hud } from './ui/hud';
import { loadOptions, saveOptions, type Options } from './ui/options';
import { Panel } from './ui/panel';
import { Journal, type CampPlan } from './ui/journal';
import { readInvite } from './net/invite';
import { lockPage } from './ui/lockdown';
import { EvolutionScreen } from './ui/evolutionscreen';
import { RewardScreen } from './ui/rewardscreen';
import { RunHud } from './ui/runhud';
import { RecruitScreen } from './ui/recruitscreen';
import { SwapScreen } from './ui/swapscreen';
import { TalkScreen } from './ui/talkscreen';
import { TrialCard } from './ui/trialcard';
import { TrainScreen } from './ui/trainscreen';
import { StarterScreen } from './ui/starterscreen';
import { QuizScreen, STARTER_NATURE } from './ui/quizscreen';
import { TitleScreen } from './ui/titlescreen';
import { AccountScreen } from './ui/accountscreen';
import { cloudBoot, cloudStatus, onCloudChange, reportError, startCloud } from './net/cloud';
import { PATCH_NOTES } from './data/patchnotes';
import { StatSheet, type SheetEntry } from './ui/statsheet';
import { BIOME_COLOR, BIOME_ORDER, BIOMES, REPAIRE, type Ambiance } from './world/biomes';
import { generate, landReachable, type WorldMap, type WorldObject } from './world/generate';
import type { LayoutId } from './world/layouts';
import { generateCave } from './world/cave';
import { decorateArena, decorateTemple, craterRoom, dojoRoom, underRoom } from './world/arena';
import { DARK_SIDE, fieldRoom, hutRoom, mineRoom, plantRoom, rockRoom, skyRoom, tentRoom, tombRoom } from './world/trialrooms';
import { HUTS, HUT_FLOOR, TENTS } from './world/huts';
import { HOUSES } from './world/houses';
import { Visit } from './run/visit';
import { blit, drawIcon } from './run/trials/kit';
import { CAVE, CHEST, CHEST_OPEN, FIELD_FX, SURF, TILE } from './world/tiles';
import { net, type HostMsg, type Loadout, type RemotePick, type RemoteUi, type WorldKey } from './net/net';
import { ClientField, NetIds, snapActor } from './net/sync';
import { DrawRecorder, ImageBank, replay, type Cmd } from './net/drawrec';

// Prototype 2D : le Repaire entre deux runs (HubWorld.gd), et une run de
// Pokhades (RunManager.gd). Au Repaire, on compose l'équipe, on achète CT,
// améliorations et objets tenus en Baies, puis Dracolosse nous envoie en run :
// 4 actes de 5 combats, une boutique et un boss ; dans chaque salle, des
// vagues de sauvages qui attaquent selon leur archétype (EnemyAI.gd), puis des
// portes qui annoncent la récompense de la salle suivante. Défaite ou
// victoire, on rentre au Repaire avec les Baies gagnées. Le panneau garde les
// réglages de rendu, et peut forcer le biome de toute la run.

// La page de config (config.html) a enregistré le bestiaire : on recharge pour prendre la nouvelle faune.
import.meta.hot?.on('bestiary:changed', () => location.reload());

/**
 * Portée des coups au dojo (cases), élèves et maître compris : retour du 18 décembre 2026, « il faut vraiment être au corps
 * à corps, ou sinon mettre un rayon d'action très petit ». Deux Pokémon qui se touchent sont à 0,9 case l'un de l'autre.
 */
const DOJO_REACH = 1.7;
/** Rayon de la capsule au sol : deux Pokémon plus proches que 2 × ce rayon s'écartent. */
/** Au Repaire, les charges de dash reviennent quatre fois plus vite (Actor.dashRate). */
const HUB_DASH_RATE = 4;
/** Pendant un jeu du vallon (HabitatTrial). */
const TRIAL_DASH_RATE = 2.5;
const BODY_RADIUS = 0.45;
/** Défaite : « DÉFAITE... » puis nouvelle run (CombatArena._game_over attend 2,5 s). */
const DEFEAT_TIME = 2.5;
/** Un membre tombé : sa chute se joue avant que le suivant entre (s). */
const KO_RELAY = 0.8;
/** Un membre tombé qui porte un Rappel se relève une fois sa chute amorcée (s), avant que le suivant n'entre. */
const REVIVE_AT = 0.45;
/** Victoire sur le dresseur final : 4 s avant de repartir (CombatArena._run_victory). */
const VICTORY_TIME = 4;
/**
 * Champion et as : multiplicateurs d'attaque (physique et spéciale), de
 * défense (idem) et de PV par barre. Écarts voulus avec le jeu, qui ne
 * relevait ni les PV ni les stats spéciales — un as tireur ne profitait pas de
 * son bonus — et qui pensait le boss pour un Pokémon seul : à quatre, il
 * tombait trop vite (retour de test). D'où aussi BOSS_HP_PER_MEMBER, +30 % de
 * PV par membre de l'équipe au-delà du premier.
 */
const BOSS_BOOST = {
  champion: { atk: 1.15, def: 1.1, hp: 1.4 },
  boss: { atk: 1.45, def: 1.3, hp: 1.8 },
};
const BOSS_HP_PER_MEMBER = 0.45;
/** Attaques d'un Pokémon de champion (hors as) : ses plus fortes, tirées à chaque coup. */
const CHAMPION_MON_MOVES = 6;
/**
 * Retour de test du 17 novembre 2026 (« à six, on les éclate tous d'un coup ») : +45 % de PV par
 * membre au lieu de +30 %, +5 % d'attaque par membre au-delà du premier, et une barre de plus aux
 * Pokémon du champion dès quatre membres (main.ts, spawnEnemy).
 */
const BOSS_ATK_PER_MEMBER = 0.05;
/** Au-delà de trois membres, chaque membre en plus ajoute ceci à l'attaque du champion. */
const BOSS_ATK_PER_BIG_MEMBER = 0.15;
/**
 * Retour du 27 novembre 2026 (« à six Pokémon, on roule sur le boss ; le jeu est trop facile à
 * six ») : au banc, une équipe de six finissait le boss de l'acte 2 en 54 s, la plupart des membres
 * à 100 % de PV. Les PV en plus allongeaient le combat sans le rendre dangereux : les coups du
 * champion se répartissent sur six cibles. Au-delà de trois membres (la taille pour laquelle les
 * champions sont réglés : une équipe de trois ne change pas), l'attaque du champion monte de +15 %
 * par membre (+5 % avant : ×1,55 à six au lieu de ×1,25), et les sauvages suivent aussi l'équipe
 * (WILD_BASE_TEAM).
 */
const WILD_HP_PER_MEMBER = 0.35;
const WILD_ATK_PER_MEMBER = 0.1;
/**
 * À partir de quelle taille d'équipe les sauvages se renforcent : au banc (salle 21, acte 3), seul
 * on perdait une fois sur deux, à trois on finissait à 90 % de PV, à six à 100 %. Dès le
 * troisième membre, d'abord (PV +20 % par membre). Retour de partie du 12 décembre 2026 (« dès que
 * tu as 2 Pokémon, le jeu est trop facile ») : dès le deuxième, et +35 % de PV par membre : à deux
 * PV ×1,35 et attaque ×1,1, à trois ×1,7, à six ×2,75 et attaque ×1,5 (ENEMY_HP_BY_ACT en plus).
 */
const WILD_BASE_TEAM = 1;
/**
 * PV des ennemis de la run, selon l'acte (12 décembre 2026, « il faudrait que les Pokémon adverses
 * aient plus de vie […] que les combats soient plus longs ») : des combats plus longs, avec moins de
 * sauvages par salle (room.ts, ROOM_CROWD). Les Pokémon de champion et l'as n'en prennent que la
 * moitié (×1,3 à ×1,5) : ils sont réglés à part, barre par barre (BOSS_BOOST, FIRST_ACE_HP). Pas
 * dans la tour du temple, qui a ses propres paliers.
 */
const ENEMY_HP_BY_ACT = [1.6, 1.8, 2, 2] as const;
/**
 * Puissance la plus forte des attaques de l'as (ACE_MOVES), par acte ; au-delà, son jeu entier.
 * Run d'équilibrage du 20 novembre 2026 : au premier acte, l'Écrémeuh de Blanche (niv. 21) gardait
 * Damoclès (120) et Séisme (100) ; un Damoclès ôtait 80 % des PV d'un Carabaffe niv. 19, et une
 * équipe de trois, pleine de vie, tombait en vingt secondes en ne lui prenant que deux barres.
 * Ses Pokémon de champion, eux, prennent leurs attaques apprises jusqu'à leur niveau : rien à brider.
 */
const ACE_POWER_CAP = [70, 90];
/**
 * Attaque de l'as au premier acte, × ce facteur (×1,45 → ×1,16). Même run : plafonnée à Coup d'Boule
 * (70), l'Écrémeuh ôtait encore 25 à 34 PV sur 45 d'un coup ; le pilote de test lui laissait trois
 * barres sur cinq, quand il menait le Raichu de Major Bob, au deuxième acte, à sa dernière.
 */
const FIRST_ACE_ATK = 0.8;
/**
 * PV de chaque barre de l'as au premier acte, × ce facteur. Même run : 239 PV par barre (1 195 pour
 * cinq), et les attaques de départ d'une équipe niv. 19 (Écume, Éclair, Charge) ne lui ôtaient que
 * 4 à 7 PV contre sa Défense ×1,3 — deux cents coups à porter, à mi-vie à chaque riposte.
 */
const FIRST_ACE_HP = 0.5;
/**
 * La part d'un chevauchement qu'un habitant du Repaire repousse à chaque pas (main.ts, separate ; ailleurs,
 * tout) : moins que ce qu'on marche. Retour du joueur (13 décembre 2026) : « il y a plein d'endroits où on
 * peut pas marcher dessus […] c'est très handicapant » : un dormeur barrait son tapis, deux flâneurs une
 * passerelle.
 */
const CAMP_SHOVE = 0.05;
/**
 * Le duel contre le visiteur d'une urne du vallon (startDuel) : niveaux au-dessus de la moyenne de
 * l'équipe, barres de PV, rayon de l'arène au départ et une fois resserrée (cases), distance où l'on
 * abandonne.
 */
const DUEL_LEVELS = 2;
const DUEL_BARS = 2;
const DUEL_ARENA = [7.5, 4.5] as const;
const DUEL_LEAVE = 12;

async function boot(): Promise<void> {
  // Sauvegarde en ligne (net/cloud.ts) : la partie du compte se récupère pendant que les images
  // se chargent ; on ne l'attend qu'au moment de lire la sauvegarde, quelques secondes au plus.
  const cloudReady = cloudBoot();
  const canvas = document.getElementById('screen') as HTMLCanvasElement;
  const loading = document.getElementById('loading')!;
  const [tileset, surf, fieldSheet] = await Promise.all([
    loadImage('/game/assets/tilesets/tileset%20pokemon.png'),
    loadImage(SURF.url),
    // Effet de pas : le prototype reste jouable si la planche manque.
    loadImage(FIELD_FX.url).catch(() => null),
  ]);
  const atlas = await buildAtlas(tileset);
  // Les stalagmites des pics de la fureur du gardien se dessinent depuis l'atlas (combat/fury.ts).
  useFuryAtlas(atlas);
  loading.remove();

  const opts: Options = loadOptions();
  audio.setVolumes(opts);
  audio.preload();
  /** Progression permanente (Baies, équipe, CT, améliorations, objets) : src/meta/save.ts. */
  await cloudReady;
  const save = loadSave();
  // Chaque écriture de la sauvegarde part ensuite en ligne (si le joueur a un compte).
  startCloud(onSaveWritten);
  // Les erreurs du jeu partent au journal du tableau de bord (supabase/admin.sql, report_error) :
  // le message, le début de la pile et la version (la dernière note de version). Cinq au plus
  // par page, une même erreur une seule fois (net/cloud.ts).
  const version = PATCH_NOTES[0]?.id ?? '?';
  addEventListener('error', (e) => {
    const err = e.error as Error | undefined;
    reportError(err?.message ?? e.message ?? '?', err?.stack ?? `${e.filename}:${e.lineno}:${e.colno}`, version);
  });
  addEventListener('unhandledrejection', (e) => {
    const r = e.reason as Error | undefined;
    reportError(r?.message ?? String(e.reason), r?.stack ?? '', version);
  });
  const renderer = new Renderer(canvas, atlas, surf, fieldSheet);
  // ?debug : le menu principal sauté et l'objet `window.pokhades` exposé, pour les tests automatisés. Réservé au
  // serveur de dev : dans le jeu publié, le paramètre ne fait rien (retour de test : « les gens vont faire n'importe quoi »).
  const DEBUG = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');
  lockPage();
  const input = new Input();
  // Téléphone ou tablette : stick et boutons à l'écran, et le panneau de test replié.
  if (isTouch()) {
    new TouchControls(input);
    document.getElementById('panel')!.classList.add('hidden');
  }
  const particles = new Particles();
  // Météo de la salle (world/weather.ts) : ses particules ont leur couche, par-dessus celles du biome.
  const skyParticles = new Particles();
  let roomWeather: WeatherId = 'clear';
  /** Le ciel de la dernière salle à ciel libre, même éclairci depuis : le suivant en découle (rollWeather). */
  let lastSky: WeatherId = 'clear';
  /** La météo qui règne là où l'on est : celle de la salle, sauf à la boutique, en grotte et au Repaire. */
  const weatherNow = (): WeatherId => (mode === 'run' && !cave.active ? roomWeather : 'clear');
  const footprints = new Footprints();
  const fieldFx = new FieldFx();
  const wildRng = new Rng(4242);
  const fx = new CombatFx(document.body);
  const combat = new Combat(fx);
  combat.shakeMult = opts.shake ? 1 : 0;
  const runHud = new RunHud(document.body);
  // Un clic sur un membre de l'équipe le fait jouer (pickMember, posé plus bas).
  const hud = new Hud(document.body, (i) => pickMember(i));
  const rewardScreen = new RewardScreen(document.body);
  const evolutionScreen = new EvolutionScreen(document.body);
  const statSheet = new StatSheet(document.body);
  /** Le plan du monde (panneau de l’arche) et le carnet des exploits (Xatu) : ui/journal.ts, meta/feats.ts. */
  const journal = new Journal(document.body, atlas);
  const recruitScreen = new RecruitScreen(document.body);
  const swapScreen = new SwapScreen(document.body);
  const talkScreen = new TalkScreen(document.body);
  const trialCard = new TrialCard(document.body);
  const mining = new MiningScreen(document.body);
  /** Les recrues qui attendent, chez Dracolosse (ui/recruitlist.ts). */
  const trainScreen = new TrainScreen(document.body);
  const starterScreen = new StarterScreen(document.body);
  const quizScreen = new QuizScreen(document.body);
  /** Le menu principal, au lancement (ui/titlescreen.ts) : montré plus bas, juste avant le premier enterCamp. */
  const titleScreen = new TitleScreen(document.body);
  // Créé après l'écran titre : leurs écouteurs clavier passent dans cet ordre, et le titre se
  // retire (sub) tant que le compte est ouvert par-dessus. La partie du compte remplace celle
  // d'ici : on recharge la page, toute la partie en mémoire en découle.
  const accountScreen = new AccountScreen(document.body, () => location.reload());
  /** Le conflit de sauvegarde a déjà été annoncé pendant la partie (une seule fois). */
  let conflictToldAt = 0;
  const dialogue = new Dialogue(document.body);
  /** Dresseur du champion, en salle de boss. */
  let trainer: Trainer | null = null;
  /** La bulle du champion au bord du terrain (ses répliques de phase), et son temps restant. */
  const trainerLayer = Object.assign(document.createElement('div'), { className: 'room-labels' });
  const trainerBubble = Object.assign(document.createElement('div'), { className: 'room-label shop-bubble' });
  trainerLayer.append(trainerBubble);
  document.body.append(trainerLayer);
  let trainerBubbleT = 0;
  /** Le champion vaincu disparaît dans ce délai (s), après sa dernière phrase ; ≤ 0 : rien en cours. */
  let trainerVanishT = 0;
  const CHAMPION_DEFEATS = ['Tch… Tu as gagné, cette fois.', 'Impressionnant… On se reverra !', 'Ta rébellion a du cran. Mais la Ligue est vaste.', 'Je me suis trompé sur ton compte…'];
  const trainerSay = (text: string) => {
    trainerBubble.textContent = text;
    trainerBubbleT = 3.5;
  };
  const bossPreview = new BossPreview(document.body);
  const runSummary = new RunSummary(document.body);
  /** Bilan de la run en cours (dégâts, K.O., Baies…), montré à sa fin. */
  const stats = new RunStats();
  /** La run qui s'achève est gagnée (le bilan le dit). */
  let runWon = false;
  const shop = new Shop(
    document.body,
    {
      message: (text) => runHud.message(text),
      team: () => team,
      earnBaies: (n) => {
        // Achetées par un invité (bourse commune) : elles vont dans sa sauvegarde, chez lui.
        if (uiTarget?.remote) return net.sendTo(uiTarget.remote, { t: 'loot', baies: n, text: `+${n} Baies` });
        // Achetées par l'hôte : pas partagées avec les invités (contrairement à `earn`).
        save.baies += n;
        runBaies += n;
        stats.baies += n;
        writeSave(save);
        runHud.notify({ title: 'Baies', text: 'Pour le Repaire', item: 'SITRUSBERRY', qty: `+${n}`, color: 'var(--yel)' });
      },
      giveRes: (res, n) => {
        // Achetées par un invité : pour son Repaire à lui.
        if (uiTarget?.remote) {
          net.sendTo(uiTarget.remote, { t: 'loot', res: { [res]: n }, text: `${RESOURCES[res].name} +${n}` });
          return true;
        }
        if (net.role === 'client' || !save.started) return false;
        save.resources[res] += n;
        writeSave(save);
        runHud.notify({ title: RESOURCES[res].name, text: 'Pour le Repaire', res, qty: `+${n}`, color: 'var(--yel)' });
        return true;
      },
      recruit: (id, level, x, y, price) => {
        // Mercenaire : un allié de run, jamais ranimé (TeamMember.run_ally), qui part de là où il se tenait.
        const m = newMember(id, x, y, level);
        m.runAlly = true;
        team.push(m);
        mercs.set(m, price);
      },
      // L'affiche s'ouvre chez qui l'étudie ; un invité la lit sur son propre écran… pas encore : on la saute.
      openPoster: () => !uiTarget && bossPreview.show(run.champion, run.isFinal || run.act === run.acts - 1, run.champion.team.map((_, w) => run.bossLevel(w, run.room + 1)), () => input.flush()),
      openMoves: (price, paid) => {
        const mons = teamMons();
        if (!mons.length) return;
        rewardScreen.showSkill(
          mons,
          Math.max(0, mons.indexOf(player.pokemon!)),
          skillOffers(null),
          (mon, move, replace) => {
            learnMove(mon, move, replace);
            paid();
            input.flush();
          },
          (mon, slot) => {
            strengthen(mon, slot);
            paid();
            input.flush();
          },
          () => input.flush(),
          price,
        );
      },
    },
    atlas,
  );
  const camp = new Camp(document.body, (station, arg) => talkTo(station, arg), atlas);
  // On part en passant l'arche du nord (retour de test : plus d'écran de départ). Comme cet
  // écran le faisait, une équipe trop lourde ne part pas, et chez un hôte, c'est lui qui part.
  camp.onLeave = () => {
    if (mode !== 'camp' || paused() || dialogue.open || !save.started) return;
    if (hostCamp) {
      runHud.notify({ title: 'Repaire de l’hôte', text: 'C’est l’hôte qui lance la run.', art: CAMP_NPCS.online, color: '#7ac0e8' });
      return;
    }
    void teamWeight(save).then((w) => {
      if (mode !== 'camp') return;
      if (w.total > w.cap) {
        sfx('buzzer');
        runHud.notify({ title: 'Trop lourd', text: `Poids d’équipe ${w.total} / ${w.cap} : allège l’équipe chez Porygon, ou monte le plafond chez Alakazam.`, art: CAMP_NPCS.start, color: 'var(--yel)' });
        player.y = player.prevY = player.y + 1;
        return;
      }
      sfx('doorEnter');
      startDeparture();
    });
  };
  // La tour du temple : on y entre par [E] devant sa porte, en haut de l'escalier de l'île, sans
  // parler à Roigada (retour du 7 décembre 2026 ; le 12 décembre, plus en marchant dessus : « je
  // marche et je rentre dans la tour. Super nul », Camp.atTemple). Mêmes refus que le bouton de son écran.
  camp.onTemple = () => {
    if (mode !== 'camp' || paused() || dialogue.open || !save.started) return;
    const why = hostCamp ? 'C’est le Repaire de l’hôte.' : templeBlocked();
    if (why) {
      sfx('buzzer');
      runHud.notify({ title: 'Tour du temple', text: why, art: ISLAND_NPCS.hermits[0], color: '#9fc4e8' });
      player.y = player.prevY = player.y + 1;
      return;
    }
    sfx('doorEnter');
    input.flush();
    newRun(true);
  };
  /**
   * L'urne d'un habitat du vallon (12 décembre 2026, retour du joueur : « une espèce d'encens spécial
   * qui peut permettre de faire venir des Pokémon dans ces zones ») : E y pose le nectar de Queulorior
   * qui attire le type de l'habitat (meta/crafting.ts, nectarFor). Son visiteur, un Pokémon de ce
   * type pas encore libéré, se choisit tout de suite et arrive en NECTAR_ROOMS salles franchies en
   * run ; il attend à côté de l'urne qu'on vienne lui parler (meetVisitor).
   */
  camp.onLure = (type) => {
    if (mode !== 'camp' || paused() || dialogue.open || hostCamp) return;
    const id = nectarFor(type);
    const home = HABITATS.find((h) => h.type === type);
    if (!id || !home) return sfx('buzzer');
    // L'urne répond toujours (14 décembre 2026, retour du joueur : « je fais E, ça passe rien »).
    const say = (title: string, text: string) => {
      sfx('buzzer');
      runHud.notify({ title, text, art: CAMP_NPCS.craft, color: 'var(--yel)' });
    };
    const lure = save.habitatLures[type];
    if (lure) return say(home.name, lure.left > 0 ? `Le nectar embaume déjà : encore ${lure.left} salle${lure.left > 1 ? 's' : ''} à franchir en run, et un Pokémon sera là.` : 'Ton visiteur est arrivé : il t’attend près de l’urne, va lui parler.');
    const stock = save.materials[id] ?? 0;
    void lureVisitor(save, id, type).then((visitor) => {
      if (save.habitatLures[type]) return;
      if (visitor === null) return say(home.name, 'Plus personne à attirer ici : tous les Pokémon de ce type t’ont déjà rejoint. Garde ton nectar pour une autre urne.');
      if (stock <= 0 || (save.materials[id] ?? 0) <= 0) return say('Urne vide', `Il faut un ${NECTARS[id].name} : Queulorior en prépare à l’atelier.`);
      save.materials[id]--;
      save.habitatLures[type] = { id, left: NECTAR_ROOMS, visitor };
      writeSave(save);
      sfx('buy');
      runHud.notify({ title: 'Nectar posé', text: `Son parfum se répand sur « ${home.name} » : un Pokémon viendra dans ${NECTAR_ROOMS} salles franchies en run.`, art: CAMP_NPCS.craft, color: 'var(--yel)' });
      // (Le camp se recompose : le flacon apparaît au pied de l'urne, l'invite change.)
      enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
    });
  };
  /**
   * Le départ en run : sous l'arche, le temps ralentit, le halo de l'arche (toujours là, camp.ts) s'embrase,
   * l'écran s'éteint, et la run commence. (Retour de test : le halo doit être « toujours présent sous
   * l'arche », pas apparaître autour du Pokémon au moment de partir.)
   */
  let departing: { t: number; x: number; y: number } | null = null;
  const DEPART_TIME = 1.5;
  /** Le temps file à cette allure pendant le départ. */
  const DEPART_SLOW = 0.3;
  const startDeparture = () => {
    if (departing) return;
    departing = { t: 0, x: player.x, y: player.y };
  };
  /** Le halo de l'arche suit le départ : de 0 à 1 sur toute sa durée (remis à 0 sitôt la run lancée). */
  const departGlow = () => (departing ? Math.min(1, departing.t / DEPART_TIME) : 0);
  const campScreen = new CampScreen(document.body);
  const netBadge = new NetBadge(document.body);
  combat.notify = (text) => runHud.message(text);
  /**
   * Un chromatique vaincu (meta/shiny.ts) : sa forme de base `species` attend au Repaire, chromatique,
   * sans jauge à remplir. En ligne, l'hôte l'envoie aussi à chacun de ses invités (message `shiny`),
   * qui le reçoivent dans leur propre sauvegarde par la même fonction (décidé le 7 décembre 2026 :
   * « chacun le sien » ; avant, l'invité voyait le chromatique mais n'en gardait rien).
   */
  const grantShiny = (species: number, origin: string) => {
    shinyRecruit(save, species, origin);
    writeSave(save);
    if (net.role === 'host' && net.inRun) net.broadcast({ t: 'shiny', species, origin });
    sfx('pkmnGet', -4);
    void loadInfo(species).then((i) =>
      runHud.notify({ title: origin === 'temple' ? `${i.name} chromatique !` : 'Un chromatique !', text: `${i.name} chromatique veut rejoindre la rébellion : Dracolosse te le présentera au Repaire.`, art: species, shiny: true, color: '#ffe680' }),
    );
  };
  /** Une espèce vient d'être débloquée : on la salue (CombatArena, « ★ X rejoint la rébellion ! »). */
  const welcome = (id: number, shiny = false, title = 'Débloqué') => {
    sfx('pkmnGet', -4);
    void loadInfo(id).then((i) => runHud.notify({ title, text: `${i.name}${shiny ? ' chromatique' : ''} rejoint la rébellion !`, art: id, shiny, color: 'var(--yel)' }));
  };
  // Chaque ennemi tombé en run compte pour son espèce, qui l'achève importe peu
  // (GameManager.record_defeat) ; le dixième d'une forme de base la débloque.
  combat.defeated = (e) => {
    // Le visiteur d'une urne, battu en duel au Repaire (startDuel) : il attend sa réponse.
    if (mode === 'camp' && duel && e === duel.foe) {
      const { arg } = duel;
      const l = save.habitatLures[HABITATS[arg - 1].type];
      duel = null;
      if (l) l.beaten = true;
      writeSave(save);
      sfx('pkmnGet', -4);
      setTimeout(() => {
        resetField();
        enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
        void meetVisitor(arg);
      }, 1400);
      return;
    }
    if (mode !== 'run') return;
    stats.kos++;
    if (recordDefeat(save, e.speciesId, run.biome)) {
      // Assez de fois libéré de sa Poké Ball : il veut rejoindre la rébellion, et attend au Repaire.
      sfx('pkmnGet', -4);
      void loadInfo(e.speciesId).then((i) => runHud.notify({ title: 'Une recrue !', text: `${i.name} veut rejoindre la rébellion : il t’attend au Repaire.`, art: e.speciesId, color: 'var(--yel)' }));
    }
    // Un chromatique vaincu (meta/shiny.ts) : sa forme de base attend au Repaire, chromatique, sans
    // jauge à remplir. Le légendaire chromatique du temple, lui, rejoint à la fin de son étage
    // (templeFloorDone) : vaincu ici, il n'a pas encore « gagné » l'étage.
    if (e.shiny && e.role === 'wild') grantShiny(baseOf(e.speciesId), run.biome);
    if (e.shiny && e.role === 'boss' && templeRun) templeShiny = true;
    questProgress({ kind: 'kill', types: e.pokemon?.types ?? [], weather: weatherNow() });
  };
  /**
   * Quêtes de Kangourex (meta/quests.ts) : un exploit de run de plus. Celles
   * qu'il vient de remplir sont annoncées ; on les réclame au Repaire.
   */
  const questProgress = (ev: QuestEvent) => {
    if (mode !== 'run') return;
    for (const id of questEvent(save, ev)) runHud.notify({ title: 'Quête accomplie', text: `${quest(id).name} — retourne voir Kangourex au Repaire.`, art: CAMP_NPCS.quests, color: 'var(--yel)' });
    for (const c of contractEvent(save, ev)) runHud.notify({ title: 'Contrat rempli', text: `${contractText(c)} — réclame-le chez Kangourex.`, art: CAMP_NPCS.quests, color: 'var(--yel)' });
    for (const e of errandEvent(save, ev)) runHud.notify({ title: 'Service rendu', text: `Retrouve celui qui te l’a demandé ${ROOM_AT[e.room]} pour être payé.`, art: e.npc, color: 'var(--yel)' });
    writeSave(save);
  };
  /** Le meneur a-t-il encaissé un coup dans cette salle (quête « Sans une égratignure ») ? */
  let roomHurt = false;
  combat.hurt = () => (roomHurt = true);
  combat.dealtBy = (by, n) => {
    if (mode !== 'run') return;
    stats.dealtBy(by, n);
    // La jauge d'évolution de la tour (towerEvoGain) : frapper la remplit.
    if (by?.pokemon) towerEvoGain(by, n / (EVO_DEALT * by.pokemon.maxHp));
  };
  combat.taken = (m, n) => {
    if (mode !== 'run') return;
    stats.takenBy(m, n);
    if (m.pokemon) towerEvoGain(m, n / (EVO_TAKEN * m.pokemon.maxHp));
  };
  // Arbres à baies de la salle (A-FAIRE 1.4) : seulement dehors, en run — en
  // grotte, la salle du dehors (et ses baies au sol) attend, figée.
  const berries = new BerryGrove({
    fx,
    earn: (n) => {
      earn(n);
      questProgress({ kind: 'berry', n });
    },
  });
  const outside = () => mode === 'run' && !outdoor;
  /** Les dangers du terrain : la lave du Volcan (avec Surf), les tourbillons des Rocailleux (run/hazards.ts). */
  const hazards = new Hazards(fx);
  // (Au dojo du vallon, ce sont les mannequins qu'on frappe : run/dojotrial.ts.)
  combat.breakables = (x, y, reach) => (outside() ? berries.hit(x, y, reach) : dojoTrial.hit(x, y, reach));
  combat.breakableNear = (x, y, reach) => (outside() ? berries.near(x, y, reach) : dojoTrial.near(x, y, reach));
  // Coffre de la salle (A-FAIRE 1.5) : des Baies et des ressources de
  // construction, versées tout de suite à la sauvegarde comme les Baies.
  const chests = new ChestSite(document.body, fx, {
    loot: ({ baies, res, mats }) => {
      shareLoot({ res, mats, text: [...RESOURCE_IDS.filter((r) => res[r]).map((r) => `+${res[r]} ${RESOURCES[r].name}`), ...Object.entries(mats).map(([m, n]) => `+${n} ${materialName(m)}`)].join(' · ') });
      for (const r of RESOURCE_IDS) save.resources[r] += res[r] ?? 0;
      // Les matériaux d'artisan (meta/crafting.ts) : avant `earn`, qui sauvegarde.
      for (const [m, n] of Object.entries(mats)) save.materials[m] = (save.materials[m] ?? 0) + n;
      earn(baies);
      // Une notification par gain, son icône et sa quantité, à la suite (retour de test : un seul
      // bandeau « +12 Baies · +5 Bois · … » se lisait mal).
      runHud.notifyAll([
        ...(baies ? [{ title: 'Baies', text: 'Pour le Repaire', item: 'ORANBERRY', qty: `+${baies}`, color: 'var(--yel)' }] : []),
        ...RESOURCE_IDS.filter((r) => res[r]).map((r) => ({ title: RESOURCES[r].name, text: 'Ressource de construction', res: r, qty: `+${res[r]}`, color: 'var(--yel)' })),
        ...Object.entries(mats).map(([m, n]) => ({ title: materialName(m), text: 'Matériau d’artisan', item: MATERIALS[m]?.icon ?? NECTARS[m]?.icon, qty: `+${n}`, color: 'var(--yel)' })),
      ]);
    },
  });
  // Marchand ambulant (salle spéciale) : Miaouss, son pari et son échange.
  const merchant = new Merchant(document.body, fx, {
    message: (text) => runHud.message(text),
    team: () => team,
    grantBoon: () => {
      run.donor = run.boons.pickDonor(run.rng) ?? undefined;
      director.grant('boon');
    },
  });
  /** Le hasard de la tour (étages, objets, recrues) : neuf à chaque essai, quelle que soit la graine. */
  const towerRoll = (n: number) => Math.floor(Math.random() * n);
  /** Pourquoi la tour ne s'ouvre pas (en ligne, pas d'équipe), ou null. */
  const templeBlocked = () => (net.active ? 'Pas en ligne' : !save.team.length ? 'Compose ton équipe chez Porygon' : null);
  /** La tour : au plus six sur le terrain, comme une équipe du Repaire. */
  const MAX_TOWER_TEAM = 6;
  /** La lumière de l'escalier ouvert de la tour, la même à tous les étages. */
  const TOWER_LIGHT = '#ffd98a';
  // Le palier de la tour (run/landing.ts) : Roigada et ses objets flottants, l'éboulis de l'escalier.
  const landing = new TowerLanding(document.body, fx, atlas, {
    message: (text) => runHud.message(text),
    had: () => towerItems,
    take: (it) => takeTowerItem(it),
    // Ceux de l'équipe du Repaire qui ne sont pas encore montés : jusqu'à trois, tirés au sort.
    recruitOffer: () => {
      // En ligne (Roucarnage), un Pokémon par joueur : personne à recruter.
      if (team.length >= MAX_TOWER_TEAM || (net.role === 'host' && net.inRun) || net.role === 'client') return [];
      const here = new Set(team.filter((a) => !a.remote).map((a) => a.baseId));
      const left = save.team.filter((id) => !here.has(id));
      // Au niveau du meneur (retour du 8 décembre 2026 : il a pris des niveaux en montant, la recrue
      // arrivait à son niveau de départ et ne suivait pas).
      const lead = Math.max(0, ...team.filter((a) => !a.remote).map((a) => a.pokemon?.level ?? 0));
      const out: Actor[] = [];
      while (out.length < TOWER_RECRUIT_OFFER && left.length) out.push(teamMember(left.splice(towerRoll(left.length), 1)[0], world.hub.x, world.hub.y, lead));
      // L'équipe du Repaire épuisée (A-FAIRE, 9 décembre 2026 : « avec une équipe du Repaire de
      // deux, on n'a plus personne dès le deuxième palier ») : des volontaires de la rébellion,
      // hors de l'équipe, complètent l'offre. Ceux de l'équipe passent toujours d'abord.
      const volunteers = roster(save).filter((id) => !here.has(id) && !save.team.includes(id));
      while (out.length < TOWER_RECRUIT_OFFER && volunteers.length) out.push(teamMember(volunteers.splice(towerRoll(volunteers.length), 1)[0], world.hub.x, world.hub.y, lead));
      return out;
    },
    // Il rejoint, avec les objets déjà pris (ils valent pour toute l'équipe) ; les vagues de l'étage
    // suivant comptent avec lui (Run.templeTeam).
    recruit: (m) => {
      for (const id of towerItems) {
        const it = towerItem(id);
        if (m.pokemon) applyTowerItem(m.pokemon, it);
      }
      m.ally?.reset();
      team.push(m);
      run.templeTeam = team.length;
      runHud.notify({ title: `${m.pokemon?.name ?? 'Un allié'} te rejoint`, text: 'Jusqu’à la sortie de la tour.', art: m.speciesId, color: '#9fc4e8' });
    },
    done: () => {
      const f = run.templeFloor;
      if (!run.templeFloors[f + 1]) return;
      // Le terrain d'au-dessus reste une surprise (retour du 7 décembre 2026 : « il faut pas savoir
      // le nom d'étage à l'avance ») : l'escalier luit d'une lumière chaude, pas de la couleur du
      // biome, et son étiquette ne dit que le numéro. On le découvre en haut (climb, announce).
      director.openStairs(world, `Étage ${f + 2}`, TOWER_LIGHT);
    },
  });
  // Autel maudit (salle spéciale, run/altar.ts) : un pacte, un don d'un cran plus rare contre une malédiction.
  const altar = new Altar(document.body, fx, {
    pact: (curse) => {
      // Les torches éteintes (retirées par l'autel) : leur halo, calculé à la cuisson, part avec elles.
      renderer.bake(world);
      run.curse = curse;
      run.curseAct = run.act;
      runHud.notify({ title: `Pacte scellé : ${CURSES[curse].name}`, text: `${CURSES[curse].desc} Jusqu’à la fin de l’acte.`, icon: 'curse', color: '#b48ce8' });
      run.donor = run.boons.pickDonor(run.rng) ?? undefined;
      run.boons.bonus = 1;
      director.grant('boon');
    },
  });
  // Dojo (salle spéciale, run/dojo.ts) : Machopeur offre deux leçons, l'écran « Nouvelle attaque » sans prix.
  const dojo: Dojo = new Dojo(document.body, fx, {
    lesson: (taken) => {
      const mons = teamMons();
      const close = () => {
        dojo.done();
        input.flush();
      };
      if (!mons.length) return close();
      rewardScreen.showSkill(
        mons,
        Math.max(0, mons.indexOf(player.pokemon!)),
        skillOffers(null),
        (mon, move, replace) => {
          learnMove(mon, move, replace);
          taken();
          close();
        },
        (mon, slot) => {
          strengthen(mon, slot);
          taken();
          close();
        },
        close,
      );
    },
  });
  // Pension (salle spéciale, run/pension.ts). Retour de test du 16 novembre 2026 : on parle à
  // Écrémeuh, qui propose d'entraîner l'équipe (des niveaux à répartir, ui/trainscreen.ts) ou
  // d'échanger un membre contre un Pokémon du Repaire (ui/swapscreen.ts), chacun une fois.
  /** Les membres du Repaire (uid) dans l'équipe : pas les mercenaires, ni les invités en ligne. */
  const homeMembers = () => team.flatMap((m, i) => (!m.remote && !m.runAlly && save.mons[m.baseId] && m.pokemon ? [{ m, i }] : []));
  /** Prix d'un niveau de plus à la Pension, au premier acte (multiplié par l'acte). */
  const PENSION_LEVEL_PRICE = 90;
  const pensionTrain = (done: (levels: number) => void, cancel: () => void) => {
    const members = homeMembers();
    // Autant de niveaux que de membres, plus un, plus un par acte franchi (retour de test : « en fonction
    // de comment on avance dans le jeu, donner plus de niveaux ») ; d'autres s'achètent, de plus en plus chers.
    const points = members.length * PENSION_LEVELS + 1 + run.act;
    const price = PENSION_LEVEL_PRICE * (run.act + 1);
    trainScreen.show(
      members.map(({ m, i }) => ({ key: i, species: m.speciesId, name: m.pokemon!.name, level: m.pokemon!.level, shiny: m.shiny })),
      points,
      (alloc) => {
        let total = 0;
        for (const [i, n] of alloc) {
          const m = team[i];
          const mon = m?.pokemon;
          if (!mon || n <= 0) continue;
          total += n;
          fx.attackAnim('fx_boost', m.x, m.y, undefined, true);
          void mon.addXp(Math.max(0, xpForLevel(mon.level + n, mon.id) - mon.xp)).then((got) => {
            if (!got) return;
            fx.number('buff', m.x, m.y, 0, `Niv. ${mon.level} !`);
            combat.levelUp(m);
          });
        }
        if (total) sfx('levelup');
        done(total);
      },
      cancel,
      {
        price,
        money: () => run.money,
        buy: () => {
          if (run.money < price) return false;
          run.money -= price;
          return true;
        },
      },
    );
  };
  const pensionSwap = (done: (ok: boolean | null) => void) => {
    const outs = homeMembers().map(({ m, i }) => ({ key: i, species: m.speciesId, name: m.pokemon!.name, level: m.pokemon!.level, ko: m.deathT >= 0 || m.pokemon!.fainted, shiny: m.shiny }));
    const inTeam = new Set(team.map((m) => m.baseId));
    const ins = roster(save)
      .filter((uid) => !inTeam.has(uid) && !save.team.includes(uid) && !busy(save, uid))
      .map((uid) => ({ key: uid, species: speciesOf(save, uid), name: monName(save, uid, '…'), level: startLevel(save, uid, BASE_TEAM_LEVEL), shiny: isShiny(save, uid) }));
    if (net.inRun || !outs.length || !ins.length) return done(false);
    // Les noms des libérés sans surnom : ceux de leur espèce, chargés avant d'ouvrir l'écran.
    void Promise.all(ins.map(async (e) => (e.name === '…' ? { ...e, name: (await loadInfo(e.species)).name } : e))).then((named) =>
      swapScreen.show(
        outs,
        named,
        (i, uid) => {
          const old = team[i];
          if (!old) return done(null);
          // Il arrive au niveau de celui qu'il remplace, s'il est plus bas, avec ses attaques et son objet.
          const lvl = Math.max(startLevel(save, uid, BASE_TEAM_LEVEL), old.pokemon?.level ?? 0);
          const m = newMember(uid, old.x, old.y, lvl, true);
          m.dashMax = m.dashCharges = 1 + level(save, 'dash');
          m.canSwim = director.swim;
          takeOver(old, m);
          team[i] = m;
          if (old === player) player = m;
          // La composition du Repaire suit : il prend la place du sortant.
          save.team = save.team.map((u) => (u === old.baseId ? uid : u));
          if (!save.team.includes(uid)) save.team.push(uid);
          writeSave(save);
          fx.ballSend(m.x, m.y);
          cry(m.speciesId, -4);
          runHud.notify({ title: 'Échange', text: `${old.pokemon?.name ?? '?'} rentre au Repaire ; ${named.find((e) => e.key === uid)?.name ?? '?'} rejoint l’équipe.`, art: m.speciesId, shiny: m.shiny });
          done(true);
        },
        () => done(null),
      ),
    );
  };
  const pension = new Pension(document.body, fx, {
    message: (text) => runHud.message(text),
    menu: (state, trained, swapped, closed) =>
      talkScreen.show(
        PENSION_NPC,
        'Écrémeuh',
        'Meuh ! J’entraîne tes Pokémon, ou j’en échange un contre un ami du Repaire. Qu’est-ce qui te ferait plaisir ?',
        [
          // L'entraînement répartit des niveaux entre les membres du Repaire de l'hôte : c'est lui qui le fait.
          { label: 'Entraîner l’équipe', disabled: state.trained ? 'Déjà fait dans cette pension.' : uiTarget ? 'L’hôte répartit l’entraînement : demande-lui.' : undefined, pick: () => pensionTrain(trained, closed) },
          { label: 'Échanger un membre', disabled: state.swapped ? 'Déjà fait dans cette pension.' : net.inRun ? 'Pas en ligne.' : undefined, pick: () => pensionSwap(swapped) },
          { label: 'Au revoir', pick: closed },
        ],
        closed,
      ),
  });
  // Habitants des salles calmes (run/residents.ts) et leurs services (meta/errands.ts) : une
  // réplique, un service à accepter, ou le paiement d'un service rendu.
  const residents: Residents = new Residents(document.body, {
    // Le « ! » : un service rendu à faire payer, ou un service à proposer (s'il reste de la place).
    news: (r) => {
      const owed = errandOf(save, r.id);
      if (owed) return errandDone(owed);
      return r.offers && save.started && net.role !== 'client' && save.errands.list.length < MAX_ERRANDS;
    },
    talk: (r) => {
      const name = r.actor.info?.name ?? '…';
      const owed = errandOf(save, r.id);
      if (owed && errandDone(owed)) {
        const c = claimErrand(save, r.id);
        writeSave(save);
        sfx('claim');
        residents.say(r, 'Merci ! Voilà pour toi.');
        if (c) runHud.notify({ title: `Service payé par ${name}`, text: rewardOf(c), art: r.id, color: 'var(--yel)' });
        return;
      }
      if (owed) return residents.say(r, `Alors, ce service ? ${contractText(owed.contract)} (${owed.contract.n} / ${owed.contract.goal})`, 5);
      if (!r.offers || !save.started || net.role === 'client' || save.errands.list.length >= MAX_ERRANDS) return residents.say(r, residents.chatter(r));
      r.offers = false;
      const offer = rollErrand(++save.errands.seed, r.id, r.room);
      talkScreen.show(r.id, name, `J’ai un service à te demander : ${contractText(offer.contract).replace(/\.$/, '')}. Reviens me voir ${ROOM_AT[r.room]} une fois que c’est fait. Voilà ce que je te donnerai :`, [
        {
          label: 'Accepter',
          pick: () => {
            save.errands.list.push(offer);
            writeSave(save);
            residents.say(r, 'Merci ! À bientôt, j’espère.');
            runHud.notify({ title: `Service pour ${name}`, text: `${contractText(offer.contract)} Puis retrouve-le ${ROOM_AT[r.room]}.`, art: r.id, color: 'var(--yel)' });
          },
        },
        { label: 'Pas maintenant', pick: () => residents.say(r, 'Tant pis… Une autre fois.') },
      ], undefined, rewardLines(offer.contract));
    },
  });
  // Source (salle spéciale de soin, run/spring.ts) : Leveinard veille sur un bassin qui soigne l'équipe.
  const spring = new Spring(document.body, fx, {
    message: (text) => runHud.message(text),
    // Retour de test : la source s'active en parlant à Leveinard.
    menu: (canDrink, drink, closed) =>
      talkScreen.show(
        SPRING_NPC,
        'Leveinard',
        canDrink ? 'Lei ! L’eau de la source soigne tout : les blessures, les poisons, même les K.O. Tu veux boire ?' : 'Lei-lei ! La source a besoin de repos. Reviens à la prochaine.',
        canDrink ? [{ label: 'Boire à la source', pick: drink }, { label: 'Au revoir', pick: closed }] : [{ label: 'Au revoir', pick: closed }],
        closed,
      ),
    heal: () => {
      let up = 0;
      for (const m of team) {
        const mon = m.pokemon;
        if (!mon) continue;
        // Un membre K.O. se relève comme sous un Rappel, puis est soigné avec les autres.
        if (mon.fainted || m.deathT >= 0) {
          m.getUp();
          mon.hp = 1;
          up++;
        }
        mon.status = null;
        mon.hp = Math.min(mon.maxHp, mon.hp + Math.round(mon.maxHp * SPRING_HEAL));
        fx.attackAnim('fx_heal', m.x, m.y, undefined, true);
      }
      return up;
    },
  });
  /** Membres dont la forme suivante se charge : un second niveau gagné entre-temps ne relance rien. */
  const evolving = new Set<Actor>();
  combat.levelUp = (m) => {
    const mon = m.pokemon!;
    // Plus de notification de niveau (retour du 27 novembre 2026 : « les gains de niveau, on ne
    // les fait pas en notif, il y en a vite trop ») : « Niv. N ! » monte déjà au-dessus du Pokémon
    // (Combat.kill), et une Horde en faisait tomber une pile.
    if (m.evolve || evolving.has(m)) return;
    // Une évolution à choix (Évoli) : le joueur choisit la forme, pour ses propres membres. « Plus tard » : on retentera
    // au niveau suivant. Les invités et les mercenaires prennent la forme par défaut.
    const choices = m.remote || m.runAlly ? [] : evolutionChoices(mon.id, mon.level);
    if (choices.length) {
      evolving.add(m);
      evolutionScreen.show({ id: mon.id, name: mon.name, level: mon.level, shiny: m.shiny }, choices, (picked) => {
        evolving.delete(m);
        if (picked !== null && m.pokemon === mon) beginEvolution(m, mon, picked);
      });
      return;
    }
    const plain = evolutionOf(mon.id, mon.level);
    if (plain === null || plain === mon.id) return;
    // Dans certains biomes, l'évolution prend sa forme régionale (Pikachu à la Plage → Raichu d'Alola).
    const next = regionalEvolution(plain, mode === 'run' ? run.biome : null);
    beginEvolution(m, mon, next);
  };
  /**
   * Charge la forme `next` puis joue l'évolution de `m` (combat.evolve). `after` : une fois la forme
   * prise, avec la part de PV d'avant (l'évolution de la tour ne soigne que EVO_HEAL).
   */
  const beginEvolution = (m: Actor, mon: Pokemon, next: number, after?: (evo: Pokemon, ratio: number) => void) => {
    evolving.add(m);
    // Planche, fiche et stats de la forme suivante d'abord : l'échange, au pic
    // de blanc, doit être instantané.
    void Promise.all([loadSheet(next, PLAYER_ACTIONS, m.shiny), Pokemon.load(next, mon.level), loadInfo(next)]).then(([sheet, evo, info]) => {
      evolving.delete(m);
      // Planche absente, membre tombé ou run finie pendant le chargement : il
      // retentera au prochain niveau.
      const prev = m.pokemon;
      if (!sheet || !prev || prev.id !== mon.id || prev.fainted || m.deathT >= 0 || !team.includes(m)) return;
      combat.evolve(m, () => {
        const old = m.pokemon!;
        const ratio = old.hp / old.maxHp;
        // Le nom de l'espèce avant que le surnom ne passe à la forme évoluée.
        const species = evo.name;
        evo.inherit(old);
        m.speciesId = next;
        m.sheet = sheet;
        m.info = info;
        m.pokemon = evo;
        after?.(evo, ratio);
        runHud.notify({ title: 'Évolution', text: `${old.name} évolue en ${species} !`, art: next, color: 'var(--yel)' });
        // Phénix Doré (duo Ho-Oh + Jirachi) : l'évolution remplit la jauge d'ultime.
        if (mode === 'run' && run.boons.has('duo_goldphoenix')) {
          run.boons.ultGauge = ULT_MAX;
          run.boons.fire('duo_goldphoenix');
        }
        // Prime de lignée (retour de test : « une prime quand on complète une évolution ») : la
        // première fois qu'une lignée atteint sa forme finale, un Éclat et quelques Baies.
        if (!save.evolved.includes(next)) {
          save.evolved.push(next);
          if (!evolutionsOf(next).length) {
            save.shards += 1;
            runHud.notifyAll([{ title: 'Lignée complète', text: `${species} : forme finale atteinte`, art: next, qty: '+1 Éclat', color: 'var(--yel)' }]);
            earn(40);
          } else writeSave(save);
        }
      });
    });
  };
  // ── Méga-évolution (data/megas.ts, Méga-Anneau chez Alakazam) ─────────
  // Le Pokémon joué méga-évolue à la touche F, une fois par salle (une par
  // combat dans les jeux), s'il a une forme Méga et qu'il reste des ennemis.
  // Même mise en scène que l'évolution (Combat.evolve). Il le reste jusqu'à
  // la fin de la salle : la salle libérée, la suivante ou le retour au
  // Repaire lui rendent sa forme, PV, niveau, XP et attaques compris.
  /** La forme d'avant de chaque membre méga-évolué. */
  const megaFrom = new Map<Actor, { pokemon: Pokemon; sheet: Actor['sheet']; info: Actor['info']; speciesId: number }>();
  let megaUsed = false;
  const megaReady = (): boolean => {
    const mon = player?.pokemon;
    return (
      mode === 'run' &&
      level(save, 'mega') > 0 &&
      !megaUsed &&
      !!mon &&
      !mon.fainted &&
      player.deathT < 0 &&
      !player.evolve &&
      !player.trapped &&
      !evolving.has(player) &&
      megaFormsOf(mon.id).length > 0 &&
      wild.some((e) => e.pokemon && !e.pokemon.fainted && e.deathT < 0)
    );
  };
  const megaEvolve = () => {
    if (!megaReady()) return;
    const m = player;
    const mon = m.pokemon!;
    const forms = megaFormsOf(mon.id);
    // Deux formes (Méga-Dracaufeu X ou Y…) : le joueur choisit, jeu en pause ; « Plus tard » garde la Méga de la salle.
    if (forms.length > 1) {
      megaUsed = true;
      evolutionScreen.show(
        { id: mon.id, name: mon.name, level: mon.level, shiny: m.shiny },
        forms.map((f) => f.id),
        (picked) => {
          input.flush();
          megaUsed = false;
          const form = forms.find((f) => f.id === picked);
          if (form && m === player && m.pokemon === mon) megaInto(m, mon, form);
        },
        { title: `${mon.name} méga-évolue !`, sub: 'Choisis sa forme Méga', go: 'Méga-évoluer !' },
      );
      return;
    }
    megaInto(m, mon, forms[0]);
  };
  const megaInto = (m: Actor, mon: Pokemon, form: MegaForm) => {
    megaUsed = true;
    evolving.add(m);
    void Promise.all([loadSheet(sheetIdOf(form.id), PLAYER_ACTIONS, m.shiny), Pokemon.load(form.id, mon.level, false), loadInfo(form.id)]).then(([sheet, mega, info]) => {
      evolving.delete(m);
      // Membre tombé, changé ou run finie pendant le chargement : la Méga de la salle reste à prendre.
      if (!sheet || m.pokemon !== mon || mon.fainted || m.deathT >= 0 || mode !== 'run') {
        megaUsed = false;
        return;
      }
      sfx('ability');
      combat.evolve(m, () => {
        const ratio = mon.hp / mon.maxHp;
        mega.inherit(mon);
        mega.hp = Math.max(1, Math.round(mega.maxHp * ratio));
        mega.status = mon.status;
        megaFrom.set(m, { pokemon: mon, sheet: m.sheet, info: m.info, speciesId: m.speciesId });
        m.speciesId = form.id;
        m.sheet = sheet;
        m.info = info;
        m.pokemon = mega;
        m.mega = form.collab ? 1 : 1.2;
        runHud.notify({ title: 'Méga-évolution', text: `${mon.name} méga-évolue en ${form.name} !`, art: form.id, color: '#ff7ad9' });
      });
    });
  };
  const megaRevert = () => {
    for (const [m, was] of megaFrom) {
      const mega = m.pokemon;
      if (mega && m.speciesId === megaById(m.speciesId)?.id) {
        const ratio = mega.hp / mega.maxHp;
        was.pokemon.inherit(mega);
        was.pokemon.hp = Math.round(was.pokemon.maxHp * ratio);
        was.pokemon.status = mega.status;
        m.pokemon = was.pokemon;
        m.speciesId = was.speciesId;
        m.sheet = was.sheet;
        m.info = was.info;
      }
      m.mega = 0;
      m.evolve = null;
    }
    megaFrom.clear();
  };
  // ── Évolution de la tour (8 décembre 2026, étape 3 du plan « plus nerveux » : « l'évolution en
  // plein combat, qui reste jusqu'au sommet, ça colle avec le départ en solo », comme dans Poké Arena
  // 2D) ─────────────────────────────────────────────────────────────────────
  // Dans la tour, chaque membre qui peut encore évoluer remplit une jauge en frappant, en encaissant
  // et un peu avec le temps de combat. Pleine, le Pokémon joué évolue à la touche F (un compagnon,
  // seul), même sous le niveau de son évolution, et se soigne de EVO_HEAL. La forme tient jusqu'à la
  // fin de l'essai : la run suivante repart de la sauvegarde (evolvedStart), comme toute évolution
  // en run. Écart voulu avec les jeux : on n'évolue d'habitude qu'au niveau.
  /** Jauge pleine : dégâts infligés égaux à EVO_DEALT fois ses PV max, ou PV perdus EVO_TAKEN fois. */
  const EVO_DEALT = 15;
  const EVO_TAKEN = 3;
  /** Part de jauge par seconde de combat (salle avec des ennemis debout). */
  const EVO_PASSIVE = 1 / 150;
  /** L'évolution de la tour soigne de cette part des PV max (pas entièrement, comme au niveau). */
  const EVO_HEAL = 0.3;
  const canTowerEvolve = (m: Actor): boolean =>
    templeRun && mode === 'run' && !m.remote && !!m.pokemon && !m.pokemon.fainted && m.deathT < 0 && !m.evolve && !evolving.has(m) && !megaFrom.has(m) && evolutionsOf(m.pokemon.id).length > 0;
  const towerEvoGain = (m: Actor | null, amount: number) => {
    if (!m || !canTowerEvolve(m) || m.towerEvo >= 1) return;
    m.towerEvo = Math.min(1, m.towerEvo + amount);
    if (m.towerEvo >= 1 && m === player) {
      sfx('statUp');
      runHud.notify({ title: 'Évolution prête', text: `${m.pokemon!.name} peut évoluer : appuie sur F.`, art: m.speciesId, color: '#f2c24f' });
    }
  };
  /** Fait évoluer `m` si sa jauge est pleine ; Évoli et ses semblables : le joueur choisit la forme. */
  const towerEvolve = (m: Actor): boolean => {
    if (m.towerEvo < 1 || !canTowerEvolve(m)) return false;
    const mon = m.pokemon!;
    const forms = evolutionsOf(mon.id).map((e) => e.next);
    m.towerEvo = 0;
    const go = (next: number) =>
      beginEvolution(m, mon, regionalEvolution(next, run.biome), (evo, ratio) => {
        evo.hp = Math.min(evo.maxHp, Math.round(evo.maxHp * (ratio + EVO_HEAL)));
      });
    if (forms.length > 1 && m === player) {
      evolutionScreen.show(
        { id: mon.id, name: mon.name, level: mon.level, shiny: m.shiny },
        forms,
        (picked) => {
          input.flush();
          if (picked !== null && m.pokemon === mon) go(picked);
          else m.towerEvo = 1;
        },
        { title: `${mon.name} évolue !`, sub: 'Choisis sa forme', go: 'Évoluer !' },
      );
      return true;
    }
    go(forms[0]);
    return true;
  };
  addEventListener('keydown', (e) => {
    if (actionOf(e.code) !== 'mega' || e.repeat || e.metaKey || e.ctrlKey || paused() || dialogue.open) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    // Dans la tour, F fait d'abord évoluer (jauge pleine) ; sinon, la Méga.
    if (!towerEvolve(player)) megaEvolve();
  });

  // ── Étape 4 du plan « plus nerveux » (8 décembre 2026) : l'économie de la tour ───────────────
  /**
   * Une potion de combat (touche X, meta/temple.ts, TOWER_POTIONS_START et suivantes) : le Pokémon
   * joué reprend TOWER_POTION_HEAL de ses PV max. Pas sur un K.O., ni à PV pleins, ni pendant
   * l'attente ; rend vrai si elle a été bue.
   */
  const drinkPotion = (): boolean => {
    const mon = player.pokemon;
    if (!templeRun || mode !== 'run' || !mon || mon.fainted || player.deathT >= 0 || player.evolve) return false;
    if (towerPotions <= 0) return refuse('Plus de potion');
    if (potionWait > 0) return refuse(`Potion dans ${Math.ceil(potionWait)} s`);
    if (mon.hp >= mon.maxHp) return refuse('PV déjà pleins');
    const gain = Math.min(mon.maxHp - mon.hp, Math.max(1, Math.round(mon.maxHp * TOWER_POTION_HEAL)));
    mon.hp += gain;
    towerPotions--;
    potionWait = TOWER_POTION_WAIT;
    fx.attackAnim('fx_heal', player.x, player.y);
    fx.number('heal', player.x, player.y, gain, `+${gain}`);
    return true;
  };
  const refuse = (text: string): false => {
    fx.number('dodge', player.x, player.y - 0.4, 0, text);
    sfx('buzzer', -6);
    return false;
  };
  addEventListener('keydown', (e) => {
    if (actionOf(e.code) !== 'potion' || e.repeat || e.metaKey || e.ctrlKey || paused() || dialogue.open) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    drinkPotion();
  });
  /**
   * La règle d'un gardien (meta/temple.ts, TOWER_RULES), posée quand son Pokémon arrive : GÉANT, FER
   * et RAPIDE touchent ses stats, sa taille et sa cadence ; FURIE allume la fureur de l'arène tout de
   * suite (combat/fury.ts) ; ESCORTE, elle, a déjà ajouté son mini-boss à la vague (run/room.ts).
   */
  const applyTowerRule = (a: Actor, mon: Pokemon, rule: TowerRuleId) => {
    switch (rule) {
      case 'geant':
        mon.boostMaxHp(RULE_GIANT_HP);
        mon.hp = mon.maxHp;
        mon.mult.speed *= RULE_GIANT_SPEED;
        a.sizeMult = RULE_GIANT_SIZE;
        break;
      case 'rapide':
        mon.mult.speed *= RULE_FAST_SPEED;
        a.cooldownMult = RULE_FAST_COOLDOWN;
        break;
      case 'fer':
        mon.mult.def *= RULE_IRON_DEF;
        mon.mult.spDef *= RULE_IRON_DEF;
        break;
      case 'furie':
        combat.fury.rage();
        break;
      case 'escorte':
        break;
    }
  };
  /** En arrivant à l'étage `f` de la tour : la règle de son gardien, annoncée. */
  const announceRule = (f: number) => {
    const id = run.templeRules[f];
    const floor = run.templeFloors[f];
    if (!id || !floor) return;
    const r = towerRule(id);
    // Au sommet, son maître reste un mystère jusqu'à son arrivée (run/room.ts, FINAL_ENTRANCE).
    if (floor.hall) runHud.notify({ title: `Règle du gardien : ${r.name}`, text: `Le maître du sommet ${r.desc}`, art: ISLAND_NPCS.hermits[0], color: r.color });
    else runHud.notify({ title: `Règle du gardien : ${r.name}`, text: `${floor.name} ${r.desc}`, art: floor.boss, color: r.color });
  };

  /** Offres de la récompense de la salle : tirées quand elle apparaît, fixes ensuite. */
  let boonOffer: BoonOffer | null = null;
  let skillOffer: SkillOffer | null = null;
  /**
   * La « Nouvelle attaque » de la salle, par Pokémon (skillOffers), gardée tant que la récompense est
   * là : refermer l'écran puis le rouvrir ne retire plus une autre offre.
   */
  let skillFor: ((mon: Pokemon) => Promise<SkillOffer>) | null = null;
  /**
   * En ligne, chaque joueur prend sa propre nouvelle attaque pour son Pokémon (retour du 27 novembre
   * 2026 : « en coop, chaque Pokémon de l'équipe peut avoir une nouvelle CT ; sinon, c'est une
   * seule CT »). Ceux qui l'ont déjà prise dans cette salle ; la récompense part avec le dernier.
   */
  const skillTakers = new Set<Actor>();

  // Les CS apprises au départ ouvrent les branches gardées du graphe des biomes (Surf : l'Océan).
  // Test de la grotte (panneau) : une run au Rocailleux, dont le biome GROTTE hérite (faune, falaises du dehors).
  // La Route Victoire s'ouvre une fois tous les champions vaincus (meta/feats.ts) ; la taille de l'équipe règle les effectifs.
  const newRunState = (biome?: BiomeId) =>
    new Run(opts.seed, biome ?? (opts.biome === 'run' ? null : opts.biome === 'grotte' ? 'rocailleux' : opts.biome), { cs: [...save.cs], league: leagueOpen(save), teamSize: save.team.length, beaten: save.beaten });
  /**
   * L'épreuve du temple est en cours (meta/temple.ts) : une « run » d'une seule salle, sans
   * porte, qui ne compte ni comme run ni dans les records ; sa fin ramène au Repaire avec ses
   * récompenses, sans bilan de run.
   */
  let templeRun = false;
  /** Le légendaire de l'étage en cours de la tour est tombé chromatique (meta/shiny.ts) : il rejoint avec l'étage. */
  let templeShiny = false;
  /** Les objets pris aux paliers de la tour pendant cet essai (meta/temple.ts) : les cumuls, les Pièces Rune. */
  let towerItems: TowerItemId[] = [];
  /** Les potions de combat de la tour (meta/temple.ts, TOWER_POTIONS_START et suivantes), et l'attente avant la prochaine (s). */
  /** Ce qui part plus tard, au temps du jeu (l'entrée du maître du sommet, finalEntrance). */
  let cues: { t: number; run: () => void }[] = [];
  let towerPotions = 0;
  let potionWait = 0;
  /** Le gardien d'un étage et sa règle (TOWER_RULES), posée quand son Pokémon arrive (attach). */
  const towerRuleOf = new WeakMap<Actor, TowerRuleId>();
  /** Ceux du dojo du vallon qui retiennent leurs coups : le facteur de leur attaque (run/dojotrial.ts). */
  const heldBack = new WeakMap<Actor, number>();
  /**
   * La visée (Combat.aimed, retour du 8 décembre 2026) : essayée d'abord dans la tour du temple ;
   * `?visee` dans l'adresse (ou `pokhades.aimAll = true` sous ?debug) l'allume dans toutes les runs.
   */
  let aimAll = new URLSearchParams(location.search).has('visee');
  let run = newRunState();
  /** Au Repaire entre deux runs, ou en run. */
  let mode: 'camp' | 'run' = 'camp';
  /** Baies gagnées pendant la run en cours : on les annonce en rentrant au Repaire. */
  let runBaies = 0;
  /** Bois, pierre et vivres gagnés au fil des salles de la run en cours (annoncés au retour). */
  const runRes: Record<ResourceId, number> = { wood: 0, stone: 0, food: 0 };
  /**
   * Rappels qui restent à l'équipe (Ceinture de Rappels) : une réserve
   * commune, utilisée seule au K.O. de n'importe quel membre.
   * Écart voulu : un compte par Pokémon (retour de test : « sinon ça devient
   * trop facile ») ; deux Rappels, c'est deux relevés pour toute la run.
   */
  let revives = 0;
  // Posés par newRun(), appelé une fois tout le reste en place.
  let world!: WorldMap;
  let player!: Actor;
  /**
   * L'équipe : un acteur par membre ; `player` est celui qu'on joue
   * (team[active]). Les autres sont sur le terrain, menés par leur IA de
   * compagnon (companion.ts), comme dans le jeu.
   */
  let team: Actor[] = [];
  let active = 0;
  let wild: Actor[] = [];
  /** Fin de run en cours (défaite ou victoire) : temps écoulé, -1 sinon. */
  let endT = -1;
  let endDelay = DEFEAT_TIME;

  /** Planches, fiche d'espèce et fiche de combat, chargées en différé. */
  const attach = (a: Actor, isPlayer: boolean, level: number, outfit = false, nick?: string) => {
    void loadInfo(a.speciesId).then((i) => (a.info = i));
    void Promise.all([loadSheet(a.sheetId ?? a.speciesId, isPlayer ? PLAYER_ACTIONS : WILD_ACTIONS, a.shiny), Pokemon.load(a.speciesId, level)]).then(([sheet, mon]) => {
      a.sheet = sheet;
      a.pokemon = mon;
      // Un chromatique qui surgit en run (meta/shiny.ts) : la gerbe d'étoiles et le tintement des
      // jeux, et un mot — dans une salle pleine, il faut qu'on le remarque.
      if (a.shiny && sheet && !isPlayer && mode === 'run' && a.deathT < 0) {
        fx.shinySparkle(a.x, a.y);
        void loadInfo(a.speciesId).then((i) => runHud.message(`Un ${i.name} chromatique !`));
      }
      // Surnom : celui de la sauvegarde pour l'équipe du Repaire, celui choisi à la libération pour une recrue de grotte.
      mon.rename(nick ?? (outfit ? save.mons[a.baseId]?.name : undefined));
      if (outfit) void equip(mon, a.baseId);
      if (isPlayer) return;
      // Espèce sans planche dans le dépôt (le jeu la télécharge à la volée) :
      // elle ne serait jamais dessinée mais attaquerait quand même. Elle
      // disparaît, et compte comme vaincue pour ne pas bloquer la salle.
      if (!sheet) {
        a.deathT = DEATH_TIME;
        return;
      }
      // Bonus innés permanents d'un champion et de son as (EnemyAI.gd:210-217 : ATQ +15 % ; ATQ +35 %, DÉF +30 %).
      if (a.role !== 'wild') {
        const boost = BOSS_BOOST[a.role];
        // (Pas d'adoucissement du premier as dans la tour du temple : son boss d'étage est un légendaire.)
        const first = a.role === 'boss' && mode === 'run' && run.act === 0 && !templeRun;
        const soft = first ? FIRST_ACE_ATK : 1;
        mon.mult.atk *= boost.atk * soft;
        mon.mult.spAtk *= boost.atk * soft;
        mon.mult.def *= boost.def;
        mon.mult.spDef *= boost.def;
        // PV de chaque barre, selon la taille de l'équipe sur le terrain (mercenaires compris).
        const extra = Math.max(0, team.length - 1);
        const acted = mode === 'run' && !templeRun ? 1 + (ENEMY_HP_BY_ACT[Math.min(run.act, ENEMY_HP_BY_ACT.length - 1)] - 1) / 2 : 1;
        mon.boostMaxHp(boost.hp * (1 + BOSS_HP_PER_MEMBER * extra) * (first ? FIRST_ACE_HP : 1) * acted);
        const atk = 1 + BOSS_ATK_PER_MEMBER * Math.min(extra, 2) + BOSS_ATK_PER_BIG_MEMBER * Math.max(0, extra - 2);
        mon.mult.atk *= atk;
        mon.mult.spAtk *= atk;
        mon.hp = mon.maxHp;
      } else if (mode === 'run') {
        // Les sauvages (escortes comprises) suivent l'acte (ENEMY_HP_BY_ACT) et l'équipe (WILD_HP_PER_MEMBER).
        const extra = Math.max(0, team.length - WILD_BASE_TEAM);
        const acted = templeRun ? 1 : ENEMY_HP_BY_ACT[Math.min(run.act, ENEMY_HP_BY_ACT.length - 1)];
        mon.boostMaxHp(acted * (1 + WILD_HP_PER_MEMBER * extra));
        mon.mult.atk *= 1 + WILD_ATK_PER_MEMBER * extra;
        mon.mult.spAtk *= 1 + WILD_ATK_PER_MEMBER * extra;
        mon.hp = mon.maxHp;
      }
      // La règle du gardien de la tour (meta/temple.ts, TOWER_RULES), une fois ses bonus de boss posés.
      const rule = towerRuleOf.get(a);
      if (rule) applyTowerRule(a, mon, rule);
      // Le maître du dojo retient ses coups (DojoTrial, MASTER_ATK) : c'est une leçon, pas une exécution.
      const held = heldBack.get(a);
      if (held) {
        mon.mult.atk *= held;
        mon.mult.spAtk *= held;
      }
      // L'archétype dépend des capacités : le cerveau naît avec la fiche.
      a.brain = new EnemyBrain(a);
      // L'as d'un champion prend le jeu d'attaques choisi pour lui (data/champions.ts, ACE_MOVES) ;
      // son cerveau renaît avec (l'archétype en dépend).
      const ace = a.role === 'boss' && mode === 'run' && !templeRun ? ACE_MOVES[run.champion.name] : undefined;
      if (ace) {
        void Promise.all(ace.map((api) => loadMove(api, mon.level))).then((ms) => {
          const all = ms.filter((m): m is NonNullable<typeof m> => Boolean(m));
          // Les premiers actes plafonnent la puissance de ce jeu (ACE_POWER_CAP), trois attaques au moins.
          const cap = ACE_POWER_CAP[run.act] ?? Infinity;
          const under = all.filter((m) => m.power <= cap);
          const got = under.length >= 3 ? under : [...all].sort((x, y) => x.power - y.power).slice(0, 3);
          if (!got.length || a.pokemon !== mon || a.deathT >= 0) return;
          mon.moves.splice(0, mon.moves.length, ...got);
          mon.movesVersion++;
          a.brain = new EnemyBrain(a);
          a.brain.provoke();
        });
      }
      // Un Pokémon de champion prend ses attaques les plus fortes (six : il en change à chaque coup), pas le kit des sauvages.
      // (Le boss d'étage de la tour aussi : un légendaire avec ses meilleures attaques, pas celles d'un as.)
      if ((a.role === 'champion' || (a.role === 'boss' && templeRun)) && mode === 'run') {
        void mon.strongestMoves(CHAMPION_MON_MOVES).then((got) => {
          if (got.length < 2 || a.pokemon !== mon || a.deathT >= 0) return;
          mon.moves.splice(0, mon.moves.length, ...got);
          mon.movesVersion++;
          a.brain = new EnemyBrain(a);
          a.brain.provoke();
        });
      }
      // Son apparition se voit (retour de test : « un petit truc pour montrer qu'il est apparu…
      // des petites vagues ») : l'animation de son type là où il arrive ; un Pokémon de champion,
      // son dresseur bondit sur son rocher.
      if (mode === 'run') fx.attackAnim(mon.types[0], a.x, a.y, undefined, true);
      if (a.role !== 'wild') trainer?.cheer();
      // Une vague attaque d'emblée : le sauvage est déjà provoqué.
      a.brain.provoke();
      // Un Pokémon de champion entre en puissance avant d'agir.
      if (a.role !== 'wild') combat.bossIntro(a);
    });
  };

  /**
   * Ce que le Pokémon emporte du Repaire : ses attaques choisies au terminal,
   * son objet tenu et la Vitalité (GameManager : move_loadouts, pokemon_item).
   */
  const equip = async (mon: Pokemon, uid: number) => {
    // Nature et talents de l'individu (meta/mons.ts), avant l'objet et la Vitalité.
    const indiv = save.mons[uid];
    if (indiv) applyTraits(mon, indiv);
    const names = save.loadouts[uid];
    if (names?.length) {
      const pool = await movePool(uid, save);
      const picked = names.flatMap((n) => pool.filter((m) => m.api === n));
      if (picked.length) {
        mon.moves.splice(0, mon.moves.length, ...picked);
        mon.movesVersion++;
      }
    }
    const item = heldItem(save.held[uid]);
    applyHeld(mon, item);
    const vigor = level(save, 'vigor');
    if (vigor) mon.boostMaxHp(1 + 0.08 * vigor);
    mon.hp = mon.maxHp;
  };

  /**
   * `outfit` : un membre de l'équipe du Repaire, `id` est alors son uid (un mercenaire, une
   * recrue de grotte n'emportent rien : `id` est leur espèce).
   */
  const newMember = (id: number, x: number, y: number, level = BASE_TEAM_LEVEL, outfit = false, nick?: string) => {
    // Parti au-delà d'un seuil (Super Bonbon) : il part sous sa forme évoluée,
    // mais reste rangé dans la sauvegarde sous son uid.
    const p = new Actor(evolvedStart(outfit ? speciesOf(save, id) : id, level), x, y, id);
    // Chromatique : il le reste en run, évolutions et Méga comprises (meta/shiny.ts).
    p.shiny = outfit && isShiny(save, id);
    // Comme le reste de l'équipe dans cette salle (loadRoom) ; au Repaire, buildTeam décide.
    p.canSwim = mode === 'run' ? director.swim : true;
    // La lave du Volcan, seulement avec la CS Surf (run/hazards.ts : elle brûle).
    p.lavaOk = mode === 'run' && save.cs.includes('surf');
    p.ally = new CompanionBrain(p);
    attach(p, true, level, outfit, nick);
    return p;
  };
  /** Les compagnons se posent autour du Pokémon joué (l'écartement des corps finit le travail). */
  const gatherTeam = () => {
    team.forEach((m, i) => {
      if (m === player) return;
      const a = (i / team.length) * Math.PI * 2 + 0.6;
      m.x = m.prevX = player.x + Math.cos(a) * 0.4;
      m.y = m.prevY = player.y + Math.sin(a) * 0.4;
      m.dir = player.dir;
      m.ally?.reset();
    });
  };
  /** Un membre de l'équipe du Repaire, PV pleins, tel qu'il part en run (ou rejoint la tour à un palier). */
  const teamMember = (id: number, x: number, y: number, atLeast = 0) => {
    const m = newMember(id, x, y, Math.max(atLeast, startLevel(save, id, BASE_TEAM_LEVEL)), true);
    // Charges de dash achetées au Repaire ; au camp, on ne nage qu'avec la CS Surf (en run, toujours).
    m.dashMax = m.dashCharges = 1 + level(save, 'dash');
    m.canSwim = mode === 'run' ? director.swim : save.cs.includes('surf');
    return m;
  };
  /** L'équipe composée au Repaire, PV pleins ; le premier membre part devant. */
  const buildTeam = (x: number, y: number) => {
    // Au Repaire, seul celui qui mène se promène : l'équipe ne le suit pas (un camp, pas une bataille).
    // La tour du temple aussi : on y entre seul, avec son meneur ; les autres se recrutent aux
    // paliers (run/landing.ts ; retour du 7 décembre 2026 : « on commence solo, et après on recrute »).
    team = (mode === 'camp' || templeRun ? save.team.slice(0, 1) : save.team).map((id) => teamMember(id, x, y));
    revives = mode === 'run' ? level(save, 'revives') : 0;
    // En ligne (Roucarnage) : un Pokémon par joueur, l'hôte ne garde que son meneur ; les invités le rejoignent.
    if (mode === 'run' && net.role === 'host' && net.inRun) {
      team = team.slice(0, 1);
      for (const p of net.guests) if (p.loadout) team.push(remoteMember(p.id, p.loadout, x, y));
    }
    // Les vagues de la tour se règlent sur la taille de l'équipe (run/room.ts) : seul au départ.
    if (templeRun) run.templeTeam = team.length;
    active = 0;
    player = team[0];
    gatherTeam();
  };
  const teamMons = () => team.flatMap((a) => (a.pokemon ? [a.pokemon] : []));
  /** Celui qui entre reprend la place, la direction et la monture de celui qui sort. */
  const takeOver = (from: Actor, to: Actor) => {
    to.x = to.prevX = from.x;
    to.y = to.prevY = from.y;
    to.dir = from.dir;
    to.swimming = from.swimming;
    to.swimBlend = from.swimBlend;
    to.surfFacing = from.surfFacing;
  };
  /** Prochain membre encore debout après celui qu'on joue, ou -1 (CombatArena._cycle_active). */
  const nextAlive = () => {
    for (let k = 1; k < team.length; k++) {
      const i = (active + k) % team.length;
      if (!team[i].remote && team[i].deathT < 0 && team[i].pokemon && !team[i].pokemon!.fainted) return i;
    }
    return -1;
  };
  /** Mercenaires engagés à la boutique, avec leur prix : ils réclament leur solde à la suivante. */
  const mercs = new Map<Actor, number>();
  /**
   * Solde des mercenaires (CombatArena._collect_merc_retainers), à l'entrée d'une nouvelle
   * boutique : chacun encore debout réclame MERC_RETAINER de son prix ; sans l'argent, il s'en
   * va. Un mercenaire tombé ne réclame plus rien (il ne se relève jamais).
   */
  const payMercs = () => {
    for (const [m, price] of [...mercs]) {
      const fallen = m.deathT >= 0 || !!m.pokemon?.fainted;
      if (!team.includes(m) || fallen) {
        mercs.delete(m);
        continue;
      }
      const due = Math.round(price * MERC_RETAINER);
      const name = m.pokemon?.name ?? 'Le mercenaire';
      if (run.money >= due) {
        run.money -= due;
        runHud.notify({ title: 'Solde versée', text: `${name} reste — ${due} ₽.`, art: m.speciesId, color: '#8fd18f' });
        continue;
      }
      if (m === player) {
        // On le jouait : la main passe au suivant ; seul debout, il reste (sans solde, faute de mieux).
        const next = nextAlive();
        if (next < 0) continue;
        switchTo(next);
      }
      mercs.delete(m);
      m.ally?.reset();
      team.splice(team.indexOf(m), 1);
      active = team.indexOf(player);
      runHud.notify({ title: 'Mercenaire parti', text: `${name} s’en va, faute d’être payé (${due} ₽).`, art: m.speciesId, ko: true, color: '#e84040' });
    }
  };
  /**
   * Passe la main au membre i, là où il est : celui qu'on quitte redevient
   * compagnon, et sa chaîne de combo retombe (CombatArena._set_active).
   */
  const switchTo = (i: number) => {
    player.atk.comboStep = 0;
    player.ally?.reset();
    active = i;
    player = team[i];
    // Écart voulu : le rappel dans la Ball, puis le cri de celui qui entre, comme un changement en combat.
    sfx('swap');
    cry(player.speciesId, -4);
  };
  /** Un écran ouvert par-dessus le jeu : la simulation se fige. */
  const paused = () => rewardScreen.open || evolutionScreen.open || bossPreview.open || runSummary.open || settingsMenu.open || campScreen.open || statSheet.open || recruitScreen.open || swapScreen.open || talkScreen.open || trialCard.open || mining.open || trainScreen.open || starterScreen.open || quizScreen.open || journal.open || titleScreen.open || accountScreen.open;
  /** Clic sur un membre du HUD : comme Tab, mais vers celui-là, s'il est debout et qu'on l'est aussi. */
  const pickMember = (i: number) => {
    const m = team[i];
    if (paused() || i === active || !m || m.remote || player.deathT >= 0 || player.trapped || m.deathT >= 0 || !m.pokemon || m.pokemon.fainted) return;
    switchTo(i);
  };
  /** Rappels de la réserve qui peuvent relever ce membre : jamais un mercenaire (il repart à sa mort). */
  const revivesFor = (a: Actor) => (mode === 'run' && !a.runAlly ? revives : 0);

  /**
   * Fiche des statistiques (touche C) : en run, l'équipe telle qu'elle est
   * (PV du moment, dons) ; au Repaire, où seul celui qui mène se promène,
   * l'équipe composée telle qu'elle partira (attaques, objet, Vitalité).
   */
  const openStats = async () => {
    let entries: SheetEntry[];
    if (mode === 'run') {
      entries = team.flatMap((a) =>
        a.pokemon
          ? [{ mon: a.pokemon, item: a.runAlly ? undefined : heldItem(save.held[a.baseId]), ko: a.deathT >= 0 || a.pokemon.fainted, ally: a.runAlly, shiny: a.shiny }]
          : [],
      );
    } else {
      entries = await Promise.all(
        save.team.map(async (id) => {
          const lvl = startLevel(save, id, BASE_TEAM_LEVEL);
          const mon = await Pokemon.load(evolvedStart(speciesOf(save, id), lvl), lvl);
          mon.rename(save.mons[id]?.name);
          await equip(mon, id);
          return { mon, item: heldItem(save.held[id]), shiny: isShiny(save, id) };
        }),
      );
    }
    // Les services des habitants en cours (meta/errands.ts), avec le nom de qui les a confiés.
    const errands = await Promise.all(
      save.errands.list.map(async (e) => ({
        species: e.npc,
        name: (await loadInfo(e.npc)).name,
        where: ROOM_AT[e.room],
        text: contractText(e.contract),
        n: e.contract.n,
        goal: e.contract.goal,
        done: errandDone(e),
        reward: rewardOf(e.contract),
      })),
    );
    // Un écran a pu s'ouvrir pendant le chargement (Repaire) : on n'empile pas.
    if (paused() || dialogue.open) return;
    statSheet.show(entries, mode === 'run' ? run.boons : null, () => input.flush(), errands);
  };
  addEventListener('keydown', (e) => {
    if (actionOf(e.code) !== 'stats' || e.repeat || e.metaKey || e.ctrlKey || paused() || dialogue.open) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    void openStats();
  });
  /** Le plan du monde (panneau de l'arche) : au Repaire seulement. Le carnet de Xatu est un écran de poste (campscreen.ts). */
  const openJournal = () => {
    if (paused() || dialogue.open) return;
    // Au Repaire, un second onglet : le plan du camp lui-même (Renderer.plan, Camp.planMarks).
    // Recadré sur ce qu'on peut parcourir à pied (et ses repères), avec une marge de forêt : sans
    // le vallon, la carte n'était qu'un grand bois autour d'une clairière.
    const campPlan = (): CampPlan | null => {
      if (mode !== 'camp' || !camp.active) return null;
      const marks = camp.planMarks();
      let [x0, y0, x1, y1] = [world.w, world.h, 0, 0];
      const grow = (x: number, y: number) => {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      };
      for (let i = 0; i < world.reachable.length; i++) if (world.reachable[i] || world.water[i]) grow(i % world.w, (i / world.w) | 0);
      for (const m of marks) grow(Math.floor(m.x), Math.floor(m.y));
      const M = 4;
      const crop = { x: Math.max(0, x0 - M), y: Math.max(0, y0 - M - 2), w: 0, h: 0 };
      crop.w = Math.min(world.w, x1 + M) - crop.x;
      crop.h = Math.min(world.h, y1 + M) - crop.y;
      if (crop.w <= 0 || crop.h <= 0) return null;
      const art = renderer.plan(world, 0.5, crop);
      const shift = (p: { x: number; y: number }) => ({ x: p.x - crop.x, y: p.y - crop.y });
      return art ? { art, w: crop.w, h: crop.h, marks: marks.map((m) => ({ ...m, ...shift(m) })), me: shift(player) } : null;
    };
    journal.show(save, () => input.flush(), mode === 'camp' ? campPlan : null);
  };

  /** `shiny` : forcé (panneau de test) ; sinon tiré en run (meta/shiny.ts). */
  const spawnEnemy = (id: number, level: number, x: number, y: number, role: Actor['role'] = 'wild', shiny?: boolean) => {
    const a = new Actor(id, x, y);
    // Barres de PV : 2 pour un Pokémon de champion, 5 pour son as (EnemyAI.gd:200-206).
    a.role = role;
    // Chromatique (meta/shiny.ts) : un sauvage dont la lignée se recrute, 1 sur 1024 (1 sur 128 en
    // Horde) ; au temple, le légendaire d'un étage déjà vaincu, 1 sur 16. Charme Chroma compris.
    const floorBoss = templeRun && role === 'boss' && run.templeFloors[run.templeFloor]?.boss === id;
    // Le gardien affronté : l'écran de Roigada le dévoile désormais (les étages sont tirés au sort).
    if (floorBoss && mode === 'run' && net.role !== 'client' && noteTempleFloor(save, id, 'met')) writeSave(save);
    const rule = floorBoss ? run.templeRules[run.templeFloor] : undefined;
    if (rule) towerRuleOf.set(a, rule);
    a.shiny =
      shiny ??
      (mode === 'run' &&
        (role === 'wild' && canBeShiny(id) ? rollShiny(save, run.special === 'horde' ? 'horde' : 'wild') : floorBoss && save.temple.beaten.includes(id) && rollShiny(save, 'temple')));
    a.bars = a.barsLeft = role === 'boss' ? 5 : role === 'champion' ? (team.length >= 4 ? 3 : 2) : 1;
    // Dans l'eau, seulement les espèces aquatiques, qui y nagent elles-mêmes. Pas les Pokémon d'un
    // champion (retour de test : au Lac, ils nageaient au large, hors d'atteinte, et la salle restait
    // bloquée) : ils restent sur la terre ferme, et celui qui apparaîtrait dans l'eau va au centre.
    if (SWIMMERS.has(id) && role === 'wild') a.canSwim = a.nativeSwimmer = true;
    const i = Math.floor(y - 0.05) * world.w + Math.floor(x);
    if (world.water[i] && role !== 'wild') {
      a.x = a.prevX = world.hub.x;
      a.y = a.prevY = world.hub.y;
    } else if (world.water[i]) {
      a.swimming = true;
      a.swimBlend = 1;
    }
    attach(a, false, level);
    wild.push(a);
    // Le gardien d'un étage de la tour : l'arène se ferme sur le hall (Combat.closeArena).
    if (floorBoss && mode === 'run') combat.closeArena(world.hub.x, world.hub.y);
    // Le Pokédex note l'espèce dès qu'on la croise.
    if (markSeen(save, id)) writeSave(save);
    return a;
  };

  // Danse Pluie, Zénith, Tempête de Sable, Grêle : le temps de la salle change jusqu'à ce qu'elle
  // soit libérée (l'éclaircie de fin de salle le remet au clair). Pas en grotte, à la boutique ni
  // au Repaire, où le ciel ne compte pas.
  combat.weatherMove = (w) => {
    if (mode !== 'run' || cave.active || run.isShop() || roomWeather === w) return;
    roomWeather = w;
    setWeather(weatherNow());
    runHud.notify({ title: WEATHERS[w].name, text: WEATHERS[w].hint, icon: WEATHERS[w].icon });
  };
  /**
   * Talents d'entrée (data/abilities.ts), une fois par Pokémon et par salle, du côté de l'équipe
   * comme des sauvages et des champions. Météo : Crachin, Sécheresse, Sable Volant ou Alerte
   * Neige changent le temps de la salle ; le dernier arrivé l'emporte. Intimidation : l'Attaque
   * des adversaires à portée baisse, et chaque adversaire qui arrive face à un intimidateur
   * encore debout l'est à son tour.
   */
  const talentsSeen = new Set<Actor>();
  const intimidated = new Set<Actor>();
  const standing = (a: Actor) => a.deathT < 0 && Boolean(a.pokemon) && !a.pokemon!.fainted;
  /** Dernier « rugissement » de chaque intimidateur (horloge de la page, ms) : un geste par seconde au plus. */
  const roared = new Map<Actor, number>();
  const intimidate = (by: Actor, foe: Actor) => {
    if (intimidated.has(foe) || Math.hypot(foe.x - by.x, foe.y - by.y) > INTIMIDATE_RANGE) return;
    intimidated.add(foe);
    foe.pokemon!.applyBuff('atk', INTIMIDATE_MULT, INTIMIDATE_TIME);
    fx.number('debuff', foe.x, foe.y, 0, 'ATT ↓');
    // Retour de test (16 novembre 2026 : « montrer qu'il fait intimidation ») : l'intimidateur fait
    // son geste d'attaque, tourné vers sa cible, avec l'animation de Rugissement (Essentials, Growl),
    // et le nom du talent au-dessus de lui.
    const now = performance.now();
    if (now - (roared.get(by) ?? -Infinity) < 1000) return;
    roared.set(by, now);
    by.dir = dirFromVector(foe.x - by.x, foe.y - by.y);
    by.playAction(['Attack', 'Shoot', 'Charge'], 0);
    fx.attackAnim('normal', by.x, by.y, 'growl', true);
    fx.number('buff', by.x, by.y, 0, 'Intimidation');
    sfx('statDown');
  };
  // (Par l'espèce dessinée : `baseId` est l'uid du membre pour l'équipe du Repaire.)
  const intimidates = (a: Actor) => INTIMIDATE.has(a.speciesId);
  const entryTalents = () => {
    if (mode !== 'run' || cave.active || run.isShop() || net.role === 'client') return;
    // Intimidation : chaque adversaire debout qui passe à portée d'un intimidateur debout, une fois par salle.
    for (const [side, other] of [[team, wild], [wild, team]] as const) {
      for (const a of side) {
        if (!standing(a) || !intimidates(a)) continue;
        for (const f of other) if (standing(f)) intimidate(a, f);
      }
    }
    for (const a of [...team, ...wild]) {
      if (talentsSeen.has(a) || !standing(a)) continue;
      talentsSeen.add(a);
      // (L'arène du Village est d'intérieur, les salles calmes ont leur ambiance : pas de temps à changer.)
      if ((run.isBoss() && run.biome === 'village') || run.special === 'spring' || run.special === 'altar' || run.special === 'dojo' || run.special === 'pension') continue;
      const t = WEATHER_ABILITIES[a.speciesId];
      if (!t || roomWeather === t.weather) continue;
      roomWeather = t.weather;
      setWeather(weatherNow());
      sfx('ability');
      fx.number('buff', a.x, a.y, 0, t.name);
      const w = WEATHERS[t.weather];
      runHud.notify({ title: `Talent : ${t.name}`, text: `${a.pokemon!.name} : ${w.name.toLowerCase()} (${w.hint})`, icon: w.icon, art: a.speciesId });
    }
  };

  /**
   * L'as d'un champion méga-évolue en entamant ses deux dernières barres
   * (ajout, comme les champions des jeux récents), s'il a une forme Méga :
   * types et stats de la Méga, bonus de boss, attaques et barres gardés,
   * nom annoncé au-dessus de lui. Le changement de forme est instantané : la
   * barre qui se remplit et l'éclat doré font déjà la mise en scène.
   */
  /**
   * Les phases de l'as d'un champion (retour de test du 17 novembre 2026 : « à six, les combats ne
   * sont pas épiques… plusieurs phases, plusieurs types d'attaques, des invocations, des
   * sous-fifres ») : à chaque barre brisée, le champion lance une réplique ; à la quatrième et à la
   * dernière, il appelle des sbires de son type (plus nombreux si l'équipe est grande) ; à la
   * deuxième, l'as méga-évolue s'il le peut (plus bas) ; à la dernière, il enrage (enemy.ts).
   */
  const BOSS_PHASE_LINES: Record<number, string> = {
    4: 'Pas mal… Mais on ne fait que commencer ! Renforts !',
    3: 'Montre-leur ce que tu vaux !',
    2: 'Sens-tu cette puissance ?',
    1: 'Tout ou rien ! Déchaîne-toi !',
  };
  /** Combien de sbires l'as appelle à la fois : 1, plus un par paire de membres de l'équipe. */
  const minionCount = () => 1 + Math.floor(team.filter((m) => !m.runAlly).length / 2);
  const summonMinions = (boss: Actor) => {
    const champ = run.champion;
    // Des formes de base, celles que le joueur ne vit pas comprises (Férosinge, pas Colossinge : escortPreviousOf).
    const pool = typeMates(champ.type).filter((id) => escortPreviousOf(id) === null && !SWIMMERS.has(id));
    if (!pool.length) return;
    const n = minionCount();
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random();
      let x = boss.x + Math.cos(ang) * 2.6;
      let y = boss.y + Math.sin(ang) * 2;
      const c = Math.floor(y - 0.05) * world.w + Math.floor(x);
      if (world.blocked[c] || world.water[c]) {
        x = boss.x;
        y = boss.y + 1.5;
      }
      const id = pool[Math.floor(Math.random() * pool.length)];
      const m = spawnEnemy(id, Math.max(2, run.roomLevel - 2), x, y, 'wild');
      fx.ballSend(x, y);
      trainer?.cheer();
      m.brain?.provoke();
    }
    sfx('ballDrop');
  };
  /** La surprise du champion (data/champions.ts, TWISTS), quand son as entame ses deux dernières barres. */
  /** Les as qui ont déjà eu leur surprise : une seule par combat (Lait à Boire lui rend une barre, il repasserait par là). */
  const twisted = new WeakSet<Actor>();
  const championTwist = (boss: Actor) => {
    const tw = TWISTS[run.champion.name];
    if (!tw || twisted.has(boss)) return;
    twisted.add(boss);
    // Sa réplique couvre celle de la phase : c'est le moment fort du combat.
    if (tw.line) trainerSay(tw.line);
    if (tw.move) combat.callout(boss, `${tw.move} !`);
    if (tw.weather) {
      combat.weatherMove(tw.weather, boss);
      combat.addShake(0.12);
    }
    // (La barre qui vient de casser remonte déjà au plein : le soin lui rend une barre entière de plus.)
    if (tw.heal && boss.pokemon && boss.barsLeft < boss.bars) {
      boss.barsLeft++;
      boss.pokemon.hp = boss.pokemon.maxHp;
      fx.attackAnim('fx_boost', boss.x, boss.y);
      boss.flash = { color: '#fff6d0', t: 0.4, dur: 0.4, alpha: 0.8 };
      sfx('heal');
    }
    if (tw.rage && !boss.enraged) {
      boss.enraged = true;
      combat.addShake(0.25);
      fx.impact(boss.x, boss.y, '#ff5040');
      sfx('ability');
    }
    if (tw.minions) summonMinions(boss);
    const twin = tw.twin;
    if (!twin || boss.partner) return;
    // Il sort d'une Poké Ball à côté de l'as, sous sa forme Méga d'emblée s'il en a une ; ses PV sont ceux de l'as.
    const form = megaFormsOf(boss.speciesId)[0];
    const id = form?.id ?? boss.speciesId;
    const x = boss.x + 2;
    const y = boss.y;
    const c = Math.floor(y - 0.05) * world.w + Math.floor(x);
    const at = world.blocked[c] || world.water[c] ? { x: boss.x - 2, y: boss.y } : { x, y };
    const a = new Actor(id, at.x, at.y);
    a.role = 'boss';
    a.sheetId = twin.sheet ?? null;
    a.partner = boss;
    a.sharesHp = true;
    if (form) a.mega = 1;
    boss.partner = a;
    attach(a, false, boss.pokemon?.level ?? run.roomLevel);
    wild.push(a);
    fx.ballSend(at.x, at.y);
    trainer?.cheer();
    window.setTimeout(() => {
      if (a.deathT >= 0 || !a.pokemon) return;
      combat.mirror(a);
      a.pokemon.rename(twin.name);
      combat.callout(a, twin.name);
      a.brain?.provoke();
    }, 900);
  };
  combat.phase = (e) => {
    if (mode === 'run' && e.role === 'boss') {
      const line = BOSS_PHASE_LINES[e.barsLeft];
      if (line) trainerSay(line);
      combat.callout(e, `Phase ${6 - e.barsLeft}`);
      if (e.barsLeft === 4 || e.barsLeft === 1) summonMinions(e);
      if (e.barsLeft === 1 && !e.enraged) {
        e.enraged = true;
        combat.addShake(0.25);
        fx.impact(e.x, e.y, '#ff5040');
        sfx('ability');
      }
    } else if (mode === 'run' && e.role === 'champion' && run.isBoss() && Math.random() < 0.5) trainerSay(['Tiens bon !', 'Ne lâche rien !', 'Encore un effort !'][Math.floor(Math.random() * 3)]);
    if (mode === 'run' && e.role === 'boss' && e.barsLeft === 2 && !e.sharesHp) championTwist(e);
    const mon = e.pokemon;
    const forms = mon && e.role === 'boss' && e.barsLeft === 2 && !e.mega && !e.sharesHp ? megaFormsOf(mon.id) : [];
    const form = forms[Math.floor(Math.random() * forms.length)];
    if (!mon || !form) return;
    e.mega = form.collab ? 1 : 1.2;
    void Promise.all([loadSheet(sheetIdOf(form.id), PLAYER_ACTIONS, e.shiny), Pokemon.load(form.id, mon.level, false), loadInfo(form.id)]).then(([sheet, mega, info]) => {
      if (!sheet || e.pokemon !== mon || mon.fainted || e.deathT >= 0) return;
      mega.inherit(mon);
      e.speciesId = form.id;
      e.sheet = sheet;
      e.info = info;
      e.pokemon = mega;
      e.flash = { color: '#ffffff', t: 0.35, dur: 0.35, alpha: 1 };
      fx.attackAnim('fx_boost', e.x, e.y);
      combat.callout(e, `Méga-évolution : ${form.name} !`);
      combat.addShake(0.18);
      sfx('ability');
    });
  };

  /**
   * L'ambiance des salles calmes (retour de test du 16 novembre 2026 : « une ambiance différente
   * pour chaque salle, un truc plus sombre, la nuit… ») : l'Autel à la nuit tombée (ses torches
   * éclairent), la Source au crépuscule et ses lucioles, le Dojo au soleil couchant, la Pension un
   * matin doré.
   */
  const SPECIAL_AMBIANCE: Record<'spring' | 'altar' | 'dojo' | 'pension', Ambiance> = {
    altar: { tint: '#5a3a7a', tintAlpha: 0.28, light: '#b48ce8', lightAlpha: 0.05, desat: 0.15, vignette: 0.55, particles: 'motes', night: 0.75 },
    spring: { tint: '#7fb8d8', tintAlpha: 0.2, light: '#d8fbff', lightAlpha: 0.1, desat: 0, vignette: 0.35, particles: 'fireflies', night: 0.35 },
    dojo: { tint: '#ff8a4a', tintAlpha: 0.34, light: '#ffc27a', lightAlpha: 0.16, desat: 0, vignette: 0.35, particles: 'leaves', night: 0.15 },
    pension: { tint: '#fff1c8', tintAlpha: 0.04, light: '#fff6d0', lightAlpha: 0.14, desat: 0, vignette: 0.12, particles: 'pollen' },
  };

  /** Génère la salle courante de la run et y place le joueur (PV et statuts conservés). */
  const loadRoom = (first: boolean) => {
    // Boutique et arène du champion : toujours les mêmes pour un biome donné (graine fixe), quelle que soit la run.
    // (La tour du temple aussi, sur la graine du biome de l'étage : voir roomWorld.)
    const arena = run.isBoss() || templeRun;
    const seed = run.isShop() ? 7001 + BIOME_ORDER.indexOf(run.biome) * 131 : arena ? 9001 + BIOME_ORDER.indexOf(run.biome) * 137 : run.mapSeed;
    // Une grotte s'ouvre parfois dans une falaise (Run.hasCave) ; jamais à la boutique.
    // On entre par le bord d'en face de la porte prise (Run.entrySide) : la boutique et l'arène gardent leur allée du sud.
    // Les salles calmes ont leur petite salle ronde (layouts.ts, sanctuaire) ; le panneau peut forcer les autres.
    // (Le temple aussi : decorateTemple refait ensuite toute la salle, close, sur cette carte.)
    const calmRoom = run.special === 'spring' || run.special === 'altar' || run.special === 'dojo' || run.special === 'pension' || run.special === 'temple';
    const layout = calmRoom ? 'sanctuaire' : opts.layout === 'auto' ? undefined : opts.layout;
    // Toute la tour se joue dans le hall du temple, habillé aux couleurs du biome de l'étage (world/arena.ts,
    // decorateTemple ; retour du 7 décembre 2026 : « j'ai envie d'avoir vraiment l'impression d'être dans
    // la tour »). Le biome de la clé dit l'étage, chez l'hôte comme chez ses invités.
    roomKey = { kind: 'room', biome: run.biome, seed, store: run.isShop(), cave: run.hasCave(), layout, mouthUsed: false, entry: arena ? 'S' : run.entrySide, arena, temple: templeRun || undefined };
    world = roomWorld(roomKey);
    genObjs.set(world, new Set(world.objects));
    outdoor = null;
    megaRevert();
    megaUsed = false;
    talentsSeen.clear();
    intimidated.clear();
    roared.clear();
    cave.clear();
    berries.build(world, BIOMES[run.biome].berry);
    // Les salles calmes (Source, Autel, Dojo, Pension) ont leur ambiance : ni pièges de terrain
    // (tourbillons de sable…), ni météo (retour de test du 16 novembre 2026).
    const calm = run.special === 'spring' || run.special === 'altar' || run.special === 'dojo' || run.special === 'pension';
    if (calm) hazards.clear();
    // (Dans la tour du temple, comme chez un champion : ni bourrasques d'automne ni tourbillons, qui
    // sont du plein air. La lave de l'étage du Volcan brûle toujours.)
    else hazards.build(world, run.mapSeed, run.isBoss() || templeRun);
    chests.build(world);
    roomHurt = false;
    questProgress({ kind: 'act', act: run.act });
    director.setHidden(false);
    renderer.bake(world);
    // Nager : seulement avec la CS Surf (retour de test : « je pouvais déjà aller dans l'eau
    // à la plage et au lac, alors que non »). Repli : une salle dont une porte ne s'atteint
    // pas à pied laisse nager, pour qu'on n'y reste jamais coincé.
    director.swim = swimRoom(world);
    for (const m of team) m.canSwim = director.swim;
    player.x = player.prevX = world.spawn.x;
    player.y = player.prevY = world.spawn.y;
    gatherTeam();
    for (const m of team) {
      m.atk.reset();
      m.slideDx = m.slideDy = 0;
    }
    player.dir = 0;
    player.action = null;
    player.swimming = false;
    player.swimBlend = 0;
    wild = [];
    combat.reset();
    footprints.reset();
    fieldFx.reset();
    particles.reset();
    skyParticles.reset();
    const before = first ? 'clear' : roomWeather;
    // L'arène du Village est une salle d'intérieur : ni pluie, ni pollen. Toute la tour du temple aussi :
    // pas de météo sous son toit (ses particules d'ambiance, neige, braises ou feuilles, restent celles
    // de l'étage : world.ambiance).
    const indoor = (run.isBoss() && run.biome === 'village') || templeRun;
    // Le ciel découle de celui de la salle d'avant (world/weather.ts) ; une boutique ou un intérieur le laisse en pause.
    roomWeather = run.isShop() || indoor || calm ? 'clear' : opts.weather !== 'run' ? opts.weather : rollWeather(run.biome, run.mapSeed, first ? undefined : lastSky);
    if (!run.isShop() && !indoor && !calm) lastSky = roomWeather;
    setWeather(weatherNow());
    // Le ciel change : on dit ce que ça change au combat.
    if (roomWeather !== before && roomWeather !== 'clear') runHud.notify({ title: WEATHERS[roomWeather].name, text: WEATHERS[roomWeather].hint, icon: WEATHERS[roomWeather].icon });
    // (Avant director.start, qui pose le champion au bord de son arène et lance sa réplique :
    // remis à zéro après, ils disparaissaient aussitôt — retour de test du 17 novembre 2026,
    // « on ne voit pas les dresseurs pendant les combats ».)
    boonOffer = null;
    skillOffer = null;
    skillFor = null;
    skillTakers.clear();
    trainer = null;
    trainerVanishT = 0;
    dialogue.close();
    director.start(world, run, opts.wild, first);
    // Les portes gardées par Surf ont leur mare en tuiles, posée au sol : on recuit le sol.
    if (director.surfPools(world)) renderer.bake(world);
    // Le boss a sa musique (CombatArena.gd:1610) ; les autres salles, boutique comprise, la leur (écart voulu, sounds.ts).
    audio.playMusic(roomMusic());
    document.documentElement.style.setProperty('--biome', BIOME_COLOR[run.biome]);
    // Record de la salle la plus loin atteinte (affiché chez Xatu).
    if (run.room + 1 > save.bestRoom) {
      save.bestRoom = run.room + 1;
      writeSave(save);
    }
    if (run.isBiomeEntry) {
      runHud.announce(run.placeName, BIOME_COLOR[run.biome]);
      // Le carnet note les biomes atteints (la Prairie, d'où l'on part, compte d'office).
      const where = run.onVictoryRoad ? 'victoire' : run.biome;
      if (!save.visited.includes(where)) {
        save.visited.push(where);
        writeSave(save);
      }
      // La route prise depuis le biome de l'acte d'avant, pour le plan du Repaire.
      const from = run.act > 0 ? run.biomes[run.act - 1] : null;
      const trail = from && !run.onVictoryRoad ? `${from}>${run.biome}` : null;
      if (trail && !save.trails.includes(trail)) {
        save.trails.push(trail);
        writeSave(save);
      }
    }
    // Boutique : le marchand derrière son comptoir, l'étal, l'affiche et les Pokémon de la place.
    shop.clear();
    if (run.isShop() && net.role !== 'client') payMercs();
    if (run.isShop()) shop.start(world, run, run.rng);
    merchant.clear();
    landing.clear();
    // Son propre tirage, tiré de la graine de la salle : parier ou non ne change pas les portes suivantes.
    if (run.special === 'merchant') merchant.start(world, run, new Rng(run.mapSeed ^ 0x4d656f77));
    // Tour du temple : l'éboulis qui bouche l'escalier pendant les vagues (run/landing.ts).
    if (run.special === 'temple') landing.start(world);
    spring.clear();
    if (run.special === 'spring') spring.start(world);
    altar.clear();
    // Tirage à part, de la graine de la salle, comme le marchand.
    if (run.special === 'altar') altar.start(world, () => new Rng(run.mapSeed ^ 0x416c7472).next());
    dojo.clear();
    if (run.special === 'dojo') dojo.start(world);
    pension.clear();
    if (run.special === 'pension') pension.start(world);
    // Leur ambiance (à la place de celle du biome) et leurs décors de sol, posés après coup : le sol se recuit.
    residents.clear();
    if (run.special === 'spring' || run.special === 'altar' || run.special === 'dojo' || run.special === 'pension') {
      world.ambiance = SPECIAL_AMBIANCE[run.special];
      renderer.bake(world);
      // Le décor a pu chasser un arbre à baies ou le coffre de la place : on les relit.
      berries.build(world, BIOMES[run.biome].berry);
      chests.build(world);
      // Leurs habitants (run/residents.ts), dans les coins que la salle leur a laissés.
      const spots = { spring: spring.spots, altar: altar.spots, dojo: dojo.spots, pension: pension.spots }[run.special];
      residents.spawn(run.special, spots, save.errands.list, new Rng(run.mapSeed ^ 0x52657369));
    }
    // Les dons valent pour toute l'équipe (BoonHooks) : chaque membre, le Pokémon mené en tête, et
    // ses dons de statistique à jour (un membre arrivé depuis, recrue ou invité revenu, les reçoit).
    const field = [player, ...team.filter((m) => m !== player)];
    for (const m of field) combat.hooks.syncStats(m);
    combat.hooks.onRoomEnter(field, run, !first && run.room % ROOMS_PER_ACT === 0, run.rng);
    // Test de la grotte (panneau) : chaque salle de combat part de sa grotte ; la salle attend dehors, figée.
    if (opts.biome === 'grotte' && !run.isShop() && !run.isBoss()) enterCave();
    else netRoom(roomKey, BIOME_COLOR[run.biome], roomMusic());
  };

  /**
   * La musique d'une salle de run : celle de son biome (sounds.ts, BIOME_TRACKS), celle de la
   * boutique, de la Route Victoire ; le combat seulement chez le champion.
   */
  function roomMusic(): MusicId {
    // Le combat change selon l'adversaire (retour de test : « d'autres musiques vraiment plus d'ambiance ») :
    // le Maître de la Ligue, le Conseil, le dresseur final, l'arène du Village, les champions.
    if (run.isBoss()) {
      if (run.onVictoryRoad) return run.champion.name === LEAGUE_MASTER ? 'bosschamp' : 'bosselite';
      if (run.isFinal) return 'bosschamp';
      return run.biome === 'village' ? 'gym' : 'bossgym';
    }
    if (run.isShop()) return 'shop';
    if (run.onVictoryRoad) return 'victoire';
    return run.biome;
  }

  /** La carte d'une salle de run, la même chez l'hôte et chez ses invités (arène décorée comprise). */
  function roomWorld(k: Extract<WorldKey, { kind: 'room' }>): WorldMap {
    const biome = k.biome as keyof typeof BIOMES;
    const w = generate(BIOMES[biome], k.seed, { store: k.store, arena: k.arena, cave: k.cave, layout: k.layout as LayoutId | undefined, entry: k.entry });
    // La tour du temple a ses propres salles (world/arena.ts, decorateTemple), une par biome d'étage.
    if (k.temple) decorateTemple(w, biome);
    else if (k.arena) decorateArena(w, biome);
    return w;
  }

  /** L'arène d'intérieur du Village (world/arena.ts, buildGym) : pas de particules d'ambiance. */
  function indoorRoom(): boolean {
    return mode === 'run' && !cave.active && run.isBoss() && run.biome === 'village';
  }

  /** L'équipe peut-elle nager dans cette salle ? Avec Surf, toujours ; sans, seulement si une porte l'exige. */
  function swimRoom(w: WorldMap): boolean {
    if (save.cs.includes('surf') || net.inRun) return true;
    const land = landReachable(w);
    return w.exits.some((e) => !land[Math.floor(e.y - 0.05) * w.w + Math.floor(e.x)]);
  }

  /** Le champion qui parle : son portrait de combat d'Essentials (import-assets.ts). */
  const speaker = (champ: Champion, final: boolean): Speaker => ({
    name: champ.name,
    role: final ? 'Dresseur final' : 'Champion de la Ligue',
    type: champ.type,
    sprite: `/game/assets/essentials/trainers/battle/${champ.sprite.replace(/^trainer_/, '')}`,
  });

  /**
   * Offres de « Nouvelle attaque » par Pokémon : celle du Pokémon joué est
   * tirée à l'apparition de la récompense (`first`), les autres à la demande,
   * une fois chacune, quand on les choisit dans « Pour qui ? ».
   */
  const skillOffers = (first: SkillOffer | null) => {
    const offers = new Map<Pokemon, Promise<SkillOffer>>();
    if (first && player.pokemon) offers.set(player.pokemon, Promise.resolve(first));
    return (mon: Pokemon) => {
      let o = offers.get(mon);
      if (!o) offers.set(mon, (o = rollSkillOffer(mon, run.rng)));
      return o;
    };
  };
  const learnMove = (mon: Pokemon, move: Move, replace: number) => {
    const learned = tune({ ...move, levelLearned: 0 });
    sfx('moveLearnt');
    if (replace >= 0) mon.moves[replace] = learned;
    else mon.moves.push(learned);
    mon.movesVersion++;
    // Celui qui vient de choisir n'a pas besoin qu'on le lui redise : la carte ne part que pour le
    // choix d'un invité en ligne, que l'hôte n'a pas vu (moins de notifications, 27 novembre 2026).
    if (uiTarget) runHud.notify({ title: 'Nouvelle attaque', text: `${mon.name} apprend ${learned.name}.`, art: mon.id, color: typeColor(learned.type) });
  };
  const strengthen = (mon: Pokemon, slot: number) => {
    const old = mon.moves[slot];
    // Deuxième renforcement d'une lignée (Pistolet à O → Vibraqua → Hydrocanon) : la capacité évolue.
    void evolveMove(old).then((evo) => {
      if (mon.moves[slot] !== old) return;
      if (evo) {
        mon.moves[slot] = evo;
        sfx('moveLearnt');
        mon.movesVersion++;
        runHud.notify({ title: 'Attaque évoluée', text: `${old.name} devient ${evo.name} (puissance ${evo.power}).`, art: mon.id, color: typeColor(evo.type) });
        return;
      }
      upgradeMove(old);
      sfx('moveLearnt');
      mon.movesVersion++;
      if (uiTarget) runHud.notify({ title: 'Attaque renforcée', text: `${old.name} : puissance ${old.power}.`, art: mon.id, color: typeColor(old.type) });
    });
  };

  /**
   * Invocation (combat/boons.ts, SUMMON_RANKS) : un allié de run, comme un mercenaire de la boutique
   * mais sans prix ni solde (il n'entre pas dans `mercs`), sort de sa Poké Ball à côté du Pokémon joué.
   */
  const summonAlly = (rarity: number) => {
    const rank = SUMMON_RANKS[rarity];
    const pool = MERC_POOLS[rank.pool];
    const id = pool[run.rng.int(pool.length)];
    const m = newMember(id, player.x + 0.8, player.y + 0.4, Math.max(1, 10 + run.room + rank.lvl));
    m.runAlly = true;
    team.push(m);
    fx.ballSend(m.x, m.y);
    runHud.notify({ title: 'Invocation', text: `Un ${rank.name} rejoint l’équipe pour toute la run.`, art: id, color: RARITY_COLOR[rarity] });
  };
  /** Le don choisi : une ultime remplace la précédente ; un don de statistique s'applique tout de suite. */
  const claimBoon = (offer: BoonOffer, id: string, rarity: number) => {
    const boons = run.boons;
    sfx('moveLearnt');
    if (id.startsWith('__ult__')) {
      boons.ult = offer.donor;
      boons.ultGauge = 0;
      runHud.notify({ title: 'Ultime obtenue', text: `${DONORS[offer.donor].ult} · touche R`, art: DONORS[offer.donor].dex, color: 'var(--yel)' });
    } else {
      const got = boons.grant(id, rarity);
      if (id === 'psy_summon') summonAlly(got);
      // Un don de statistique vaut pour chaque membre de l'équipe, invités en ligne compris (il
      // n'allait qu'à celui qui l'avait choisi) ; repris, il n'ajoute que l'écart de rareté.
      if (STAT_BOONS[id]) for (const m of team) combat.hooks.syncStats(m);
      if (uiTarget) runHud.notify({ title: 'Don obtenu', text: `${BOONS[id].name} · ${RARITY_NAME[got]}`, art: DONORS[offer.donor].dex, color: RARITY_COLOR[got] });
    }
    // La page du légendaire au carnet de Xatu (meta/feats.ts) : un don jamais obtenu la fait
    // avancer, on le dit tout de suite ; une page remplie se réclame au Repaire.
    const page = noteBoon(save, id);
    if (!page) return;
    writeSave(save);
    // Seule une page remplie se dit : l'avancée don après don se lit au carnet (moins de notifications).
    if (page.filled) runHud.notify({ title: 'Exploit', text: `${page.feat.name} : page remplie. Réclame-la à Xatu, au Repaire.`, icon: 'feat', color: 'var(--yel)' });
  };

  /**
   * `temple` : la tour du temple (meta/temple.ts) : cinq étages, chacun le hall du temple habillé
   * aux couleurs de son terrain, le dernier avec son autel (world/arena.ts, decorateTemple).
   * Ne compte pas comme une run.
   */
  const newRun = (temple = false) => {
    mode = 'run';
    templeRun = temple;
    templeShiny = false;
    towerItems = [];
    towerPotions = temple ? TOWER_POTIONS_START : 0;
    potionWait = 0;
    camp.clear();
    campScreen.close();
    cave.clear();
    outdoor = null;
    run = newRunState(temple ? 'village' : undefined);
    if (temple) {
      run.special = 'temple';
      run.templeFloor = 0;
      // Les étages dans un ordre neuf à chaque essai : on ne sait pas ce qui attend en haut. Un tirage
      // frais, pas la graine de la run (opts.seed n'avance qu'à la fin d'une run ordinaire : deux
      // essais de suite auraient eu le même ordre, les mêmes objets, les mêmes recrues).
      run.templeFloors = shuffleFloors(towerRoll);
      run.templeRules = drawTowerRules(towerRoll, run.templeFloors.length);
      run.templeBiome = run.templeFloors[0].biome;
      run.templeTeam = 1;
      noteTempleFloor(save, run.templeFloors[0].boss, 'seen');
      // La première vague au niveau moyen de l'équipe du Repaire, deux crans en dessous.
      const lv = save.team.map((id) => startLevel(save, id, BASE_TEAM_LEVEL));
      run.templeLevel = Math.max(5, Math.round(lv.reduce((a, b) => a + b, 0) / (lv.length || 1)) - 2);
    }
    combat.run = run;
    // Les dons de compagnons (Empathie, Lien Psychique, Résurrection, Sacrifice) ne sont proposés
    // qu'à une équipe : seul, ils ne feraient rien.
    run.boons.teamSize = save.team.length;
    // Invocation : pas en ligne (un Pokémon par joueur), ni dans la tour, ni l'équipe déjà pleine.
    run.boons.summonOk = () => !net.inRun && !templeRun && team.length < 6;
    // Le souvenir porté (Save.keepsake) : son légendaire ouvre la run, ses premières cartes au moins
    // Rares (combat/boons.ts). Pas dans la tour (pas de dons), ni chez un invité (l'hôte tire les portes).
    run.boons.keepsake = !templeRun && net.role !== 'client' && save.keepsake && (DONORS as Record<string, unknown>)[save.keepsake] ? (save.keepsake as DonorId) : null;
    run.boons.keepsakeDone = false;
    if (run.boons.keepsake) {
      const g = DONORS[run.boons.keepsake];
      runHud.notify({ title: `Souvenir ${/^[AEIOUÉÈ]/.test(g.name) ? 'd’' : 'de '}${g.name}`, text: 'Son premier don de la run viendra vite, et au moins Rare.', art: g.dex, color: 'var(--yel)' });
    }
    // Améliorations du Repaire : Partage d'XP et Bourse de départ.
    combat.hooks.metaXp = 1 + 0.2 * level(save, 'xp');
    combat.hooks.metaDash = level(save, 'dash');
    combat.hooks.towerRegen = combat.hooks.towerLeech = combat.hooks.towerSitrus = false;
    run.money = 100 * level(save, 'purse');
    runNuzlocke = opts.nuzlocke && !net.inRun;
    nuzCaptured.clear();
    if (runNuzlocke) runHud.notify({ title: 'Mode Nuzlocke', text: 'Un Pokémon encore K.O. ou capturé en fin de run sera relâché pour de bon.', icon: 'faint', color: '#e84040' });
    // La visée (Combat.aimed) ne vaut que dans la tour : on le dit en entrant, sinon les coups qui ratent surprennent.
    if (temple) announceRule(0);
    if (temple || aimAll) runHud.notify({ title: 'Ici, on vise', text: 'Tes coups s’accrochent à l’ennemi le plus proche (anneau doré) : marche vers un autre pour changer de cible. La forme au sol montre où ils tombent.', art: ISLAND_NPCS.hermits[0], color: '#f2c24f' });
    runBaies = 0;
    for (const r of RESOURCE_IDS) runRes[r] = 0;
    stats.reset();
    runWon = false;
    if (!temple) save.runs++;
    writeSave(save);
    rewardScreen.close();
    endT = -1;
    world = generate(BIOMES[run.biome], run.mapSeed, { layout: opts.layout === 'auto' ? undefined : opts.layout });
    buildTeam(world.spawn.x, world.spawn.y);
    loadRoom(true);
  };

  // ── Mode Nuzlocke (option des réglages) ──────────────────────────────
  /** L'option, figée au départ de la run (la changer en cours ne vaut que pour la suivante). */
  let runNuzlocke = false;
  /** Membres capturés par un sbire et pas encore libérés : perdus en fin de run en Nuzlocke. */
  const nuzCaptured = new Set<Actor>();
  /**
   * Fin de run en Nuzlocke : chaque membre du Repaire encore K.O. (ni Rappel ni Source ne l'a
   * relevé) ou resté capturé est relâché pour de bon. Jamais le dernier Pokémon de l'équipe
   * (exile le refuse), ni un allié de passage ou un joueur en ligne. Rend leurs noms.
   */
  const nuzlockeToll = (): string[] => {
    if (!runNuzlocke) return [];
    const lost: string[] = [];
    for (const a of [...team, ...nuzCaptured]) {
      if (a.runAlly || a.remote || !save.mons[a.baseId]) continue;
      const down = nuzCaptured.has(a) || !a.pokemon || a.pokemon.fainted || a.deathT >= 0;
      if (!down) continue;
      const name = monName(save, a.baseId, a.pokemon?.name ?? '?');
      if (exile(save, a.baseId)) lost.push(name);
    }
    nuzCaptured.clear();
    if (lost.length) writeSave(save);
    return lost;
  };

  /** Baies gagnées : versées tout de suite (une run abandonnée ne les perd pas), annoncées au retour. */
  const earn = (n: number) => {
    // En ligne : les Baies gagnées le sont aussi par chaque invité, dans sa propre sauvegarde.
    if (n > 0) shareLoot({ baies: n });
    save.baies += n;
    runBaies += n;
    stats.baies += n;
    writeSave(save);
  };

  /**
   * Le Repaire : la clairière de nuit, ses postes, et l'équipe qui suit le
   * Pokémon qui mène. On y revient après chaque run.
   */

  const enterCamp = () => {
    megaRevert();
    netEnd();
    clearNetScene();
    me = null;
    field.clear();
    clientEndT = -1;
    clientHud = null;
    mode = 'camp';
    endT = -1;
    rewardScreen.close();
    bossPreview.close?.();
    dialogue.close();
    trainer = null;
    wild = [];
    shop.clear();
    merchant.clear();
    landing.clear();
    spring.clear();
    altar.clear();
    dojo.clear();
    pension.clear();
    residents.clear();
    director.clear();
    cave.clear();
    berries.clear();
    chests.clear();
    hazards.clear();
    outdoor = null;
    buildCampWorld();
    refreshNews();
    renderer.bake(world);
    const at = hostCamp && campSpawn ? campSpawn : world.spawn;
    // Revenu avant que l'hôte ait quitté son bilan : on prendra sa place à côté de lui dès qu'il rentre.
    awaitSpawn = !!hostCamp && !campSpawn;
    campSpawn = null;
    buildTeam(at.x, at.y);
    player.dir = 4;
    combat.reset();
    footprints.reset();
    fieldFx.reset();
    particles.reset();
    document.documentElement.style.setProperty('--biome', '#ff9a3a');
    audio.playMusic('camp');
    runHud.announce('Le Repaire', '#ff9a3a', hostCamp ? 'CHEZ TON HÔTE' : 'CAMP DES REBELLES');
    // Hôte : au retour de run, les invités réapparaissent à côté de lui.
    for (const v of visitors) v.remoteIn = null;
    netCamp();
    if (runBaies > 0) runHud.notify({ title: 'Retour au Repaire', text: `+${runBaies} Baies rapportées de la run.`, icon: 'berry', color: 'var(--yel)' });
    const resGain = RESOURCE_IDS.filter((r) => runRes[r] > 0).map((r) => `+${runRes[r]} ${RESOURCES[r].name}`);
    if (resGain.length) runHud.notify({ title: 'Ressources', text: `${resGain.join(' · ')} ramassés en chemin.`, res: RESOURCE_IDS.find((r) => runRes[r] > 0), color: 'var(--yel)' });
    for (const r of RESOURCE_IDS) runRes[r] = 0;
    runBaies = 0;
    const back = save.missions.filter((m) => m && m.left <= 0).length;
    if (back) runHud.notify({ title: 'Missions', text: `${back > 1 ? `${back} Pokémon sont rentrés` : 'Un Pokémon est rentré'} de mission : récolte chez Démolosse.`, art: CAMP_NPCS.missions, color: 'var(--yel)' });
    const ripe = save.built.includes('field') ? save.garden.filter((p) => p && p.left <= 0).length : 0;
    if (ripe) runHud.notify({ title: 'Potager', text: `${ripe > 1 ? `${ripe} parcelles sont mûres` : 'Une parcelle est mûre'} : récolte chez Héliatronc.`, art: CAMP_NPCS.garden, color: 'var(--yel)' });
    if (save.nectar && save.nectar.left <= 0) runHud.notify({ title: 'Nectar', text: 'Un visiteur attend devant l’atelier.', art: save.nectar.visitor, color: 'var(--yel)' });
    // Une fois : où trouver la carte du monde (retour de test : « je ne sais pas si tu as fait la carte »).
    if (save.started && !save.intros.includes('journal-hint')) {
      save.intros.push('journal-hint');
      writeSave(save);
      runHud.notify({ title: 'Plan du monde', text: 'Le panneau près de l’arche montre la carte du monde ; Xatu, à côté, tient le carnet des exploits.', icon: 'origin', color: 'var(--yel)' });
    }
    const feats = readyFeats(save).length;
    if (feats) runHud.notify({ title: 'Exploits', text: `${feats > 1 ? `${feats} exploits sont` : 'Un exploit est'} à réclamer auprès de Xatu, près de l’arche.`, art: CAMP_NPCS.feats, color: 'var(--yel)' });
    welcomeStory();
    askStarter();
    // Invité par un lien avant d'avoir son premier Pokémon : le voilà prêt, la partie l'attend.
    if (invite && save.started && !titleScreen.open && !net.active) {
      const code = invite;
      invite = '';
      campScreen.joinCode = code; // déjà saisi quand il ouvrira l'écran de Roucarnage
      runHud.notify({ title: 'Invitation', text: `La partie ${code} t'attend : parle à Roucarnage, le code est déjà saisi.`, art: CAMP_NPCS.online, color: '#7ac0e8' });
    }
  };

  /** « Le Repaire · 5/6 Pokémon · 2 en attente » : la jauge des places, en haut à gauche. */
  const campPlaces = () => {
    const waiting = save.candidates.length;
    return `${REPAIRE.name} · ${roster(save).length}/${capacity(save)} Pokémon${waiting ? ` · ${waiting} en attente` : ''}`;
  };
  /** Les espèces de l'équipe, et celles des libérés qui restent au camp (ni dans l'équipe, ni en mission). */
  const campTeam = () => save.team.map((uid) => speciesOf(save, uid));
  const campUids = () => roster(save).filter((uid) => !save.team.includes(uid) && !busy(save, uid));
  const campDwellers = () => campUids().map((uid) => speciesOf(save, uid));
  /** Les chromatiques parmi eux : leurs rangs dans campDwellers() (meta/shiny.ts). */
  const campShiny = () => campUids().flatMap((uid, k) => (isShiny(save, uid) ? [k] : []));
  /** Le panneau de test compose l'équipe par espèce. */
  const syncPanelTeam = () => {
    opts.team = campTeam();
    saveOptions(opts);
    panel.refreshTeam();
  };
  /** Ce que les écrans du Repaire peuvent faire. */
  const campCtx: CampCtx = {
    save,
    persist: () => writeSave(save),
    teamChanged: () => {
      syncPanelTeam();
      // L'équipe qui suit change, là où on se tient ; les Pokémon libérés du feu se recomposent.
      const at = { x: player.x, y: player.y, dir: player.dir };
      enterCampKeep(at);
      // En ligne : le meneur est le Pokémon qu'on emmène ; les autres le voient changer.
      if (net.active) void myLoadout().then((lo) => net.setLoadout(lo));
    },
    depart: () => {
      input.flush();
      // Des invités dans le Repaire : Dracolosse les emmène aussi.
      if (net.role === 'host' && net.guests.length) campCtx.online.start();
      else newRun();
    },
    notify: (title, text, art) => runHud.notify({ title, text, art, color: 'var(--yel)' }),
    online: {
      loadout: () => myLoadout(),
      start: () => {
        // L'hôte lance la run en ligne : les invités quittent leur Repaire et attendent la première salle.
        input.flush();
        net.inRun = true;
        // Nouveau film pour la nouvelle run : les icônes fabriquées seront retransmises.
        recorder = new DrawRecorder();
        lastScene = '';
        net.broadcast({ t: 'start' });
        newRun();
      },
    },
    recruit: (idx) => {
      campScreen.close();
      void meetCandidate(idx, () => window.setTimeout(openRecruits, 250));
    },
    temple: {
      blocked: () => templeBlocked(),
      start: () => {
        input.flush();
        newRun(true);
      },
    },
    preview: () => {
      // La même graine que la run que Dracolosse lancera.
      const next = newRunState();
      const b = next.biomes[0];
      return { biome: BIOMES[b].name, color: BIOME_COLOR[b], champion: next.champions[0].name, champType: next.champions[0].type };
    },
  };
  /** Recompose le camp sans le rideau d'arrivée : on reste là où l'on est. */
  const enterCampKeep = (at: { x: number; y: number; dir: number }) => {
    buildCampWorld();
    refreshNews();
    renderer.bake(world);
    buildTeam(at.x, at.y);
    player.dir = at.dir;
    netCamp();
  };

  /** Au Repaire : les cartes de l'équipe (portrait, nom, niveau de départ), refaites quand elle change. */
  let campTeamKey = '';
  const refreshCampTeam = () => {
    const key = save.team.map((u) => `${u}:${speciesOf(save, u)}:${startLevel(save, u, BASE_TEAM_LEVEL)}:${save.mons[u]?.name ?? ''}`).join('|');
    if (key === campTeamKey) return;
    campTeamKey = key;
    void Promise.all(
      save.team.map(async (u) => {
        const id = speciesOf(save, u);
        const info = await loadInfo(id);
        return { id, name: monName(save, u, info.name), level: startLevel(save, u, BASE_TEAM_LEVEL), shiny: isShiny(save, u) };
      }),
    ).then((list) => {
      if (key === campTeamKey) hud.setCampTeam(list);
    });
  };

  /**
   * Le Repaire où l'on se tient : le sien, ou celui de l'hôte quand on le
   * visite en ligne (Roucarnage) — ses aménagements, ses libérés et ses recrues en
   * attente (qu'on voit sans leur parler), sans les récoltes, qui sont les siennes.
   */
  function buildCampWorld(): void {
    const built = (hostCamp?.built ?? save.built) as typeof save.built;
    // Les habitats du vallon (meta/habitats.ts) : ceux de l'hôte quand on visite son Repaire.
    const habitats = (hostCamp?.habitats ?? save.habitats) as typeof save.habitats;
    world = generate(REPAIRE, CAMP_SEED, { camp: true, glade: built.includes('clearing'), eastGlade: built.includes('eastglade'), atelier: built.includes('atelier'), pockets: campPockets(built), open: valleyOpen(habitats) });
    // Les recrues de l'hôte se voient autour du feu (retour de test : « je ne vois pas tous les Pokémon en attente »), mais restent les siennes.
    if (hostCamp) camp.barren = () => false;
    if (hostCamp) camp.build(world, built, hostCamp.dwellers, { garden: [], nectar: null, candidates: hostCamp.recruits.map((species) => ({ species })), habitats }, hostCamp.shiny);
    else {
      const left = new Set(lureable(save).flatMap((id) => typesOf(id)));
      camp.barren = (type) => !left.has(type);
      camp.build(world, save.built, campDwellers(), save, campShiny());
    }
  }

  /**
   * Les repères « ! » des gardiens qui ont du neuf (meta/news.ts). Les référents des jeux gardent le leur tant que leur
   * récompense n'est pas prise pour cette run (21 décembre 2026, retour du joueur : « je sais pas à qui je dois parler pour
   * lancer le jeu ») : on les repère de loin.
   */
  function refreshNews(): void {
    const trials = new Set(freshNews(save, 'trial'));
    for (const h of HABITATS) if (save.trials[h.type as PokeType]?.paid !== save.runs) trials.add(h.type);
    const news = new Set(campNews(save, camp.stations));
    // (Galeking aussi, tant qu'il reste une paroi à fouiller cette run.)
    if ((save.mine?.run === save.runs ? save.mine.walls : 0) < DIGS) news.add('dig');
    camp.setNews(news, trials);
  }

  /**
   * La recrue qui attend près du feu (Save.candidates) : un Pokémon vaincu assez de fois, ou
   * arrivé quand le Repaire était plein. Sa fiche, un surnom, et l'équipe ou le camp. Ajout
   * (retour de test : « on lui parle, il nous demande de nous rejoindre, on lui donne un
   * nom »). Repaire plein : on choisit d'abord qui s'en va — l'exil —, ou on la renvoie.
   * Échap : elle attend encore.
   */
  /** `after` : la fiche refermée (recrue accueillie, renvoyée ou qui attend encore) — la liste de Dracolosse se rouvre. */
  const meetCandidate = async (idx = 0, after?: () => void) => {
    const c = save.candidates[idx];
    if (!c || recruitScreen.open || starterScreen.open || dialogue.open) return;
    const mon = await Pokemon.load(c.species, BASE_TEAM_LEVEL);
    if (c.name) mon.rename(c.name);
    /** Retire cette recrue de la file (elle a pu bouger si une autre est partie entre-temps). */
    const dequeue = () => {
      const k = save.candidates.indexOf(c);
      if (k >= 0) save.candidates.splice(k, 1);
    };
    const welcomeIt = () => {
      const full = save.team.length >= teamSlots(level(save, 'slots'));
      recruitScreen.show(
        {
          mon,
          shiny: c.shiny,
          teamFull: full,
          text: {
            tape: c.shiny ? 'Une recrue chromatique' : 'Une recrue',
            quote: c.shiny
              ? '« Tu m’as remarqué, avec mes couleurs… Là-bas, tout le monde voulait me garder en Poké Ball comme un trophée. Toi, tu m’as libéré. Je veux me battre avec la rébellion. »'
              : '« Tu m’as battu… et tu m’as sorti de ma Poké Ball. Personne ne m’avait jamais laissé choisir. Je veux me battre avec la rébellion. »',
            ask: 'L’accueillez-vous ?',
            yes: 'Oui, dans l’équipe',
            no: 'Oui, au Repaire',
            hint: `Il s’installe au Repaire, avec sa nature et ses talents à lui. ${teamRoomHint()} Échap : il attend encore.`,
          },
        },
        (choice, nick) => {
          input.flush();
          if (!choice) return after?.();
          const named = nick && nick !== mon.name ? nick : c.name;
          const fresh = !ownsSpecies(save, c.species);
          dequeue();
          const m = addMon(save, c.species, c.origin, named, c.shiny);
          if (choice === 'team' && !full) save.team.push(m.uid);
          writeSave(save);
          // (Un chromatique se salue même si l'espèce était déjà là : c'est un événement.)
          if (fresh || c.shiny) welcome(c.species, c.shiny, fresh ? 'Débloqué' : 'Chromatique');
          if (choice === 'team') campCtx.teamChanged();
          else enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
          after?.();
        },
      );
    };
    const proceed = async () => {
      if (!isFull(save)) return welcomeIt();
      const uids = roster(save).filter((u) => !busy(save, u) && !(save.team.length === 1 && save.team[0] === u));
      const infos = await Promise.all(uids.map((u) => loadInfo(speciesOf(save, u))));
      const names = uids.map((u, k) => monName(save, u, infos[k].name));
      starterScreen.show(
        (_, k) => {
          input.flush();
          // « Plus tard » (ou Échap) : rien ne change, la recrue attend encore.
          if (k === -2) return after?.();
          if (k < 0) {
            dequeue();
            writeSave(save);
            runHud.notify({ title: 'Au revoir', text: `${mon.name} repart, le cœur gros. Il reviendra peut-être.`, art: c.species, color: 'var(--ink)' });
            enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
            return after?.();
          }
          const uid = uids[k];
          const sp = speciesOf(save, uid);
          if (!exile(save, uid)) return;
          writeSave(save);
          runHud.notify({ title: 'Adieu', text: `${names[k]} quitte la rébellion. Il laisse sa place à ${mon.name}.`, art: sp, color: 'var(--ink)' });
          welcomeIt();
        },
        {
          ids: uids.map((u) => speciesOf(save, u)),
          names,
          subs: uids.map((u) => natureText(save.mons[u].nature)),
          shiny: uids.map((u) => isShiny(save, u)),
          tape: 'Le Repaire est plein',
          quote: `« ${mon.name} veut nous rejoindre, mais le Repaire ne loge que ${capacity(save)} libérés. Le bâtisseur vend des lits superposés contre des Baies, et bâtit des logements. Sinon, choisissez qui doit partir. »`,
          go: 'Il s’en va…',
          cancel: `Renvoyer ${mon.name}`,
          later: 'Plus tard',
        },
      );
    };
    // La toute première recrue se présente et explique le chemin jusqu'à l'équipe (retour de
    // test : « j'ai galéré au tout début pour avoir un premier Pokémon dans mon équipe »).
    if (!save.intros.includes('first-recruit')) {
      save.intros.push('first-recruit');
      writeSave(save);
      dialogue.show(
        { name: mon.name, role: 'Le Repaire · Recrue', type: mon.types[0] ?? 'normal', sprite: artUrl(c.species, c.shiny) },
        `J’aimerais rejoindre ton camp ! Je peux m’installer au Repaire dès maintenant. ${teamRoomHint()}`,
        () => void proceed(),
      );
      return;
    }
    await proceed();
  };

  /**
   * La liste des recrues, chez Dracolosse : un écran du Repaire comme les autres (ui/campscreen.ts,
   * renderRecruits), le portrait du gardien à gauche, les fiches à droite. « ! » sur celles qu'on
   * n'avait pas encore vues, puis elles le sont (son « ! » s'éteint). Après chaque fiche d'accueil
   * (campCtx.recruit), la liste se rouvre tant qu'il en reste.
   */
  const openRecruits = () => {
    if (!save.candidates.length || campScreen.open) return;
    const news = freshNews(save, 'start');
    markNewsSeen(save, 'start');
    writeSave(save);
    refreshNews();
    campScreen.show(
      'start',
      campCtx,
      () => {
        input.flush();
        refreshNews();
      },
      news,
      { recruits: true },
    );
  };

  /**
   * Comment une recrue entre dans l'équipe, selon où l'on en est : une place libre, la
   * place à acheter chez Alakazam, ou l'Étude à faire bâtir d'abord.
   */
  function teamRoomHint(): string {
    const slots = teamSlots(level(save, 'slots'));
    if (save.team.length < slots) return 'Il te reste une place dans l’équipe : je peux partir avec toi dès la prochaine run. Porygon, à la hutte de l’équipe, change l’équipe quand tu veux.';
    const next = UPGRADES.find((u) => u.id === 'slots')!;
    const lvl = level(save, 'slots');
    if (lvl >= next.max) return 'L’équipe est complète : Porygon, à la hutte de l’équipe, peut m’y faire entrer à la place d’un autre.';
    const price = `${next.price(lvl)} Baies`;
    if (!save.built.includes('study')) return `Pour que je rejoigne ton équipe, il faut une place de plus : va voir Charpenti, le bâtisseur, pour construire l’Étude d’Alakazam. Alakazam y vend une Place dans l’équipe (${price}), puis Porygon, à la hutte de l’équipe, m’y fera entrer.`;
    return `Pour que je rejoigne ton équipe, il faut une place de plus : Alakazam en vend une à son étude (${price}). Ensuite, Porygon, à la hutte de l’équipe, m’y fera entrer.`;
  }

  /**
   * Le Pokémon qu'un nectar a attiré devant l'atelier (meta/crafting.ts) : la
   * fiche du prisonnier de grotte, avec ses mots à lui. Son espèce est
   * débloquée quoi qu'on choisisse ; « dans l'équipe » l'y met pour la
   * prochaine run s'il reste une place. Échap : il attend encore.
   */
  /**
   * Le duel contre le visiteur d'une urne du vallon (13 décembre 2026, retour du joueur : « pour
   * l'avoir, faut le combattre, et si on gagne le combat, il nous rejoint […] ça crée un peu une
   * arène ») : on lui parle, il se met en garde là où il attendait, en Pokémon de champion (deux
   * barres, son entrée en puissance, il ne recule pas), DUEL_LEVELS au-dessus de la moyenne de
   * l'équipe ; l'arène de la tour se pose sur lui (Combat.closeArena, DUEL_ARENA), son mur au style de
   * son type, et se resserre. Gagné : il attend sa réponse (meetVisitor). Perdu (toute l'équipe à
   * terre) ou abandonné (on s'éloigne de DUEL_LEAVE cases) : il retourne près de l'urne, on peut
   * revenir le défier ; le camp se recompose, l'équipe sur pied.
   */
  let duel: { arg: number; foe: Actor; x: number; y: number } | null = null;
  const startDuel = (arg: number) => {
    const home = HABITATS[arg - 1];
    const l = save.habitatLures[home.type];
    if (!l || duel || hostCamp) return;
    const at = camp.takeVisitor(arg);
    if (!at) return;
    const mons = team.map((m) => m.pokemon).filter((m): m is Pokemon => !!m);
    const lvl = Math.round(mons.reduce((sum, m) => sum + m.level, 0) / Math.max(1, mons.length)) + DUEL_LEVELS;
    const foe = spawnEnemy(l.visitor, lvl, at.x, at.y, 'champion');
    foe.bars = foe.barsLeft = DUEL_BARS;
    duel = { arg, foe, x: at.x, y: at.y };
    combat.closeArena(at.x, at.y, DUEL_ARENA[0], DUEL_ARENA[1]);
    void loadInfo(l.visitor).then((i) => runHud.notify({ title: home.name, text: `${i.name} te défie ! Bats-le pour qu’il rejoigne la rébellion.`, art: l.visitor, color: 'var(--yel)' }));
  };
  /** Fin du duel sans victoire : le visiteur retourne près de l'urne (le camp se recompose). */
  const endDuel = (text: string) => {
    if (!duel) return;
    const { x, y } = duel;
    duel = null;
    runHud.notify({ title: 'Duel', text, color: 'var(--ink)' });
    // (Le visiteur et l'arène s'effacent ; le camp se recompose, l'équipe sur pied.)
    resetField();
    enterCampKeep({ x, y: y + 2, dir: 0 });
  };
  /**
   * L'épreuve du volcan (18 décembre 2026, run/eruption.ts) : Chartor l'explique, on accepte, le volcan se réveille.
   * Gagnée, elle paie une fois par run (des Baies, du Charbon, selon les braises), et un Nectar Ardent à la toute
   * première victoire ; perdue, elle ne coûte rien, on recommence. On peut la rejouer pour le record.
   */
  const eruption = new Eruption(document.body, atlas, fx, {
    shake: (n) => combat.addShake(n),
    toast: (text, stamp) => runHud.toast(text, stamp),
    enter: () => {
      const room = craterRoom(generate(BIOMES.village, 4203, { arena: true }));
      return enterRoom(room, 'bosselite', room.spawn, 4);
    },
    exit: () => leaveRoom(),
    done: ({ won, left, embers, time: held }) => {
      const art = TRIAL_NPCS.fire;
      if (left) return runHud.notify({ title: 'L’Éruption', text: 'Tu t’arrêtes là : le volcan se rendort. Reviens quand tu veux.', art, color: 'var(--ink)' });
      if (!won) return runHud.notify({ title: 'L’Éruption', text: `${Math.floor(held)} secondes sur ${ERUPTION_TIME}. Chartor t’attend pour un nouvel essai.`, art, color: 'var(--ink)' });
      const { baies, coal } = eruptionPay(embers);
      // (L'invite de l'urne compte la réserve à la construction du camp : il se recompose.)
      if (trialWon('fire', embers, (a, b) => a > b, { who: 'Chartor', record: `${embers} braises : ton meilleur score au volcan.`, baies, mat: 'charcoal', n: coal, from: 'Tiré des braises.' })) backToCamp({ x: player.x, y: player.y, dir: player.dir });
    },
  });
  /**
   * Une épreuve d'habitat gagnée : le record (`better` : un score plus haut au volcan, un temps plus court au dojo), la
   * paie une fois par run, un nectar du type à la toute première victoire. Rend true à cette première fois.
   */
  const trialWon = (type: keyof typeof TRIAL_NPCS, score: number, better: (a: number, b: number) => boolean, o: { who: string; record: string; baies: number; mat: string; n: number; from: string }): boolean => {
    const art = TRIAL_NPCS[type];
    const t = (save.trials[type] ??= { best: 0, wins: 0, paid: -1 });
    const first = t.wins === 0;
    const record = first || better(score, t.best);
    t.wins++;
    if (record) t.best = score;
    if (record && !first) runHud.notify({ title: 'Record !', text: o.record, art, color: 'var(--yel)' });
    if (t.paid !== save.runs) {
      t.paid = save.runs;
      save.baies += o.baies;
      save.materials[o.mat] = (save.materials[o.mat] ?? 0) + o.n;
      const m = MATERIALS[o.mat];
      runHud.notifyAll([
        { title: 'Baies', text: `La récompense de ${o.who}.`, icon: 'berry', qty: `+${o.baies}`, color: 'var(--yel)' },
        { title: m.name, text: o.from, item: m.icon, qty: `+${o.n}`, color: 'var(--yel)' },
      ]);
    }
    const id = nectarFor(type);
    if (first && id) {
      save.materials[id] = (save.materials[id] ?? 0) + 1;
      runHud.notifyAll([{ title: NECTARS[id].name, text: 'Première victoire ! À poser dans l’urne, juste à côté.', item: NECTARS[id].icon, qty: '+1', color: 'var(--yel)' }]);
    }
    writeSave(save);
    return first;
  };
  // (Un joueur qui esquive bien et ramasse ce qu'il peut finit entre 30 et 50 braises.)
  const eruptionPay = (embers: number) => ({ baies: 15 + Math.min(25, Math.round(embers / 2)), coal: 1 + Math.min(3, Math.floor(embers / 12)) });
  const startEruption = () => {
    if (onTrial() || duel || hostCamp || mode !== 'camp') return;
    input.flush();
    if (trialAlone('L’Éruption', TRIAL_NPCS.fire)) eruption.start();
  };
  /**
   * L'épreuve du Tatami (18 décembre 2026, run/dojotrial.ts) : Mackogneur ouvre le dojo, et l'on entre dans sa salle, une
   * carte à part (world/arena.ts, dojoRoom) ; le Repaire se range le temps de l'épreuve (Camp.clear) et se recompose au
   * retour, devant la porte. On s'y bat seul, avec son meneur, comme au duel d'une urne. Rien n'y est perdu.
   */
  // Une salle à part, pour une épreuve : le Repaire se range, on revient d'où l'on est parti.
  let trialDoor = { x: 0, y: 0, dir: 0 };
  const enterRoom = (room: WorldMap, music: MusicId, spawn: { x: number; y: number }, dir: number): WorldMap => {
    trialDoor = { x: player.x, y: player.y, dir: 0 };
    camp.clear();
    world = room;
    renderer.bake(world);
    resetField();
    player.x = player.prevX = spawn.x;
    player.y = player.prevY = spawn.y;
    player.dir = dir;
    combat.givesXp = false;
    audio.playMusic(music);
    return world;
  };
  /**
   * Retour d'une salle (21 décembre 2026, retour du joueur : « quand tu te téléportes et que tu reviens, j'ai plus mes
   * attaques de Pokémon, j'ai plus mon sprite »). On rentrait en recréant l'équipe (enterCampKeep, buildTeam) : un acteur
   * neuf, dont la planche et les attaques arrivent quand elles peuvent, et le jeu le refaisait une seconde fois à la
   * première victoire. Le Repaire se recompose, mais c'est le même Pokémon qui rentre : on le repose devant la porte,
   * débarrassé de ce que la salle lui a laissé (nage, chute, voile).
   */
  const backToCamp = (at: { x: number; y: number; dir: number }) => {
    buildCampWorld();
    refreshNews();
    renderer.bake(world);
    if (!team.length || !player.sheet) return enterCampKeep(at);
    for (const a of team) {
      a.x = a.prevX = at.x;
      a.y = a.prevY = at.y;
      a.fall = null;
      a.veil = 1;
      a.swimming = false;
      a.swimBlend = 0;
    }
    player.dir = at.dir;
    netCamp();
  };
  const leaveRoom = () => {
    combat.givesXp = true;
    resetField();
    backToCamp(trialDoor);
    audio.playMusic('camp');
  };
  /** Une épreuve est en cours. (La salle n'existe que chez soi : les invités du Repaire resteraient devant une carte vide.) */
  const onTrial = () => eruption.active || dojoTrial.active || ghostTrial.active || habitatTrial.active || visit.active;
  const trialAlone = (title: string, art: number) => {
    if (!net.guests.length) return true;
    runHud.notify({ title, text: 'On y entre seul : reviens quand tes invités seront partis.', art, color: 'var(--ink)' });
    return false;
  };
  const dojoTrial = new DojoTrial(document.body, fx, {
    toast: (text, stamp) => runHud.toast(text, stamp),
    enter: () => {
      const room = dojoRoom(generate(BIOMES.village, 4201, { arena: true }));
      return enterRoom(room, 'bossgym', { x: room.spawn.x, y: room.spawn.y - 0.5 }, 4);
    },
    exit: leaveRoom,
    spawn: (id, d, x, y, bars, atk) => {
      const a = spawnEnemy(id, Math.max(1, (player.pokemon?.level ?? BASE_TEAM_LEVEL) + d), x, y, bars > 1 ? 'champion' : 'wild', false);
      a.bars = a.barsLeft = bars;
      heldBack.set(a, atk);
      a.reachCap = DOJO_REACH;
      return a;
    },
    ring: (x, y) => combat.closeArena(x, y, 7, DUEL_ARENA[1]),
    heal: () => {
      const mon = player.pokemon;
      if (!mon || mon.fainted) return;
      mon.status = null;
      if (mon.hp < mon.maxHp) fx.number('heal', player.x, player.y, Math.round(mon.maxHp - mon.hp));
      mon.hp = mon.maxHp;
    },
    done: ({ won, left, stage, time: s }) => {
      const art = TRIAL_NPCS.fighting;
      const at = ['à la frappe', 'à la mêlée', 'face au maître'][stage];
      if (left) return runHud.notify({ title: 'Le dojo', text: 'Tu quittes la salle. Mackogneur garde la porte : reviens quand tu veux.', art, color: 'var(--ink)' });
      if (!won) return runHud.notify({ title: 'Le dojo', text: `Arrêté ${at}. Mackogneur t’attend pour un nouvel essai.`, art, color: 'var(--ink)' });
      const { baies, herbs } = dojoPay(s);
      const secs = Math.max(1, Math.round(s));
      // (Le Repaire vient d'être recomposé, avant la paie : une fois de plus, que l'urne compte le nectar gagné.)
      if (trialWon('fighting', secs, (a, b) => a < b, { who: 'Mackogneur', record: `${trialClock(secs)} : ton meilleur temps au dojo.`, baies, mat: 'power-herb', n: herbs, from: 'L’infusion du dojo.' }))
        backToCamp({ x: player.x, y: player.y, dir: player.dir });
    },
  });
  /** Plus on est rapide, mieux Mackogneur paie. (Les joueurs simulés qui gagnent mettent de 43 à 56 s.) */
  const dojoPay = (s: number) => ({ baies: 15 + Math.max(0, Math.min(25, Math.round((120 - s) / 3))), herbs: 1 + (s < 90 ? 1 : 0) + (s < 60 ? 1 : 0) });
  const startDojo = () => {
    if (onTrial() || duel || hostCamp || mode !== 'camp') return;
    input.flush();
    if (trialAlone('Le dojo', TRIAL_NPCS.fighting)) dojoTrial.start();
  };
  /**
   * L'épreuve du Cimetière (18 décembre 2026, run/ghosttrial.ts) : Ectoplasma fait rattraper ses feux follets, le portail
   * s'ouvre pour de bon, et l'on passe dans l'Envers. `Save.trials.ghost` existe dès que la porte est ouverte.
   */
  const ghostTrial = new GhostTrial(document.body, fx, {
    toast: (text, stamp) => runHud.toast(text, stamp),
    shake: (n) => combat.addShake(n),
    opened: () => {
      save.trials.ghost ??= { best: 0, wins: 0, paid: -1 };
      writeSave(save);
    },
    enter: () => {
      const room = underRoom(generate(BIOMES.village, 4202, { arena: true }), 1 + Math.floor(Math.random() * 9999));
      return enterRoom(room, 'grotte', room.spawn, 0);
    },
    exit: leaveRoom,
    done: ({ won, left, souls }) => {
      const art = TRIAL_NPCS.ghost;
      if (left) return runHud.notify({ title: 'L’Envers', text: souls ? `Avec ${souls} âme${souls > 1 ? 's' : ''}, ça ne compte pas : il en faut ${SOULS_MIN}. Le portail reste ouvert.` : 'Tu repasses la porte. Elle reste ouverte.', art, color: 'var(--ink)' });
      if (!won) return runHud.notify({ title: 'L’Envers', text: souls ? `Les spectres t’ont rejeté dehors. ${souls} âme${souls > 1 ? 's' : ''} perdue${souls > 1 ? 's' : ''}.` : 'Les spectres t’ont rejeté dehors.', art, color: 'var(--ink)' });
      sfx('victory');
      runHud.toast('Revenu de l’Envers', `${souls} âmes`);
      const { baies, herbs } = ghostPay(souls);
      if (trialWon('ghost', souls, (a, b) => a > b, { who: 'Ectoplasma', record: `${souls} âmes : ton plus beau retour de l’Envers.`, baies, mat: 'revival-herb', n: herbs, from: 'Elle pousse de l’autre côté.' }))
        backToCamp({ x: player.x, y: player.y, dir: player.dir });
    },
  });
  /** Plus on ramène d'âmes, mieux Ectoplasma paie. */
  const ghostPay = (souls: number) => ({ baies: Math.min(40, 10 + souls * 2), herbs: Math.min(3, Math.floor(souls / SOULS_MIN)) });
  /** Franchir la porte ouverte du Cimetière. */
  const startGhost = () => {
    if (onTrial() || duel || hostCamp || mode !== 'camp') return;
    input.flush();
    if (trialAlone('L’Envers', TRIAL_NPCS.ghost)) ghostTrial.start();
  };
  const startWisps = () => {
    if (onTrial() || duel || hostCamp || mode !== 'camp' || !camp.portal) return;
    input.flush();
    ghostTrial.seek(world, camp.portal);
  };
  const meetGengar = () => {
    const t = save.trials.ghost;
    const paid = t?.paid === save.runs;
    const text = !t
      ? 'Hi hi… Tu vois cette arche ? Une porte. Sauf que j’ai ouvert la lanterne, et ses cinq feux follets ont filé entre les tombes. Ramène-les, et je te montre ce qu’il y a derrière.'
      : !t.wins
        ? `C’est ouvert ! De l’autre côté, c’est l’Envers. Des âmes y traînent : rapporte-m’en ${SOULS_MIN}, ou plus. Et les spectres… regarde-les et ils n’osent pas, fonce dessus et ils s’évaporent. Mais dans ton dos… ils te ligotent, et il faut se débattre. Hi hi.`
        : paid
          ? `Encore ? Ton record est de ${t.best} âmes. Je n’ai plus rien à te donner avant ta prochaine run, mais eux, ils t’attendent.`
          : `Hi hi… Ils ont demandé de tes nouvelles. Ton record est de ${t.best} âmes. Tu y retournes ?`;
    talkScreen.show(
      TRIAL_NPCS.ghost,
      'Ectoplasma',
      text,
      [
        // (Plus de saut depuis la conversation, 21 décembre 2026 : « une fois que tu as parlé à l'Ectoplasma, ça ouvre le
        // portail et tu rentres dedans ». La porte est ouverte : on y marche, gateUpdate.)
        t
          ? {
              label: feeOf('ghost') ? `J’y vais (${FEE} Baies l’entrée)` : 'J’y vais',
              pick: () => {
                input.flush();
                ghostArmed = true;
                runHud.toast('Entre dans l’arche', 'OUVERTE');
              },
            }
          : { label: 'Rattraper les feux follets', pick: startWisps },
        ...hutOption('ghost'),
        { label: 'Pas maintenant', pick: () => input.flush() },
      ],
      () => input.flush(),
      !t || paid
        ? undefined
        : [
            { icon: MATERIALS['revival-herb'].icon, label: 'Des Baies et des Herbes Rappel', desc: 'Plus tu ramènes d’âmes, plus il y en a. Une fois par run.' },
            ...(t.wins ? [] : [{ icon: NECTARS['nectar-odd'].icon, label: 'Un Nectar Étrange', desc: 'Au premier retour.' }]),
          ],
    );
  };
  /**
   * Une hutte de plus dans un habitat (22 décembre 2026, demande du joueur : « tu puisses acheter des huttes au Pokémon, et ça
   * ajoute le nombre de places ») : son référent la vend (meta/habitats.ts, hutPrice), elle se pose sur son terrain à elle
   * (run/valley.ts, HUT_LOTS), et loge HUT_ROOM libérés de plus.
   */
  const hutOffer = (type: PokeType) => {
    const had = save.huts[type] ?? 0;
    if (hostCamp || had >= HUTS_MAX || !save.habitats.includes(type)) return null;
    const { baies, cost } = hutPrice(hutCount(save.huts));
    const price = [`${baies} Baies`, ...RESOURCE_IDS.flatMap((r) => (cost[r] ? [`${cost[r]} ${RESOURCES[r].name}`] : []))].join(', ');
    return { had, baies, cost, price, ok: save.baies >= baies && canAfford(save.resources, cost) };
  };
  const buildHut = (type: PokeType) => {
    input.flush();
    const o = hutOffer(type);
    if (!o?.ok || onTrial() || mode !== 'camp') return sfx('buzzer');
    save.baies -= o.baies;
    for (const r of RESOURCE_IDS) save.resources[r] -= o.cost[r] ?? 0;
    save.huts[type] = o.had + 1;
    writeSave(save);
    sfx('buy');
    backToCamp({ x: player.x, y: player.y, dir: player.dir });
    runHud.notify({ title: 'Une hutte de plus', text: `${HUT_ROOM} places de plus au Repaire. Suis la flèche : on peut y entrer.`, art: TRIAL_NPCS[type], color: 'var(--yel)' });
  };
  const hutOption = (type: PokeType) => {
    const o = hutOffer(type);
    return o ? [{ label: `Bâtir une hutte (+${HUT_ROOM} places) : ${o.price}`, pick: () => buildHut(type), ...(!o.ok && { disabled: 'Il te manque de quoi la payer.' }) }] : [];
  };
  /**
   * L'entrée d'une grotte ou d'un portail (22 décembre 2026, demande du joueur : « pour entrer dans les grottes ou pour le
   * portail, faudrait payer des Baies, ça éviterait que les gens le fassent tout le temps »). La première victoire se joue
   * gratis : on ne ferme pas la porte à qui n'a encore rien gagné.
   */
  const FEE = 10;
  const feeOf = (type: PokeType) => (save.trials[type]?.wins ? FEE : 0);
  const payFee = (type: PokeType, title: string): boolean => {
    const fee = feeOf(type);
    if (save.baies < fee) {
      runHud.notify({ title, text: `L’entrée coûte ${fee} Baies, et tu en as ${save.baies}. Une run, et tu reviens.`, art: TRIAL_NPCS[type], color: 'var(--ink)' });
      sfx('buzzer');
      return false;
    }
    if (fee) {
      save.baies -= fee;
      writeSave(save);
      sfx('buy');
      runHud.toast(`Entrée payée : ${fee} Baies`);
    }
    return true;
  };
  const meetDojoMaster = () => {
    const t = save.trials.fighting;
    const paid = t?.paid === save.runs;
    const text = !t?.wins
      ? 'Cette porte ne s’ouvre qu’à ceux qui frappent. Mes mannequins d’abord, mes élèves ensuite. Et s’il te reste du souffle, moi.'
      : paid
        ? `Encore ! Ton meilleur temps est de ${trialClock(t.best)}. J’ai déjà donné ce que j’avais pour cette run, mais mes élèves ont toujours des bras.`
        : `Te revoilà. Ton meilleur temps est de ${trialClock(t.best)}. Mes élèves ont travaillé, depuis.`;
    talkScreen.show(
      TRIAL_NPCS.fighting,
      'Mackogneur',
      text,
      [
        { label: 'Entrer dans le dojo', pick: startDojo },
        ...hutOption('fighting'),
        { label: 'Pas maintenant', pick: () => input.flush() },
      ],
      () => input.flush(),
      paid
        ? undefined
        : [
            { icon: MATERIALS['power-herb'].icon, label: 'Des Baies et des Herbes Pouvoir', desc: 'Plus tu es rapide, plus il y en a. Une fois par run.' },
            ...(t?.wins ? [] : [{ icon: NECTARS['nectar-fire'].icon, label: 'Un Nectar Ardent', desc: 'À la première victoire.' }]),
          ],
    );
  };
  /**
   * Les quinze autres jeux d'habitat (18 décembre 2026, « le jeu pour les autres types ») : un déroulé commun
   * (run/habitattrial.ts), une règle chacun (run/trials/). Sur place, dans l'habitat (21 décembre 2026, « je veux pas me
   * téléporter, pour l'immersion ») ; la tombe de Mentali, la grotte de Grolem et le noir de Noctali gardent leur salle.
   */
  const habitatTrial = new HabitatTrial(document.body, atlas, fx, {
    toast: (text, stamp) => runHud.toast(text, stamp),
    shake: (n) => combat.addShake(n),
    keeper: (type) => camp.keeper(type),
    zone: valleyZone,
    pen: (type) => (type === 'normal' ? camp.pen : null),
    hole: () => camp.hole,
    talk: (type) => meetHabitatKeeper(type, true),
    music: (on) => audio.playMusic(on ? (habitatTrial.playing === 'psychic' || habitatTrial.playing === 'rock' || habitatTrial.playing === 'dark' ? 'grotte' : 'gym') : 'camp'),
    enter: (type) => {
      const room = type === 'psychic' ? tombRoom() : type === 'rock' ? rockRoom() : type === 'electric' ? plantRoom() : type === 'dragon' ? skyRoom() : fieldRoom('dark', 1 + Math.floor(Math.random() * 9999), DARK_SIDE);
      return enterRoom(room, type === 'psychic' || type === 'rock' ? 'grotte' : 'gym', room.spawn, 0);
    },
    exit: leaveRoom,
    done: ({ type, won, left, score, time, quality, race }) => {
      const s = TRIAL_SHEETS[type];
      const art = TRIAL_NPCS[type];
      if (type === 'ground') return raceDone(race);
      const count = `${score} ${s.unit[score > 1 ? 1 : 0]}`;
      if (left) return runHud.notify({ title: s.title, text: `Tu t’arrêtes là. ${s.who} t’attend : reviens quand tu veux.`, art, color: 'var(--ink)' });
      if (!won) return runHud.notify({ title: s.title, text: `${count} sur ${s.goal}. ${s.who} t’attend pour un nouvel essai.`, art, color: 'var(--ink)' });
      // Le record : les secondes qu'il restait (tout le monde finit au même compte ; le plus rapide l'emporte).
      const spare = Math.max(0, Math.floor(s.time - time));
      const paid = { baies: 15 + Math.round(quality * 25), mat: s.mat, n: 1 + Math.round(quality * 2), from: s.from };
      if (trialWon(type, spare, (a, b) => a > b, { who: s.who, record: `Fini en ${trialClock(time)} : ton meilleur temps.`, ...paid })) backToCamp({ x: player.x, y: player.y, dir: player.dir });
      // (Sur place, le référent qu'on a payé perd son « ! ».)
      else refreshNews();
    },
  });
  const flock = new Flock();
  const railway = new Railway(atlas);
  /** Une course finie (run/trials/race.ts) : chaque circuit garde sa meilleure place et son meilleur temps. */
  /**
   * Ce que paie une course (22 décembre 2026, retour du joueur : « du coup, qu'est-ce qu'on gagne ? Il faut gagner des trucs ») :
   * chaque circuit paie une fois par run, plus à la première place ; hors du podium, rien, et le lot attend toujours ; la toute première
   * victoire d'un circuit, des Éclats de Champion. Les Baies ramassées sur la piste s'y ajoutent.
   */
  const RACE_PAY = { baies: [60, 40, 25], mat: [3, 2, 1], shards: 3 } as const;
  let podium: (() => void) | null = null;
  const raceDone = (race: RaceResult | undefined) => {
    const s = TRIAL_SHEETS.ground;
    const art = TRIAL_NPCS.ground;
    if (!race) return runHud.notify({ title: s.title, text: `Course arrêtée. ${s.who} t’attend sur la ligne.`, art, color: 'var(--ink)' });
    const name = CIRCUITS.find((c) => c.id === race.circuit)?.name ?? s.title;
    const old = save.races[race.circuit];
    const time = Math.round(race.time * 10) / 10;
    const owed = old?.paid !== save.runs;
    const gains: { icon: string; label: string; desc?: string }[] = [];
    const top = race.place <= 3;
    if (owed && top) {
      const baies = RACE_PAY.baies[race.place - 1] + race.coins;
      save.baies += baies;
      gains.push({ icon: 'ORANBERRY', label: `${baies} Baies`, desc: race.coins ? `Dont ${race.coins} ramassée${race.coins > 1 ? 's' : ''} sur la piste.` : undefined });
      const n = RACE_PAY.mat[race.place - 1] ?? 0;
      if (n) {
        save.materials[s.mat] = (save.materials[s.mat] ?? 0) + n;
        gains.push({ icon: MATERIALS[s.mat].icon, label: `${n} ${MATERIALS[s.mat].name}`, desc: s.from });
      }
    }
    if (race.place === 1 && old?.place !== 1) {
      save.shards += RACE_PAY.shards;
      gains.push({ icon: SHARDS.icon, label: `${RACE_PAY.shards} Éclats de Champion`, desc: `Première victoire : ${name}.` });
    }
    const t = (save.trials.ground ??= { best: 0, wins: 0, paid: -1 });
    const first = top && t.wins === 0;
    if (top) t.wins++;
    if (top) t.paid = save.runs;
    const nectar = first ? nectarFor('ground') : null;
    if (nectar) {
      save.materials[nectar] = (save.materials[nectar] ?? 0) + 1;
      gains.push({ icon: NECTARS[nectar].icon, label: NECTARS[nectar].name, desc: 'À poser dans l’urne du désert.' });
    }
    save.races[race.circuit] = { place: Math.min(race.place, old?.place ?? 9), time: Math.min(time, old?.time ?? Infinity), paid: top ? save.runs : old?.paid };
    writeSave(save);
    if (first) backToCamp({ x: player.x, y: player.y, dir: player.dir });
    else refreshNews();
    const record = old && time < old.time;
    const rank = race.place === 1 ? 'Premier' : `${race.place}e`;
    const word = race.place === 1 ? 'Personne ne t’a vu passer, à part moi.' : top ? 'Sur le podium. La première place n’est pas loin.' : 'Il faut être dans les trois premiers pour gagner le lot, et il t’attend toujours.';
    // (Une fois le fondu levé : « tu réapparais directement devant Libégon, un truc chelou ».)
    podium = () =>
      talkScreen.show(
        art,
        s.who,
        `${rank} en ${trialClock(time)} sur ${name}${record ? ', ton record' : ''}. ${word}${owed ? '' : ' Ce circuit t’a déjà payé pour cette run ; les autres, peut-être pas.'}`,
        [
          { label: 'Courir encore', pick: () => meetHabitatKeeper('ground') },
          { label: 'Merci', pick: () => input.flush() },
        ],
        () => input.flush(),
        gains.length ? gains : undefined,
      );
  };
  /** Les circuits qu'on peut courir aujourd'hui, avec leur plan (la fiche de Libégon). */
  let planned: { world: WorldMap; plan: HTMLCanvasElement } | null = null;
  const raceChoices = () => {
    const S = 1.25;
    if (planned?.world !== world) {
      const plan = renderer.plan(world, S / TILE, { x: 0, y: 0, w: world.w, h: 160 });
      planned = plan && { world, plan };
    }
    return CIRCUITS.flatMap((c) => {
      const track = trackOf(world, c);
      if (!track) return [];
      const map = document.createElement('canvas');
      [map.width, map.height] = [Math.round(world.w * S), 160 * S];
      const g = map.getContext('2d')!;
      if (planned) g.drawImage(planned.plan, 0, 0);
      drawTrack(g, track, S, '#ff5a3a');
      const r = save.races[c.id];
      const len = Math.round((lapOf(track) * c.laps) / 10) * 10;
      return [{ id: c.id, name: c.name, desc: `${c.via}. ${c.laps} tour${c.laps > 1 ? 's' : ''}, ${len} m`, time: c.time, record: `${r ? `${r.place === 1 ? '1er' : `${r.place}e`} · ${trialClock(r.time)}` : 'Jamais couru'} · ${r?.paid === save.runs ? 'déjà payé pour cette run' : 'à gagner'}`, map }];
    });
  };
  const startHabitatTrial = (type: HabitatGame, circuit = '') => {
    if (onTrial() || duel || hostCamp || mode !== 'camp') return;
    input.flush();
    if (trialAlone(TRIAL_SHEETS[type].title, TRIAL_NPCS[type])) habitatTrial.start(type, player, world, circuit, type === 'ground' ? { time: CIRCUITS.find((c) => c.id === circuit)?.time ?? 200 } : {});
  };
  /** Parler au référent d'un habitat (`arg` : 1 + l'habitat, HABITATS) : il propose son épreuve. */
  const meetKeeper = (arg = 1) => {
    const type = HABITATS[arg - 1].type;
    markNewsSeen(save, 'trial', type);
    writeSave(save);
    refreshNews();
    if (type === 'fighting') meetDojoMaster();
    else if (type === 'ghost') meetGengar();
    else if (type === 'fire') meetChartor();
    else meetHabitatKeeper(type);
  };
  /**
   * Les quinze autres référents : leur fiche (ui/trialcard.ts, 21 décembre 2026, « j'aime pas l'interface que tu fais pour
   * lancer le jeu », « c'est pas très clair ») : l'objectif en gros, comment s'y prendre, le temps, le record, ce qu'on gagne.
   */
  const meetHabitatKeeper = (type: HabitatGame, inside = false) => {
    const s = TRIAL_SHEETS[type];
    const t = save.trials[type];
    const paid = t?.paid === save.runs;
    const nectar = nectarFor(type);
    const mat = MATERIALS[s.mat];
    // (La course a ses circuits, et un record chacun ; une victoire à l'ancienne fouille n'est pas une course courue.)
    const choices = type === 'ground' ? raceChoices() : undefined;
    if (choices && !choices.length) return runHud.notify({ title: s.title, text: 'La piste est coupée : il manque trop d’habitats pour en faire le tour.', art: TRIAL_NPCS.ground, color: 'var(--ink)' });
    if (choices) warmRace();
    const hut = inside ? null : hutOffer(type);
    const back = choices ? Object.keys(save.races).length > 0 : !!t?.wins;
    trialCard.show(
      {
        species: TRIAL_NPCS[type],
        who: s.who,
        // (Dans sa salle, il redit la règle, et propose de remonter.)
        says: inside ? `${s.rule}. Ou bien on remonte ?` : back ? s.again : s.intro,
        title: s.title,
        color: typeColor(type),
        goal: s.goalText,
        steps: s.steps,
        time: s.time,
        hearts: s.hearts,
        choices,
        // (Le record garde les secondes d'avance : le meilleur temps, c'est la durée moins elles.)
        record: t?.wins ? `Meilleur temps : ${trialClock(Math.max(0, s.time - t.best))}${paid ? ' · plus rien à gagner avant ta prochaine run' : ''}` : '',
        rewards: choices
          ? [
              { icon: 'ORANBERRY', label: `1er ${RACE_PAY.baies[0]} · 2e ${RACE_PAY.baies[1]} · 3e ${RACE_PAY.baies[2]} Baies`, desc: 'Et celles de la piste. Chaque circuit paie une fois par run.' },
              { icon: mat.icon, label: `${mat.name}, jusqu’à ${RACE_PAY.mat[0]}`, desc: 'Pour les trois premiers.' },
              { icon: SHARDS.icon, label: `${RACE_PAY.shards} Éclats de Champion`, desc: 'À ta première victoire sur chaque circuit.' },
              ...(t?.wins || !nectar ? [] : [{ icon: NECTARS[nectar].icon, label: NECTARS[nectar].name, desc: 'Au premier podium.' }]),
            ]
          : paid
          ? []
          : [
              { icon: mat.icon, label: `Des Baies, ${mat.name}`, desc: 'Plus tu finis vite, plus il y en a. Une fois par run.' },
              ...(t?.wins || !nectar ? [] : [{ icon: NECTARS[nectar].icon, label: NECTARS[nectar].name, desc: 'À la première victoire.' }]),
            ],
        start: inside ? 'Continuer' : (type === 'psychic' ? 'Ouvrir la tombe' : type === 'dark' ? 'Ouvrir l’arche' : type === 'rock' ? 'Ouvrir la grotte' : s.start) + (inRoom(type) && gateSpot(type) && feeOf(type) ? ` · ${FEE} Baies` : ''),
        legend: type === 'ground' ? RACE_ITEMS : undefined,
        extra: hut ? { label: `Une hutte de plus ici : +${HUT_ROOM} places`, desc: `${hut.price} · déjà ${hut.had} sur ${HUTS_MAX}`, no: hut.ok ? undefined : `Il te manque de quoi payer : ${hut.price}`, act: () => buildHut(type) } : undefined,
        leave: inside
          ? {
              label: 'Remonter au vallon',
              act: () => {
                input.flush();
                habitatTrial.leave();
              },
            }
          : undefined,
      },
      (choice) => (inside ? input.flush() : inRoom(type) ? openGate(type) : startHabitatTrial(type, choices ? choice : '')),
      () => input.flush(),
    );
  };
  /**
   * Le passage d'un référent (21 décembre 2026, deuxième retour du joueur : « j'aime pas le fait de se téléporter comme ça »,
   * « tu parles au Pokémon, après il ouvre le portail, et après t'as juste à rentrer dedans… c'est là où ça lance vraiment le
   * jeu », « les meilleurs trucs pour moi, ça reste toujours la porte »). Puis, le soir même : « ouvre le passage, je veux pas
   * ça, c'est trop chelou », « tu enlèves tous les portails qui apparaissent sur le sol ». Les jeux se jouent sur place ; seuls
   * ceux qui ont une vraie entrée en gardent une : le trou de la tombe (on y saute), l'arche de Noctali (on passe dessous),
   * la bouche de la grotte de Grolem (on y entre), la porte de la Centrale. Une seule ouverte à la fois ; elle se referme quand on y entre, ou quand
   * le Repaire se recompose.
   */
  let gate: { type: HabitatGame; x: number; y: number; open: number } | null = null;
  const gateSpot = (type: HabitatGame) => (type === 'psychic' ? camp.hole : type === 'dark' ? camp.arch : type === 'rock' ? camp.cave : type === 'electric' ? camp.plant : null) ?? null;
  const openGate = (type: HabitatGame) => {
    input.flush();
    if (onTrial() || duel || hostCamp || mode !== 'camp') return;
    const at = gateSpot(type);
    // (Sans case où l'ouvrir, comme avant : on part tout de suite.)
    if (!at) return startHabitatTrial(type);
    if (gate?.type !== type && !payFee(type, TRIAL_SHEETS[type].title)) return;
    gate = { type, x: at.x, y: at.y, open: 0 };
    sfx('ability');
    combat.addShake(0.2);
    runHud.toast(type === 'psychic' ? 'La tombe est ouverte : descends l’escalier' : type === 'dark' ? 'L’arche s’ouvre : passe dessous' : type === 'electric' ? 'La porte de la Centrale est ouverte : entre' : 'Les rochers roulent : entre dans la grotte', 'OUVERT');
  };
  /** L'arche d'Ectoplasma, ouverte pour de bon : on y entre à pied, une fois qu'on s'en est écarté (on revient devant). */
  let ghostArmed = true;
  /**
   * La Mine de fer (21 décembre 2026, « une bonne manière de débloquer des Pokémon fossiles ») : on entre dans sa bouche, et
   * l'on fouille une paroi (ui/mining.ts, le jeu de fouille d'Essentials). Trois filons par run ; un fossile ramène son
   * Pokémon la première fois, ensuite des Baies.
   */
  let digArmed = true;
  let digHinted = false;
  /** La fiche de Galeking, le mineur : la fouille expliquée, ce qu'on y trouve, et la paroi. */
  const meetDigger = () => {
    const left = DIGS - (save.mine?.run === save.runs ? save.mine.walls : 0);
    const owned = Object.values(FOSSILS).filter((f) => ownsSpecies(save, f.species)).length;
    trialCard.show(
      {
        species: 306,
        who: 'Galeking',
        says: left > 0 ? 'Grrr… Six filons dans ma grotte. Au-dessus de chacun, tu vois ce qu’il donne le plus. À toi de choisir.' : 'Grrr… Assez pioché. Mes filons se rempliront pendant ta prochaine run.',
        title: 'La fouille de la Mine de fer',
        color: typeColor('steel'),
        goal: 'Choisis un filon, et dégage ses trésors.',
        steps: ['La pioche creuse une case ; le marteau tape plus large, mais fissure la paroi deux fois plus.', 'Un trésor ne compte que dégagé en entier. Le fer gris ne se casse pas.', 'Au bout de 49 coups, la paroi s’effondre : tu gardes ce qui est sorti. Referme quand tu veux, elle t’attend.'],
        time: 0,
        limit: ['FILONS', `${Math.max(0, left)} / ${DIGS}`],
        hearts: 0,
        record: `Fossiles réveillés : ${owned} / ${Object.keys(FOSSILS).length}`,
        rewards: left > 0 ? [
          { icon: 'HELIXFOSSIL', label: 'Des fossiles', desc: 'Le premier de chaque sorte réveille son Pokémon au Repaire.' },
          { icon: 'HEARTSCALE', label: 'Des pierres et des écailles', desc: 'Revendues en Baies.' },
        ] : [],
        start: visit.active ? 'D’accord' : `Entrer dans la mine${mined().paid ? '' : ` · ${FEE} Baies`}`,
      },
      () => (visit.active ? input.flush() : enterMine()),
      () => input.flush(),
    );
  };
  /**
   * La grotte de la mine (22 décembre 2026, quatrième retour du joueur : « t'as l'impression de rentrer dans un truc et ça te
   * lance le jeu direct », « tu rentres dans la grotte et après t'as plein d'endroits où tu choisis ») : six filons, l'icône de
   * ce qu'on y trouve au-dessus ; trois à fouiller par run. Galeking et les siens y piochent.
   */
  const mined = () => (save.mine?.run === save.runs ? save.mine : (save.mine = { run: save.runs, walls: 0, seams: [], open: save.mine?.open }));
  const enterMine = () => {
    if (onTrial() || duel || hostCamp || mode !== 'camp' || !trialAlone('La Mine de fer', 306)) return;
    input.flush();
    // (Payée une fois, on entre et sort toute la run.)
    if (!mined().paid) {
      if (save.baies < FEE) {
        sfx('buzzer');
        return runHud.notify({ title: 'La Mine de fer', text: `La descente coûte ${FEE} Baies, et tu en as ${save.baies}. Une run, et tu reviens.`, art: 306, color: 'var(--ink)' });
      }
      save.baies -= FEE;
      mined().paid = true;
      writeSave(save);
      sfx('buy');
      runHud.toast(`Descente payée : ${FEE} Baies, pour toute la run`);
    }
    visit.start(() => {
      const { world: room, seams, exit } = mineRoom();
      const begun = (n: number) => !!mined().open?.[n];
      const spent = (n: number) => !begun(n) && (mined().seams?.includes(n) ?? false);
      return {
        title: 'La Mine de fer',
        room,
        music: 'grotte',
        exit,
        day: { x: room.hub.x, y: 38, half: 2 },
        folk: [
          { id: 306, x: room.hub.x + 3.6, y: room.hub.y + 1.2, name: 'Galeking', says: 'digger' },
          { id: 74, x: 14.8, y: 13.4, name: 'Racaillou', says: 'Les tessons, c’est par là. Rouges, bleus, verts. Moi je mange les gris.' },
          { id: 50, x: 31.6, y: 10.4, name: 'Taupiqueur', says: 'J’ai touché un os ! Un gros ! Il y en a plein, derrière cette paroi.' },
          { id: 304, x: 44.2, y: 29.6, name: 'Galekid', says: 'Quand je serai grand, j’aurai un marteau aussi gros que la paroi.' },
        ],
        spots: () => seams.flatMap((s, n) => (spent(n) ? [] : [{ x: s.x, y: s.y + 0.6, r: 1.7, label: `${begun(n) ? 'Reprendre la fouille' : 'Fouiller'} : ${SEAMS[s.kind].name.toLowerCase()}`, act: () => openWall(n, s.kind) }])),
        things: (t) =>
          seams.map((s, n) => ({
            y: s.y,
            draw: (v) => {
              if (spent(n)) return blit(v, atlas, CAVE.pebbles[0], s.x, s.y);
              blit(v, atlas, CAVE.rocks[0], s.x, s.y);
              drawIcon(v, SEAMS[s.kind].icon, s.x, s.y, 2 + Math.sin(t * 3 + n) * 0.12, 0.9);
            },
          })),
      };
    });
  };
  const openWall = (n: number, kind: SeamKind) => {
    input.flush();
    const m = mined();
    const wall = m.open?.[n];
    if (!wall && m.walls >= DIGS) return runHud.notify({ title: 'La Mine de fer', text: 'Assez pioché pour cette fois. Les filons se rempliront pendant ta prochaine run.', art: 306, color: 'var(--ink)' });
    if (!wall) {
      m.walls++;
      (m.seams ??= []).push(n);
    }
    // (La paroi se range après chaque coup : refermer, ou quitter le jeu, ne la perd plus.)
    mining.show(
      (found) => {
        delete m.open?.[n];
        writeSave(save);
        dug(found);
      },
      kind,
      {
        wall,
        keep: (w) => {
          (m.open ??= {})[n] = w;
          writeSave(save);
        },
        later: () => {
          input.flush();
          runHud.toast('La paroi t’attend : reprends-la quand tu veux');
        },
      },
    );
  };
  /** Une hutte de la forêt (world/huts.ts) : on y entre par sa porte. */
  const enterHut = (n: number) => {
    if (onTrial() || duel || hostCamp || mode !== 'camp' || !trialAlone(HUTS[n].title, 12)) return;
    input.flush();
    visit.start(() => {
      const room = hutRoom(HUTS[n]);
      const [ox, oy] = [room.hub.x - HUT_FLOOR.w / 2, room.hub.y - HUT_FLOOR.h / 2];
      return { title: HUTS[n].title, room, music: 'camp', exit: { x: room.spawn.x, y: room.spawn.y + 2.1 }, folk: HUTS[n].folk.map((f) => ({ ...f, x: f.x + ox, y: f.y + oy })) };
    });
  };
  const visit = new Visit(document.body, {
    enter: (plan) => void enterRoom(plan.room, plan.music, plan.room.spawn, 4),
    exit: () => leaveRoom(),
    talk: (f) => {
      if (f.says === 'digger') return meetDigger();
      if (!f.says) return runHud.toast(`${f.name} dort à poings fermés`, 'ZZZ');
      input.flush();
      talkScreen.show(f.id, f.name, f.says, [{ label: 'Bonne journée', pick: () => input.flush() }], () => input.flush());
    },
  });
  /** La maison d'un habitat, aux meubles de son type (world/houses.ts) : même porte, même salle qu'une hutte. */
  const enterHouse = (type: PokeType) => {
    const hut = HOUSES[type];
    if (!hut || onTrial() || duel || hostCamp || mode !== 'camp' || !trialAlone(hut.title, 12)) return;
    input.flush();
    visit.start(() => {
      const room = hutRoom(hut);
      // (Sa salle est ronde : les places de ses habitants se comptent depuis le milieu du sol.)
      return { title: hut.title, room, music: 'camp', exit: { x: room.spawn.x, y: room.spawn.y + 2.1 }, folk: hut.round ? hut.folk.map((f) => ({ ...f, x: f.x + room.hub.x, y: f.y + room.hub.y })) : [] };
    });
  };
  /** Un tipi du décor (world/huts.ts, TENTS). */
  const enterTent = (n: number) => {
    const { cold } = camp.tents[n];
    const kin = camp.tents.filter((t) => t.cold === cold);
    const list = TENTS[cold ? 'ice' : 'camp'];
    const tent = list[kin.indexOf(camp.tents[n]) % list.length];
    if (onTrial() || duel || hostCamp || mode !== 'camp' || !trialAlone(tent.title, 12)) return;
    input.flush();
    visit.start(() => {
      const room = tentRoom(tent);
      return { title: tent.title, room, music: 'camp', exit: { x: room.spawn.x, y: room.spawn.y + 2.1 }, folk: tent.folk.map((f) => ({ ...f, x: f.x + room.hub.x, y: f.y + room.hub.y })) };
    });
  };
  /** On passe une porte en marchant vers elle : longer la hutte ne fait pas entrer. */
  let hutLast = -1;
  const hutUpdate = () => {
    const doors = [...camp.huts, ...camp.houses, ...camp.tents];
    const n = doors.findIndex((h) => Math.hypot(player.x - h.x, player.y - h.y) < 1.7);
    if (n < 0) return void (hutLast = -1);
    const h = doors[n];
    const up = player.dir >= 3 && player.dir <= 5 && player.moving;
    if (n === hutLast || !up || Math.abs(player.x - h.x) > 0.7 || player.y > h.y + 1.25) return;
    hutLast = n;
    if (n < camp.huts.length) enterHut(n);
    else if (n < camp.huts.length + camp.houses.length) enterHouse(camp.houses[n - camp.huts.length].type);
    else enterTent(n - camp.huts.length - camp.houses.length);
  };
  const digUpdate = () => {
    const at = camp.dig;
    if (!at) return;
    // (La roche barre la bouche : on bute contre elle, une case et demie sous son pied.)
    const inside = Math.abs(player.x - at.x) < 1.2 && player.y < at.y + 1.6 && player.y > at.y - 1;
    const far = Math.hypot(player.x - at.x, player.y - at.y);
    // (On l'annonce en approchant : rien d'autre ne dit qu'on y entre.)
    if (far < 5 && !digHinted) {
      digHinted = true;
      runHud.toast(`La Mine de fer : entre, et choisis ton filon${mined().paid ? '' : ` (${FEE} Baies pour la run)`}`, 'FOSSILES');
    } else if (far > 9) digHinted = false;
    if (!inside) {
      if (far > 2.2) digArmed = true;
      return;
    }
    if (!digArmed) return;
    digArmed = false;
    enterMine();
  };
  const dug = (found: string[]) => {
    input.flush();
    if (!found.length) return runHud.notify({ title: 'La fouille', text: 'Rien de dégagé en entier, cette fois. La paroi d’à côté, peut-être…', art: 306, color: 'var(--ink)' });
    let baies = 0;
    for (const id of found) {
      const fossil = FOSSILS[id];
      if (fossil) {
        if (!ownsSpecies(save, fossil.species)) {
          welcomeMon(save, fossil.species, 'Fossile');
          runHud.notifyAll([{ title: fossil.name, text: 'Un fossile ! Il se réveille au Repaire.', item: id, qty: '+1', color: 'var(--yel)' }]);
          welcome(fossil.species, false, 'Réveillé');
        } else {
          baies += 30;
          runHud.notifyAll([{ title: fossil.name, text: 'Celui-là est déjà réveillé : on le revend 30 Baies.', item: id, qty: '+30', color: 'var(--yel)' }]);
        }
        continue;
      }
      const t = TREASURES[id];
      if (!t) continue;
      baies += t.baies;
      if (t.mat && MATERIALS[t.mat]) save.materials[t.mat] = (save.materials[t.mat] ?? 0) + 1;
      runHud.notifyAll([{ title: t.name, text: t.mat && MATERIALS[t.mat] ? `${MATERIALS[t.mat].name}, et des Baies.` : 'Revendu au marché.', item: id, qty: `+${t.baies}`, color: 'var(--yel)' }]);
    }
    save.baies += baies;
    writeSave(save);
    // (Un fossile réveillé se promène au Repaire dès qu'on ressort de la mine : le camp se recompose alors.)
  };
  const gateUpdate = (dt: number) => {
    if (mode !== 'camp' || !camp.active) return void (gate = null);
    if (onTrial() || paused()) return;
    if (podium) {
      if (habitatTrial.fade > 0) return;
      const show = podium;
      podium = null;
      return show();
    }
    digUpdate();
    hutUpdate();
    // (Ses pieds et le fond barrent : on bute contre la porte, et c'est là qu'on passe.)
    const portal = camp.portal;
    if (portal && save.trials.ghost) {
      const at = Math.abs(player.x - portal.x) < 1.3 && player.y < portal.y + 0.9 && player.y > portal.y - 1;
      if (at && ghostArmed) {
        ghostArmed = false;
        if (!payFee('ghost', 'L’Envers')) return;
        return startGhost();
      }
      if (Math.hypot(player.x - portal.x, player.y - portal.y) > 2.5) ghostArmed = true;
    }
    if (!gate) return;
    gate.open = Math.min(1, gate.open + dt * 1.6);
    if (gate.open < 0.6) return;
    const g = gate;
    // L'arche : sous la voûte ; la tombe : contre le trou (il barre) ; la grotte : contre sa bouche (la roche barre aussi).
    const inside =
      g.type === 'dark'
        ? Math.abs(player.x - g.x) < 1.1 && player.y < g.y + 0.4 && player.y > g.y - 2.5
        : g.type === 'psychic'
          ? Math.abs(player.x - g.x) < 2.2 && player.y < g.y + 0.6 && player.y > g.y - 2.6
          : Math.abs(player.x - g.x) < 1.2 && player.y < g.y + 1.6 && player.y > g.y - 1;
    if (!inside) return;
    gate = null;
    startHabitatTrial(g.type);
  };
  /** Sous l'arche, le violet de Noctali (comme l'Envers). Le trou et la grotte sont déjà des entrées. */
  const gateExtras = (time: number) => {
    const g = gate;
    if (!g || mode !== 'camp' || onTrial() || g.type !== 'dark') return [];
    return [{ y: g.y * TILE + 1, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => drawGate(b, camX, camY, k, g, g.open, 0, time, ['#f6e4ff', '#c08aff', '#6a3ac8', '#2e1658', '#1a0c34']) }];
  };
  /**
   * Les repères du vallon (21 décembre 2026, quatrième retour du joueur : « un petit truc pour montrer qu'on peut bien rentrer
   * dans la zone », « on sait pas à qui parler ») : une flèche qui sautille sur ce où l'on entre à pied (la Mine de fer, le
   * portail d'Ectoplasma, l'entrée qu'un référent vient d'ouvrir), une bulle au-dessus des référents qu'on voit venir.
   */
  const hintExtras = (time: number) => {
    if (mode !== 'camp') return [];
    type Extra = { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void };
    const out: Extra[] = [];
    // La ligne de départ, tant que le désert est bâti. (Pendant la course, c'est elle qui la dessine.)
    if (camp.active && !habitatTrial.touring && camp.keeper('ground')) {
      out.push({ y: -Infinity, draw: (b, camX, camY, k) => startLine({ b, camX, camY, k }) });
      out.push({ y: (START.y + 0.4) * TILE, draw: (b, camX, camY, k) => startGate({ b, camX, camY, k }, atlas, player) });
    }
    if (onTrial()) return out;
    const doors: { x: number; y: number }[] = [...camp.entrances()];
    if (gate) doors.push({ x: gate.x, y: gate.y - (gate.type === 'dark' ? 2.6 : gate.type === 'psychic' ? 3.2 : gate.type === 'electric' ? 2.2 : 1.8) });
    if (camp.portal && save.trials.ghost && !hostCamp) doors.push({ x: camp.portal.x, y: camp.portal.y - 3.4 });
    for (const d of doors) {
      const far = Math.hypot(d.x - player.x, d.y - player.y);
      if (far > 11) continue;
      out.push({ y: Infinity, draw: (b, camX, camY, k) => drawPointer(b, camX, camY, k, d.x, d.y, time, '#ffe27a', far < 9 ? 1 : (11 - far) / 2) });
    }
    for (const h of camp.talkHints(player.x, player.y, 1.8, 9)) out.push({ y: Infinity, draw: (b, camX, camY, k) => drawTalk(b, camX, camY, k, h.x, h.y, time) });
    return out;
  };
  const meetChartor = () => {
    const t = save.trials.fire;
    const paid = t?.paid === save.runs;
    const text = !t?.wins
      ? `Pff… Tu sens le sol qui tremble ? Il se réveille. Tiens ${ERUPTION_TIME} secondes sur son île, et il se rendormira. Ce qui tombe du ciel est marqué au sol. Les braises, elles, sont pour toi.`
      : paid
        ? `Pff… Encore toi ? Ton record est de ${t.best} braise${t.best > 1 ? 's' : ''}. Je n’ai plus rien à te donner avant ta prochaine run, mais lui, il est toujours d’accord pour jouer.`
        : `Pff… Il gronde depuis ton départ. Ton record est de ${t.best} braise${t.best > 1 ? 's' : ''}. Tu remets ça ?`;
    talkScreen.show(
      TRIAL_NPCS.fire,
      'Chartor',
      text,
      [
        { label: 'Réveiller le volcan', pick: startEruption },
        ...hutOption('fire'),
        { label: 'Pas maintenant', pick: () => input.flush() },
      ],
      () => input.flush(),
      paid
        ? undefined
        : [
            { icon: MATERIALS.charcoal.icon, label: 'Des Baies et du Charbon', desc: 'Plus tu ramasses de braises, plus il y en a. Une fois par run.' },
            ...(t?.wins ? [] : [{ icon: NECTARS['nectar-fire'].icon, label: 'Un Nectar Ardent', desc: 'À la première victoire.' }]),
          ],
    );
  };
  const meetVisitor = async (arg?: number) => {
    // `arg` : 1 + l'habitat (HABITATS) dont l'urne l'a attiré (Save.habitatLures) ; sinon, l'atelier.
    const home = arg ? HABITATS[arg - 1] : undefined;
    const n = home ? save.habitatLures[home.type] : save.nectar;
    if (!n || n.left > 0 || recruitScreen.open) return;
    // Celui d'une urne ne reste qu'une fois battu (startDuel).
    if (arg && home && !save.habitatLures[home.type]?.beaten) return startDuel(arg);
    const id = n.visitor;
    const mon = await Pokemon.load(id, BASE_TEAM_LEVEL);
    const full = save.team.length >= teamSlots(level(save, 'slots'));
    recruitScreen.show(
      {
        mon,
        teamFull: full,
        text: {
          tape: 'Visiteur du Repaire',
          quote: home
            ? `« Tu m’as battu à la loyale. Ce parfum venait de “${home.name}” : un coin taillé pour les miens… Je peux rester ? »`
            : `« Quelle odeur… Je l’ai suivie de très loin. C’est donc ici, le camp des rebelles ? On y est libre, paraît-il. »`,
          ask: 'Reste-t-il avec vous ?',
          yes: 'Oui, dans l’équipe',
          no: 'Il reste au Repaire',
          hint: 'Il reste quoi qu’il arrive : son espèce est débloquée et il vit désormais au Repaire. Dans l’équipe, il part avec vous dès la prochaine run (s’il reste une place).',
        },
      },
      (choice, nick) => {
        input.flush();
        if (!choice) return;
        const named = nick && nick !== mon.name ? nick : undefined;
        const fresh = !ownsSpecies(save, id);
        // Repaire plein : il rejoint la file d'attente, près du feu.
        const m = welcomeMon(save, id, 'nectar', named);
        if (m && choice === 'team' && !full) save.team.push(m.uid);
        if (home) delete save.habitatLures[home.type];
        else save.nectar = null;
        writeSave(save);
        if (fresh) welcome(id);
        if (choice === 'team') campCtx.teamChanged();
        else enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
      },
    );
  };

  /** Parler au gardien d'un poste : sa présentation la première fois, puis son écran. */
  const talkTo = (station: Station, arg?: number) => {
    if (dialogue.open || campScreen.open) return;
    const openScreen = () => {
      // Ce qui y est apparu est vu (l'écran le marque d'un « ! » cette fois-ci encore) ; ce qui
      // attend un geste (récolter, réclamer) se revérifie à la fermeture.
      const news = freshNews(save, station);
      markNewsSeen(save, station);
      writeSave(save);
      refreshNews();
      campScreen.show(
        station,
        campCtx,
        () => {
          input.flush();
          refreshNews();
        },
        news,
      );
    };
    // Chez l'hôte, ses gardiens le servent lui : seuls Roucarnage (la partie), Porygon (sa propre équipe) et les
    // boutiques répondent à l'invité (retour de test : « si je n'ai pas toutes les améliorations, je ne peux pas
    // les acheter une fois dans la session »). Monsieur Mime (attaques), Alakazam (améliorations) et Miaouss
    // (objets) lui vendent avec SA sauvegarde ; Démolosse (missions) et le Charpentier restent ceux de l'hôte.
    if (hostCamp && !HOST_CAMP_OPEN.has(station)) {
      runHud.notify({ title: 'Repaire de l’hôte', text: station === 'start' ? 'C’est l’hôte qui lance la run, chez Dracolosse.' : 'Ce gardien sert l’hôte : ici, tu peux parler à Roucarnage, Porygon et aux boutiques.', art: CAMP_NPCS.online, color: '#7ac0e8' });
      return;
    }
    if (station === 'map') return openJournal();
    // Dracolosse ne lance plus la run (on part en passant l'arche) : il le rappelle. Il tient
    // aussi la liste des recrues qui attendent : il l'ouvre s'il y en a.
    if (station === 'start' && !(net.role === 'host' && net.guests.length)) {
      if (save.candidates.length) return openRecruits();
      const g = STATIONS.start;
      dialogue.show({ name: camp.npcs.find((n) => n.speciesId === g.id)?.info?.name ?? g.title, role: `Le Repaire · ${g.title}`, type: g.type, sprite: `/game/artwork/${g.id}.png` }, 'Quand tu es prêt, passe l’arche, au nord. Ton équipe te suit : compose-la chez Porygon avant de partir.');
      return;
    }
    if (station === 'feats' && hostCamp) return;
    if (station === 'visitor') return meetVisitor(arg);
    if (station === 'recruit') return void meetCandidate(arg);
    if (station === 'trial') return meetKeeper(arg);
    if (station === 'dig') return meetDigger();
    if (save.intros.includes(station)) return openScreen();
    save.intros.push(station);
    writeSave(save);
    const g = STATIONS[station];
    const id = stationId(station, save.built);
    const guard = camp.npcs.find((n) => n.speciesId === id);
    dialogue.show({ name: guard?.info?.name ?? g.title, role: `Le Repaire · ${g.title}`, type: g.type, sprite: `/game/artwork/${id}.png` }, g.intro, openScreen);
  };

  const director: RoomDirector = new RoomDirector(document.body, fx, {
    spawnEnemy: (id, level, x, y, role, bars) => {
      const a = spawnEnemy(id, level, x, y, role);
      // Pokémon du champion de l'acte : ils lancent sa signature (combat/signatures.ts). Pas les gardiens
      // de grotte, ni ceux d'une légende en Duel (des Pokémon de champion, mais pas du champion de l'acte).
      if (role !== 'wild' && run.isBoss()) a.signature = run.champion.name;
      // Pokémon d'un top dresseur : plusieurs barres de PV (combat.ts les recharge une à une).
      if (bars) a.bars = a.barsLeft = bars;
      return a;
    },
    message: (text) => runHud.message(text),
    toast: (text, stamp) => runHud.toast(text, stamp),
    nextRoom: (offer) => {
      // Le bord de la porte prise : la salle suivante s'ouvre du bord d'en face (Run.entrySide).
      run.advance(offer, offer.exit !== undefined ? world.exits[offer.exit]?.side : undefined);
      loadRoom(false);
    },
    roomCleared: () => {
      // Un étage de la tour vaincu (meta/temple.ts) : son boss rejoint la rébellion la première fois,
      // puis le palier — soin et don — et l'escalier vers le suivant ; le dernier, c'est la victoire.
      if (templeRun) return templeFloorDone();
      megaRevert();
      combat.hooks.onRoomClear(team, run);
      // Le ciel se dégage une fois la salle libérée (retour de test : sous la grêle, on ne pouvait
      // ni fouiller ni prendre son don sans perdre trop de PV).
      if (roomWeather !== 'clear') {
        roomWeather = 'clear';
        setWeather(weatherNow());
        // (Plus de notification « Éclaircie » : le ciel qui se dégage se voit.)
      }
      // La salle libérée, les membres à terre se relèvent avec 1 PV pour la suivante (retour de
      // test : « quand un Pokémon meurt et qu'on finit la zone, il revient avec un seul point de
      // vie » — en ligne, celui qui est tombé ne fait plus rien jusqu'à la fin de la salle, puis
      // repart). Les mercenaires, eux, ne reviennent jamais.
      for (const m of team) {
        if (m.deathT < 0 || !m.pokemon || m.runAlly) continue;
        // Malédiction « Sans repos » (Autel maudit) : ils restent à terre jusqu'à la fin de l'acte.
        if (run.cursed('rest')) continue;
        m.getUp();
        m.pokemon.status = null;
        // Résurrection (don de Ho-Oh) : une part de leurs PV plutôt que 1.
        const revive = run.boons.v('sacre_revive');
        m.pokemon.hp = revive > 0 ? Math.max(1, Math.round(m.pokemon.maxHp * Math.min(1, revive))) : 1;
        if (revive > 0) run.boons.fire('sacre_revive');
        fx.ballSend(m.x, m.y);
      }
      // Ascension (Ho-Oh) : chaque salle libérée, une part d'un niveau en XP pour toute l'équipe
      // debout (l'écart entre ce niveau et le suivant, pour que la montée garde son rythme).
      const ascend = run.boons.v('sacre_level');
      if (ascend > 0) {
        run.boons.fire('sacre_level');
        for (const m of team) {
          const mon = m.pokemon;
          if (!mon || mon.fainted || m.runAlly) continue;
          const gap = xpForLevel(mon.level + 1, mon.id) - xpForLevel(mon.level, mon.id);
          void mon.addXp(Math.max(1, Math.round(gap * ascend))).then((n) => n && combat.levelUp(m));
        }
      }
      // Pluie d'Étoiles (Jirachi) : du Bois et de la Pierre en plus, comptés au retour au Repaire.
      const stars = Math.round(run.boons.v('astre_resource'));
      if (stars > 0) {
        run.boons.fire('astre_resource');
        for (const r of ['wood', 'stone'] as const) {
          save.resources[r] += stars;
          runRes[r] += stars;
        }
      }
      questProgress({ kind: 'room', hurt: roomHurt });
      if (run.isBoss()) questProgress({ kind: 'champion' });
      // Les missions de Démolosse avancent d'une salle (RunManager.advance → ExpeditionManager.tick_room).
      const back = tickMissions(save);
      // Le champ de la clairière rapporte un peu de Nourriture à chaque salle (sans annonce : c'est le fond du camp).
      if (save.built.includes('field')) save.resources.food += FIELD_FOOD;
      // La carrière, de même, un peu de Pierre.
      if (save.built.includes('quarry')) save.resources.stone += QUARRY_STONE;
      // Le verger, quelques Baies cueillies (comptées dans le gain de la run, annoncé au retour).
      if (save.built.includes('orchard')) earn(ORCHARD_BAIES);
      // Chaque salle libérée rapporte un peu de bois et de pierre, un champion
      // davantage, vivres compris (retour de test du 11 novembre 2026 : sans
      // coffre ni biome rocheux, pas moyen de gagner de la pierre). Sans
      // annonce : le compte tombe au retour au Repaire.
      const gain = run.isBoss() ? ROOM_RES.boss : ROOM_RES.room;
      for (const r of RESOURCE_IDS) {
        save.resources[r] += gain[r] ?? 0;
        runRes[r] += gain[r] ?? 0;
      }
      // Le potager pousse, le nectar attend son visiteur (meta/crafting.ts).
      const grown = tickCraft(save);
      writeSave(save);
      if (grown.ripe) runHud.notify({ title: 'Potager', text: `${grown.ripe > 1 ? `${grown.ripe} parcelles sont mûres` : 'Une parcelle est mûre'} : récolte chez Héliatronc.`, art: CAMP_NPCS.garden, color: 'var(--yel)' });
      if (grown.visitor && save.nectar) {
        const id = save.nectar.visitor;
        void loadInfo(id).then((info) => runHud.notify({ title: 'Nectar', text: `${info.name}, attiré par le nectar, t’attend devant l’atelier.`, art: id, color: 'var(--yel)' }));
      }
      for (const type of grown.lured) {
        const id = save.habitatLures[type as keyof typeof save.habitatLures]?.visitor;
        const where = HABITATS.find((h) => h.type === type)?.name ?? 'au vallon';
        if (id) void loadInfo(id).then((info) => runHud.notify({ title: 'Nectar', text: `${info.name}, attiré par le nectar, t’attend à « ${where} ».`, art: id, color: 'var(--yel)' }));
      }
      for (const i of back) {
        const slot = save.missions[i]!;
        const m = mission(slot.type);
        const sp = speciesOf(save, slot.pid);
        void loadInfo(sp).then((info) => runHud.notify({ title: 'Mission', text: `${monName(save, slot.pid, info.name)} est rentré : ${rewardText(m)} à récolter au Repaire.`, art: sp, color: 'var(--yel)' }));
      }
      // Un champion tombé rapporte des Baies et des Éclats de Champion (CombatArena.gd:1899) ; le Dresseur final, davantage.
      if (run.isBoss()) {
        const n = BAIES.boss(run.act) + (run.isFinal ? BAIES.finalBonus : 0);
        stats.champions.push(run.champion.name);
        // Le carnet des exploits (meta/feats.ts) : un champion de plus vaincu au moins une fois.
        beatChampion(run.champion.name);
        earn(n);
        // Jusqu'au changement de salle (CombatArena.gd:1796).
        audio.playMusic('victory');
        runHud.notify({ title: 'Champion vaincu', text: `${run.champion.name} est tombé.`, art: run.champion.team.at(-1)?.[0], color: 'var(--yel)' });
        // Un Pokémon de son équipe rejoint la rébellion (le plus faible d'abord, son as en dernier), s'il en reste un qu'on n'a pas.
        if (net.role !== 'client') {
          const got = grantChampion(save, run.champion.team.map(([final]) => final), run.champion.name);
          if (got) {
            writeSave(save);
            sfx('pkmnGet', -4);
            void loadInfo(got.id).then((i) =>
              runHud.notify({ title: 'Recrue de champion', text: got.waiting ? `${i.name} quitte ${run.champion.name} : il t’attend au Repaire.` : `${i.name} quitte ${run.champion.name} et rejoint la rébellion !`, art: got.id, color: 'var(--yel)' }),
            );
          }
        }
        runHud.notify({ title: 'Baies', text: 'Pour le Repaire', item: 'ORANBERRY', qty: `+${n}`, color: 'var(--yel)' });
      }
      // Son équipe vaincue, le champion quitte la salle par la sortie.
      // Sur son rocher, il lâche une dernière phrase, puis disparaît dans un nuage (retour de test :
      // « il fait un petit truc, une petite phrase, et il disparaît ») ; ailleurs, il s'enfuit.
      if (run.isBoss() && trainer?.perch) {
        trainerSay(CHAMPION_DEFEATS[Math.floor(Math.random() * CHAMPION_DEFEATS.length)]);
        trainerVanishT = 2.2;
      } else if (run.isBoss()) trainer?.flee(world);
    },
    // Les Éclats de Champion attendent au centre de l'arène, à la place du don (room.ts) : comptés quand on les prend.
    claimShards: () => {
      const k = SHARDS.boss(run.act) + (run.isFinal ? SHARDS.finalBonus : 0);
      save.shards += k;
      writeSave(save);
      stats.shards += k;
      sfx('pkmnGet', -2);
      shareLoot({ shards: k, text: `Champion vaincu : +${k} Éclat${k > 1 ? 's' : ''} de Champion` });
      runHud.notify({ title: `Éclat${k > 1 ? 's' : ''} de Champion`, text: 'Pour le Repaire', item: SHARDS.icon, qty: `+${k}`, color: 'var(--yel)' });
    },
    prepareReward: (reward) => {
      if (reward === 'boon') boonOffer = run.boons.offer(run.rng, run.room, run.act, run.donor);
      // Le cran du pacte de l'Autel ne vaut que pour cette offre-ci.
      run.boons.bonus = 0;
      if (reward === 'skill' && player.pokemon) void rollSkillOffer(player.pokemon, run.rng).then((o) => (skillOffer = o));
    },
    // `by` : un invité qui a pressé E près de la récompense la choisit chez lui (asGuest). Sans
    // preneur (le don de l'Autel, accordé quand on signe), c'est l'invité qui a signé, s'il y en a un.
    openReward: (reward, consume, by) => asGuest(by ?? uiTarget, () => {
      const done = () => input.flush();
      if (reward === 'boon') {
        const offer = boonOffer;
        if (!offer) {
          // Aucun donateur n'a plus 3 dons à offrir : la récompense part en ₽.
          run.money += run.roomGold * 2;
          runHud.message(`Plus aucun don à offrir : +${run.roomGold * 2} ₽`);
          consume();
          return;
        }
        rewardScreen.showBoons(
          offer,
          (card) => {
            claimBoon(offer, card.id, card.rarity);
            consume();
            done();
          },
          done,
          teamMons(),
          Math.max(0, teamMons().indexOf(player.pokemon!)),
        );
      } else if (reward === 'skill' && player.pokemon && skillOffer) {
        // Seul (l'équipe du Repaire, menée par l'IA) : une seule attaque, pour le membre qu'on choisit
        // (« Pour qui ? »). En ligne, une par joueur : chacun presse E et la prend pour son Pokémon.
        const coop = net.role === 'host' && net.inRun && team.some((m) => m.remote);
        const who = uiTarget ?? player;
        if (coop && skillTakers.has(who)) {
          runHud.message(`${who.pokemon?.name ?? 'Ce Pokémon'} a déjà sa nouvelle attaque : place aux autres.`);
          return done();
        }
        const took = () => {
          if (!coop) return consume();
          skillTakers.add(who);
          const waiting = team.filter((m) => (m === player || m.remote) && m.deathT < 0 && m.pokemon && !skillTakers.has(m));
          if (!waiting.length) return consume();
          runHud.message(`Nouvelle attaque : ${waiting.map((m) => m.pokemon!.name).join(', ')} peu${waiting.length > 1 ? 'vent' : 't'} encore prendre la sienne [E].`);
        };
        // En ligne, l'hôte ne choisit que pour son propre Pokémon (les invités, chacun chez lui).
        const mons = coop ? [player.pokemon] : teamMons();
        skillFor ??= skillOffers(skillOffer);
        rewardScreen.showSkill(
          mons,
          Math.max(0, mons.indexOf(player.pokemon)),
          // Pour un invité, son offre est tirée pour son Pokémon (skillOffers en tire une à la demande).
          skillFor,
          (mon, move, replace) => {
            learnMove(mon, move, replace);
            took();
            done();
          },
          (mon, slot) => {
            strengthen(mon, slot);
            took();
            done();
          },
          done,
        );
      }
    }),
    enterCave: () => enterCave(),
    // Tour du temple : en haut de l'escalier, l'étage suivant (templeFloorDone l'a ouvert).
    climb: () => {
      const f = run.templeFloor + 1;
      run.templeFloor = f;
      run.templeBiome = run.templeFloors[f].biome;
      if (noteTempleFloor(save, run.templeFloors[f].boss, 'seen')) writeSave(save);
      input.flush();
      loadRoom(false);
      runHud.announce(`Étage ${f + 1}`, '#9fc4e8', floorPlace(f));
      announceRule(f);
    },
    setTimer: (seconds, goal) => runHud.setTimer(seconds, goal),
    // Défi raté : les sauvages encore debout s'enfuient dans un nuage.
    dismissEnemies: () => {
      for (const e of wild) if (e.deathT < 0) fx.poof(e.x, e.y);
      wild = wild.filter((e) => e.deathT >= 0);
    },
    specialDone: (special, success) => {
      if (special === 'challenge' || special === 'trap' || special === 'horde') questProgress({ kind: 'special', special, success });
    },
    // Ligne de front : la vague qui arrive fait trembler le sol (coupé avec les secousses, comme les autres).
    rumble: () => combat.addShake(0.25),
    // Le maître du sommet de la tour se fait attendre (run/room.ts, FINAL_ENTRANCE ; retour du 8 décembre
    // 2026 : « encore un peu plus de suspense ») : le ciel s'assombrit, son ombre passe deux fois, deux
    // cris de plus en plus proches, le sol qui tremble de plus en plus, son nom, puis il se pose.
    finalEntrance: (x, y, delay, name) => {
      fx.skyShadow(x, y, delay, player.x, player.y);
      runHud.toast('Le ciel s’assombrit…');
      const id = run.templeFloors[run.templeFloor]?.boss ?? 0;
      const floor = run.templeFloor;
      // Au temps du jeu (cues), comme l'arrivée elle-même : une pause ne les décale pas.
      const at = (s: number, f: () => void) => cues.push({ t: s, run: () => templeRun && mode === 'run' && run.templeFloor === floor && f() });
      at(0.2, () => combat.addShake(0.12));
      at(0.9, () => {
        cry(id, -16, 0.8);
        combat.addShake(0.2);
      });
      at(2.1, () => combat.addShake(0.25));
      at(2.6, () => {
        cry(id, -8, 0.9);
        combat.addShake(0.3);
      });
      at(delay - 0.7, () => runHud.announce(name, '#7fe0b0', 'Le maître du sommet'));
    },
    capture: (a, by) => captureMember(a, by),
    release: (captives, x, y) => releaseMembers(captives, x, y),
    // Retour de test : même seul, on peut être capturé — « il n'a qu'à faire le QTE pour s'en sortir ».
    canBeCaptured: () => true,
    bossIntro: (exit) => {
      const champ = run.champion;
      if (!save.met.includes(champ.name)) {
        save.met.push(champ.name);
        writeSave(save);
      }
      const final = run.isFinal;
      // Dans son arène, le champion se tient au bord nord du terrain, face à l'entrée ; il fuira par la sortie.
      // (Retour de test : « on ne voit pas les dresseurs » : plus près du terrain, 5 cases au lieu de 7,5.)
      // Dans son arène, il se tient sur son rocher (world/arena.ts, podium), immobile et hors d'atteinte.
      const podium = roomKey.kind === 'room' && roomKey.arena ? world.podium : undefined;
      trainer = exit ? (podium ? new Trainer(champ.sprite, podium, exit, 0) : Trainer.atExit(champ.sprite, exit)) : null;
      if (trainer && podium) trainer.perch = 22;
      runHud.announce(champ.name, typeColor(champ.type), run.onVictoryRoad ? (champ.name === LEAGUE_MASTER ? 'MAÎTRE DE LA LIGUE' : 'CONSEIL DE LA LIGUE') : final ? 'DRESSEUR FINAL' : "CHAMPION D'ARÈNE");
      // L'éclair du « VS » des combats de dresseur.
      sfx('vs');
      combat.addShake(0.15);
      const line = final ? finalLines().intro : champ.intro;
      dialogue.show(speaker(champ, final), line);
      if (net.role === 'host' && net.inRun) net.broadcast({ t: 'dialogue', speaker: speaker(champ, final), text: line });
    },
    victory: () => {
      questProgress({ kind: 'victory' });
      beatChampion(run.champion.name);
      save.wins++;
      endT = 0;
      runWon = true;
      // Le jingle du badge attend le bilan : joué ici, il couvrirait la musique de victoire.
      audio.playMusic('victory');
      earn(BAIES.victory(run.room));
      // Le jeu changeait de scène avant la fin de la réplique de défaite : on attend qu'elle soit lue.
      endDelay = Math.max(VICTORY_TIME, Dialogue.duration(FINAL_BOSS_DEFEAT) + 0.5);
      combat.addShake(0.2);
      dialogue.show(speaker(run.champion, true), finalLines().defeat);
      runHud.announce('Victoire !', '#ffd23f', run.onVictoryRoad ? (run.champion.name === LEAGUE_MASTER ? 'NOUVEAU MAÎTRE' : 'CONSEIL VAINCU') : 'LA CHAÎNE EST BRISÉE');
    },
  });

  /**
   * Un champion vaincu, noté au carnet (une fois par nom). La dixième victoire de la
   * liste ouvre la Route Victoire : on le dit tout de suite.
   */
  function beatChampion(name: string): void {
    if (save.beaten.includes(name)) return;
    const was = leagueOpen(save);
    save.beaten.push(name);
    writeSave(save);
    runHud.notify({ title: 'Exploit', text: `${name} vaincu pour la première fois : réclame l’exploit à Xatu, au Repaire.`, icon: 'feat', color: 'var(--yel)' });
    if (!was && leagueOpen(save)) runHud.notify({ title: 'Route Victoire', text: 'Tous les champions sont tombés. La Route Victoire s’ouvre au bout de la carte du monde.', icon: 'league', color: 'var(--yel)' });
  }

  /** Les répliques du dernier boss : le Dresseur final, ou le Maître au bout de la Route Victoire. */
  function finalLines(): { intro: string; defeat: string } {
    if (run.onVictoryRoad) return { intro: run.champion.intro, defeat: run.champion.name === LEAGUE_MASTER ? MASTER_DEFEAT : ELITE_DEFEAT };
    return { intro: FINAL_BOSS_INTRO, defeat: FINAL_BOSS_DEFEAT };
  }

  /**
   * La grotte (A-FAIRE 1.6) : une carte à part, générée à la volée depuis la
   * graine de la salle, où l'on entre par la bouche ouverte dans une falaise.
   * La salle du dehors est mise de côté telle quelle (`outdoor`) et restaurée
   * au retour, bouche consommée : on ressort au pied de la falaise, là où l'on
   * était entré, et les portes attendent toujours.
   */
  let outdoor: { world: WorldMap; x: number; y: number } | null = null;
  const resetField = () => {
    for (const m of team) {
      m.atk.reset();
      m.trapped = false;
      // Une glissade sur la glace ne passe pas d'une carte à l'autre.
      m.slideDx = m.slideDy = 0;
    }
    player.action = null;
    player.swimming = false;
    player.swimBlend = 0;
    wild = [];
    combat.reset();
    footprints.reset();
    fieldFx.reset();
    particles.reset();
  };
  /** Toute l'équipe à terre (ou le dernier debout capturé) : la run est perdue. */
  const defeat = () => {
    endT = 0;
    endDelay = DEFEAT_TIME;
    // Le jingle de défaite seul, sans musique dessous (CombatArena.gd:7029).
    audio.playMusic(null);
    sfx('defeat');
    // Au temple, tomber est la seule sortie : on compte les vagues, pas les salles.
    if (templeRun) {
      const n = director.templeCleared;
      runHud.toast('L’épreuve s’achève', `${n} vague${n > 1 ? 's' : ''}`);
      return;
    }
    runHud.toast('Défaite…', `${run.room} salle${run.room > 1 ? 's' : ''} traversée${run.room > 1 ? 's' : ''}`);
    earn(BAIES.defeat(run.room));
  };
  /** Le lieu d'un étage de la tour : son terrain, ou le sommet au dernier (plutôt que « Village »). */
  const floorPlace = (f: number) => (run.templeFloors[f].hall ? 'Le sommet' : BIOMES[run.templeFloors[f].biome].name);
  /**
   * Un étage de la tour vaincu. Son boss, battu pour la première fois, rejoint la rébellion (recrue
   * chez Dracolosse). Puis le palier : chacun reprend la moitié de ses PV (les K.O. se relèvent
   * avec), Roigada surgit avec six objets, trois à prendre (retour du 7 décembre 2026 : « pas les
   * dons des Pokémon, ça on s'en fout ; un choix de six objets, t'en choisis que trois », puis
   * « plutôt qu'avoir un menu, des objets en flottant »), et l'escalier du fond s'ouvre : on y
   * monte à pied (« pas qu'on se téléporte directement dans l'étage suivant »), vers un autre
   * terrain, qu'on ne découvre qu'en haut. Le dernier étage vaincu, la tour l'est.
   */
  const templeFloorDone = () => {
    const f = run.templeFloor;
    const floor = run.templeFloors[f];
    if (claimFloorBoss(save, floor.boss)) {
      if (!ownsSpecies(save, floor.boss) && !save.candidates.some((c) => c.species === floor.boss)) save.candidates.push({ species: floor.boss, origin: 'temple' });
      writeSave(save);
      runHud.notify({ title: floor.name, text: `${floor.name} veut rejoindre la rébellion : Dracolosse te le présentera.`, art: floor.boss, color: 'var(--yel)' });
    } else if (templeShiny) {
      // Le légendaire d'un étage déjà vaincu, revenu chromatique (meta/shiny.ts) : un second
      // exemplaire, chromatique, rejoint la rébellion.
      grantShiny(floor.boss, 'temple');
    }
    templeShiny = false;
    if (f >= run.templeFloors.length - 1) {
      runHud.toast('La tour est vaincue !', `${director.templeCleared} vagues`);
      endT = 0;
      endDelay = DEFEAT_TIME;
      return;
    }
    for (const m of team) {
      const mon = m.pokemon;
      if (!mon || m.runAlly) continue;
      if (m.deathT >= 0) {
        m.getUp();
        mon.hp = 0;
        fx.ballSend(m.x, m.y);
      }
      mon.status = null;
      mon.hp = Math.min(mon.maxHp, mon.hp + Math.round(mon.maxHp * TEMPLE_REST_HEAL));
      fx.attackAnim('fx_heal', m.x, m.y, undefined, true);
    }
    runHud.toast(`Étage ${f + 1} vaincu`, 'Roigada t’attend');
    // Une potion de combat rendue (TOWER_POTIONS_MAX au plus), et Roigada dit la règle du gardien
    // d'au-dessus, sans le nommer (le terrain reste une surprise) : de quoi choisir ses objets.
    if (towerPotions < TOWER_POTIONS_MAX) towerPotions++;
    const nextRule = run.templeRules[f + 1];
    if (nextRule) {
      const r = towerRule(nextRule);
      window.setTimeout(() => runHud.notify({ title: `Plus haut : ${r.name}`, text: `Roigada : « Le gardien d’au-dessus ${r.desc} »`, art: ISLAND_NPCS.hermits[0], color: r.color }), 1400);
    }
    // Le palier (run/landing.ts) : Roigada surgit devant l'escalier avec six objets qui flottent ;
    // les trois pris, il lève l'éboulis et l'escalier s'ouvre (landing → done). Tirés chez l'hôte ;
    // en ligne, chacun peut prendre, et ce qui est pris vaut pour toute l'équipe.
    // Un objet unique déjà pris ne revient plus ; les objets rares viennent plus haut (meta/temple.ts).
    const offer = drawTowerItems(towerRoll, towerItems, f);
    window.setTimeout(() => landing.arrive(offer), 900);
  };
  /**
   * Un objet du palier pris (meta/temple.ts) : pour toute l'équipe (pas les mercenaires de run, il
   * n'y en a pas dans la tour), jusqu'à la sortie de la tour. La Potion Max agit tout de suite.
   */
  const takeTowerItem = (it: TowerItem) => {
    towerItems.push(it.id);
    if (it.id === 'potion') towerPotions = Math.min(TOWER_POTIONS_MAX, towerPotions + 2);
    if (it.id === 'lucky-egg') combat.hooks.metaXp *= 1 + TOWER_EGG_XP;
    // Les objets rares (combat/boonhooks.ts, tickTower et onHit).
    if (it.id === 'leftovers') combat.hooks.towerRegen = true;
    if (it.id === 'shell-bell') combat.hooks.towerLeech = true;
    if (it.id === 'sitrus-berry') combat.hooks.towerSitrus = true;
    if (it.id === 'max-potion') {
      for (const m of team) {
        const mon = m.pokemon;
        if (!mon || m.runAlly) continue;
        if (m.deathT >= 0) {
          m.getUp();
          fx.ballSend(m.x, m.y);
        }
        mon.status = null;
        mon.hp = mon.maxHp;
        fx.attackAnim('fx_heal', m.x, m.y, undefined, true);
      }
    }
    for (const m of team) if (m.pokemon && !m.runAlly) applyTowerItem(m.pokemon, it);
    // Les potions ne sont pas « pour toute l'équipe » : une réserve, bue par le Pokémon joué.
    if (it.id === 'potion') runHud.message(`Pris : ${it.name} (${towerPotions}/${TOWER_POTIONS_MAX}, touche X)`);
    else runHud.message(`Pris : ${it.name} (${it.label} ${it.value}${it.drawback ? `, ${it.drawback}` : ''}), pour toute l’équipe`);
  };

  /**
   * Fin de la tour : Baies par vague, Éclats par palier franchi (meta/temple.ts), puis le Repaire,
   * sans bilan de run. (Les boss d'étage ont déjà rejoint la rébellion en tombant.)
   */
  const finishTemple = () => {
    const cleared = director.templeCleared;
    const got = templeReward(save, cleared, towerItems.filter((id) => id === 'amulet-coin').length);
    noteTemple(save, cleared);
    if (got.baies) save.baies += got.baies;
    if (got.shards) save.shards += got.shards;
    writeSave(save);
    templeRun = false;
    endT = -1;
    input.flush();
    enterCamp();
    const parts = [`+${got.baies} Baies`, ...(got.shards ? [`+${got.shards} Éclat${got.shards > 1 ? 's' : ''}`] : [])];
    runHud.notify({ title: got.record ? 'Tour du temple : record !' : 'Tour du temple', text: `${cleared} vague${cleared > 1 ? 's' : ''} vaincue${cleared > 1 ? 's' : ''} · ${parts.join(' · ')}`, art: ISLAND_NPCS.hermits[0], color: '#9fc4e8' });
  };
  const cave: CaveDirector = new CaveDirector(document.body, fx, atlas, {
    spawnEnemy: (id, level, x, y, role) => {
      const a = spawnEnemy(id, level, x, y, role);
      // Écart voulu : 3 barres au gardien (4 dans le jeu, CaveArena) ; la run web est plus courte.
      if (role === 'champion') a.bars = a.barsLeft = 3;
      return a;
    },
    message: (text) => runHud.message(text),
    toast: (text, stamp) => runHud.toast(text, stamp),
    announce: (name, kicker) => runHud.announce(name, '#8fa8ff', kicker),
    notify: (title, text, art) => runHud.notify({ title, text, art, icon: art ? undefined : 'feat', color: '#8fa8ff' }),
    heal: () => {
      for (const m of team) if (m.pokemon && m.deathT < 0 && !m.pokemon.fainted) m.pokemon.hp = m.pokemon.maxHp;
    },
    openChest: () => {
      sfx('chest');
      // Le premier coffre : un Bandeau Choix pour le Repaire ; ensuite, des Baies.
      if (!save.items['choice-band']) {
        save.items['choice-band'] = 1;
        shareLoot({ items: { 'choice-band': 1 }, text: 'Bandeau Choix · envoyé au Repaire' });
        writeSave(save);
        return 'Bandeau Choix · envoyé au Repaire';
      }
      const n = 60 + run.act * 30;
      earn(n);
      return `+${n} Baies pour le Repaire`;
    },
    recruit: async (id, level, x, y) => {
      const mon = await Pokemon.load(id, level);
      return new Promise<boolean>((resolve) =>
        recruitScreen.show({ mon, teamFull: team.length >= 6 }, (choice, nick) => {
          input.flush();
          if (!choice) return resolve(false);
          const named = nick && nick !== mon.name ? nick : undefined;
          const who = named ?? mon.name;
          // Le prisonnier est libéré quoi qu'on choisisse : il vit au Repaire, sous son surnom.
          const fresh = !ownsSpecies(save, id);
          const room = !!welcomeMon(save, id, `cave:${run.biome}`, named);
          writeSave(save);
          if (choice === 'team') {
            // Comme un mercenaire de la boutique : allié de run, jamais ranimé.
            const m = newMember(id, x, y, level, false, named);
            m.runAlly = true;
            team.push(m);
          }
          const home = room ? 'rejoindra le Repaire' : 'attendra au Repaire qu’une place se libère';
          const text = choice === 'team' ? `${who} se bat avec vous, puis ${home}.` : room ? `${who} part attendre au Repaire.` : `${who} ${home}.`;
          runHud.notify({ title: 'Libéré', text, art: id, color: '#8fa8ff' });
          if (fresh && room) welcome(id);
          resolve(true);
        }),
      );
    },
    leave: () => exitCave(),
    challenge: (who, text, done) => dialogue.show(who, text, done),
    capture: (a, by) => captureMember(a, by),
    release: (captives, x, y) => releaseMembers(captives, x, y),
  });
  /** Un membre capturé (sbire des grottes, dresseurs du Village) : il quitte l'équipe jusqu'à la défaite du ravisseur. */
  function captureMember(a: Actor, by: string): void {
    const name = a.pokemon?.name ?? '?';
    if (!net.inRun) nuzCaptured.add(a);
    // En ligne : capturé, on est simplement K.O. ; on se relève à 1 PV si la salle est libérée
    // (retour de test : sinon un joueur se retrouvait sans Pokémon).
    if (net.inRun && a.pokemon) {
      a.trapped = false;
      a.pokemon.hp = 0;
      if (a.deathT < 0) a.deathT = 0;
      runHud.notify({ title: 'Capturé !', text: `${name} est K.O. jusqu’à la fin de la salle.`, art: a.speciesId, ko: true, color: '#e84040' });
      return;
    }
    runHud.notify({ title: 'Capturé !', text: `${name} a été capturé par ${/^[AEIOUÉ]/.test(by) ? 'l’' : 'le '}${by} — bats son équipe pour le libérer.`, art: a.speciesId, ko: true, color: '#e84040' });
    if (a === player) {
      const next = nextAlive();
      // Le dernier debout : la run s'arrête là (il reste dans la Ball, invisible).
      if (next < 0) {
        if (endT < 0) defeat();
        return;
      }
      switchTo(next);
    }
    // Il quitte l'équipe (HUD compris) jusqu'à ce qu'on batte son ravisseur.
    a.ally?.reset();
    team.splice(team.indexOf(a), 1);
    active = team.indexOf(player);
  }

  /** Le ravisseur battu rend ses prises : elles ressortent de leur Ball autour de lui. */
  function releaseMembers(captives: readonly Actor[], x: number, y: number): void {
    captives.forEach((c, k) => {
      nuzCaptured.delete(c);
      c.trapped = false;
      const ang = (k / Math.max(1, captives.length)) * Math.PI * 2;
      c.x = c.prevX = x + Math.cos(ang) * 0.8;
      c.y = c.prevY = y + Math.sin(ang) * 0.5;
      fx.ballSend(c.x, c.y);
      if (!team.includes(c)) team.push(c);
    });
    const names = captives.map((c) => c.pokemon?.name ?? '?').join(', ');
    runHud.notify({ title: 'Libérés', text: `${names} ${captives.length > 1 ? 'reviennent' : 'revient'} dans l’équipe !`, art: captives[0].speciesId, color: '#8fa8ff' });
  }

  const enterCave = () => {
    outdoor = { world, x: player.x, y: player.y };
    const layout = generateCave(run.mapSeed);
    world = layout.world;
    genObjs.set(world, new Set(world.objects));
    renderer.bake(world);
    player.x = player.prevX = world.spawn.x;
    player.y = player.prevY = world.spawn.y;
    player.dir = 0;
    gatherTeam();
    resetField();
    // En grotte, seul cave.update tourne : le voile noir de la salle, qui a servi
    // à y entrer, ne redescendrait jamais et masquerait toute la grotte.
    director.fade = 0;
    director.setHidden(true);
    cave.start(layout, run, ownedSpecies(save));
    runHud.announce(cave.title, '#8fa8ff', BIOMES[run.biome].name.toUpperCase());
    audio.playMusic('grotte');
    netRoom({ kind: 'cave', seed: run.mapSeed }, '#8fa8ff', 'grotte');
  };
  const exitCave = () => {
    if (!outdoor) return;
    world = outdoor.world;
    outdoor = null;
    renderer.bake(world);
    const mouth = world.cave;
    if (mouth) mouth.used = true;
    // Au pied de la falaise, sous la bouche, face au sud.
    player.x = player.prevX = mouth ? mouth.x + 0.5 : world.spawn.x;
    player.y = player.prevY = mouth ? mouth.y + 2.6 : world.spawn.y;
    player.dir = 0;
    gatherTeam();
    resetField();
    cave.clear();
    director.caveDone();
    director.setHidden(false);
    director.fade = 1;
    roomKey = { ...roomKey, mouthUsed: true } as WorldKey;
    audio.playMusic(roomMusic());
    netRoom(roomKey, BIOME_COLOR[run.biome], roomMusic());
  };

  /**
   * Les corps ne se traversent pas (capsules de 0,45 du jeu) : deux Pokémon
   * qui se chevauchent s'écartent chacun de la moitié. Le joueur en plein
   * dash passe au travers, comme dans le jeu.
   */
  /**
   * Les habitants du Repaire qu'on voit et qu'on bouscule. Pendant une course, plus personne (22 décembre 2026, retour du
   * joueur : « il faut que tous les autres Pokémon disparaissent […] quand on lance une course, tout disparaît […] c'est un peu
   * confusant ») : il ne reste que les coureurs, et Libégon sur sa ligne.
   */
  const campers = (): readonly Actor[] => {
    if (!habitatTrial.touring) return camp.npcs;
    const k = camp.keeper('ground');
    return k ? [k] : [];
  };
  const separate = () => {
    const bodies = [...team, ...wild].filter((a) => a.deathT < 0 && !(a === player && a.dashT > 0));
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const overlap = BODY_RADIUS * 2 - d;
        if (overlap <= 0) continue;
        const nx = d > 1e-4 ? dx / d : 1;
        const ny = d > 1e-4 ? dy / d : 0;
        a.nudge(world, (-nx * overlap) / 2, (-ny * overlap) / 2);
        b.nudge(world, (nx * overlap) / 2, (ny * overlap) / 2);
      }
    }
    // Les Pokémon de la boutique ne se laissent pas pousser : l'équipe les contourne.
    for (const a of team) {
      if (a.deathT >= 0) continue;
      for (const n of [...shop.npcs, ...merchant.npcs, ...landing.npcs, ...spring.npcs, ...altar.npcs, ...dojo.npcs, ...pension.npcs, ...residents.npcs, ...campers(), ...cave.npcs]) {
        const dx = a.x - n.x;
        const dy = a.y - n.y;
        const d = Math.hypot(dx, dy);
        const overlap = BODY_RADIUS * 2 - d;
        // Au Repaire, à peine (CAMP_SHOVE) : on se fraie un chemin entre ses habitants.
        const push = mode === 'camp' ? overlap * CAMP_SHOVE : overlap;
        if (overlap > 0) a.nudge(world, (d > 1e-4 ? dx / d : 1) * push, (d > 1e-4 ? dy / d : 0) * push);
      }
    }
  };

  /** L'écran de Roucarnage (héberger ou rejoindre), ouvert depuis le menu principal. */
  const openOnline = () => {
    if (campScreen.open) return;
    campScreen.show('online', campCtx, () => {
      input.flush();
      refreshNews();
    });
  };

  /**
   * Rejoint la partie d'un lien d'invitation : l'écran de Roucarnage s'ouvre pour montrer la
   * connexion (et l'échec s'il y en a un), puis on y entre avec le meneur de son équipe.
   */
  const joinInvite = (code: string) => {
    invite = '';
    if (net.active) return;
    openOnline();
    void myLoadout().then((lo) => net.join(code, lo));
  };

  /**
   * Rien de débloqué (première visite, ou progression remise à zéro) : on
   * choisit son starter, qui devient l'équipe (GameManager.STARTER_IDS).
   */
  const askStarter = () => {
    // Menu principal encore ouvert : « Jouer » rappellera askStarter (le questionnaire vient après lui).
    if (save.started || quizScreen.open || starterScreen.open || titleScreen.open) return;
    // Le questionnaire d'abord (ui/quizscreen.ts) ; « Choisir un autre » ouvre les neuf starters.
    const pick = (id: number, nick: string) => {
      input.flush();
      // Le Pikachu de passage s'en va : le starter est le premier libéré, sous le nom qu'on lui donne,
      // avec la nature de son starter (celle que le questionnaire a révélée).
      save.mons = {};
      save.started = true;
      const m = addMon(save, id, 'starter', nick || undefined);
      m.nature = STARTER_NATURE[id] ?? m.nature;
      save.team = [m.uid];
      save.prologue = 'run';
      writeSave(save);
      syncPanelTeam();
      startPrologue();
    };
    quizScreen.show(pick, (back) => starterScreen.show((sid) => back(sid)));
  };

  /**
   * Le prologue (ajout, retour de test : « tu commences endormi, tu te réveilles dans une
   * prairie, des dresseurs essaient de te capturer… la première fois que tu meurs, tu te
   * réveilles dans le hub, un Pokémon te raconte »). Une run ordinaire, dont la première
   * salle s'ouvre sur le starter endormi : il se réveille, se demande où il est, et un
   * dresseur l'a déjà repéré. Au retour au Repaire (welcomeStory), Dracolosse raconte.
   */
  const startPrologue = () => {
    newRun();
    scene = { t: 0, wake: 2.4, lines: () => prologueLines() };
  };
  const meSpeaker = (): Speaker => ({ name: player.pokemon?.name ?? '???', role: 'Toi', type: player.pokemon?.types[0] ?? 'normal', sprite: artUrl(player.speciesId, player.shiny) });
  const prologueLines = (): [Speaker, string][] => [
    [meSpeaker(), '… Mmh… Où suis-je ? Je ne me souviens de rien.'],
    [{ name: 'Dresseur', role: 'Prairie', type: 'normal', sprite: '/game/assets/essentials/trainers/battle/BLACKBELT.png' }, `Hé, là-bas ! Un ${player.info?.name ?? 'Pokémon'} sauvage ! Sortez vos Poké Balls, il ne doit pas filer !`],
  ];
  /** Au premier retour au Repaire après le prologue : on s'y réveille, et Dracolosse raconte. */
  const welcomeStory = () => {
    if (save.prologue !== 'run') return;
    save.prologue = 'done';
    writeSave(save);
    const chief = (): Speaker => ({ name: 'Dracolosse', role: 'Le Repaire · chef des rebelles', type: 'dragon', sprite: `/game/artwork/${CAMP_NPCS.start}.png` });
    // Il est déjà là quand on ouvre les yeux, à côté de nous (retour de test : « qu'il vienne me
    // parler tout de suite, que je le voie à l'écran ») ; la scène finie, il regagne l'arche.
    let home: { x: number; y: number; dir: number } | null = null;
    const dragonite = () => camp.npcs.find((n) => n.speciesId === CAMP_NPCS.start);
    scene = {
      t: 0,
      wake: 2,
      start: () => {
        const d = dragonite();
        if (!d) return;
        home = { x: d.x, y: d.y, dir: d.dir };
        d.x = d.prevX = player.x + 1.6;
        d.y = d.prevY = player.y + 0.2;
        d.dir = dirFromVector(player.x - d.x, player.y - d.y);
      },
      end: () => {
        const d = dragonite();
        if (!d || !home) return;
        d.x = d.prevX = home.x;
        d.y = d.prevY = home.y;
        d.dir = home.dir;
      },
      lines: () => [
        [chief(), 'Doucement, petit. On t’a ramassé dans la prairie, à moitié assommé.'],
        [chief(), 'Ici, c’est le Repaire : des Pokémon qui refusent les Poké Balls. Bats-en dehors, certains nous rejoindront.'],
        [chief(), 'Reprends des forces. Quand tu es prêt, viens me voir sous l’arche.'],
      ],
    };
  };
  /**
   * Une petite scène qui fige le jeu (ni vagues, ni commandes) : le meneur dort `wake`
   * secondes, se relève, puis les répliques défilent, une boîte de dialogue après l'autre.
   */
  let scene: { t: number; wake: number; lines: () => [Speaker, string][]; talking?: boolean; started?: boolean; start?: () => void; end?: () => void } | null = null;
  const playScene = (dt: number): boolean => {
    const s = scene;
    if (!s) return false;
    if (!s.started) {
      s.started = true;
      s.start?.();
    }
    s.t += dt;
    if (s.t < s.wake) {
      if (player.sheet && !player.downed) player.lieDown();
      return true;
    }
    if (s.talking) return true;
    s.talking = true;
    player.getUp();
    const lines = s.lines();
    const next = (i: number) => {
      if (i >= lines.length) {
        scene = null;
        s.end?.();
        input.flush();
        // Le prologue : en garde, les touches qui comptent avant la première vague.
        if (mode === 'run')
          runHud.tutorial(
            isTouch()
              ? [
                  [['Stick'], 'Se déplacer (à gauche)'],
                  [['Cartes'], 'Toucher une attaque (en bas de l’écran)'],
                  [['DASH'], 'Esquiver d’un bond'],
                ]
              : [
                  [['←', '↑', '→', '↓'], 'Se déplacer'],
                  [['1·Q', '2·Z', '3·S', '4·D'], 'Lancer tes attaques (en bas de l’écran)'],
                  [['Espace'], 'Esquiver d’un bond'],
                ],
          );
        return;
      }
      // L'histoire se lit à son rythme : chaque réplique attend Entrée.
      dialogue.show(lines[i][0], lines[i][1], () => next(i + 1), false);
    };
    next(0);
    return true;
  };

  /** Une option a changé, depuis le panneau de test ou le menu des réglages : on l'applique. */
  const applyOption = (changed: keyof Options) => {
    saveOptions(opts);
    switch (changed) {
      case 'weather':
        if (mode === 'run' && !run.isShop()) roomWeather = opts.weather !== 'run' ? opts.weather : rollWeather(run.biome, run.mapSeed);
        break;
      case 'biome':
      case 'seed':
      case 'layout':
        // Au Repaire, la graine et le biome valent pour la prochaine run.
        if (mode === 'run') newRun();
        break;
      case 'team': {
        // Le panneau compose l'équipe du Repaire par espèce, sans compter les places (outil de
        // test) : chaque espèce prend un libéré de cette espèce (pas un parti en mission), ou en
        // fait venir un, marqué « test ».
        const used = new Set<number>();
        const team = opts.team.map((sp) => {
          const uid = roster(save).find((u) => speciesOf(save, u) === sp && !used.has(u) && !busy(save, u)) ?? addMon(save, sp, 'test').uid;
          used.add(uid);
          return uid;
        });
        if (team.length) save.team = team;
        writeSave(save);
        if (mode === 'camp') {
          enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
          break;
        }
        // Changer l'équipe en cours de run : elle reprend la place, PV pleins.
        const prev = player;
        buildTeam(prev.x, prev.y);
        takeOver(prev, player);
        break;
      }
      case 'music':
      case 'sfx':
      case 'muted':
        audio.setVolumes(opts);
        break;
      case 'density':
      case 'viewHeight':
        renderer.resize(opts);
        break;
      case 'wild':
        if (mode === 'run') loadRoom(false);
        break;
      case 'shake':
        combat.shakeMult = opts.shake ? 1 : 0;
        if (!opts.shake) combat.shake = 0;
        break;
    }
  };
  /**
   * Quitter la run depuis le menu (retour de test : « des fois on veut juste se barrer »). Seul, ou chez
   * l'hôte : la run s'arrête comme une défaite (même consolation en Baies, bilan, retour au Repaire), sans
   * attendre le temps de la chute ; en ligne, les invités reçoivent la fin et reviennent aussi. Un invité,
   * lui, quitte seulement la partie et retrouve son Repaire.
   */
  const runExit = (): LeaveOffer | undefined => {
    if (mode !== 'run' || endT >= 0 || titleScreen.open) return undefined;
    if (net.role === 'client') return { label: 'Quitter la partie', hint: 'Retour à ton Repaire ; les autres continuent.', run: () => net.leave() };
    const together = net.role === 'host' && net.guests.length > 0;
    return {
      label: 'Abandonner la run',
      hint: together ? 'Retour au Repaire pour tout le monde.' : 'Retour au Repaire, avec la consolation d’une défaite.',
      run: () => {
        if (mode !== 'run' || endT >= 0) return;
        runWon = false;
        defeat();
        // Pas d'attente : le bilan s'ouvre tout de suite.
        endT = endDelay;
      },
    };
  };
  // Le menu des réglages (Échap) : le panneau, qui montre les mêmes options, se remet à jour derrière.
  const settingsMenu = new SettingsMenu(document.body, opts, (changed) => {
    applyOption(changed);
    panel.sync();
  });
  settingsMenu.onAccount = (back) => accountScreen.show(() => {
    input.flush();
    back();
  });
  // Un autre appareil a écrit pendant qu'on jouait (net/cloud.ts) : la synchro s'arrête, rien
  // n'est perdu, et on le dit une fois ; le choix se fait dans Échap → Réglages → Compte.
  onCloudChange(() => {
    if (cloudStatus() !== 'conflict' || titleScreen.open || accountScreen.open || conflictToldAt > 0) return;
    conflictToldAt = performance.now();
    runHud.toast('Partie modifiée ailleurs', 'Échap → Réglages → Compte');
  });
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || paused() || dialogue.open) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    settingsMenu.show(() => input.flush(), undefined, runExit());
  });
  const panel = new Panel(opts, applyOption, (act, kind) => {
    if (kind === 'camp') return enterCamp();
    // Outils de test du Repaire : des Baies à volonté, tout débloquer, ou une progression remise à zéro.
    // Puis la sauvegarde, l'équipe du panneau et le camp recomposé (le starter à choisir, s'il le faut).
    const saved = () => {
      writeSave(save);
      syncPanelTeam();
      if (mode === 'camp') {
        enterCampKeep({ x: player.x, y: player.y, dir: player.dir });
        askStarter();
      }
    };
    if (kind === 'unlock') {
      // Tout débloquer (debug/unlock.ts, chargé à part, comme le banc d'équilibrage) : on garde ce
      // qu'on a, on ajoute tout le reste.
      void import('./debug/unlock').then(({ unlockAll }) => {
        const n = unlockAll(save);
        // Une sauvegarde neuve : le questionnaire du starter n'a plus lieu d'être.
        quizScreen.dismiss();
        starterScreen.dismiss();
        saved();
        runHud.notify({ title: 'Tout débloqué', text: `Le Repaire entier, les habitats, les améliorations, la carte et ${n} Pokémon de plus.`, color: 'var(--yel)' });
      });
      return;
    }
    if (kind === 'baies' || kind === 'reset') {
      if (kind === 'baies') {
        save.baies += 1000;
        for (const r of RESOURCE_IDS) save.resources[r] += 100;
        save.shards += 20;
      } else Object.assign(save, resetSave());
      saved();
      return;
    }
    // Aller à une salle : 1ʳᵉ salle de combat, boutique ou boss de l'acte (PV et dons conservés).
    // Depuis le Repaire, une run part d'abord.
    if (mode === 'camp') newRun();
    const special = kind === 'challenge' || kind === 'trap' || kind === 'merchant' || kind === 'spring' || kind === 'altar' || kind === 'dojo' || kind === 'pension' || kind === 'horde' || kind === 'duel' ? kind : null;
    run.room = act * ROOMS_PER_ACT + (special ? 1 : kind === 'combat' ? 0 : kind === 'shop' ? COMBATS_PER_ACT : ROOMS_PER_ACT - 1);
    run.special = special;
    // Horde forcée au panneau : la première espèce possible de la faune de la salle.
    run.hordeSpecies = special === 'horde' ? (run.hordePool()[0] ?? null) : null;
    endT = -1;
    loadRoom(false);
  });

  // ── Jeu en ligne (Roucarnage, net/net.ts) ──────────────────────────────
  // L'hôte simule toute la run ; chaque invité y a un Pokémon (Actor.remote),
  // qu'il pilote chez lui. L'hôte lui renvoie le terrain SNAP_EVERY pas sur
  // trois (≈ 20 fois par seconde) ; l'invité ne simule que son propre Pokémon.
  const SNAP_EVERY = 3;
  const netIds = new NetIds();
  let netStep = 0;
  /** N° de la carte en cours : une position d'invité d'avant le changement de salle est ignorée. */
  let netEpoch = 0;
  /** Hôte : les objets de chaque carte tels que sa génération les a posés (net : ce que l'invité régénère). */
  const genObjs = new WeakMap<WorldMap, Set<WorldObject>>();
  /** Hôte : de quoi régénérer la salle du dehors chez les invités. */
  let roomKey: WorldKey = { kind: 'room', biome: 'prairie', seed: 0, store: false, cave: false, mouthUsed: false };
  /** Hôte : effets visuels joués depuis le dernier instantané, rejoués chez les invités. */
  let fxQueue: [string, unknown[]][] = [];
  /** Hôte : attaques reçues des invités, lancées au pas suivant. */
  const remoteMoves: { a: Actor; slot: number; mx: number; my: number }[] = [];
  /** Invité : les Pokémon de l'hôte, mon Pokémon, le HUD reçu, et le voile de fin de run. */
  const field = new ClientField();
  let me: Actor | null = null;
  let clientHud: Extract<HostMsg, { t: 'snap' }>['hud'] | null = null;
  let clientEndT = -1;
  /** Invité : le bilan reçu de l'hôte, montré une fois le fondu fini (comme l'hôte voit le sien). */
  let clientEnd: Extract<HostMsg, { t: 'end' }> | null = null;
  let pendingMove = -1;
  /** Hôte : les Pokémon des invités dans son Repaire. */
  const visitors: Actor[] = [];
  /** Hôte : les invités qui ont pressé E depuis le dernier pas (ouvrir un coffre). */
  const remoteInteract = new Set<Actor>();
  /** Invité : E pressé, à envoyer avec la prochaine position. */
  let pendingInteract = false;
  /** Invité : R pressé (l'ultime), à envoyer avec la prochaine position. */
  let pendingUlt = false;
  /** Hôte : les invités qui ont pressé R depuis le dernier pas. */
  const remoteUlts = new Set<Actor>();
  /** Hôte : les relances de Psycho-Boost d'une ultime lancée par un invité (secondes avant chacune). */
  let remoteAgain: { a: Actor; t: number }[] = [];
  /**
   * Hôte : l'invité dont on joue l'interaction (E devant la récompense, la boutique, la source,
   * le dojo…). Tant qu'il est posé, les écrans de choix (talkScreen, rewardScreen) s'ouvrent chez
   * lui (remoteUi) au lieu de chez l'hôte : c'est lui qui choisit son don, son attaque, son achat.
   * Retour de test du 25 novembre 2026 : « je veux régler tous les problèmes du jeu en ligne ».
   */
  let uiTarget: Actor | null = null;
  /** Hôte : les écrans ouverts chez un invité, qui attendent sa réponse ; le jeu attend avec eux. */
  const remoteUi = new Map<number, { who: Actor; answer: (pick: RemotePick | null) => void }>();
  let remoteUiSeq = 0;
  /** Hôte : la dernière invite [E] envoyée à chaque invité, et la version de ses attaques. */
  const sentPrompt = new Map<string, string>();
  const sentMoves = new Map<Actor, number>();
  /** Hôte : les objets de la carte à son ouverture (pour dire aux invités ceux qui sont partis), et le dernier état envoyé. */
  let roomObjs: WorldObject[] = [];
  let lastTiles = '';
  /** Hôte : la carte en cours (clé, couleur, musique), à renvoyer à un invité qui revient d'une coupure. */
  let lastRoom: { key: WorldKey; color: string; music: string } | null = null;
  /** Hôte : les Pokémon des invités coupés en pleine run, par ancien identifiant de pair (Net.onRejoin). */
  const droppedActors = new Map<string, Actor>();
  /** Invité : l'invite [E] reçue de l'hôte (même apparence que celle des salles). */
  const netPrompt = document.createElement('div');
  netPrompt.className = 'net-prompt';
  document.body.append(netPrompt);
  let netPromptHtml = '';
  const setNetPrompt = (h: string) => {
    if (h === netPromptHtml) return;
    netPromptHtml = h;
    netPrompt.innerHTML = h;
  };

  /** Joue `f` au nom de l'invité `who` (null : l'hôte) : ses écrans de choix s'ouvriront chez lui. */
  const asGuest = <T,>(who: Actor | null | undefined, f: () => T): T => {
    const prev = uiTarget;
    uiTarget = who?.remote ? who : null;
    try {
      return f();
    } finally {
      uiTarget = prev;
    }
  };
  /** Hôte : ouvre l'écran `ui` chez l'invité en cours (uiTarget) ; `answer` reçoit son choix. */
  const openRemote = (ui: RemoteUi, answer: (pick: RemotePick | null) => void) => {
    const who = uiTarget;
    if (!who?.remote) return answer(null);
    const id = ++remoteUiSeq;
    remoteUi.set(id, { who, answer: (pick) => asGuest(who, () => answer(pick)) });
    net.sendTo(who.remote, { t: 'ui', id, ui });
    runHud.message(`${who.pokemon?.name ?? 'Un allié'} choisit…`);
  };
  // Les trois écrans de choix de la run, aiguillés vers l'invité qui a pressé E.
  {
    const talk = talkScreen.show.bind(talkScreen);
    talkScreen.show = (species, name, text, options, onClose, rewards) => {
      if (!uiTarget) return talk(species, name, text, options, onClose, rewards);
      openRemote({ kind: 'talk', species, name, text, options: options.map((o) => ({ label: o.label, disabled: o.disabled })), rewards: rewards ? [...rewards] : undefined }, (pick) => {
        const o = pick?.i !== undefined ? options[pick.i] : undefined;
        if (o && !o.disabled) o.pick();
        else onClose?.();
      });
    };
    const boons = rewardScreen.showBoons.bind(rewardScreen);
    rewardScreen.showBoons = (offer, onPick, onClose, mons, sel) => {
      if (!uiTarget) return boons(offer, onPick, onClose, mons, sel);
      openRemote({ kind: 'boons', offer }, (pick) => {
        const card = pick?.i !== undefined ? offer.cards[pick.i] : undefined;
        if (card) onPick(card);
        else onClose();
      });
    };
    const skill = rewardScreen.showSkill.bind(rewardScreen);
    rewardScreen.showSkill = (mons, sel, offerFor, onLearn, onUpgrade, onClose, price = 0) => {
      const who = uiTarget;
      if (!who) return skill(mons, sel, offerFor, onLearn, onUpgrade, onClose, price);
      // L'invité choisit pour son Pokémon, le seul qu'il mène.
      const mon = who.pokemon;
      if (!mon) return onClose();
      void offerFor(mon).then((offer) =>
        asGuest(who, () =>
          openRemote({ kind: 'skill', offer, price }, (pick) => {
            const move = pick?.learn !== undefined ? offer.learn[pick.learn] : undefined;
            if (move) onLearn(mon, move, pick?.replace ?? -1);
            else if (pick?.upgrade !== undefined) onUpgrade(mon, pick.upgrade);
            else onClose();
          }),
        ),
      );
    };
  }
  /** Invité : l'écran que l'hôte ouvre chez moi ; mon choix lui revient. */
  const showRemoteUi = (id: number, ui: RemoteUi) => {
    const reply = (pick: RemotePick | null) => {
      input.flush();
      net.send({ t: 'pick', id, pick });
    };
    setNetPrompt('');
    const mon = me?.pokemon;
    if (ui.kind === 'talk') {
      talkScreen.show(ui.species, ui.name, ui.text, ui.options.map((o, i) => ({ label: o.label, disabled: o.disabled, pick: () => reply({ i }) })), () => reply(null), ui.rewards);
    } else if (ui.kind === 'boons') {
      rewardScreen.showBoons(ui.offer, (card) => reply({ i: ui.offer.cards.findIndex((c) => c.id === card.id) }), () => reply(null), mon ? [mon] : [], 0);
    } else if (mon) {
      rewardScreen.showSkill(
        [mon],
        0,
        () => Promise.resolve(ui.offer),
        (_m, move, replace) => reply({ learn: ui.offer.learn.findIndex((x) => x === move || x.name === move.name), replace }),
        (_m, slot) => reply({ upgrade: slot }),
        () => reply(null),
        ui.price,
      );
    } else reply(null);
  };
  /** Hôte : l'invite [E] de l'invité, s'il a changé. */
  const sendPrompt = (m: Actor, h: string) => {
    if (!m.remote || sentPrompt.get(m.remote) === h) return;
    sentPrompt.set(m.remote, h);
    net.sendTo(m.remote, { t: 'prompt', h });
  };
  /** Hôte : un invité est parti, ou revient : ses écrans en attente se referment sans choix. */
  const dropRemoteUi = (who: Actor) => {
    for (const [id, r] of remoteUi) {
      if (r.who !== who) continue;
      remoteUi.delete(id);
      r.answer(null);
    }
  };
  /** Hôte : ce qui a changé dans la carte depuis son ouverture (obstacle levé, coffre ouvert, torches éteintes). */
  const sendTiles = () => {
    const bits = (a: ArrayLike<number>) => Array.from(a, (v) => (v ? '1' : '0')).join('');
    const now = new Set(world.objects);
    const opened = world.objects.filter((o) => o.sprite === CHEST_OPEN).map((o): [number, number] => [o.x, o.y]);
    const gone = roomObjs.filter((o) => !now.has(o)).map((o): [number, number] => [o.x, o.y]);
    const blocked = bits(world.blocked);
    const solid = bits(world.solid);
    const key = `${blocked}|${solid}|${opened.join(';')}|${gone.join(';')}`;
    if (key === lastTiles) return;
    lastTiles = key;
    net.broadcast({ t: 'tiles', epoch: netEpoch, blocked, solid, opened, gone });
  };
  /** Invité : la carte de l'hôte telle qu'elle est devenue. */
  const clientTiles = (msg: Extract<HostMsg, { t: 'tiles' }>) => {
    if (msg.epoch !== netEpoch) return;
    if (msg.blocked.length === world.blocked.length) for (let i = 0; i < msg.blocked.length; i++) world.blocked[i] = msg.blocked.charCodeAt(i) - 48;
    if (msg.solid.length === world.solid.length) for (let i = 0; i < msg.solid.length; i++) world.solid[i] = msg.solid.charCodeAt(i) - 48;
    for (const [x, y] of msg.opened) {
      const o = world.objects.find((q) => q.x === x && q.y === y && q.sprite === CHEST);
      if (o) o.sprite = CHEST_OPEN;
    }
    let removed = false;
    for (const [x, y] of msg.gone) {
      const i = world.objects.findIndex((q) => q.x === x && q.y === y);
      if (i < 0) continue;
      world.objects.splice(i, 1);
      removed = true;
    }
    // Les torches éteintes de l'Autel : leur halo est cuit avec la carte.
    if (removed) renderer.bake(world);
  };
  /** Hôte : enregistre ce qu'il dessine de la salle, rejoué chez les invités (net/drawrec.ts). */
  let recorder = new DrawRecorder();
  let lastScene = '';
  /** Invité : la dernière scène reçue, les images qu'elle cite, et les étiquettes HTML de l'hôte. */
  let hostScene: Extract<HostMsg, { t: 'scene' }> | null = null;
  const bank = new ImageBank();
  const netLabels = document.createElement('div');
  netLabels.className = 'room-labels net-labels';
  document.body.append(netLabels);
  let netLabelsHtml = '';

  /** Ce que la salle dessine en plus des Pokémon, trié avec eux (dresseurs, boutique, marchand, grotte, arbres, coffre). */
  const runExtras = () => [
    ...[...(trainer ? [trainer] : []), ...(mode === 'run' && outside() ? director.trainers : [])].map((t) => ({ y: t.y * TILE, draw: t.draw.bind(t) })),
    ...shop.extras(time),
    ...merchant.extras(time),
    ...landing.extras(time),
    ...altar.extras(time),
    ...spring.extras(time),
    ...cave.extras(),
    ...(outside() ? [...berries.extras(), ...chests.extras(), ...hazards.extras(time), ...combat.fury.extras(time), ...director.captureExtras()] : []),
  ];

  /** Hôte : un gain de la run, versé aussi dans la sauvegarde de chaque invité. */
  const shareLoot = (loot: Omit<Extract<HostMsg, { t: 'loot' }>, 't'>) => {
    if (net.role !== 'host' || !net.inRun || mode !== 'run') return;
    net.broadcast({ t: 'loot', ...loot });
  };

  /**
   * Hôte : les étiquettes HTML de la salle (portes, récompense, grotte), avec
   * leur point dans le monde. On les place avec un projecteur factice (une case
   * = 1000 px) et on relit leur position ; le rendu suivant les replace.
   */
  const captureLabels = () => {
    const S = 1000;
    const fake = { toCss: (x: number, y: number) => ({ x: x * S, y: y * S }), perTile: S };
    director.placeLabels(fake);
    shop.placeLabels(fake);
    merchant.placeLabels(fake);
    landing.placeLabels(fake);
    const out: { h: string; x: number; y: number; s?: number }[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('.room-labels:not(.net-labels) > *')) {
      if (el.offsetParent === null) continue;
      const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el.style.transform);
      if (!m) continue;
      const size = el.style.getPropertyValue('--s');
      const clone = el.cloneNode(true) as HTMLElement;
      clone.style.removeProperty('transform');
      clone.style.removeProperty('--s');
      out.push({ h: clone.outerHTML, x: Math.round((+m[1] / S) * 100) / 100, y: Math.round((+m[2] / S) * 100) / 100, s: size ? parseFloat(size) / S : undefined });
    }
    return out;
  };

  /** Hôte : la scène de la salle, à chaque invité, seulement quand elle a changé. */
  const sendScene = () => {
    const extras = runExtras()
      .map((e): [number, Cmd[]] => [Math.round(e.y * 10) / 10, recorder.record((b) => e.draw(b, 0, 0, 1))])
      .filter(([, c]) => c.length);
    const ground = recorder.record((b) => {
      combat.hooks.drawZones(b, 0, 0, 1, time);
      director.drawGround(b, 0, 0, 1);
    });
    const overlay = recorder.record((b) => director.drawOverlay(b, 0, 0, 1, time));
    const labels = captureLabels();
    const defs = recorder.takeDefs();
    const body = JSON.stringify([extras, ground, overlay, labels]);
    if (body === lastScene && !Object.keys(defs).length) return;
    lastScene = body;
    net.broadcast({ t: 'scene', epoch: netEpoch, extras, ground, overlay, labels, defs });
  };

  /** Invité : les étiquettes de l'hôte, replacées sous ma caméra. */
  const placeNetLabels = (proj: { toCss(x: number, y: number): { x: number; y: number }; perTile: number }) => {
    const labels = hostScene?.labels ?? [];
    const html = labels.map((l) => l.h).join('');
    if (html !== netLabelsHtml) {
      netLabelsHtml = html;
      netLabels.innerHTML = html;
    }
    labels.forEach((l, i) => {
      const el = netLabels.children[i] as HTMLElement | undefined;
      if (!el) return;
      const p = proj.toCss(l.x, l.y);
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      if (l.s) el.style.setProperty('--s', `${Math.round(l.s * proj.perTile)}px`);
    });
  };
  const clearNetScene = () => {
    hostScene = null;
    netLabelsHtml = '';
    netLabels.replaceChildren();
  };

  // Invité : le sol et le voile de la salle sont ceux que l'hôte a dessinés (le directeur, ici, ne joue pas).
  {
    const ground = director.drawGround.bind(director);
    const overlay = director.drawOverlay.bind(director);
    const zones = combat.hooks.drawZones.bind(combat.hooks);
    const remote = () => net.role === 'client' && mode === 'run';
    director.drawGround = (b, camX, camY, k) => (remote() ? hostScene && replay(b, hostScene.ground, camX, camY, k, bank) : ground(b, camX, camY, k));
    director.drawOverlay = (b, camX, camY, k, t) => (remote() ? hostScene && replay(b, hostScene.overlay, camX, camY, k, bank) : overlay(b, camX, camY, k, t));
    combat.hooks.drawZones = (b, camX, camY, k, t) => (remote() ? undefined : zones(b, camX, camY, k, t));
  }
  /** Invité : le Repaire de l'hôte, où l'on se promène (null : chez soi). */
  let hostCamp: { built: string[]; habitats: string[]; dwellers: number[]; shiny: number[]; recruits: number[] } | null = null;
  /** Les gardiens du Repaire d'un hôte qui répondent à ses invités (et vendent avec leur propre sauvegarde). */
  const HOST_CAMP_OPEN: ReadonlySet<string> = new Set(['online', 'team', 'moves', 'upgrades', 'items']);
  /** Invité : où l'hôte nous attend dans son Repaire (à côté de lui, pas sur lui). */
  let campSpawn: { x: number; y: number } | null = null;
  let awaitSpawn = false;

  /** Le meneur de l'équipe, tel qu'il partirait : ce qu'on emmène dans une run en ligne. */
  const myLoadout = async (): Promise<Loadout> => {
    const id = save.team[0];
    const lvl = startLevel(save, id, BASE_TEAM_LEVEL);
    const mon = await Pokemon.load(evolvedStart(speciesOf(save, id), lvl), lvl);
    mon.rename(save.mons[id]?.name);
    await equip(mon, id);
    return { species: mon.id, level: lvl, name: mon.name, moves: mon.moves.map((m) => ({ ...m })), maxHp: mon.maxHp, ...(isShiny(save, id) ? { shiny: true } : {}) };
  };

  /** Hôte : le Pokémon d'un invité, avec les attaques et les PV qu'il a composés chez lui. */
  const remoteMember = (id: string, lo: Loadout, x: number, y: number) => {
    const a = new Actor(lo.species, x, y);
    a.remote = id;
    a.canSwim = true;
    a.shiny = lo.shiny === true;
    void loadInfo(lo.species).then((i) => (a.info = i));
    void Promise.all([loadSheet(lo.species, PLAYER_ACTIONS, a.shiny), Pokemon.load(lo.species, lo.level, false)]).then(([sheet, mon]) => {
      a.sheet = sheet;
      mon.moves.splice(0, mon.moves.length, ...lo.moves.map((m) => ({ ...m })));
      mon.movesVersion++;
      if (lo.name !== mon.name) mon.rename(lo.name);
      mon.fitMaxHp(lo.maxHp);
      mon.hp = mon.maxHp;
      a.pokemon = mon;
    });
    return a;
  };

  /** Hôte : le Pokémon d'un invité prend la position que son navigateur annonce. */
  const driveRemote = (a: Actor, dt: number) => {
    a.prevX = a.x;
    a.prevY = a.y;
    a.tickTimers(dt);
    if (a.deathT >= 0) {
      a.deathT += dt;
      a.moving = false;
      return;
    }
    const r = a.remoteIn;
    if (r && !a.trapped) {
      a.x = r.x;
      a.y = r.y;
      a.dir = r.dir;
      a.moving = r.moving;
      a.dashT = r.dashT;
      a.swimming = r.swimming;
      a.swimBlend = r.swimming ? 1 : 0;
    }
    a.sinceDash = a.dashT > 0 ? 0 : a.sinceDash + dt;
    a.animT += dt;
  };

  net.onClient = (from, msg) => {
    if (msg.t === 'pick') {
      // Le choix d'un invité dans l'écran ouvert chez lui (remoteUi).
      const r = remoteUi.get(msg.id);
      if (!r || r.who.remote !== from) return;
      remoteUi.delete(msg.id);
      r.answer(msg.pick);
      return;
    }
    if (msg.t !== 'in') return;
    const a = (mode === 'run' ? team : visitors).find((m) => m.remote === from);
    if (!a) return;
    if (msg.epoch === netEpoch) a.remoteIn = { x: msg.x, y: msg.y, dir: msg.dir, moving: msg.moving, dashT: msg.dashT, swimming: msg.swimming };
    if (msg.interact && mode === 'run') remoteInteract.add(a);
    if (msg.ult && mode === 'run') remoteUlts.add(a);
    if (msg.move >= 0 && mode === 'run') remoteMoves.push({ a, slot: msg.move, mx: msg.mx, my: msg.my });
  };
  // Un invité coupé en pleine run revient : il reprend son Pokémon (ses PV, ses attaques) près de l'hôte,
  // et reçoit la carte en cours ; s'il avait rechargé la page, on lui relance d'abord la run.
  net.onRejoin = (id, was, stillIn) => {
    const a = droppedActors.get(was);
    droppedActors.delete(was);
    const lo = net.players.find((p) => p.id === id)?.loadout;
    if (mode !== 'run' || !net.inRun || !lastRoom || (!a && !lo)) return;
    const m = a ?? remoteMember(id, lo!, player.x, player.y);
    m.remote = id;
    m.remoteIn = null;
    m.x = m.prevX = player.x;
    m.y = m.prevY = player.y;
    if (!team.includes(m)) team.push(m);
    sentMoves.delete(m);
    sentPrompt.delete(id);
    if (!stillIn) net.sendTo(id, { t: 'start' });
    net.sendTo(id, roomMsg(lastRoom.key, lastRoom.color, lastRoom.music, { [id]: { x: m.x, y: m.y } }));
    // La scène et la carte repartent en entier au prochain envoi.
    lastScene = '';
    lastTiles = '';
    runHud.notify({ title: 'En ligne', text: `${m.pokemon?.name ?? 'Un allié'} est de retour !`, art: m.speciesId, color: '#7ac0e8' });
  };
  // Invité : la liaison saute et revient (Net.rejoin) ; on le dit, l'écran garde sa dernière image.
  {
    let was = false;
    net.onChange(() => {
      if (net.role !== 'client' || net.reconnecting === was) return;
      was = net.reconnecting;
      runHud.notify({ title: 'En ligne', text: was ? 'Liaison perdue : reconnexion à l’hôte…' : 'Liaison retrouvée, de retour dans la partie !', art: CAMP_NPCS.online, color: '#7ac0e8' });
    });
  }
  /**
   * En ligne, chacun reçoit le Pokémon de tête des autres joueurs, sous sa forme de base, s'il ne l'a pas (retour de
   * test : « chez un joueur qui n'a pas Évoli, ça le débloque dans le Pokédex, et vice versa »). Une fois par espèce.
   */
  const shareAllies = () => {
    if (!net.active) return;
    let got = false;
    for (const pl of net.players) {
      if (pl.id === net.id || !pl.loadout) continue;
      const r = grantAlly(save, pl.loadout.species);
      if (!r) continue;
      got = true;
      sfx('pkmnGet', -4);
      void loadInfo(r.id).then((i) =>
        runHud.notify({ title: 'Allié rencontré', text: r.waiting ? `${i.name} veut te rejoindre : il t’attend au Repaire.` : `${i.name} rejoint la rébellion !`, art: r.id, color: '#7ac0e8' }),
      );
    }
    if (got) writeSave(save);
  };
  net.onChange(shareAllies);
  net.onJoin = (id) => {
    netCamp();
    // L'hôte voit arriver ses alliés, même loin de Roucarnage.
    const lo = net.players.find((p) => p.id === id)?.loadout;
    if (lo) runHud.notify({ title: 'En ligne', text: `${lo.name} arrive dans ton Repaire !`, art: lo.species, color: '#7ac0e8' });
  };

  /** Hôte : les Pokémon des invités qui se promènent dans le Repaire, un par invité, tenus à jour du lobby. */
  const syncVisitors = () => {
    for (let i = visitors.length - 1; i >= 0; i--) {
      const g = net.guests.find((p) => p.id === visitors[i].remote);
      if (!g?.loadout || g.loadout.species !== visitors[i].speciesId) visitors.splice(i, 1);
    }
    for (const g of net.guests) if (g.loadout && !visitors.some((v) => v.remote === g.id)) visitors.push(remoteMember(g.id, g.loadout, player.x, player.y));
  };

  /** Hôte : le Repaire à décrire aux invités (à leur arrivée, et quand il change). */
  const netCamp = () => {
    if (net.role !== 'host' || mode !== 'camp' || !net.guests.length) return;
    netEpoch++;
    syncVisitors();
    const spawn: Record<string, { x: number; y: number }> = {};
    visitors.forEach((v, i) => {
      // Les nouveaux arrivent à côté de l'hôte ; les autres restent où ils sont.
      if (!v.remoteIn) {
        const ang = (i / visitors.length) * Math.PI * 2 + 0.6;
        v.x = v.prevX = player.x + Math.cos(ang) * 1.2;
        v.y = v.prevY = player.y + Math.sin(ang) * 0.8;
      }
      spawn[v.remote!] = { x: v.x, y: v.y };
    });
    net.broadcast({ t: 'camp', epoch: netEpoch, built: [...save.built], habitats: [...save.habitats], dwellers: campDwellers(), shiny: campShiny(), recruits: save.candidates.map((c) => c.species), spawn });
  };

  /** Hôte : où en sont l'hôte et ses invités dans le Repaire. */
  const sendCampSnap = () => {
    const own: Record<string, number> = {};
    const actors = [player, ...visitors].map((a) => {
      const n = netIds.of(a);
      if (a.remote) own[a.remote] = n;
      return snapActor(a, n, true);
    });
    net.broadcast({ t: 'snap', epoch: netEpoch, actors, own, cd: {}, strikes: [], fx: [], shake: 0, hud: { place: REPAIRE.name, money: 0, fade: 0, boss: null } });
  };

  /** Hôte : le message d'une carte, pour tous ou pour un invité qui revient. */
  const roomMsg = (key: WorldKey, color: string, music: string, spawn: Record<string, { x: number; y: number }>): Extract<HostMsg, { t: 'room' }> => {
    const bits = (a: ArrayLike<number>) => Array.from(a, (v) => (v ? '1' : '0')).join('');
    // Ce que la salle a changé dans la génération : l'invité régénère la carte, puis le rejoue.
    const gen = genObjs.get(world);
    const now = new Set(world.objects);
    const added = gen ? world.objects.filter((o) => !gen.has(o)) : [];
    const removed = gen ? [...gen].filter((o) => !now.has(o)).map((o): [number, number] => [o.x, o.y]) : [];
    return { t: 'room', epoch: netEpoch, key, spawn, blocked: bits(world.blocked), solid: bits(world.solid), weather: weatherNow(), music, color, added, removed };
  };

  /** Hôte : une nouvelle carte (salle, grotte, retour au dehors) ; chaque invité y apparaît près de l'hôte. */
  const netRoom = (key: WorldKey, color: string, music: string) => {
    if (net.role !== 'host' || !net.inRun) return;
    netEpoch++;
    const spawn: Record<string, { x: number; y: number }> = {};
    for (const m of team) {
      if (!m.remote) continue;
      m.remoteIn = null;
      spawn[m.remote] = { x: m.x, y: m.y };
    }
    fxQueue = [];
    lastRoom = { key, color, music };
    roomObjs = [...world.objects];
    lastTiles = '';
    sentPrompt.clear();
    net.broadcast(roomMsg(key, color, music, spawn));
  };

  /** La barre du Pokémon de champion en jeu (un à la fois : un par vague). */
  const bossBar = () => {
    const champ = wild.find((a) => a.role !== 'wild' && a.pokemon && a.deathT < 0);
    return champ?.pokemon
      ? {
          // Un as et son jumeau : une barre pour deux.
          name: champ.partner && champ.partner.deathT < 0 ? `${champ.pokemon.name} ×2` : champ.pokemon.name,
          // En Duel, l'équipe est celle de la légende, pas du champion de l'acte.
          sub: cave.active
            ? cave.guardianTitle
            : duel && champ === duel.foe
              ? `Visiteur de « ${HABITATS[duel.arg - 1].name} »`
              : dojoTrial.inside
              ? 'Maître du dojo'
              : templeRun
              ? champ.role === 'boss'
                ? `Gardien de l’étage ${run.templeFloor + 1}${run.templeRules[run.templeFloor] ? ` · ${towerRule(run.templeRules[run.templeFloor]).name}` : ''}`
                : 'Mini-boss de la tour'
              : `${champ.role === 'boss' ? 'As' : 'Équipe'} de ${director.duelName ?? run.champion.name}`,
          ace: champ.role === 'boss',
          bars: champ.bars,
          barsLeft: champ.barsLeft,
          ratio: champ.pokemon.hp / champ.pokemon.maxHp,
        }
      : null;
  };
  // La malédiction d'un pacte (Autel maudit) reste écrite sous le lieu jusqu'à la fin de l'acte.
  const curseTag = () => (run.cursed() ? ` · Pacte : ${CURSES[run.curse!].name}` : '');
  const placeName = () => (templeRun ? `Tour du temple · étage ${run.templeFloor + 1} · vague ${director.templeCleared + 1}` : cave.active ? cave.title : run.isShop() ? `Boutique${curseTag()}` : `${run.placeName}${weatherNow() !== 'clear' ? ` · ${WEATHERS[weatherNow()].name}` : ''}${curseTag()}`);

  /** Hôte : l'instantané du terrain, à tous les invités. */
  const sendSnap = () => {
    const own: Record<string, number> = {};
    const cd: Record<string, [number[], number[]]> = {};
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const actors = [
      ...team.map((a) => {
        const n = netIds.of(a);
        if (a.remote) {
          own[a.remote] = n;
          cd[a.remote] = [a.atk.moveCd.map(r2), a.atk.moveCdMax.map(r2)];
          // Ses attaques ont changé chez moi (apprise, renforcée, évolution) : il les reçoit.
          const v = a.pokemon?.movesVersion;
          if (v !== undefined && sentMoves.get(a) !== v) {
            sentMoves.set(a, v);
            net.sendTo(a.remote, { t: 'moves', moves: a.pokemon!.moves });
          }
        }
        return snapActor(a, n, true);
      }),
      ...wild.map((a) => snapActor(a, netIds.of(a), false)),
      // Les figurants : le vendeur et les mercenaires de la boutique, Miaouss, les prisonniers de grotte.
      ...[...shop.npcs, ...merchant.npcs, ...landing.npcs, ...spring.npcs, ...altar.npcs, ...dojo.npcs, ...pension.npcs, ...residents.npcs, ...cave.npcs].map((a) => snapActor(a, netIds.of(a), false, true)),
    ];
    net.broadcast({
      t: 'snap',
      epoch: netEpoch,
      actors,
      own,
      cd,
      strikes: combat.exportStrikes(),
      fx: fxQueue,
      shake: r2(combat.shake),
      hud: { place: placeName(), money: run.money, fade: r2(Math.max(director.fade, cave.fade)), boss: bossBar(), ult: run.boons.ult ? [run.boons.ult, Math.round(run.boons.ultGauge)] : null },
    });
    fxQueue = [];
  };

  /** Hôte : la run en ligne s'achève ; chaque invité rentre dans son Repaire avec ses Baies. */
  const netEnd = () => {
    if (net.role !== 'host' || !net.inRun) return;
    net.inRun = false;
    const mem: Record<string, [number, number]> = {};
    for (const m of team) if (m.remote) mem[m.remote] = [stats.members.get(m)?.dealt ?? 0, stats.members.get(m)?.taken ?? 0];
    net.broadcast({
      t: 'end',
      won: runWon,
      rooms: runWon ? run.room + 1 : run.room,
      baies: runBaies,
      sum: { act: run.act, biome: BIOMES[run.biome].name, color: BIOME_COLOR[run.biome], champion: run.champion.name, boons: run.boons.owned.size, time: stats.time, kos: stats.kos, dealt: stats.dealt, taken: stats.taken, shards: stats.shards, champions: [...stats.champions], mem },
    });
  };

  // Hôte : les effets et les annonces de la run partent aussi chez les invités.
  // (La gerbe d'un chromatique aussi, son tintement compris : meta/shiny.ts.)
  for (const k of ['impact', 'poof', 'ballSend', 'attackAnim', 'number', 'shinySparkle'] as const) {
    const orig = fx[k].bind(fx) as (...args: unknown[]) => void;
    (fx as unknown as Record<string, (...args: unknown[]) => void>)[k] = (...args: unknown[]) => {
      if (net.role === 'host' && net.inRun && mode === 'run') fxQueue.push([k, args]);
      orig(...args);
    };
  }
  // Les effets d'attaque suivent leurs acteurs par des fonctions : on envoie les points du lancer.
  {
    const orig = fx.moveCast.bind(fx);
    fx.moveCast = (api, type, special, from, to, arrive, power) => {
      if (net.role === 'host' && net.inRun && mode === 'run') {
        const f = from();
        const t = to();
        fxQueue.push(['moveCastAt', [api, type, special, +f.x.toFixed(2), +f.y.toFixed(2), +t.x.toFixed(2), +t.y.toFixed(2), arrive, power]]);
      }
      orig(api, type, special, from, to, arrive, power);
    };
  }
  for (const k of ['message', 'toast', 'announce'] as const) {
    const orig = runHud[k].bind(runHud) as (...args: unknown[]) => void;
    (runHud as unknown as Record<string, (...args: unknown[]) => void>)[k] = (...args: unknown[]) => {
      if (net.role === 'host' && net.inRun && mode === 'run') net.broadcast({ t: 'hud', k, args });
      orig(...args);
    };
  }

  net.onLeave = (from) => {
    if (net.role === 'host' || from) {
      // Un invité part en pleine run : son Pokémon quitte le terrain.
      const a = team.find((m) => m.remote === from);
      if (!a) return;
      dropRemoteUi(a);
      remoteInteract.delete(a);
      remoteUlts.delete(a);
      fx.poof(a.x, a.y);
      team.splice(team.indexOf(a), 1);
      active = team.indexOf(player);
      // En pleine run, sa place est gardée : il peut revenir (Net.onRejoin).
      if (net.inRun) droppedActors.set(from, a);
      runHud.notify({ title: 'En ligne', text: `${a.pokemon?.name ?? 'Un allié'} a perdu la liaison${net.inRun ? ' : sa place l’attend' : ''}.`, art: a.speciesId, color: '#7ac0e8' });
      return;
    }
    // Partie quittée, ou l'hôte a coupé : retour dans son propre Repaire.
    setNetPrompt('');
    const visiting = !!hostCamp;
    hostCamp = null;
    field.clear();
    if (mode === 'run' || visiting) {
      enterCamp();
      runHud.notify({ title: 'En ligne', text: net.status || 'De retour dans ton Repaire.', art: CAMP_NPCS.online, color: '#7ac0e8' });
    }
  };

  /** Invité : la carte que l'hôte vient d'ouvrir, régénérée ici depuis sa graine. */
  const clientRoom = (msg: Extract<HostMsg, { t: 'room' }>) => {
    const k = msg.key;
    if (k.kind === 'cave') world = generateCave(k.seed).world;
    else {
      world = roomWorld(k);
      if (k.mouthUsed && world.cave) world.cave.used = true;
    }
    if (msg.blocked.length === world.blocked.length) for (let i = 0; i < msg.blocked.length; i++) world.blocked[i] = msg.blocked.charCodeAt(i) - 48;
    if (msg.solid.length === world.solid.length) for (let i = 0; i < msg.solid.length; i++) world.solid[i] = msg.solid.charCodeAt(i) - 48;
    // Les objets que la salle de l'hôte a posés ou ôtés après la génération (torches, enclos…).
    for (const [x, y] of msg.removed ?? []) {
      const i = world.objects.findIndex((o) => o.x === x && o.y === y);
      if (i >= 0) world.objects.splice(i, 1);
    }
    for (const o of msg.added ?? []) world.objects.push(o as WorldObject);
    renderer.bake(world);
    netEpoch = msg.epoch;
    const at = msg.spawn[net.id];
    if (me) {
      me.x = me.prevX = at?.x ?? world.spawn.x;
      me.y = me.prevY = at?.y ?? world.spawn.y;
      me.dir = 0;
      me.action = null;
      me.atk.reset();
      me.slideDx = me.slideDy = 0;
      me.swimming = false;
      me.swimBlend = 0;
    }
    field.clear();
    combat.reset();
    footprints.reset();
    fieldFx.reset();
    particles.reset();
    skyParticles.reset();
    roomWeather = msg.weather as WeatherId;
    setWeather(weatherNow());
    audio.playMusic((msg.music in MUSIC ? msg.music : 'prairie') as MusicId);
    document.documentElement.style.setProperty('--biome', msg.color);
  };

  /** Invité : l'hôte lance la run ; on quitte le Repaire avec son meneur. */
  const clientStart = () => {
    mode = 'run';
    net.inRun = true;
    camp.clear();
    campScreen.close();
    dialogue.close();
    rewardScreen.close();
    statSheet.close?.();
    shop.clear();
    merchant.clear();
    landing.clear();
    spring.clear();
    altar.clear();
    dojo.clear();
    pension.clear();
    residents.clear();
    director.clear();
    cave.clear();
    berries.clear();
    chests.clear();
    outdoor = null;
    wild = [];
    trainer = null;
    endT = -1;
    clientEndT = -1;
    clientHud = null;
    runBaies = 0;
    field.clear();
    const id = save.team[0];
    me = newMember(id, player.x, player.y, startLevel(save, id, BASE_TEAM_LEVEL), true);
    me.ally = null;
    me.dashMax = me.dashCharges = 1 + level(save, 'dash');
    me.canSwim = true;
    team = [me];
    active = 0;
    player = me;
    director.fade = 1;
    // Le HUD lit l'ultime sur combat.run : celle de l'hôte, recopiée à chaque instantané.
    combat.run = run;
    run.boons.ult = null;
    run.boons.ultGauge = 0;
    setNetPrompt('');
    runHud.announce('En ligne', '#7ac0e8', 'RUN À PLUSIEURS');
  };

  net.onHost = (msg) => {
    if (msg.t === 'start') return clientStart();
    if (msg.t === 'camp') {
      // Le Repaire de l'hôte : on y arrive (première fois), ou il change autour de nous.
      const first = !hostCamp;
      hostCamp = { built: msg.built, habitats: (msg.habitats ?? []).filter(isHabitat), dwellers: msg.dwellers, shiny: msg.shiny ?? [], recruits: msg.recruits ?? [] };
      netEpoch = msg.epoch;
      // En fin de run, le Repaire de l'hôte arrive avant qu'on y rentre : la place est gardée pour enterCamp.
      campSpawn = msg.spawn[net.id] ?? null;
      if (mode !== 'camp') return;
      if (!first) {
        const at = awaitSpawn && campSpawn ? campSpawn : player;
        awaitSpawn = false;
        campSpawn = null;
        return enterCampKeep({ x: at.x, y: at.y, dir: player.dir });
      }
      campScreen.close();
      enterCamp();
      const at = msg.spawn[net.id];
      if (at) {
        player.x = player.prevX = at.x;
        player.y = player.prevY = at.y;
      }
      return;
    }
    if (msg.t === 'snap' && mode === 'camp') {
      if (!hostCamp || msg.epoch !== netEpoch) return;
      field.own = msg.own[net.id] ?? -1;
      field.apply(msg.actors, null);
      return;
    }
    if (mode !== 'run' || !me) return;
    if (msg.t === 'room') {
      clearNetScene();
      setNetPrompt('');
      return clientRoom(msg);
    }
    if (msg.t === 'tiles') return clientTiles(msg);
    if (msg.t === 'prompt') return setNetPrompt(msg.h);
    if (msg.t === 'ui') return showRemoteUi(msg.id, msg.ui);
    if (msg.t === 'moves') {
      // Mes attaques telles que l'hôte les tient : apprise, renforcée, ou changée à l'évolution.
      const mon = me.pokemon;
      if (mon) {
        mon.moves.splice(0, mon.moves.length, ...msg.moves.map((m) => ({ ...m })));
        mon.movesVersion++;
      }
      return;
    }
    if (msg.t === 'scene') {
      if (msg.epoch !== netEpoch) return;
      bank.define(msg.defs);
      hostScene = msg;
      return;
    }
    if (msg.t === 'dialogue') {
      dialogue.show(msg.speaker as Speaker, msg.text);
      return;
    }
    if (msg.t === 'loot') {
      // Le butin de la run, dans ma sauvegarde : je le retrouve en rejouant seul.
      for (const [r, n] of Object.entries(msg.res ?? {})) if (r in save.resources) save.resources[r as keyof typeof save.resources] += n;
      for (const [m, n] of Object.entries(msg.mats ?? {})) save.materials[m] = (save.materials[m] ?? 0) + n;
      for (const [it, n] of Object.entries(msg.items ?? {})) save.items[it] = Math.max(save.items[it] ?? 0, n);
      if (msg.shards) {
        save.shards += msg.shards;
        stats.shards += msg.shards;
      }
      if (msg.baies) earn(msg.baies);
      else writeSave(save);
      if (msg.text) runHud.notify({ title: 'Butin partagé', text: `${msg.text} pour ton Repaire`, color: 'var(--yel)' });
      return;
    }
    if (msg.t === 'hud') {
      (runHud as unknown as Record<string, (...args: unknown[]) => void>)[msg.k](...msg.args);
      return;
    }
    if (msg.t === 'shiny') {
      // Le chromatique que l'équipe vient de vaincre : le mien aussi (seulement si j'ai commencé ma partie).
      if (save.started) grantShiny(msg.species, msg.origin);
      return;
    }
    if (msg.t === 'end') {
      // Les Baies de la run, versées au Repaire de l'invité comme à l'hôte.
      net.inRun = false;
      setNetPrompt('');
      clientEndT = 0;
      clientEnd = msg;
      if (msg.won) runHud.announce('Victoire !', '#ffd23f', 'MAÎTRE DE LA LIGUE');
      else runHud.toast('Fin de la run', `${msg.rooms} salle${msg.rooms > 1 ? 's' : ''} traversée${msg.rooms > 1 ? 's' : ''}`);
      return;
    }
    if (msg.t !== 'snap' || msg.epoch !== netEpoch) return;
    field.own = msg.own[net.id] ?? -1;
    // Mon Pokémon a évolué chez l'hôte : sa nouvelle planche.
    const mine = msg.actors.find((a) => a.n === field.own);
    if (mine && mine.s !== me.speciesId) {
      const self = me;
      self.speciesId = mine.s;
      void loadSheet(mine.s, PLAYER_ACTIONS, self.shiny).then((sh) => (self.sheet = sh));
      void loadInfo(mine.s).then((i) => (self.info = i));
    }
    if (mine && me.pokemon) me.pokemon.level = mine.lv;
    field.apply(msg.actors, me);
    combat.importStrikes(msg.strikes);
    for (const [k, args] of msg.fx) (fx as unknown as Record<string, (...a: unknown[]) => void>)[k]?.(...args);
    combat.shake = Math.max(combat.shake, msg.shake);
    const cd = msg.cd[net.id];
    if (cd) {
      cd[0].forEach((v, i) => (me!.atk.moveCd[i] = v));
      cd[1].forEach((v, i) => (me!.atk.moveCdMax[i] = v));
    }
    clientHud = msg.hud;
    // L'ultime de la run (jauge commune), pour mon HUD.
    run.boons.ult = (msg.hud.ult?.[0] ?? null) as typeof run.boons.ult;
    run.boons.ultGauge = msg.hud.ult?.[1] ?? 0;
  };

  /** Invité : un pas. Je pilote mon Pokémon ; les autres suivent l'hôte. */
  const clientUpdate = (dt: number) => {
    time += dt;
    const sample = input.sample();
    if (me) {
      me.updatePlayer(dt, sample, world);
      if (sample.interact) pendingInteract = true;
      if (sample.ult) pendingUlt = true;
      if (me.bonked) {
        fieldFx.puff(me.bonked.x, me.bonked.y);
        combat.addShake(0.06);
        me.bonked = null;
      }
      if (sample.move >= 0) pendingMove = sample.move;
      me.atk.tick(dt);
      combat.focus(me);
      if (++netStep % 2 === 0 || pendingMove >= 0 || pendingInteract || pendingUlt) {
        let mx = sample.mx;
        let my = sample.my;
        if (Math.hypot(mx, my) < 0.5) {
          const a = (me.dir * Math.PI) / 4;
          mx = Math.sin(a);
          my = Math.cos(a);
        }
        net.send({ t: 'in', epoch: netEpoch, x: me.x, y: me.y, dir: me.dir, moving: me.moving, dashT: me.dashT, swimming: me.swimming, move: pendingMove, mx, my, interact: pendingInteract, ult: pendingUlt });
        pendingMove = -1;
        pendingInteract = false;
        pendingUlt = false;
      }
    }
    field.update(dt);
    fx.update(dt);
    combat.shake = Math.max(0, combat.shake - dt * 2.2);
    combat.ringFlash = Math.max(0, combat.ringFlash - dt * 4);
    director.fade = clientHud?.fade ?? director.fade;
    if (clientEndT >= 0) {
      clientEndT += dt;
      director.fade = Math.min(1, clientEndT / 1.5);
      if (clientEndT >= 2.5 && !runSummary.open) {
        const end = clientEnd;
        clientEnd = null;
        const back = () => {
          input.flush();
          enterCamp();
        };
        if (!end?.sum) return back();
        // Le bilan de l'hôte, lu avec mon Pokémon (le seul que je connaisse ici), puis le Repaire.
        const sum = end.sum;
        const st = new RunStats();
        st.time = sum.time;
        st.kos = sum.kos;
        st.dealt = sum.dealt;
        st.taken = sum.taken;
        st.baies = end.baies;
        st.shards = sum.shards;
        st.champions.push(...sum.champions);
        const mine = me ?? player;
        const [dealt, taken] = sum.mem[net.id] ?? [0, 0];
        st.members.set(mine, { dealt, taken });
        clientEndT = -1;
        if (end.won) setTimeout(() => runSummary.open && audio.playMusic('halloffame'), 2300);
        else audio.playMusic('defeat');
        runSummary.show({ victory: end.won, rooms: end.rooms, act: sum.act, biome: sum.biome, color: sum.color, champion: { name: sum.champion } as Champion, boons: sum.boons, team: [mine], stats: st }, back);
      }
      return;
    }
    const all = me ? [me, ...field.list()] : field.list();
    footprints.update(dt, all, world);
    fieldFx.update(dt, all, world);
    if (opts.particles) {
      particles.update(dt, indoorRoom() ? null : (world.ambiance ?? world.biome.ambiance).particles, { x: renderer.camX, y: renderer.camY, w: renderer.viewW, h: renderer.viewH });
      skyParticles.update(dt, WEATHERS[weatherNow()].particles, { x: renderer.camX, y: renderer.camY, w: renderer.viewW, h: renderer.viewH });
    }
  };

  renderer.resize(opts);
  addEventListener('resize', () => renderer.resize(opts));
  // iOS annonce la rotation avant d'avoir les nouvelles dimensions : on recadre une seconde fois.
  addEventListener('orientationchange', () => setTimeout(() => renderer.resize(opts), 250));
  // Le panneau et la sauvegarde parlent de la même équipe.
  syncPanelTeam();
  // Le menu principal d'abord, par-dessus le Repaire qui se charge derrière (figé : paused()).
  // enterCamp n'ouvre pas le questionnaire tant qu'il est là : « Jouer » le fait. Sauté sous
  // ?debug, pour les tests automatisés.
  // Un lien d'invitation (QR code d'un ami, net/invite.ts) : on garde son code ; il se rejoint depuis
  // le menu, ou une fois le premier Pokémon libéré pour qui n'a encore rien (enterCamp).
  let invite = readInvite();
  if (!DEBUG)
    titleScreen.show(
      {
        play: () => {
          input.flush();
          audio.playMusic('camp');
          askStarter();
        },
        online: () => {
          input.flush();
          audio.playMusic('camp');
          openOnline();
        },
        join: (code) => {
          input.flush();
          audio.playMusic('camp');
          joinInvite(code);
        },
        settings: (tab, back) =>
          settingsMenu.show(() => {
            input.flush();
            back();
          }, tab),
        account: (back) =>
          accountScreen.show(() => {
            input.flush();
            back();
          }),
      },
      save.started,
      invite,
    );
  enterCamp();
  // Deux parties ont avancé chacune de leur côté (net/cloud.ts) : on demande tout de suite laquelle garder.
  if (titleScreen.open && cloudStatus() === 'conflict') titleScreen.account();
  // L'écran-titre a sa musique (Title.ogg) ; quitter le menu lance celle du Repaire.
  if (titleScreen.open) audio.playMusic('title');

  let time = 0;
  let fps = 60;
  const update = (dt: number) => {
    // Ce qui part plus tard, au temps du jeu (finalEntrance).
    if (cues.length && !paused()) {
      for (const c of cues) c.t -= dt;
      const due = cues.filter((c) => c.t <= 0);
      cues = cues.filter((c) => c.t > 0);
      for (const c of due) c.run();
    }
    // Départ sous l'arche : le temps ralentit, puis la run commence.
    if (departing) {
      departing.t += dt;
      if (departing.t >= DEPART_TIME) {
        departing = null;
        camp.departGlow = 0;
        campCtx.depart();
        return;
      }
      camp.departGlow = departGlow();
      dt *= DEPART_SLOW;
    }
    // Grotte, boutique, Repaire : temps clair ; la salle retrouve son ciel en ressortant.
    setWeather(weatherNow());
    // En ligne : l'hôte décrit le terrain aux invités, même figé derrière un écran.
    if (net.role === 'host' && net.inRun && mode === 'run' && ++netStep % SNAP_EVERY === 0) {
      sendSnap();
      // La scène (décor, portes, récompense) change moins vite : deux fois moins souvent.
      if (netStep % (SNAP_EVERY * 2) === 0) {
        sendScene();
        sendTiles();
      }
    }
    // Au Repaire, en ligne : chacun se promène chez l'hôte, même derrière un écran ouvert.
    if (net.role === 'host' && mode === 'camp' && net.guests.length) {
      syncVisitors();
      for (const v of visitors) driveRemote(v, dt);
      if (++netStep % SNAP_EVERY === 0) sendCampSnap();
    }
    if (net.role === 'client' && mode === 'camp' && hostCamp) {
      field.update(dt);
      if (++netStep % 2 === 0) net.send({ t: 'in', epoch: netEpoch, x: player.x, y: player.y, dir: player.dir, moving: player.moving, dashT: player.dashT, swimming: player.swimming, move: -1, mx: 0, my: 0 });
    }
    if (net.role === 'client' && mode === 'run') {
      // Un écran de choix ouvert chez moi (don, attaque, Leveinard…) : l'hôte attend, moi aussi.
      if (!settingsMenu.open && !statSheet.open && !rewardScreen.open && !talkScreen.open) clientUpdate(dt);
      return;
    }
    // Écran de récompense ouvert : le jeu se fige (BoutiqueScreen met l'arbre en pause).
    // Un invité choisit chez lui (remoteUi) : la run l'attend, comme pour l'écran de l'hôte.
    if (paused() || remoteUi.size) return;
    // Hitstop : toute la simulation se fige (les touches pressées restent en attente).
    if (combat.hitstop > 0) {
      combat.hitstop = Math.max(0, combat.hitstop - dt);
      return;
    }
    // Esquive parfaite (Combat.perfectDodge) : tout ralentit un instant. Pas chez un hôte en ligne,
    // dont la simulation fait aussi jouer ses invités (ils n'ont rien esquivé, eux).
    if (combat.slowmo > 0) {
      combat.slowmo = Math.max(0, combat.slowmo - dt);
      if (!(net.role === 'host' && net.inRun)) dt *= SLOWMO_SCALE;
    }
    time += dt;
    // Scène du prologue en cours : tout attend qu'elle finisse.
    if (playScene(dt)) return;
    if (mode === 'run' && endT < 0 && !dialogue.open) stats.time += dt;
    const raw = input.sample();
    // À dos de Lokhlass (Camp.riding) : la traversée porte le Pokémon, les touches attendent la rive.
    // (Niché dans un nid du vallon, Camp.nesting : il dort, une direction le réveille.)
    const sample = mode === 'camp' && (camp.riding || railway.riding || eruption.frozen || dojoTrial.frozen || ghostTrial.frozen || habitatTrial.frozen || visit.frozen || camp.nesting(player, raw)) ? { ...raw, mx: 0, my: 0, dash: false, move: -1, interact: false, ult: false, swap: false } : ghostTrial.inside || habitatTrial.active || visit.active ? { ...raw, move: -1, ult: false } : raw;
    // La potion et l'évolution (ou la Méga) à la manette : au clavier, X et F (écouteurs plus haut).
    if (sample.potion && !dialogue.open) drinkPotion();
    if (sample.mega && !dialogue.open && !towerEvolve(player)) megaEvolve();
    if (sample.swap && player.deathT < 0 && !player.trapped) {
      const i = nextAlive();
      if (i >= 0) switchTo(i);
    }
    player.updatePlayer(dt, sample, world);
    // Dash stoppé net par un obstacle infranchissable : de la poussière au point d'impact, et l'écran tressaille.
    if (player.bonked) {
      fieldFx.puff(player.bonked.x, player.bonked.y);
      combat.addShake(0.06);
      player.bonked = null;
    }
    // Les compagnons décident (et frappent), puis marchent comme le joueur, un peu moins vite.
    const allies = team.filter((m) => m !== player);
    for (const c of allies) {
      if (c.remote) {
        driveRemote(c, dt);
        continue;
      }
      const go = c.ally?.update(dt, player, wild, world, combat) ?? { mx: 0, my: 0 };
      c.updatePlayer(dt, { mx: go.mx, my: go.my, dash: false, move: -1, interact: false, ult: false, swap: false }, world);
    }
    for (const a of wild) a.updateWild(dt, world, wildRng);
    combat.aimed = mode === 'run' && (templeRun || aimAll);
    // Au Repaire, le dash revient quatre fois plus vite (15 décembre 2026, demande du joueur : « quand on est dans le hub,
    // on peut dash vraiment plus souvent »). On s'y promène, on ne s'y bat pas.
    // (Pas pendant une épreuve : un dash traverse tout, il n'y aurait plus rien à esquiver.)
    // (Dans l'Envers et au volcan, on ne frappe rien : le cercle de portée n'y a pas sa place non plus.)
    player.reachCap = dojoTrial.inside || ghostTrial.inside || eruption.inside || habitatTrial.active || visit.active ? DOJO_REACH : Infinity;
    // (Pendant les jeux du vallon, deux fois et demie plus vite qu'en run, 21 décembre 2026 : « j'aimerais bien que les dashs
    // se rechargent encore plus vite ». Sauf dans la course : à ce rythme on dashait sans arrêt, et l'on finissait un tour devant.)
    player.dashRate = mode !== 'camp' || eruption.active || dojoTrial.active || ghostTrial.inside || habitatTrial.touring ? 1 : habitatTrial.active ? TRIAL_DASH_RATE : HUB_DASH_RATE;
    combat.update(dt, sample, player, wild, world, allies.filter((c) => c.deathT < 0));
    potionWait = Math.max(0, potionWait - dt);
    // Tour du temple : la jauge d'évolution monte un peu avec le temps de combat ; un compagnon
    // dont elle est pleine évolue seul (le Pokémon joué attend F).
    if (templeRun && wild.some((e) => e.deathT < 0 && e.pokemon && !e.pokemon.fainted)) {
      for (const m of team) {
        towerEvoGain(m, EVO_PASSIVE * dt);
        if (m !== player && m.towerEvo >= 1) towerEvolve(m);
      }
    }
    // Les attaques des invités, reçues depuis le dernier pas.
    for (const r of remoteMoves.splice(0)) if (team.includes(r.a)) combat.remoteAttack(r.a, r.slot, r.mx, r.my, wild);
    // L'ultime d'un invité : la jauge est commune, n'importe quel joueur la lance (R).
    for (const a of remoteUlts) {
      if (!team.includes(a) || !a.pokemon || a.deathT >= 0 || a.evolve || a.trapped) continue;
      combat.hooks.ultimate(a, wild, world, () => remoteAgain.push({ a, t: 0.35 * remoteAgain.filter((r) => r.a === a).length }));
    }
    remoteUlts.clear();
    // Psycho-Boost : ses relances de l'attaque choisie, droit devant lui.
    if (remoteAgain.length) {
      for (const r of remoteAgain) r.t -= dt;
      for (const r of remoteAgain.filter((x) => x.t <= 0)) {
        const ang = (r.a.dir * Math.PI) / 4;
        if (team.includes(r.a)) combat.remoteAttack(r.a, r.a.atk.selected, Math.sin(ang), Math.cos(ang), wild);
      }
      remoteAgain = remoteAgain.filter((x) => x.t > 0);
    }
    // Un membre K.O. reste couché là où il est tombé (TeamMember._play_faint_anim) : on peut le ranimer.
    // Ceinture de Rappels : un membre qui tombe se relève aussitôt à moitié de ses PV, tant qu'il en reste dans la réserve.
    for (const m of team) {
      if (m.deathT < REVIVE_AT || revivesFor(m) <= 0 || endT >= 0 || !m.pokemon) continue;
      const left = --revives;
      m.getUp();
      m.pokemon.status = null;
      m.pokemon.hp = Math.max(1, Math.round(m.pokemon.maxHp * 0.5));
      runHud.notify({ title: 'Rappel', text: `${m.pokemon.name} se relève — ${left} Rappel${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''} pour l'équipe.`, art: m.speciesId, color: 'var(--yel)' });
    }
    for (const m of team) if (m.deathT >= 0 && !m.downed) m.lieDown();
    separate();
    // En grotte, c'est elle qui mène ; la salle du dehors attend, figée.
    // En ligne, les invités debout (et ceux qui viennent d'appuyer sur E) comptent aussi pour les portes et la récompense.
    const guests = net.inRun ? team.filter((m) => m.remote && m.deathT < 0) : [];
    const claimers = guests.filter((m) => remoteInteract.has(m));
    if (mode === 'run') {
      if (cave.active) cave.update(dt, sample, world, run, player, wild);
      else director.update(dt, sample, world, run, player, wild, guests, claimers);
    }
    if (trainer) trainer.watch = player;
    trainer?.update(dt, world, Math.random);
    if (trainerVanishT > 0) {
      trainerVanishT -= dt;
      if (trainerVanishT <= 0 && trainer) {
        fx.impact(trainer.x, trainer.y - 1.4, '#ffffff');
        fx.attackAnim('normal', trainer.x, trainer.y - 1.4, 'sand-attack', true);
        sfx('ballDrop');
        trainer.gone = true;
      }
    }
    // L'Aimant à Baies d'Alakazam attire les baies tombées.
    // En ligne : les invités ramassent aussi les baies tombées et ouvrent les coffres (avant l'hôte,
    // dont l'invite « [E] » doit rester la sienne). Le gain revient à tous (shareLoot).
    // Les invités font aussi leurs achats à la boutique, boivent à la Source, prennent leurs leçons
    // au Dojo, à la Pension et signent à l'Autel : chaque salle joue leur E comme celui de l'hôte,
    // et les écrans qui s'ensuivent s'ouvrent chez eux (asGuest). Leur invite [E] leur est envoyée.
    if (net.inRun) {
      for (const m of team) {
        if (!m.remote) continue;
        const press = remoteInteract.delete(m);
        if (m.deathT >= 0 || !outside()) {
          sendPrompt(m, '');
          continue;
        }
        const s = { mx: 0, my: 0, dash: false, move: -1, interact: press, ult: false, swap: false };
        asGuest(m, () => {
          berries.update(0, m, false);
          chests.update(0, s, m, run);
          shop.update(0, s, m, world);
          spring.update(0, s, m, Math.random);
          altar.update(0, s, m, Math.random);
          dojo.update(0, s, m, Math.random);
          pension.update(0, s, m, Math.random);
          landing.update(0, s, m);
        });
        sendPrompt(m, [chests, shop, spring, altar, dojo, pension, landing].map((x) => x.promptHtml()).join(''));
      }
    }
    if (outside()) berries.update(dt, player, level(save, 'magnet') > 0);
    if (outside()) hazards.update(dt, world, team);
    if (outside()) chests.update(dt, sample, player, run);
    else chests.hide();
    shop.update(dt, sample, player, world);
    if (outside()) merchant.update(dt, sample, player);
    else merchant.hide();
    if (outside()) landing.update(dt, sample, player);
    else landing.hide();
    // Les habitants des salles calmes d'abord : [E] près de l'un d'eux lui parle, la salle ne le reprend pas.
    const talked = outside() && residents.update(dt, world, player, sample, Math.random);
    if (!outside()) residents.hide();
    const roomSample = talked ? { ...sample, interact: false } : sample;
    if (outside()) spring.update(dt, roomSample, player, Math.random);
    else spring.hide();
    if (outside()) altar.update(dt, roomSample, player, Math.random);
    else altar.hide();
    if (outside()) dojo.update(dt, roomSample, player, Math.random);
    else dojo.hide();
    if (outside()) entryTalents();
    // Les Pokémon des places (boutique, salles spéciales, prisonniers de grotte) : leur pose « Idle »
    // ne bouclait pas (retour de test du 16 novembre 2026 : « on dirait qu'ils sont juste fixes »).
    // Ils se tournent vers toi quand tu approches, s'ils ne sont pas en pleine action.
    for (const n of [...shop.npcs, ...merchant.npcs, ...landing.npcs, ...spring.npcs, ...altar.npcs, ...dojo.npcs, ...pension.npcs, ...residents.npcs, ...cave.npcs]) {
      n.tickTimers(dt);
      n.animT += dt;
      const near = Math.hypot(player.x - n.x, player.y - n.y) < 4;
      if (near && !n.moving && (!n.action || n.action.anim.name === n.pose)) n.dir = dirFromVector(player.x - n.x, player.y - n.y);
    }
    if (outside()) pension.update(dt, roomSample, player, Math.random);
    else pension.hide();
    camp.quiet = onTrial();
    camp.empty = habitatTrial.touring;
    // (Son [E] lui est propre : on ne parle à personne assis dans le wagonnet.)
    camp.cart = mode === 'camp' ? railway.update(dt, dialogue.open || paused() ? { ...raw, interact: false, dash: false } : raw, player, camp.rails, camp.belt, camp.quiet || camp.riding || !camp.active) : '';
    if (mode !== 'camp') railway.stop(player);
    camp.update(dt, dialogue.open || camp.quiet || camp.cart ? { ...sample, interact: false } : sample, player, world);
    if (!hostCamp) gateUpdate(dt);
    if (eruption.active) {
      if (mode === 'camp') eruption.update(dt, sample, player, world);
      else eruption.stop();
      player.veil = eruption.blink();
      document.body.classList.toggle('trial-on', eruption.active);
      if (!eruption.active) {
        player.veil = 1;
        combat.givesXp = true;
      }
    } else if (eruption.fade > 0) eruption.fade = Math.max(0, eruption.fade - dt * 2);
    if (dojoTrial.active) {
      if (mode === 'camp') dojoTrial.update(dt, sample, player, world);
      else dojoTrial.stop();
      document.body.classList.toggle('trial-on', dojoTrial.active);
      if (!dojoTrial.active) combat.givesXp = true;
    } else if (dojoTrial.fade > 0) dojoTrial.fade = Math.max(0, dojoTrial.fade - dt * 2);
    if (ghostTrial.active) {
      if (mode === 'camp') ghostTrial.update(dt, sample, raw, player, world);
      else ghostTrial.stop();
      document.body.classList.toggle('trial-on', ghostTrial.active);
      if (!ghostTrial.active) combat.givesXp = true;
    } else if (ghostTrial.fade > 0) ghostTrial.fade = Math.max(0, ghostTrial.fade - dt * 2);
    habitatTrial.sky(dt);
    // (Pas dans une salle : `world` n'est alors plus le vallon. Ni pendant la grande volée : son ciel est assez plein.)
    flock.update(dt, mode === 'camp' && world.zones?.length && habitatTrial.playing !== 'flying' && !habitatTrial.touring ? MOUNTAIN_SKY : null);
    if (habitatTrial.active) {
      if (mode === 'camp') habitatTrial.update(dt, raw, player, world);
      else habitatTrial.stop();
      document.body.classList.toggle('trial-on', habitatTrial.active);
      if (!habitatTrial.active) combat.givesXp = true;
    } else if (habitatTrial.fade > 0) habitatTrial.fade = Math.max(0, habitatTrial.fade - dt * 2);
    if (visit.active) {
      if (mode === 'camp') visit.update(dt, raw, player, world);
      else visit.stop();
    } else if (visit.fade > 0) visit.fade = Math.max(0, visit.fade - dt * 2);
    if (trainer?.gone) trainer = null;
    // K.O. : retirés après leur fondu.
    wild = wild.filter((a) => a.deathT < DEATH_TIME);

    // Le Pokémon joué tombe : le suivant encore debout prend le relais une fois la chute jouée ;
    // toute l'équipe à terre, la run est perdue.
    const relay = player.deathT >= 0 && endT < 0 ? nextAlive() : -1;
    if (relay >= 0 && player.deathT >= KO_RELAY) {
      const fallen = player;
      switchTo(relay);
      runHud.notify({ title: 'K.O.', text: `${fallen.pokemon?.name ?? '?'} est K.O. — ${player.pokemon?.name ?? '?'} prend le relais.`, art: fallen.speciesId, ko: true, color: 'var(--ink)' });
    } else if (player.deathT >= 0 && endT < 0 && relay < 0 && revivesFor(player) <= 0 && !team.some((m) => m.remote && m.deathT < 0)) {
      // Au Repaire, seul le duel d'une urne met l'équipe à terre : il est perdu, rien de plus.
      if (mode === 'camp' && dojoTrial.active) dojoTrial.lost();
      else if (mode === 'camp') endDuel('Ton équipe est à terre. Le visiteur retourne près de l’urne : reviens le défier.');
      else defeat();
    }
    // Le duel s'arrête si l'on s'en va (au-delà de DUEL_LEAVE cases), ou si le camp a changé sous lui.
    if (duel && (mode !== 'camp' || !wild.includes(duel.foe))) duel = null;
    else if (duel && Math.hypot(player.x - duel.x, player.y - duel.y) > DUEL_LEAVE) endDuel('Tu t’éloignes : le visiteur retourne près de l’urne.');
    if (endT >= 0) {
      endT += dt;
      // Le voile tombe pendant la dernière demi-seconde, la nouvelle run le relève.
      director.fade = Math.max(director.fade, Math.min(1, (endT - (endDelay - 0.5)) / 0.5));
      // Voile tombé : le bilan de la run, puis le Repaire quand on le ferme.
      if (endT >= endDelay && templeRun) finishTemple();
      else if (endT >= endDelay && !runSummary.open) {
        // Victoire : la musique se tait sous le jingle du badge, comme à la remise d'un badge.
        if (runWon) {
          audio.playMusic(null);
          sfx('victory');
          // Le jingle d'abord, puis le Panthéon sous le bilan ; une défaite s'accompagne d'une berceuse.
          setTimeout(() => runSummary.open && audio.playMusic('halloffame'), 2300);
        } else audio.playMusic('defeat');
        netEnd();
        // Nuzlocke : les tombés et les capturés s'en vont avant le bilan (annoncés au retour).
        const nuzLost = nuzlockeToll();
        // Records de la sauvegarde : salles, K.O., victoire la plus rapide.
        const rooms = runWon ? run.room + 1 : run.room;
        const rec = save.records;
        const beaten: ('rooms' | 'kos' | 'fastestWin')[] = [];
        if (rooms > rec.rooms) (rec.rooms = rooms), beaten.push('rooms');
        if (stats.kos > rec.kos) (rec.kos = stats.kos), beaten.push('kos');
        if (runWon && (rec.fastestWin === null || stats.time < rec.fastestWin)) (rec.fastestWin = stats.time), beaten.push('fastestWin');
        if (beaten.length) writeSave(save);
        runSummary.show(
          {
            records: { ...rec, beaten },
            victory: runWon,
            rooms,
            act: run.act,
            biome: BIOMES[run.biome].name,
            color: BIOME_COLOR[run.biome],
            champion: run.champion,
            boons: run.boons.owned.size,
            team,
            stats,
          },
          () => {
            input.flush();
            opts.seed += 1;
            saveOptions(opts);
            enterCamp();
            if (nuzLost.length) runHud.notify({ title: 'Nuzlocke', text: `${nuzLost.join(', ')} ${nuzLost.length > 1 ? 'ont quitté' : 'a quitté'} la rébellion pour de bon.`, icon: 'faint', color: '#e84040' });
          },
        );
      }
    }

    footprints.update(dt, [...team, ...wild], world);
    fieldFx.update(dt, [...team, ...wild], world);
    if (opts.particles) {
      particles.update(dt, indoorRoom() ? null : (world.ambiance ?? world.biome.ambiance).particles, { x: renderer.camX, y: renderer.camY, w: renderer.viewW, h: renderer.viewH });
      skyParticles.update(dt, WEATHERS[weatherNow()].particles, { x: renderer.camX, y: renderer.camY, w: renderer.viewW, h: renderer.viewH });
    }
  };

  /** Invité en ligne : le terrain de l'hôte, vu depuis mon Pokémon. */
  const drawClient = (alpha: number, frameDt: number, self: Actor) => {
    const extras = (hostScene?.extras ?? []).map(([y, cmds]) => ({ y, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => replay(b, cmds, camX, camY, k, bank) }));
    renderer.draw(world, self, [self, ...field.list()], particles, footprints, fieldFx, combat, director, extras, opts, alpha, time, { weather: weatherNow(), particles: skyParticles });
    dialogue.update(frameDt);
    document.body.classList.toggle('talking', dialogue.open);
    document.body.classList.toggle('modal', paused());
    runHud.setBoss(clientHud?.boss ?? null, frameDt);
    const proj = renderer.projector();
    netBadge.setCamp(false);
    placeNetLabels(proj);
    fx.placeNumbers(proj);
    combat.focus(self);
    // L'équipe du HUD : moi et les autres joueurs (retour de test : « je ne vois pas mon équipe » en tant qu'invité).
    hud.update(frameDt, self, combat, field.enemies(), proj, time, [self, ...field.list().filter((a) => a.remote === 'net')]);
    runHud.setStock(null);
    runHud.setRevives(null);
    runHud.update(frameDt, clientHud?.place ?? 'En ligne', clientHud?.money ?? 0, director.fade);
  };

  const drawFrame = startLoop(update, (alpha, frameDt) => {
    if (net.role === 'client' && mode === 'run' && me) return drawClient(alpha, frameDt, me);
    const extras = [...runExtras(), ...camp.extras(time), ...(mode === 'camp' && camp.active ? railway.extras(camp.rails, camp.belt, camp.wires, time) : []), ...eruption.extras(), ...dojoTrial.extras(), ...ghostTrial.extras(camp.portal && { ...camp.portal, open: !!save.trials.ghost && !hostCamp }, time), ...habitatTrial.extras(), ...visit.extras(player, time), ...gateExtras(time), ...hintExtras(time)];
    // Au Repaire, en ligne : les autres joueurs qui s'y promènent.
    const others = mode !== 'camp' ? [] : net.role === 'host' ? visitors : net.role === 'client' && hostCamp ? field.list() : [];
    // Au vallon, la caméra prend du recul (14 décembre 2026) : de près, on ne voyait qu'un bout de chaque zone.
    renderer.setWide(mode === 'camp' && (habitatTrial.inside || habitatTrial.touring || (Boolean(world.zones?.length) && inValley(player.x, player.y))), frameDt);
    renderer.lift = eruption.lift;
    renderer.dawn = habitatTrial.light;
    renderer.lit = eruption.active ? (b, camX, camY, k) => eruption.drawLit(b, camX, camY, k, time) : mode === 'camp' ? (b, camX, camY, k) => (habitatTrial.active ? habitatTrial.drawLit(b, camX, camY, k) : ghostTrial.drawLit(b, camX, camY, k, time)) : null;
    renderer.draw(world, player, [...team, ...others, ...wild, ...shop.npcs, ...merchant.npcs, ...landing.npcs, ...spring.npcs, ...altar.npcs, ...dojo.npcs, ...pension.npcs, ...residents.npcs, ...campers(), ...flock.npcs, ...cave.npcs, ...eruption.npcs, ...dojoTrial.npcs, ...ghostTrial.npcs, ...habitatTrial.npcs, ...visit.npcs], particles, footprints, fieldFx, combat, director, extras, opts, alpha, time, { weather: weatherNow(), particles: skyParticles });
    dialogue.update(frameDt);
    document.body.classList.toggle('talking', dialogue.open);
    document.body.classList.toggle('modal', paused());
    // Barre du Pokémon de champion en jeu (un à la fois : un par vague).
    runHud.setBoss(bossBar(), frameDt);
    const proj = renderer.projector();
    netBadge.setCamp(mode === 'camp');
    fx.placeNumbers(proj);
    director.placeLabels(proj);
    shop.placeLabels(proj);
    merchant.placeLabels(proj);
    landing.placeLabels(proj);
    spring.placeLabels(proj);
    altar.placeLabels(proj);
    dojo.placeLabels(proj);
    pension.placeLabels(proj);
    // La bulle du champion, au-dessus de sa tête (basculée seulement quand il le faut).
    trainerBubbleT -= frameDt;
    const say = Boolean(trainer) && trainerBubbleT > 0 && mode === 'run';
    if (trainerBubble.classList.contains('open') !== say) trainerBubble.classList.toggle('open', say);
    if (say && trainer) {
      const at = proj.toCss(trainer.x, trainer.y - 2.3);
      trainerBubble.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
    }
    residents.placeLabels(proj);
    cave.placeLabels(proj);
    camp.placeLabels(proj);
    hud.setMega(megaReady() ? 'ready' : megaFrom.has(player) ? 'on' : null);
    hud.setEvo(canTowerEvolve(player) ? player.towerEvo : null);
    hud.setPotions(templeRun && mode === 'run' ? { n: towerPotions, max: TOWER_POTIONS_MAX, wait: potionWait } : null);
    hud.update(frameDt, player, combat, wild, proj, time, team);
    // L'équipe à gauche, au Repaire aussi (retour de test) : les cartes de ceux qui partiront, tenues à jour.
    if (mode === 'camp') refreshCampTeam();
    else hud.setCampTeam(null);
    document.body.classList.toggle('net-on', mode === 'camp' && net.active);
    // Au Repaire, le stock (ressources, Éclats) à côté des Baies ; en run, les Rappels de toute l'équipe à côté des ₽.
    runHud.setStock(mode === 'camp' ? save : null);
    runHud.setRevives(mode === 'run' && level(save, 'revives') > 0 ? revives : null);
    // Au Repaire, les places : combien de Pokémon il loge sur combien, et ceux qui attendent qu'on
    // leur parle (retour de test : « avoir un moyen de voir combien t'as de place dans ton hub »).
    if (mode === 'camp') runHud.update(frameDt, hostCamp ? REPAIRE.name : eruption.inside ? 'L’Éruption' : dojoTrial.inside ? 'Le dojo' : ghostTrial.inside ? 'L’Envers' : habitatTrial.inside && habitatTrial.playing ? TRIAL_SHEETS[habitatTrial.playing].title : (visit.inside ?? campPlaces()), save.baies, Math.max(eruption.fade, dojoTrial.fade, ghostTrial.fade, habitatTrial.fade, visit.fade, departing ? Math.max(0, Math.min(1, (departing.t - 0.55 * DEPART_TIME) / (0.45 * DEPART_TIME))) : 0), 'Baies');
    else runHud.update(frameDt, placeName(), run.money, Math.max(director.fade, cave.fade, camp.fade));
    if (frameDt > 0) fps += (1 / frameDt - fps) * 0.05;
    const name = player.info?.name ?? '…';
    panel.setStatus(
      `${mode === 'camp' ? `Repaire · ${save.baies} Baies · prochaine run ${opts.seed} · ` : ''}Run ${run.seed} · salle ${run.room + 1}/${run.acts * ROOMS_PER_ACT} · ${BIOMES[run.biome].name}${world.townStyle ? ` « ${world.townStyle} »` : ''} · ${name} · vue ${renderer.viewW}×${renderer.viewH} px (${(renderer.viewW / TILE).toFixed(1)}×${(renderer.viewH / TILE).toFixed(1)} cases) · ×${renderer.scale} · ${Math.round(fps)} i/s`,
    );
  }, () => net.active);

  // Objet de debug, uniquement derrière ?debug (pas de globale sinon).
  if (DEBUG) {
    Object.assign(window, {
      pokhades: {
        get world() {
          return world;
        },
        get player() {
          return player;
        },
        get team() {
          return team;
        },
        get wild() {
          return wild;
        },
        get run() {
          return run;
        },
        director,
        shop,
        landing,
        altar,
        cave,
        pension,
        dojo,
        spring,
        residents,
        get trainer() {
          return trainer;
        },
        camp,
        eruption,
        dojoTrial,
        ghostTrial,
        habitatTrial,
        railway,
        visit,
        mining,
        dug: (found: string[]) => dug(found),
        /** Jeu en ligne : la scène reçue (invité), le décor de la salle (hôte), la session. */
        netDebug: () => ({ scene: hostScene, extras: runExtras().length, net, field }),
        /** Jeu en ligne, pour les tests à deux onglets (deux origines : deux sauvegardes) : héberger, rejoindre, partir. */
        netHost: async () => {
          await net.host(await myLoadout());
          return net.code;
        },
        netJoin: async (code: string) => net.join(code, await myLoadout()),
        netStart: () => campCtx.online.start(),
        get me() {
          return me;
        },
        campScreen,
        /** Parle au gardien d'un poste du Repaire (ouvre son écran) : captures des notes de version (scripts/shoot.mjs). */
        talk: (station: Station) => talkTo(station),
        /**
         * Fait apparaître un sauvage de cette espèce près du joueur (dx, dy en cases) : les captures des
         * notes de version montrent ainsi une nouvelle espèce dans son biome (scripts/shoot.mjs).
         */
        spawn: (id: number, level = 12, dx = 3, dy = 0, shiny?: boolean) => spawnEnemy(id, level, player.x + dx, player.y + dy, 'wild', shiny),
        /** Ouvre l'écran Compte (captures). */
        account: () => accountScreen.show(() => input.flush()),
        save,
        enterCamp,
        newRun,
        get mode() {
          return mode;
        },
        renderer,
        combat,
        /** La visée dans toutes les runs, pas seulement dans la tour (essais, banc d'équilibrage). */
        get aimAll() {
          return aimAll;
        },
        set aimAll(on: boolean) {
          aimAll = on;
        },
        hazards,
        opts,
        /** Lance le départ en run (ralenti et halo), comme en passant l'arche. */
        startDeparture,
        /** Les écrans, pour les ouvrir à la main (vérifier la DA sans jouer une salle entière). */
        ui: { hud, runHud, rewardScreen, evolutionScreen, dialogue, bossPreview, speaker },
        /** Saute à une salle de la run (0 à 27), PV et dons conservés ; `special` : en faire une salle spéciale. */
        goto: (room: number, special: Run['special'] = null) => {
          run.room = room;
          run.special = special;
          loadRoom(false);
        },
        /** Méga-évolution du Pokémon joué (touche F), et si elle est possible. */
        mega: () => {
          const ready = megaReady();
          megaEvolve();
          return ready;
        },
        /** Avance la simulation de n pas de 1/60 s, même onglet masqué (tests automatisés). */

        step: (n: number) => {
          for (let i = 0; i < n; i++) update(STEP);
          drawFrame(STEP);
        },
      },
    });
    // Banc d'équilibrage (src/debug/balance.ts) : `pokhades.balance.fight` / `.series`. Chargé à part,
    // et seulement en dev : `import.meta.env.DEV` vaut false au build, le module ne part pas en ligne.
    if (import.meta.env.DEV) {
      void import('./debug/balance').then(({ installBalance }) => {
        const P = (window as unknown as { pokhades: Parameters<typeof installBalance>[0] & { balance?: unknown } }).pokhades;
        P.balance = installBalance(P);
      });
    }
  }
}

boot().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `Erreur : ${err instanceof Error ? err.message : String(err)}`;
});
