import { moveSfx, sfx } from '../audio/audio';
import { loadImage } from '../assets/pmd';
import { MOVE_SHEETS, TYPE_SHEETS } from '../data/attackanims';
import { styleOf } from '../data/movestyles';
import { MoveFx } from './movefx';
import { TILE } from '../world/tiles';
import type { AreaShape } from '../combat/combat';

// Retour visuel du combat, repris de CombatVFX.gd et AttackAnim.gd : impacts
// et étincelles à la couleur du type, nuage de K.O., planches d'attaque
// d'Essentials, marques au sol des attaques spéciales et zones des champions,
// chiffres de dégâts.
//
// Positions en cases (comme les acteurs), avec une hauteur `h` en cases
// au-dessus du sol : vu de dessus, elle remonte simplement à l'écran.
// Les chiffres de dégâts sont des éléments HTML posés sur le canvas : un
// texte de 8 px dans un tampon de 270 px de haut serait illisible.

/** CombatVFX.TYPE_COLORS : couleur d'impact par type (repli : blanc chaud). */
const TYPE_COLORS: Record<string, string> = {
  fire: '#ff8c33', water: '#59a6ff', grass: '#80e566', electric: '#ffe640', ice: '#a6e5ff',
  fighting: '#e5664d', poison: '#b86bd9', ground: '#d9ad66', flying: '#b8ccf2', psychic: '#ff73b8',
  bug: '#b3d14d', rock: '#c7ad73', ghost: '#8c73cc', dragon: '#738cf2', dark: '#8c7a8c',
  steel: '#bfcce0', fairy: '#ffb3e0', normal: '#fff2c7',
};

/** Durée de la gerbe d'un chromatique (s). */
const SHINY_BURST = 1.2;

/**
 * Une étoile à quatre branches (l'éclat des chromatiques), centrée en (cx, cy), de rayon `r` px de
 * tampon : deux losanges fins croisés, posés sur un liseré doré un peu plus grand (`edge`) — en
 * blanc seul, elle disparaissait sur l'herbe claire ou la neige. Dessinée en mode normal.
 */
export function drawStar(b: CanvasRenderingContext2D, cx: number, cy: number, r: number, alpha: number, color: string, edge = '#e8a020'): void {
  if (r < 0.5 || alpha <= 0) return;
  const diamond = (rr: number, w: number) => {
    b.moveTo(cx, cy - rr);
    b.lineTo(cx + w, cy);
    b.lineTo(cx, cy + rr);
    b.lineTo(cx - w, cy);
    b.closePath();
    b.moveTo(cx - rr, cy);
    b.lineTo(cx, cy - w);
    b.lineTo(cx + rr, cy);
    b.lineTo(cx, cy + w);
    b.closePath();
  };
  const w = Math.max(0.6, r * 0.28);
  b.globalAlpha = Math.min(1, alpha);
  if (edge) {
    b.fillStyle = edge;
    b.beginPath();
    diamond(r + Math.max(1, r * 0.3), w + Math.max(0.8, r * 0.18));
    b.fill();
  }
  b.fillStyle = color;
  b.beginPath();
  diamond(r, w);
  b.fill();
  b.globalAlpha = 1;
}

export function typeColor(type: string): string {
  return TYPE_COLORS[type] ?? TYPE_COLORS.normal;
}

/** Case d'Essentials (192 px) ramenée à 2,6 cases de large, comme AttackAnim.WORLD_SIZE. */
const CELL = 192;
const ANIM_PX = Math.round(2.6 * TILE);

/** CombatVFX.spawn_damage_number : taille (font_size × pixel_size 0,01 → cases), couleur, texte. */
export type NumberKind = 'immune' | 'super' | 'weak' | 'player' | 'heal' | 'crit' | 'dodge' | 'normal' | 'buff' | 'debuff';
const NUMBER_STYLE: Record<NumberKind, { size: number; color: string; text?: string; bang?: boolean }> = {
  immune: { size: 40, color: '#999aa6', text: '∅' },
  super: { size: 64, color: '#ff9e1f', bang: true },
  weak: { size: 40, color: '#b8b8b8' },
  player: { size: 52, color: '#ff4d40' },
  heal: { size: 46, color: '#59f273', text: '+PV' },
  crit: { size: 60, color: '#ffd933', bang: true },
  dodge: { size: 44, color: '#8cd9ff', text: 'ESQUIVE !' },
  normal: { size: 50, color: '#faf2e0' },
  // Hausse ou baisse de stat : doré comme les étiquettes de buff du jeu, bleu pour une baisse.
  buff: { size: 40, color: '#ffd959' },
  debuff: { size: 40, color: '#7fb8ff' },
};

/** CombatVFX.kind_from_multiplier */
export function kindFromMultiplier(mult: number): NumberKind {
  if (mult <= 0.01) return 'immune';
  if (mult > 1.01) return 'super';
  if (mult < 0.99) return 'weak';
  return 'normal';
}

interface Impact {
  x: number;
  y: number;
  h: number;
  color: string;
  t: number;
  small: boolean;
}
interface Spark {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  t: number;
  color: string;
}
interface Poof {
  x: number;
  y: number;
  t: number;
  seed: number;
}
interface PlayingAnim {
  frames: HTMLCanvasElement[];
  fps: number;
  x: number;
  y: number;
  h: number;
  t: number;
}
interface BallSend {
  x: number;
  y: number;
  t: number;
  seed: number;
}
/** La gerbe d'étoiles d'un chromatique qui apparaît. */
interface ShinyBurst {
  x: number;
  y: number;
  h: number;
  t: number;
}
interface FloatingNumber {
  el: HTMLElement;
  x: number;
  y: number;
  h: number;
  t: number;
  size: number;
}

/** Projection monde → écran fournie par le renderer (px CSS) ; `perTile` = px CSS par case. */
export interface Projector {
  toCss(x: number, y: number): { x: number; y: number };
  perTile: number;
}

export class CombatFx {
  private impacts: Impact[] = [];
  private sparks: Spark[] = [];
  private poofs: Poof[] = [];
  private anims: PlayingAnim[] = [];
  private numbers: FloatingNumber[] = [];
  private balls: BallSend[] = [];
  private shinies: ShinyBurst[] = [];
  /** Planches d'Essentials (Graphics/Battle animations), chargées une fois. */
  private ballImg: Record<string, HTMLImageElement> = {};
  private readonly sheets = new Map<string, Promise<HTMLCanvasElement[]>>();
  private readonly layer: HTMLElement;
  /** Effets dessinés des attaques (rayons, projectiles, crocs…), render/movefx.ts. */
  private readonly moves = new MoveFx();

  constructor(parent: HTMLElement) {
    this.layer = document.createElement('div');
    this.layer.id = 'fx-layer';
    parent.append(this.layer);
    for (const f of ['ball_BEASTBALL', 'ball_BEASTBALL_open', 'ballBurst_particle', 'ballBurst_particle_s', 'ballBurst_dazzle']) {
      void loadImage(`/game/assets/essentials/battle/${f}.png`)
        .then((img) => (this.ballImg[f] = img))
        .catch(() => {});
    }
  }

  /**
   * Envoi d'un Pokémon de champion (PokeballFX.play_send) : la ball apparaît
   * sur place dans un éclat, tourne 0,55 s, puis s'ouvre dans une gerbe de
   * 8 étincelles pendant que le Pokémon se matérialise.
   */
  ballSend(x: number, y: number): void {
    this.balls.push({ x, y, t: 0, seed: Math.random() * Math.PI });
  }

  /**
   * Un chromatique apparaît (meta/shiny.ts) : comme dans les jeux, une couronne d'étoiles jaillit
   * autour de lui et tourne en s'effaçant, avec le tintement « Shiny sparkle ». `h` : hauteur du
   * corps (cases). Le son part avec la gerbe, comme celui d'une planche d'attaque : l'hôte relaie
   * l'effet à ses invités (main.ts, fxQueue), qui l'entendent donc aussi (vérifié à deux onglets
   * le 7 décembre 2026 : avant, seul l'hôte voyait la gerbe et entendait le tintement).
   */
  shinySparkle(x: number, y: number, h = 0.7): void {
    this.shinies.push({ x, y, h, t: 0 });
    sfx('shiny');
  }

  reset(): void {
    this.impacts = [];
    this.sparks = [];
    this.poofs = [];
    this.balls = [];
    this.shinies = [];
    this.anims = [];
    this.moves.reset();
    for (const n of this.numbers) n.el.remove();
    this.numbers = [];
  }

  /** CombatVFX.spawn_impact : un éclat qui grossit en s'effaçant, et 9 étincelles en éventail. `small` : un coup ordinaire, plus petit, 3 étincelles. */
  impact(x: number, y: number, color: string, dirX = 0, dirY = 1, small = false): void {
    this.impacts.push({ x, y, h: 0.6, color, t: 0, small });
    const base = Math.atan2(dirY, dirX);
    for (let i = 0; i < (small ? 3 : 9); i++) {
      // Dispersion de 170° autour de la direction du coup.
      const a = base + (Math.random() - 0.5) * (170 * Math.PI) / 180;
      const v = 2.6 + Math.random() * 2.6;
      this.sparks.push({ x, y, h: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vh: 1.5 + Math.random() * 2, t: 0, color });
    }
  }

  /** CombatVFX.spawn_death_poof */
  poof(x: number, y: number): void {
    this.poofs.push({ x, y, t: 0, seed: Math.random() * 10 });
  }

  /**
   * Planche d'attaque jouée une fois sur la cible (ou au point du coup dans
   * le vide) : celle de la capacité si elle en a une, sinon celle du type.
   */
  attackAnim(type: string, x: number, y: number, move?: string, silent = false, soundOnly = false): void {
    // Le son de la capacité part avec son animation (écart voulu, voir
    // audio/sounds.ts) ; fx_boost reste muet : chaque appelant a le sien
    // (montée de niveau, coffre, évolution…). `silent` : l'appelant a déjà fait le bruit.
    if (!silent && type !== 'fx_boost') {
      if (type === 'fx_heal') sfx('heal');
      else moveSfx(type, move);
    }
    // Une seule planche à la fois au même endroit : elles s'empilaient (`soundOnly` : le bruit sans la planche).
    if (soundOnly || this.anims.some((a) => a.t < 0.15 && Math.hypot(a.x - x, a.y - y) < 0.6)) return;
    const def = (move && MOVE_SHEETS[move]) || TYPE_SHEETS[type] || TYPE_SHEETS.normal;
    const key = `${def.file}|${def.tint ?? ''}|${def.frames ?? ''}`;
    let pending = this.sheets.get(key);
    if (!pending) {
      pending = sliceSheet(def.file, def.tint).then((all) => (def.frames ? all.slice(def.frames[0], def.frames[1] + 1) : all));
      this.sheets.set(key, pending);
    }
    void pending.then((frames) => {
      // AttackAnim.gd:108 : toute la planche en ~0,3 s, sans dépasser 22 images/s.
      if (frames.length) this.anims.push({ frames, fps: Math.min(22, frames.length / 0.3), x, y, h: 1, t: 0 });
    });
  }

  /**
   * L'effet de la capacité, du lanceur vers la cible (data/movestyles.ts
   * choisit la famille : rayon, projectile, crocs…). `from` et `to` sont
   * relus à chaque image ; `arrive` : dans combien de secondes le coup
   * touche (0 au corps à corps). La planche d'Essentials, elle, part à
   * l'impact (attackAnim), comme avant.
   */
  moveCast(api: string | undefined, type: string, special: boolean, from: () => { x: number; y: number }, to: () => { x: number; y: number }, arrive: number, power = 60, faint = false): void {
    this.moves.play(styleOf(api, type, special), type, from, to, arrive, power, api, faint);
  }

  /**
   * La même, entre deux points fixes : ce que l'hôte envoie aux invités en
   * ligne (main.ts, file des effets), les fonctions de suivi ne passant pas
   * le réseau. Les positions sont celles du lancer.
   */
  moveCastAt(api: string | undefined, type: string, special: boolean, fx0: number, fy0: number, tx: number, ty: number, arrive: number, power = 60, faint = false): void {
    const from = { x: fx0, y: fy0 };
    const to = { x: tx, y: ty };
    this.moves.play(styleOf(api, type, special), type, () => from, () => to, arrive, power, api, faint);
  }

  /** Le choc des rayons (MoveFx.clash). */
  clash(get: () => { ax: number; ay: number; bx: number; by: number; u: number; ta: string; tb: string } | null): void {
    this.moves.clash(get);
  }

  /** La fureur du gardien (combat/fury.ts) : ce qui tombe du ciel (MoveFx.fall). */
  fall(kind: 'rock' | 'meteor' | 'hail' | 'draco', x: number, y: number, dur: number, r: number): void {
    this.moves.fall(kind, x, y, dur, r);
  }

  /** L'arrivée du maître du sommet de la tour (MoveFx.skyShadow). */
  skyShadow(x: number, y: number, dur: number, nx?: number, ny?: number): void {
    this.moves.skyShadow(x, y, dur, nx, ny);
  }

  /** Un éclair au bout de `dur` s (MoveFx.bolt). */
  bolt(x: number, y: number, dur: number): void {
    this.moves.bolt(x, y, dur);
  }

  /** Un rocher soulevé puis lancé (MoveFx.hurl). */
  hurl(x: number, y: number, dx: number, dy: number, len: number, dur: number, aura: string): void {
    this.moves.hurl(x, y, dx, dy, len, dur, aura);
  }

  /** Une averse sur un disque (MoveFx.rain). */
  rain(x: number, y: number, r: number, dur: number): void {
    this.moves.rain(x, y, r, dur);
  }

  /** Le croissant d'un coup visé au contact (MoveFx.swing). */
  swing(type: string, x: number, y: number, dx: number, dy: number, r: number, half: number, api?: string): void {
    this.moves.swing(type, x, y, dx, dy, r, half, api);
  }

  /** `text` remplace le montant (« ATT ↑ », « +12 »…). */
  number(kind: NumberKind, x: number, y: number, amount = 0, text?: string, color?: string): void {
    const style = NUMBER_STYLE[kind];
    const el = document.createElement('span');
    el.className = 'dmg';
    el.textContent = text ?? style.text ?? `${amount}${style.bang ? ' !' : ''}`;
    // `color` : un mot à sa couleur propre (un statut qui prend, l'esquive parfaite).
    el.style.color = color ?? style.color;
    this.layer.append(el);
    // Apparition légèrement au hasard autour de la tête (CombatVFX.gd:44).
    this.numbers.push({ el, x: x + (Math.random() - 0.5) * 0.7, y: y + (Math.random() - 0.5) * 0.3, h: 1.7, t: 0, size: style.size * 0.01 });
  }

  update(dt: number): void {
    for (const i of this.impacts) i.t += dt;
    this.impacts = this.impacts.filter((i) => i.t < 0.18);
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.h = Math.max(0, s.h + s.vh * dt);
      s.vh -= 5 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.3);
    for (const p of this.poofs) p.t += dt;
    this.poofs = this.poofs.filter((p) => p.t < 0.45);
    for (const ball of this.balls) ball.t += dt;
    this.balls = this.balls.filter((ball) => ball.t < 1.05);
    for (const sh of this.shinies) sh.t += dt;
    this.shinies = this.shinies.filter((sh) => sh.t < SHINY_BURST);
    for (const a of this.anims) a.t += dt;
    this.anims = this.anims.filter((a) => a.t * a.fps < a.frames.length);
    this.moves.update(dt);
    for (const n of this.numbers) n.t += dt;
    this.numbers = this.numbers.filter((n) => {
      if (n.t < 0.75) return true;
      n.el.remove();
      return false;
    });
  }

  /** Dessin dans le tampon (après les Pokémon). `k` : densité de pixels du tampon. */
  draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const sx = (x: number) => Math.round((x * TILE - camX) * k);
    const sy = (y: number, h: number) => Math.round((y * TILE - h * TILE - camY) * k);

    // Sous les planches : le rayon ou le projectile arrive, la planche éclate dessus.
    this.moves.draw(b, camX, camY, k);
    for (const a of this.anims) {
      const f = a.frames[Math.min(a.frames.length - 1, Math.floor(a.t * a.fps))];
      b.drawImage(f, sx(a.x) - (ANIM_PX * k) / 2, sy(a.y, a.h) - (ANIM_PX * k) / 2, ANIM_PX * k, ANIM_PX * k);
    }

    b.globalCompositeOperation = 'lighter';
    for (const i of this.impacts) {
      const u = i.t / 0.18;
      const r = (0.45 + 1.25 * u) * (i.small ? 0.28 : 0.5) * TILE * k;
      const g = b.createRadialGradient(sx(i.x), sy(i.y, i.h), 0, sx(i.x), sy(i.y, i.h), r);
      g.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - u)})`);
      g.addColorStop(0.35, withAlpha(i.color, 0.7 * (1 - u)));
      g.addColorStop(1, withAlpha(i.color, 0));
      b.fillStyle = g;
      b.fillRect(sx(i.x) - r, sy(i.y, i.h) - r, r * 2, r * 2);
    }
    for (const s of this.sparks) {
      b.fillStyle = withAlpha(s.color, 1 - s.t / 0.3);
      b.fillRect(sx(s.x), sy(s.y, s.h), k, k);
    }
    b.globalCompositeOperation = 'source-over';
    // Gerbe chromatique : huit étoiles qui s'écartent en tournant, puis s'éteignent ; au centre, un éclat.
    for (const sh of this.shinies) {
      const u = sh.t / SHINY_BURST;
      const cx = sx(sh.x);
      const cy = sy(sh.y, sh.h);
      if (u < 0.3) drawStar(b, cx, cy, (2 + 8 * (u / 0.3)) * k, 1 - u / 0.3, '#ffffff');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + u * 2.4;
        const d = (0.3 + 1.1 * Math.sqrt(u)) * TILE * k;
        const r = (i % 2 ? 3.2 : 4.6) * k * (u < 0.15 ? u / 0.15 : 1 - Math.max(0, u - 0.55) / 0.45);
        drawStar(b, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, r, 1, i % 2 ? '#fff6b0' : '#ffffff');
      }
    }

    this.drawBalls(b, camX, camY, k);

    for (const p of this.poofs) {
      const u = p.t / 0.45;
      b.fillStyle = `rgba(235,235,242,${0.85 * (1 - u)})`;
      for (let i = 0; i < 6; i++) {
        const a = p.seed + (i * Math.PI * 2) / 6;
        const d = (0.25 + 0.55 * u) * TILE;
        const r = Math.max(1, Math.round((3.5 - 1.5 * u) * k));
        const cx = sx(p.x) + Math.round(Math.cos(a) * d * k);
        const cy = sy(p.y, 0.4) + Math.round(Math.sin(a) * d * 0.6 * k - u * 4 * k);
        b.beginPath();
        b.arc(cx, cy, r, 0, Math.PI * 2);
        b.fill();
      }
    }
  }

  private drawBalls(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    const img = this.ballImg;
    const SPIN = 0.55;
    // Les planches d'Essentials sont dessinées en ×2 : moitié de taille pour retrouver le pixel du décor.
    const put = (src: HTMLImageElement | undefined, sx: number, sw: number, sh: number, cx: number, cy: number, scale: number, alpha: number) => {
      if (!src || alpha <= 0) return;
      b.globalAlpha = Math.min(1, alpha);
      const w = sw * scale * k;
      const h = sh * scale * k;
      b.drawImage(src, sx, 0, sw, sh, Math.round(cx - w / 2), Math.round(cy - h / 2), Math.round(w), Math.round(h));
      b.globalAlpha = 1;
    };
    for (const ball of this.balls) {
      const cx = (ball.x * TILE - camX) * k;
      const cy = (ball.y * TILE - 0.9 * TILE - camY) * k;
      const t = ball.t;
      b.globalCompositeOperation = 'lighter';
      // Éclat d'apparition : 0,3 → 1,4 en 0,22 s, effacé en 0,26 s.
      if (t < 0.26) put(img.ballBurst_dazzle, 0, 128, 128, cx, cy, 0.15 * (0.3 + 1.1 * Math.min(1, t / 0.22)), 1 - t / 0.26);
      if (t >= SPIN) {
        const u = t - SPIN;
        // Gerbe : éclat central 0,4 → 1,8 en 0,3 s, 8 étincelles projetées en 0,4 s.
        put(img.ballBurst_dazzle, 0, 128, 128, cx, cy, 0.15 * (0.4 + 1.4 * Math.min(1, u / 0.3)), 1 - u / 0.34);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI * 2) / 8 + Math.sin(ball.seed + i) * 0.2;
          const d = (0.9 + 0.6 * ((i * 0.37) % 1)) * Math.min(1, u / 0.4) * TILE * k;
          put(i % 2 ? img.ballBurst_particle_s : img.ballBurst_particle, 0, 64, 64, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, 0.25, 1 - u / 0.42);
        }
      }
      b.globalCompositeOperation = 'source-over';
      if (t < SPIN) {
        // La ball tourne : frames 0 → 16 (modulo 8) de la bande de 8 cases de 32 × 64.
        const frame = Math.floor((t / SPIN) * 16) % 8;
        put(img.ball_BEASTBALL, frame * 32, 32, 64, cx, cy, 0.5, 1);
      } else {
        // Ouverte, elle monte d'une demi-case en s'effaçant (0,45 s).
        const u = (t - SPIN) / 0.45;
        put(img.ball_BEASTBALL_open, 0, 32, 64, cx, cy - 0.5 * TILE * k * Math.min(1, u), 0.5, 1 - u);
      }
    }
  }

  /**
   * Marque au sol d'une attaque spéciale qui va frapper (Combat.drawStrikes) :
   * un anneau aplati comme les ombres, à la couleur du type, qui se remplit
   * du centre vers le bord ; le coup tombe quand il est plein (`u` = 1). Celle
   * d'un sauvage a un liseré rouge : c'est une zone à quitter.
   */
  drawMark(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, radius: number, u: number, color: string, hostile: boolean): void {
    const cx = Math.round((x * TILE - camX) * k);
    const cy = Math.round((y * TILE - camY) * k);
    const r = radius * TILE * k;
    const fill = Math.min(1, u);
    b.fillStyle = withAlpha(color, 0.22);
    b.beginPath();
    b.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2);
    b.fill();
    b.fillStyle = withAlpha(color, 0.5);
    b.beginPath();
    b.ellipse(cx, cy, r * fill, r * fill * 0.55, 0, 0, Math.PI * 2);
    b.fill();
    b.lineWidth = Math.max(1, Math.round(k));
    b.strokeStyle = hostile ? 'rgba(255,56,38,0.85)' : withAlpha(color, 0.9);
    b.beginPath();
    b.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2);
    b.stroke();
  }

  /**
   * Zone d'un champion sur le point de frapper : la forme exacte qui touchera
   * (pas aplatie comme les marques : c'est elle qu'on doit lire pour en
   * sortir), voile à la couleur du type qui se remplit jusqu'à l'impact,
   * liseré rouge qui s'épaissit et clignote sur la dernière fraction.
   */
  /** `hostile` : bordée de rouge (à fuir) ; sinon une zone de l'équipe (la visée de la tour), bordée de sa couleur. */
  drawArea(b: CanvasRenderingContext2D, camX: number, camY: number, k: number, x: number, y: number, shape: AreaShape, u: number, color: string, hostile = true): void {
    const px = (x * TILE - camX) * k;
    const py = (y * TILE - camY) * k;
    const s = TILE * k;
    const fill = Math.min(1, u);
    const path = (f: number) => {
      b.beginPath();
      switch (shape.kind) {
        case 'circle':
          b.arc(px, py, shape.r * s * f, 0, Math.PI * 2);
          break;
        case 'line': {
          // Bande qui grandit depuis le lanceur.
          const len = shape.len * s * f;
          const nx = -shape.dy * shape.halfW * s;
          const ny = shape.dx * shape.halfW * s;
          b.moveTo(px + nx, py + ny);
          b.lineTo(px + nx + shape.dx * len, py + ny + shape.dy * len);
          b.lineTo(px - nx + shape.dx * len, py - ny + shape.dy * len);
          b.lineTo(px - nx, py - ny);
          b.closePath();
          break;
        }
        case 'cone': {
          const a = Math.atan2(shape.dy, shape.dx);
          b.moveTo(px, py);
          b.arc(px, py, shape.r * s * f, a - shape.half, a + shape.half);
          b.closePath();
          break;
        }
        case 'ring': {
          // Couronne qui s'épaissit vers l'extérieur ; le trou se découpe en sens inverse (règle non nulle).
          const inner = shape.r0 * s;
          b.arc(px, py, inner + (shape.r - shape.r0) * s * f, 0, Math.PI * 2);
          b.moveTo(px + inner, py);
          b.arc(px, py, inner, 0, Math.PI * 2, true);
          break;
        }
        case 'field': {
          // Tout le disque, les zones sûres découpées en sens inverse.
          b.arc(px, py, shape.r * s * f, 0, Math.PI * 2);
          for (const z of shape.safe) {
            const zx = (z.x * TILE - camX) * k;
            const zy = (z.y * TILE - camY) * k;
            b.moveTo(zx + z.r * s, zy);
            b.arc(zx, zy, z.r * s, 0, Math.PI * 2, true);
          }
          break;
        }
      }
    };
    b.fillStyle = withAlpha(color, 0.16);
    path(1);
    b.fill();
    // La grande attaque de l'as couvre l'arène : un voile rouge qui monte, lisible quel que soit le type.
    if (shape.kind === 'field') {
      b.fillStyle = `rgba(255,50,30,${0.12 + 0.18 * fill})`;
      path(1);
      b.fill();
    }
    // Les sauvages en posent aussi (22 décembre 2026, « un peu dur à lire ») : du rouge sous la couleur du type (du
    // vert sur l'herbe ne se voyait pas), et un trait sombre sous le liseré, qui tient sur tous les sols.
    if (hostile && shape.kind !== 'field') {
      b.fillStyle = `rgba(255,40,24,${0.14 + 0.16 * fill})`;
      path(1);
      b.fill();
    }
    b.fillStyle = withAlpha(color, 0.42);
    path(fill);
    b.fill();
    if (hostile) {
      b.lineWidth = Math.max(2, Math.round(k * 3));
      b.strokeStyle = 'rgba(40,6,4,0.55)';
      path(1);
      b.stroke();
    }
    const blink = u > 0.7 && Math.floor(u * 20) % 2 === 0;
    b.lineWidth = Math.max(1, Math.round(k * (u > 0.7 ? 2 : hostile ? 1.5 : 1)));
    b.strokeStyle = blink ? 'rgba(255,240,220,0.95)' : hostile ? 'rgba(255,56,38,0.9)' : withAlpha(color, 0.9);
    path(1);
    b.stroke();
    // Les zones sûres de la grande attaque : un liseré vert qui respire, pour qu'on les trouve d'un coup d'œil.
    if (shape.kind === 'field') {
      b.lineWidth = Math.max(1, Math.round(k * 1.5));
      b.strokeStyle = `rgba(120,255,140,${0.6 + 0.35 * Math.sin(u * 30)})`;
      for (const z of shape.safe) {
        b.beginPath();
        b.arc((z.x * TILE - camX) * k, (z.y * TILE - camY) * k, z.r * s, 0, Math.PI * 2);
        b.stroke();
      }
    }
  }

  /** Les chiffres suivent la caméra : à repositionner à chaque image. */
  placeNumbers(proj: Projector): void {
    for (const n of this.numbers) {
      // Montée de 1,1 case en 0,7 s (cubique, ralentit), fondu après 0,4 s.
      const u = Math.min(1, n.t / 0.7);
      const rise = 1.1 * (1 - (1 - u) ** 3);
      const p = proj.toCss(n.x, n.y - n.h - rise);
      n.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      n.el.style.fontSize = `${Math.round(n.size * proj.perTile)}px`;
      n.el.style.opacity = String(n.t < 0.4 ? 1 : Math.max(0, 1 - (n.t - 0.4) / 0.35));
    }
  }
}

/** '#rrggbb' → rgba avec l'alpha donné. */
export function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

/**
 * Découpe une planche Essentials en cases de 192 px, ligne par ligne, en
 * sautant les cases vides (AttackAnim.gd:90-101). Chaque case est réduite
 * une fois, lissée, à la taille d'affichage : un pas de 192 → 42 px au plus
 * proche voisin perdrait la moitié du dessin.
 */
async function sliceSheet(file: string, tint?: string): Promise<HTMLCanvasElement[]> {
  const img = await loadImage(`/game/assets/essentials/animations/${encodeURIComponent(file)}.png`).catch(() => null);
  if (!img) return [];
  const probe = document.createElement('canvas');
  probe.width = CELL;
  probe.height = CELL;
  const pg = probe.getContext('2d', { willReadFrequently: true })!;
  const frames: HTMLCanvasElement[] = [];
  for (let row = 0; row < Math.floor(img.height / CELL); row++) {
    for (let col = 0; col < Math.floor(img.width / CELL); col++) {
      pg.clearRect(0, 0, CELL, CELL);
      pg.drawImage(img, col * CELL, row * CELL, CELL, CELL, 0, 0, CELL, CELL);
      const px = pg.getImageData(0, 0, CELL, CELL).data;
      let opaque = false;
      for (let i = 3; i < px.length; i += 16) {
        if (px[i] > 8) {
          opaque = true;
          break;
        }
      }
      if (!opaque) continue;
      const c = document.createElement('canvas');
      c.width = ANIM_PX * 2;
      c.height = ANIM_PX * 2;
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(probe, 0, 0, c.width, c.height);
      if (tint) {
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = tint;
        g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(probe, 0, 0, c.width, c.height);
      }
      frames.push(c);
    }
  }
  return frames;
}
