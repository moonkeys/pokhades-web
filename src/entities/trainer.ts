import { loadImage } from '../assets/pmd';
import type { Exit, WorldMap } from '../world/generate';
import { TILE } from '../world/tiles';

// Dresseur d'un champion, repris de TrainerNPC.gd : planche RPG Maker 4 × 4
// d'Essentials (cases de 32 × 48 : bas, gauche, droite, haut), 6 images/s.
// Il fait les cent pas devant la sortie pendant le combat, puis s'enfuit par
// elle quand son équipe tombe. Il ne se bat pas et ne se frappe pas.
//
// Écarts voulus avec le jeu : il reste sur les cases franchissables (le jeu ne
// testait rien et pouvait sortir de la carte), et sa fuite le fait vraiment
// quitter la salle (le jeu le renvoyait sur son propre point d'ancrage).
//
// Sert aussi au sbire des grottes (run/cave.ts) : ancré au cœur de l'arène,
// il s'arrête et se tourne vers sa cible pour lancer ses Poké Balls (`aim`),
// puis s'enfuit par la bouche de la grotte (`fleeTo`).

const FRAME_W = 32;
const FRAME_H = 48;
/** Les planches d'Essentials sont prévues pour des cases de 32 px : moitié de taille ici. */
const SCALE = 0.5;
const WANDER_RADIUS = 3.5;
const WANDER_SPEED = 2.2;
const FLEE_SPEED = 6.5;
/** Course d'un sbire qui change de place après un lancer. */
const RUSH_SPEED = 5;
/**
 * Dresseur de salle (`direct`) : il garde sa place et regarde le joueur. Il ne bouge que si le combat s'éloigne à plus
 * de FOLLOW_FAR cases : il marche alors vers le joueur jusqu'à FOLLOW_NEAR. Il ne recule jamais.
 */
const FOLLOW_FAR = 8;
const FOLLOW_NEAR = 5.5;
const FOLLOW_SPEED = 2.8;

/** Durée du petit bond d'un dresseur perché (s). */
const HOP_TIME = 0.4;

export class Trainer {
  x: number;
  y: number;
  /** Ligne de la planche : 0 bas, 1 gauche, 2 droite, 3 haut. */
  private row = 0;
  private animT = 0;
  private moving = false;
  private waitT = 1.2;
  private target: { x: number; y: number } | null = null;
  private fleeing = false;
  gone = false;
  image: HTMLImageElement | null = null;
  private anchorX: number;
  private anchorY: number;
  /** Il court changer de place (sbire des grottes, après un lancer) : plus vite qu'au pas. */
  private rushing = false;
  /** Arrêté (s) : il vise, puis reprend ses cent pas. */
  private holdT = 0;
  /**
   * Perché (px) : le champion sur son rocher, au bord de l'arène (retour de test : « sur un
   * piédestal, en hauteur ; il ne se balade pas dans l'arène »). Immobile, face au terrain, dessiné
   * plus haut, sans ombre au sol.
   */
  perch = 0;
  /** Perché : ce qu'il suit du regard (le Pokémon joué, posé par main.ts à chaque image). */
  watch: { x: number; y: number } | null = null;
  /** Perché : il regarde autour de lui (prochain coup d'œil, s) ; bond en cours (s restantes). */
  private lookT = 1.5;
  private hopT = 0;
  /** Piétinement en cours (s). */
  private stepT = 0;
  /** Il rejoint le joueur pour lancer (approach) : au pas de course. */
  private closing = false;
  /** Le combat s'est éloigné : il s'en rapproche (direct). */
  private following = false;

  /** Il envoie un Pokémon ou appelle des renforts : un petit bond sur son rocher, face au terrain. */
  cheer(): void {
    this.hopT = HOP_TIME;
    this.row = 0;
  }

  /** Le dresseur d'un champion : deux cases devant la sortie, côté salle (visible, sans boucher le passage). */
  static atExit(sprite: string, exit: Exit): Trainer {
    const inX = exit.side === 'W' ? 2.5 : exit.side === 'E' ? -2.5 : 0;
    const inY = exit.side === 'N' ? 2.5 : exit.side === 'S' ? -2.5 : 0;
    return new Trainer(sprite, { x: exit.x + inX, y: exit.y + inY }, exit);
  }

  constructor(
    sprite: string,
    anchor: { x: number; y: number },
    private readonly exit: Exit | null = null,
    private readonly wanderRadius = WANDER_RADIUS,
  ) {
    this.anchorX = this.x = anchor.x;
    this.anchorY = this.y = anchor.y;
    void loadImage(`/game/assets/essentials/trainers/${sprite}`)
      .then((img) => (this.image = img))
      .catch(() => {});
  }

  /** TrainerNPC.flee_to : il part en courant par la sortie, au-delà du bord de la carte. */
  flee(world: WorldMap): void {
    const e = this.exit;
    if (!e) return;
    this.fleeing = true;
    this.target = {
      x: e.side === 'W' ? -2 : e.side === 'E' ? world.w + 2 : e.x,
      y: e.side === 'N' ? -2 : e.side === 'S' ? world.h + 2 : e.y,
    };
  }

  /** Fuite vers un point précis (la bouche d'une grotte) : il disparaît en l'atteignant. */
  fleeTo(x: number, y: number): void {
    this.fleeing = true;
    this.holdT = 0;
    this.target = { x, y };
  }

  /**
   * Il court se poster ailleurs (après un lancer, sbire des grottes) : ses cent pas
   * reprennent autour de sa nouvelle place. Le temps de viser (`aim`) passe d'abord.
   */
  dashTo(x: number, y: number): void {
    if (this.fleeing) return;
    this.anchorX = x;
    this.anchorY = y;
    this.target = { x, y };
    this.rushing = true;
  }

  /**
   * Son tour est venu mais le joueur est loin (run/room.ts) : sa place devient le joueur, il
   * marche vers lui (direct) jusqu'à le voir d'assez près pour lancer ses Poké Balls.
   */
  approach(x: number, y: number): void {
    if (this.fleeing) return;
    this.anchorX = x;
    this.anchorY = y;
    this.closing = true;
  }

  /** Assez près : il reste là où il est jusqu'à son tour. */
  hold(): void {
    if (!this.closing) return;
    this.closing = false;
    this.anchorX = this.x;
    this.anchorY = this.y;
  }

  /** Il s'arrête `t` s, tourné vers (x, y) : le temps de viser et de lancer. */
  aim(x: number, y: number, t: number): void {
    if (this.fleeing) return;
    this.holdT = t;
    this.target = null;
    this.moving = false;
    const dx = x - this.x;
    const dy = y - this.y;
    this.row = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
  }

  update(dt: number, world: WorldMap, random: () => number): void {
    this.animT += dt;
    if (this.perch && !this.fleeing) {
      // Sur son rocher (retour de test : « figés, on dirait qu'ils ne bougent pas ») : il regarde
      // tour à tour le terrain, à gauche, à droite, et piétine un peu ; un bond quand il envoie un
      // Pokémon (cheer).
      this.hopT = Math.max(0, this.hopT - dt);
      this.lookT -= dt;
      if (this.lookT <= 0) {
        this.lookT = 1.2 + random() * 2.2;
        this.stepT = random() < 0.4 ? 0.6 : 0;
      }
      // Il suit le joueur du regard (retour de test : « qu'il nous suive du regard, toujours »).
      const w = this.watch;
      if (w) {
        const dx = w.x - this.x;
        const dy = w.y - this.y;
        this.row = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
      }
      this.stepT = Math.max(0, this.stepT - dt);
      this.moving = this.stepT > 0 || this.hopT > 0;
      return;
    }
    if (this.holdT > 0) {
      this.holdT -= dt;
      return;
    }
    if (!this.target) {
      this.moving = false;
      this.waitT -= dt;
      if (this.waitT > 0) return;
      // Prochaine étape : un point au hasard autour de l'ancre, sur une case franchissable.
      for (let tries = 0; tries < 8; tries++) {
        const a = random() * Math.PI * 2;
        const d = 1 + random() * (this.wanderRadius - 1);
        const x = this.anchorX + Math.cos(a) * d;
        const y = this.anchorY + Math.sin(a) * d;
        const cx = Math.floor(x);
        const cy = Math.floor(y - 0.1);
        if (cx < 1 || cy < 1 || cx >= world.w - 1 || cy >= world.h - 1) continue;
        const i = cy * world.w + cx;
        if (world.blocked[i] || world.water[i]) continue;
        this.target = { x, y };
        break;
      }
      this.waitT = 1.2 + random() * 1.8;
      return;
    }
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const d = Math.hypot(dx, dy);
    const step = (this.fleeing ? FLEE_SPEED : this.rushing ? RUSH_SPEED : WANDER_SPEED) * dt;
    this.moving = true;
    this.row = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    if (d <= Math.max(0.15, step)) {
      this.x = this.target.x;
      this.y = this.target.y;
      this.target = null;
      this.rushing = false;
      if (this.fleeing) this.gone = true;
      return;
    }
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
  }

  /**
   * Dresseur de salle (run/room.ts), à la place des cent pas au hasard. 22 décembre 2026 : « qu'ils arrêtent d'esquiver
   * en arrière, qu'ils nous regardent tout le temps ». Il se tient à sa place comme au bord d'un terrain, toujours
   * tourné vers le joueur ; il ne marche que vers lui (appelé pour son tour, ou combat parti trop loin), donc jamais
   * à reculons. `fighting` : ses Pokémon sont sortis.
   */
  direct(dt: number, world: WorldMap, player: { x: number; y: number }, fighting: boolean, random: () => number): void {
    if (this.fleeing) {
      this.update(dt, world, random);
      return;
    }
    this.animT += dt;
    this.holdT = Math.max(0, this.holdT - dt);
    this.lookAt(player);
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const d = Math.hypot(dx, dy);
    if (fighting && d > FOLLOW_FAR) this.following = true;
    if (d <= FOLLOW_NEAR || !fighting) this.following = false;
    this.moving = false;
    if (this.holdT > 0 || d <= FOLLOW_NEAR || !(this.following || this.closing)) return;
    const step = (this.closing ? RUSH_SPEED : FOLLOW_SPEED) * dt;
    const nx = this.x + (dx / d) * step;
    const ny = this.y + (dy / d) * step;
    const walk = (x: number, y: number) => {
      const cx = Math.floor(x);
      const cy = Math.floor(y - 0.1);
      if (cx < 1 || cy < 1 || cx >= world.w - 1 || cy >= world.h - 1) return false;
      const i = cy * world.w + cx;
      return !world.blocked[i] && !world.water[i];
    };
    // Contre un obstacle, il glisse le long (un axe à la fois), sinon il s'arrête.
    if (walk(nx, ny)) [this.x, this.y] = [nx, ny];
    else if (Math.abs(dx) > 0.5 && walk(nx, this.y)) this.x = nx;
    else if (Math.abs(dy) > 0.5 && walk(this.x, ny)) this.y = ny;
    else return;
    this.moving = true;
  }

  /** Il se tourne vers `p`. Près d'une diagonale, il garde son sens : il ne tremble pas entre deux. */
  private lookAt(p: { x: number; y: number }): void {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const side = this.row === 1 || this.row === 2;
    const flat = Math.abs(dx) > Math.abs(dy) * (side ? 0.8 : 1.25);
    this.row = flat ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
  }

  /** Dessin trié avec les Pokémon et le décor (ligne de sol = pieds). */
  draw(b: CanvasRenderingContext2D, camX: number, camY: number, k: number): void {
    if (!this.image || this.gone) return;
    // À l'arrêt, un champion suit le joueur du regard, même hors de son rocher (arène du Village).
    const seen = this.watch;
    if (seen && !this.moving && !this.fleeing) {
      this.lookAt(seen);
    }
    const col = this.moving ? Math.floor(this.animT * 6) % 4 : 0;
    const w = FRAME_W * SCALE * k;
    const h = FRAME_H * SCALE * k;
    const fx = Math.round((this.x * TILE - camX) * k - w / 2);
    const hop = this.hopT > 0 ? Math.sin((1 - this.hopT / HOP_TIME) * Math.PI) * 5 : 0;
    const fy = Math.round((this.y * TILE - camY) * k - h + 1 * k - (this.perch + hop) * k);
    if (!this.perch) {
      b.fillStyle = 'rgba(16,24,12,0.28)';
      b.beginPath();
      b.ellipse(Math.round((this.x * TILE - camX) * k), Math.round((this.y * TILE - camY) * k), 5 * k, 2 * k, 0, 0, Math.PI * 2);
      b.fill();
    }
    b.drawImage(this.image, col * FRAME_W, this.row * FRAME_H, FRAME_W, FRAME_H, fx, fy, Math.round(w), Math.round(h));
  }

  /** Première case (de face, immobile) : portrait du dialogue. */
  portrait(): { image: HTMLImageElement; sx: number; sy: number; sw: number; sh: number } | null {
    return this.image ? { image: this.image, sx: 0, sy: 0, sw: FRAME_W, sh: FRAME_H } : null;
  }
}
