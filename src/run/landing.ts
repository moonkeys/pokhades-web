import { sfx } from '../audio/audio';
import { loadImage, loadInfo, loadSheet } from '../assets/pmd';
import { ISLAND_NPCS } from '../data/species';
import { Actor } from '../entities/actor';
import type { InputSample } from '../input/input';
import type { CombatFx, Projector } from '../render/combatfx';
import type { WorldMap } from '../world/generate';
import { CAVE, PROPS, TILE, type SpriteDef } from '../world/tiles';
import { TOWER_ITEMS, TOWER_ITEM_PICKS, type TowerItem, type TowerItemId } from '../meta/temple';
import { promptHtml } from '../net/prompthtml';
import { typePill } from '../ui/hud';

// Le palier de la tour du temple (retour du 7 décembre 2026, après un premier essai où les objets
// se choisissaient sur un écran de cartes) : « quand on finit un étage, je veux que Roigada
// apparaisse avec un pouf, avec de la fumée, genre "t'as réussi", et il fait un petit texte en
// bulle quand tu te rapproches, et il te propose des objets qui sont en flottant. Plutôt qu'avoir
// un menu comme ça, c'est moins vivant. Et après, tu te déplaces et tu montes l'escalier. » Et :
// « faut faire un truc pour pas que la personne monte l'escalier pendant les vagues, seulement à
// la fin : l'escalier détruit, ou bloqué ».
//
// Donc, comme Miaouss le marchand ambulant (run/merchant.ts) : pendant les vagues, un éboulis
// bouche le pied de l'escalier. L'étage vaincu, Roigada surgit dans un nuage au centre de l'étage
// (sur l'emblème Poké Ball), six objets flottent en éventail devant lui ; on s'approche d'un
// objet, sa fiche s'affiche, [E] le prend (pour toute l'équipe). Le troisième pris, les autres
// s'évanouissent, Roigada soulève l'éboulis par la pensée, et l'escalier s'ouvre
// (RoomDirector.openStairs) : on le gravit à pied.
// En ligne : l'hôte tient le palier, les invités prennent aussi (main.ts, asGuest).
//
// Les recrues (retour du 7 décembre 2026 : « on commence solo, et après on recrute au fur et à
// mesure parmi les gens de notre équipe. On choisit au fur et à mesure qui nous rejoint ») : on
// entre dans la tour avec son seul meneur. À chaque palier, jusqu'à trois Pokémon de l'équipe du
// Repaire pas encore montés sortent de leur Poké Ball derrière Roigada ; on s'approche de l'un,
// sa fiche s'affiche, [E] le prend dans l'équipe, les autres rentrent. L'escalier ne s'ouvre
// qu'une fois les trois objets pris ET la recrue choisie (sauf s'il n'y a plus personne à
// recruter, ou en ligne, où chaque joueur a déjà son Pokémon).

/** Portée d'un objet flottant (ils sont espacés d'environ une case et demie : le plus proche l'emporte). */
const REACH = 0.95;
/** Distance à laquelle Roigada interpelle l'équipe. */
const TALK = 4.2;
/** Durée de la levée de l'éboulis, et décalage d'une pierre à l'autre (s). */
const LIFT = 0.9;
const LIFT_STEP = 0.12;

/** Portée d'une recrue (ils sont à trois cases et plus les uns des autres). */
const REACH_MON = 1.2;
/**
 * Les recrues, derrière Roigada (relatif à lui, en cases) : à gauche, au fond, à droite. Celle du
 * fond est plus haut que sa bulle : à -2,7 cases, la bulle la cachait.
 */
const RECRUIT_AT: readonly [number, number][] = [
  [-3.6, -1.3],
  [0, -5],
  [3.6, -1.3],
];

const GREET = 'Joli travail ! L’étage est à toi. Prends trois de mes trouvailles, pas une de plus : la tour ne se monte pas les poches pleines.';
const GREET_RECRUIT = 'Joli travail ! Trois de mes trouvailles, pas une de plus. Et derrière moi, les tiens attendent : un seul monte avec toi.';
const LEFT = ['', 'Et une dernière. Choisis bien.', 'Bon choix. Encore deux.'];
const PICK = 'Et maintenant : qui monte avec toi ?';
const DONE = 'L’escalier est libre. Monte, je t’attends là-haut.';

interface Offer {
  item: TowerItem;
  x: number;
  y: number;
  /** Apparition (0 → 1), en décalé d'un objet à l'autre. */
  born: number;
  /** 0 : là ; > 0 : pris (il monte et s'efface) ou évanoui (`gone`). */
  used: number;
  gone: boolean;
  phase: number;
}

/** Une pierre de l'éboulis : son dessin, son pied (cases), et sa levée (0 : posée ; 1 : partie). */
interface Stone {
  sprite: SpriteDef;
  x: number;
  y: number;
  lift: number;
  delay: number;
}

export interface LandingHost {
  message(text: string): void;
  /** Un objet pris : ses effets sur l'équipe (main.ts). */
  take(item: TowerItem): void;
  /** Les trois objets pris, l'éboulis levé : l'escalier s'ouvre. */
  done(): void;
  /** Les objets déjà pris aux paliers d'avant pendant cet essai (ils se cumulent). */
  had(): readonly TowerItemId[];
  /** Ceux de l'équipe du Repaire qui peuvent rejoindre (prêts, PV pleins) ; vide si personne. */
  recruitOffer(): Actor[];
  /** Celui-là rejoint l'équipe (main.ts : objets déjà pris, vagues suivantes plus fournies). */
  recruit(m: Actor): void;
}

interface Recruit {
  actor: Actor;
  /** Sortie de sa Poké Ball : < 0, pas encore. */
  born: number;
}

export class TowerLanding {
  /** Une salle de la tour avec un escalier (pas le hall de Lugia, le dernier étage). */
  active = false;
  readonly npcs: Actor[] = [];
  private stones: Stone[] = [];
  /** L'éboulis est en train de se lever (Roigada l'emporte), ou parti. */
  private lifting = -1;
  private offers: Offer[] = [];
  private near: Offer | null = null;
  private roigada: Actor | null = null;
  private taken = 0;
  private recruits: Recruit[] = [];
  private nearMon: Recruit | null = null;
  /** La recrue de ce palier est choisie (ou il n'y avait personne). */
  private picked = true;
  private greeted = false;
  private opened = false;
  private bubbleT = 0;
  private at = { x: 0, y: 0 };
  /** Le centre de l'étage, sur l'emblème Poké Ball (world/arena.ts) : là où Roigada apparaît. */
  private hub = { x: 0, y: 0 };
  private readonly icons = new Map<string, HTMLImageElement>();
  private readonly prompt: HTMLElement;
  private readonly bubble: HTMLElement;
  private readonly layer: HTMLElement;

  constructor(
    parent: HTMLElement,
    private readonly fx: CombatFx,
    private readonly atlas: CanvasImageSource,
    private readonly host: LandingHost,
  ) {
    this.layer = document.createElement('div');
    this.layer.className = 'room-labels';
    this.bubble = document.createElement('div');
    this.bubble.className = 'room-label shop-bubble';
    this.layer.append(this.bubble);
    this.prompt = document.createElement('div');
    this.prompt.className = 'shop-prompt da-paper';
    this.prompt.hidden = true;
    parent.append(this.layer, this.prompt);
    for (const it of TOWER_ITEMS) {
      void loadImage(`/game/assets/essentials/items/${it.icon}.png`).then((img) => this.icons.set(it.icon, img), () => {});
    }
  }

  clear(): void {
    this.active = false;
    this.stones = [];
    this.lifting = -1;
    this.offers = [];
    this.near = null;
    this.roigada = null;
    this.npcs.length = 0;
    this.taken = 0;
    this.recruits = [];
    this.nearMon = null;
    this.picked = true;
    this.greeted = false;
    this.opened = false;
    this.bubbleT = 0;
    this.prompt.hidden = true;
    this.prompt.dataset.key = '';
    this.bubble.classList.remove('open');
  }

  /** Masque l'invite et la bulle (grotte, Repaire) sans rien oublier de la salle. */
  hide(): void {
    this.near = null;
    this.nearMon = null;
    this.prompt.hidden = true;
    this.prompt.dataset.key = '';
    this.bubble.classList.remove('open');
  }

  /**
   * Une salle de la tour qui s'ouvre : l'éboulis au pied de l'escalier (rien au hall de Lugia, qui
   * n'en a pas). Les marches sont déjà bloquées (world/arena.ts, decorateTemple) : l'éboulis dit
   * pourquoi on ne peut pas monter avant la fin de l'étage.
   */
  start(world: WorldMap): void {
    this.clear();
    const c = world.climb;
    if (!c) return;
    this.active = true;
    this.at = { x: c.x, y: c.y };
    this.hub = { ...world.hub };
    // Des rochers bruns (pas les moussus, CAVE.rocks[2] et PROPS.boulder[1]) et des cailloux de terre.
    const [big, mid] = CAVE.rocks;
    const wide = PROPS.boulder[0];
    const [peb, chip] = PROPS.rockSmall;
    // Pied (en cases) relatif au pied de l'escalier (le bord nord de la salle) : deux gros blocs sur
    // les premières marches, d'autres plus haut, des cailloux roulés jusque sur les dalles.
    const pieces: [SpriteDef, number, number][] = [
      [mid, -0.5, -2.2],
      [chip, 0.9, -2.7],
      [peb, -1.0, -1.4],
      [mid, 0.7, -1.1],
      [big, -0.7, -0.05],
      [wide, 0.9, -0.1],
      [chip, -1.9, 0.3],
      [peb, 0.1, 0.45],
      [chip, 2.0, 0.35],
    ];
    this.stones = pieces.map(([sprite, dx, dy], i) => ({ sprite, x: c.x + dx, y: c.y + dy, lift: 0, delay: i * LIFT_STEP }));
  }

  /** L'étage vaincu : Roigada surgit devant l'escalier dans un nuage, les objets apparaissent en arc devant lui. */
  arrive(offer: readonly TowerItem[]): void {
    if (!this.active || this.roigada) return;
    // Au centre de l'étage, debout sur l'emblème Poké Ball (retour du 7 décembre 2026 : « Roigada et
    // ses objets, il faudrait que ce soit au centre de la tour »).
    const x = this.hub.x;
    const y = this.hub.y + 0.3;
    const actor = new Actor(ISLAND_NPCS.hermits[0], x, y);
    actor.dir = 0;
    void loadInfo(actor.speciesId).then((i) => (actor.info = i));
    void loadSheet(actor.speciesId, ['Idle']).then((sh) => {
      actor.sheet = sh;
      actor.setPose(['Idle']);
    });
    this.roigada = actor;
    this.npcs.push(actor);
    this.fx.poof(x, y);
    this.fx.poof(x - 0.5, y + 0.2);
    this.fx.poof(x + 0.5, y + 0.1);
    sfx('flee');
    // En éventail devant lui (le bas d'un cercle) : ses bulles au-dessus ne couvrent aucun objet.
    const n = offer.length;
    this.offers = offer.map((item, i) => {
      const a = Math.PI * (0.06 + (0.88 * i) / Math.max(1, n - 1));
      return { item, x: x - Math.cos(a) * 2.7, y: y + 0.1 + Math.sin(a) * 1.9, born: -0.5 - i * 0.12, used: 0, gone: false, phase: i * 1.1 };
    });
    // Derrière lui, ceux de l'équipe qui peuvent monter, chacun sorti de sa Poké Ball.
    this.recruits = this.host.recruitOffer().map((m, i) => {
      const [dx, dy] = RECRUIT_AT[i % RECRUIT_AT.length];
      m.x = m.prevX = x + dx;
      m.y = m.prevY = y + dy;
      m.dir = 0;
      return { actor: m, born: -1.1 - i * 0.25 };
    });
    this.picked = this.recruits.length === 0;
    this.host.message(this.picked ? 'Roigada t’attend au centre de l’étage' : 'Roigada t’attend au centre de l’étage, avec des renforts');
  }

  update(dt: number, input: InputSample, player: Actor): void {
    if (!this.active) return;
    // Les objets apparaissent un à un, chacun dans son petit nuage.
    for (const o of this.offers) {
      const was = o.born;
      o.born = Math.min(1, o.born + dt / 0.3);
      if (was < 0 && o.born >= 0) this.fx.poof(o.x, o.y);
      if (o.used > 0) o.used = Math.min(2, o.used + dt / 0.45);
    }
    for (const c of this.recruits) {
      const was = c.born;
      c.born += dt;
      if (was < 0 && c.born >= 0) {
        this.fx.ballSend(c.actor.x, c.actor.y);
        this.npcs.push(c.actor);
      }
    }
    if (this.lifting >= 0) this.updateLift(dt);
    this.bubbleT -= dt;
    const r = this.roigada;
    if (r && !this.greeted && Math.hypot(player.x - r.x, player.y - r.y) < TALK) {
      this.greeted = true;
      this.say(this.picked ? GREET : GREET_RECRUIT, 6.5);
    }
    this.bubble.classList.toggle('open', this.bubbleT > 0);

    let best: Offer | null = null;
    let bestD = REACH;
    for (const o of this.offers) {
      if (o.used > 0 || o.born < 1) continue;
      const d = Math.hypot(player.x - o.x, player.y - o.y);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    // Une recrue tout près l'emporte sur les objets (ils ne sont pas du même côté de Roigada).
    let mon: Recruit | null = null;
    let monD = REACH_MON;
    if (!this.picked) {
      for (const c of this.recruits) {
        if (c.born < 0.3) continue;
        const d = Math.hypot(player.x - c.actor.x, player.y - c.actor.y);
        if (d < monD) {
          mon = c;
          monD = d;
        }
      }
    }
    this.nearMon = mon;
    this.near = mon ? null : best;
    this.renderPrompt();
    if (input.interact && mon) this.enlist(mon);
    else if (input.interact && best) this.take(best);
  }

  /** Il rejoint l'équipe ; les autres rentrent dans leur Poké Ball. */
  private enlist(c: Recruit): void {
    this.picked = true;
    this.nearMon = null;
    for (const o of this.recruits) {
      const i = this.npcs.indexOf(o.actor);
      if (i >= 0) this.npcs.splice(i, 1);
      if (o !== c && o.born >= 0) this.fx.poof(o.actor.x, o.actor.y);
    }
    this.recruits = [];
    sfx('pkmnGet', -4);
    this.fx.attackAnim('fx_boost', c.actor.x, c.actor.y);
    this.host.recruit(c.actor);
    const left = TOWER_ITEM_PICKS - this.taken;
    if (left > 0) this.say(`${c.actor.pokemon?.name ?? 'Il'} monte avec toi. Reste ${left === 1 ? 'une trouvaille' : `${left} trouvailles`} à prendre.`, 3.2);
    else this.open();
  }

  private take(o: Offer): void {
    o.used = 0.01;
    this.taken++;
    sfx('pkmnGet', -4);
    this.fx.attackAnim('fx_boost', o.x, o.y);
    this.host.take(o.item);
    const left = TOWER_ITEM_PICKS - this.taken;
    if (left > 0) {
      this.say(LEFT[left] ?? '', 2.6);
      return;
    }
    // Le troisième : les autres s'évanouissent.
    for (const r of this.offers) {
      if (r.used > 0) continue;
      r.used = 0.01;
      r.gone = true;
      this.fx.poof(r.x, r.y);
    }
    if (this.picked) this.open();
    else this.say(PICK, 4);
  }

  /** Trois objets pris, la recrue choisie : Roigada lève l'éboulis. */
  private open(): void {
    if (this.lifting >= 0) return;
    this.say(DONE, 4.5);
    this.lifting = 0;
    const g = this.roigada;
    if (g) this.fx.attackAnim('psychic', g.x, g.y);
    this.fx.attackAnim('psychic', this.at.x, this.at.y - 1);
  }

  /** L'éboulis s'élève pierre après pierre, se dissout dans un nuage ; la dernière partie, l'escalier s'ouvre. */
  private updateLift(dt: number): void {
    this.lifting += dt;
    let all = true;
    for (const s of this.stones) {
      const was = s.lift;
      s.lift = Math.max(0, Math.min(1, (this.lifting - 0.35 - s.delay) / LIFT));
      if (was < 1 && s.lift >= 1) this.fx.poof(s.x, s.y - 1);
      if (was === 0 && s.lift > 0 && s.delay === 0) sfx('rockSmash');
      if (s.lift < 1) all = false;
    }
    if (all && !this.opened) {
      this.opened = true;
      this.stones = [];
      this.host.done();
    }
  }

  private say(text: string, t: number): void {
    if (!text) return;
    this.bubble.textContent = text;
    this.bubbleT = t;
  }

  /** L'invite [E] telle qu'elle s'affiche (HTML), vide si elle est masquée : envoyée aux invités en ligne (main.ts). */
  promptHtml(): string {
    return promptHtml(this.prompt);
  }

  private renderPrompt(): void {
    if (this.nearMon) return this.renderRecruit(this.nearMon.actor);
    const o = this.near;
    if (!o) {
      this.prompt.hidden = true;
      this.prompt.dataset.key = '';
      return;
    }
    const left = TOWER_ITEM_PICKS - this.taken;
    const had = this.host.had().filter((id) => id === o.item.id).length;
    const key = `${o.item.id}|${left}|${had}`;
    if (this.prompt.dataset.key === key && !this.prompt.hidden) return;
    this.prompt.dataset.key = key;
    const el = (cls: string, text: string) => Object.assign(document.createElement('div'), { className: cls, textContent: text });
    const icon = document.createElement('canvas');
    icon.width = icon.height = 48;
    const img = this.icons.get(o.item.icon);
    if (img) icon.getContext('2d')!.drawImage(img, 0, 0);
    const note = `Pour toute l’équipe · encore ${left} à prendre${had ? ` · déjà ×${had}` : ''}`;
    // Un objet à double tranchant dit sa contrepartie en rouge, sous sa description.
    const cost = o.item.drawback ? [el('shop-drawback', `Contrepartie : ${o.item.drawback}`)] : [];
    this.prompt.replaceChildren(icon, el('shop-name', o.item.name), el('da-stamp shop-cost', o.item.value), el('shop-desc', o.item.desc), ...cost, el('shop-note', note), el('shop-buy', '✔ Prendre [E]'));
    this.prompt.classList.remove('refused');
    this.prompt.hidden = false;
  }

  /** La fiche d'une recrue, comme celle d'un mercenaire (run/shop.ts) : illustration, niveau, types, statistiques, attaques. */
  private renderRecruit(a: Actor): void {
    const mon = a.pokemon;
    if (!mon) return;
    const key = `mon|${a.baseId}|${mon.movesVersion}`;
    if (this.prompt.dataset.key === key && !this.prompt.hidden) return;
    this.prompt.dataset.key = key;
    const el = (tag: string, cls: string, parent: HTMLElement, text?: string) => {
      const e = document.createElement(tag);
      e.className = cls;
      if (text !== undefined) e.textContent = text;
      parent.append(e);
      return e;
    };
    this.prompt.replaceChildren();
    const card = el('div', 'merc-card', this.prompt);
    const art = el('img', 'merc-art', card) as HTMLImageElement;
    art.src = `/game/artwork/${mon.id}.png`;
    art.alt = '';
    const head = el('div', 'merc-head', card);
    el('div', 'shop-name', head, mon.name);
    const sub = el('div', 'merc-sub', head, 'De ton équipe');
    for (const t of mon.types) typePill(t, sub);
    el('div', 'da-stamp shop-cost', card, `N.${mon.level}`);
    const stats = el('div', 'merc-stats', card);
    for (const [label, v] of [
      ['PV', mon.maxHp],
      ['ATT', mon.attack],
      ['DÉF', mon.defense],
      ['ATT.S', mon.spAttack],
      ['DÉF.S', mon.spDefense],
      ['VIT', mon.speed],
    ] as const) {
      const c = el('span', '', stats);
      el('small', '', c, label);
      c.append(String(Math.round(v)));
    }
    const moves = el('div', 'merc-moves', card);
    for (const mv of mon.moves) {
      const row = el('div', '', moves);
      el('b', '', row, mv.name);
      typePill(mv.type, row);
      el('small', '', row, mv.power > 0 ? `${mv.damageClass === 'special' ? 'Spéciale' : 'Physique'} · ${mv.power}` : 'Statut');
    }
    el('div', 'shop-note', card, 'Il monte avec toi jusqu’au sommet, avec les objets déjà pris. Un seul par palier : les autres attendront.');
    el('div', 'shop-buy', card, '✔ Il monte avec moi [E]');
    this.prompt.classList.remove('refused');
    this.prompt.hidden = false;
  }

  /** L'éboulis et les objets flottants, triés avec les Pokémon par leur ligne de sol. */
  extras(time: number): { y: number; draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void }[] {
    if (!this.active) return [];
    const stones = this.stones
      .filter((s) => s.lift < 1)
      .map((s) => ({
        // Celles posées sur les marches se trient devant l'escalier (sinon il les recouvre).
        y: Math.max(s.y, this.at.y) * TILE + s.y * 0.01,
        draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => {
          const [sx, sy, sw, sh] = s.sprite.rect;
          const px = Math.round((s.x * TILE - camX) * k);
          const foot = Math.round((s.y * TILE - camY) * k);
          // Soulevée par la pensée : elle monte en tremblant, nimbée de rose, et s'efface.
          const up = s.lift * s.lift * 28 * k;
          const shake = s.lift > 0 ? Math.round(Math.sin(time * 60 + s.delay * 9) * k) : 0;
          if (s.lift > 0) {
            b.fillStyle = `rgba(20,12,4,${0.3 * (1 - s.lift)})`;
            b.beginPath();
            b.ellipse(px, foot, (sw / 2) * k * 0.8, 2 * k, 0, 0, Math.PI * 2);
            b.fill();
          }
          b.globalAlpha = 1 - Math.max(0, s.lift - 0.5) * 2;
          b.drawImage(this.atlas, sx, sy, sw, sh, px - Math.round((sw / 2) * k) + shake, foot - s.sprite.foot * k - up, sw * k, sh * k);
          if (s.lift > 0) {
            b.globalCompositeOperation = 'lighter';
            b.globalAlpha = 0.45 * Math.sin(Math.PI * s.lift);
            b.fillStyle = '#ff7ad9';
            b.beginPath();
            b.ellipse(px, foot - (sh / 2) * k - up, (sw / 2 + 3) * k, (sh / 2 + 3) * k, 0, 0, Math.PI * 2);
            b.fill();
            b.globalCompositeOperation = 'source-over';
          }
          b.globalAlpha = 1;
        },
      }));
    const items = this.offers
      .filter((o) => o.born > 0 && o.used < 1)
      .map((o) => ({
        y: o.y * TILE,
        draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => {
          const img = this.icons.get(o.item.icon);
          if (!img) return;
          const cx = Math.round((o.x * TILE - camX) * k);
          const ground = Math.round((o.y * TILE - camY) * k);
          const wave = Math.sin(time * 2.2 + o.phase);
          // Pris, il monte vers l'équipe ; évanoui, il ne monte pas (le nuage le cache).
          const lift = Math.round((wave * 1.5 + 10 + (o.gone ? 0 : o.used * 14)) * k);
          b.fillStyle = 'rgba(20,12,4,0.35)';
          b.beginPath();
          b.ellipse(cx, ground, (5 - wave) * k, 1.5 * k, 0, 0, Math.PI * 2);
          b.fill();
          // Une lueur douce de la tour sous chacun : on les voit dans la pénombre de l'étage.
          b.globalCompositeOperation = 'lighter';
          b.globalAlpha = 0.35 * o.born * (1 - Math.min(1, o.used));
          const g = b.createRadialGradient(cx, ground - lift - 11 * k, 0, cx, ground - lift - 11 * k, 16 * k);
          g.addColorStop(0, '#9fc4e8');
          g.addColorStop(1, 'rgba(159,196,232,0)');
          b.fillStyle = g;
          b.fillRect(cx - 16 * k, ground - lift - 27 * k, 32 * k, 32 * k);
          b.globalCompositeOperation = 'source-over';
          b.globalAlpha = Math.max(0, Math.min(o.born, 1 - o.used));
          // L'objet devant lequel on se tient grossit : c'est lui que [E] prend.
          const size = Math.round((o === this.near ? 28 : 22) * k * (0.6 + 0.4 * o.born));
          b.drawImage(img, cx - size / 2, ground - lift - size, size, size);
          b.globalAlpha = 1;
        },
      }));
    // L'escalier, sous tout le reste : il est hors de la salle, rien ne s'y tient que qui le gravit.
    const steps = { y: -1, draw: (b: CanvasRenderingContext2D, camX: number, camY: number, k: number) => this.drawSteps(b, camX, camY, k) };
    return [steps, ...stones, ...items];
  }

  /**
   * L'escalier vers l'étage d'au-dessus (retour du 7 décembre 2026 : « des escaliers classiques, à
   * l'extérieur de la map, qui montent vers l'étage suivant ») : trois cases de large, du bord nord
   * de la salle au bord de la carte. Des marches de pierre grise (la teinte de TOWER.stairsPalette),
   * giron clair, nez éclairé, contremarche sombre, entre deux joues ; elles se perdent dans le noir
   * en montant.
   */
  private drawSteps(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const STEP = 8;
    const x0 = (this.at.x - 1.5) * TILE;
    const w = 3 * TILE;
    const foot = this.at.y * TILE;
    const r = (x: number, y: number, ww: number, hh: number, c: string) => {
      b.fillStyle = c;
      b.fillRect(Math.round((x - camX) * k), Math.round((y - camY) * k), Math.round(ww * k), Math.round(hh * k));
    };
    for (let y = foot - STEP; y > -STEP; y -= STEP) {
      r(x0, y, w, 4, '#a4a2ac');
      r(x0, y, w, 1, '#d4d2d8');
      r(x0, y + 4, w, 3, '#6c6a76');
      r(x0, y + 7, w, 1, '#3c3a44');
    }
    // Les joues, de part et d'autre, et le seuil sur le dallage.
    for (const x of [x0 - 5, x0 + w]) {
      r(x, 0, 5, foot, '#3c3a44');
      r(x + 1, 0, 3, foot, '#56545e');
    }
    r(x0 - 5, foot - 1, w + 10, 2, '#2a2830');
    // Le haut se perd dans le noir : l'étage d'au-dessus, qu'on ne voit pas.
    const top = Math.round((0 - camY) * k);
    const bottom = Math.round((foot - 10 - camY) * k);
    const g = b.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = g;
    b.fillRect(Math.round((x0 - 5 - camX) * k), top, Math.round((w + 10) * k), bottom - top);
  }

  placeLabels(proj: Projector): void {
    const m = this.roigada;
    if (!this.active || !m) return;
    const head = m.sheet ? (m.sheet.footRow + 1 - m.sheet.topRow) / 16 : 1.4;
    const p = proj.toCss(m.x, m.y - head - 0.4);
    this.bubble.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
  }
}
